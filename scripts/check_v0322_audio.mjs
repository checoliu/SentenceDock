import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {mkdir, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const {chromium}=await import(process.env.SENTENCEDOCK_PLAYWRIGHT || 'playwright');
const phase=process.argv[2];
assert.ok(['before','after'].includes(phase));
const profile=Boolean(process.env.SD_QA_SPEECH_PROFILE);
const threadOverride=process.env.SD_QA_THREADS;
const expectedThreads=threadOverride||process.env.SD_QA_EXPECT_THREADS;
let overrideResponses=0;
if(threadOverride)assert.ok(profile&&['1','2','4'].includes(threadOverride)&&process.env.SD_QA_OUT);

if(profile)assert.ok(process.env.SD_QA_OUT,'Set a dedicated output directory for speech profiling.');
const ports=JSON.parse(await readFile(process.env.SD_QA_PORTS || '.test-tools/v0322/ports.json'));
const build=process.env.SD_QA_BUILD || phase;
const base='http://127.0.0.1:'+ports[build];
const cases=JSON.parse(await readFile('docs/v0322/cases.json'));
const modelFiles={'config.json':44,'tokenizer.json':3497,'tokenizer_config.json':113,'onnx/model_quantized.onnx':92361116};
const modelHash=createHash('sha256').update(await readFile('.test-tools/models/onnx/model_quantized.onnx')).digest('hex');
assert.equal(modelHash,'fbae9257e1e05ffc727e951ef9b9c98418e6d79f1c9b6b13bd59f5c9028a1478');
const browser=await chromium.launch({channel:'chrome',headless:true});
const context=await browser.newContext({viewport:{width:1440,height:980},reducedMotion:'reduce'});
const stability=Boolean(process.env.SD_QA_STABILITY);
const report={phase,modelHash,browser:browser.version(),samples:[],anchors:[],errors:[],external:[]};
if(stability){
  report.consoleErrors=[];report.resourceErrors=[];report.ocrDiagnostics=[];report.threadFallbackWarnings=[];
  context.on('page',p=>p.on('console',m=>{
    if(/falling back to single-threading|multi-threading is not supported/i.test(m.text()))report.threadFallbackWarnings.push(m.text());
    if(m.type()!=='error')return;
    if(/^Estimating resolution as \d+$/.test(m.text()))report.ocrDiagnostics.push(m.text());
    else report.consoleErrors.push(m.text());
  }));
  context.on('response',r=>{if(r.status()>=400)report.resourceErrors.push({url:r.url(),status:r.status()});});
  context.on('requestfailed',r=>{if(r.failure()?.errorText!=='net::ERR_ABORTED')report.resourceErrors.push({url:r.url(),reason:r.failure()?.errorText});});
}
const out=process.env.SD_QA_OUT || 'docs/v0322';
const keepClips=new Set(process.env.SD_QA_OUT ? [] : ['read','lead','record','present','wind']);
const accents=[['美音','af_heart'],['英音','bf_emma']];
const button=(p,name)=>p.getByRole('button',{name,exact:true});

await context.route('**/*',async route=>{
  const url=route.request().url();
  const source=new URL(url);
  if(source.origin===base){
    if(threadOverride&&/^\/assets\/kokoro\.worker-[^/]+\.js$/.test(source.pathname)){
      const response=await route.fetch({maxRedirects:0});
      assert.ok(response.ok(),"local worker fixture must not redirect");
      const code=await response.text();
      const pattern=/const ([$\w]+)=[$\w]+\(globalThis\.crossOriginIsolated,navigator\.hardwareConcurrency\);[$\w]+\.backends\.onnx\.wasm\.numThreads=\1;/g;
      assert.equal([...code.matchAll(pattern)].length,1,'exact thread-policy site');
      overrideResponses++;
      return route.fulfill({response,body:code.replace(pattern,part=>part.replace(/=[$\w]+\(globalThis\.crossOriginIsolated,navigator\.hardwareConcurrency\)/,'='+threadOverride))});
    }
    return route.continue();
  }
  report.external.push(url);
  return route.abort();
});
await context.addInitScript(({origin,profile})=>{
  if(location.origin!==origin)return;
  window.__speechQA={requests:[],replies:[],starts:[],ends:[],clicks:[],resumes:[],pcm:null,cacheOps:[],longTasks:[]};
  if(profile){
    new PerformanceObserver(list=>window.__speechQA.longTasks.push(...list.getEntries().map(e=>e.duration))).observe({type:'longtask',buffered:true});
    for(const operation of ['get','getAll','delete']){
      const invoke=IDBObjectStore.prototype[operation];
      IDBObjectStore.prototype[operation]=function(...args){
        const request=invoke.apply(this,args);
        if(this.transaction.db.name==='sentence-dock-audio-v1'&&(operation!=='getAll'||this.name==='audio'&&args[0]!==undefined)){
          const record={operation,store:this.name,at:performance.now()};
          window.__speechQA.cacheOps.push(record);
          request.addEventListener('success',()=>{record.doneAt=performance.now();},{once:true});
        }
        return request;
      };
    }
  }
  const NativeWorker=Worker;
  window.Worker=class extends NativeWorker {
    constructor(url,...args){
      super(url,...args);
      if(!String(url).includes('kokoro.worker'))return;
      const native=this.postMessage.bind(this);
      this.postMessage=(job,...rest)=>{
        window.__speechQA.requests.push({...job,at:performance.now()});
        const sent=native(job,...rest);
        window.__speechQA.onSend?.(job);
        return sent;
      };
      this.addEventListener('message',e=>{
        const {id,cold,loadMs,generateMs,workerTimings,error}=e.data;
        window.__speechQA.replies.push({id,cold,loadMs,generateMs,workerTimings,error,at:performance.now()});
      });
    }
  };
  document.addEventListener('click',e=>{
    const el=e.target.closest?.('button');
    if(el?.matches('.accent-play, .pronunciation .speech-actions button[aria-label]')||el?.textContent==='播放并计时')window.__speechQA.clicks.push(performance.now());
  },true);
  const resume=AudioContext.prototype.resume;
  AudioContext.prototype.resume=async function(...args){
    window.__speechQA.audioContext=this;
    const before=this.state;
    await resume.apply(this,args);
    window.__speechQA.running={at:performance.now(),before,state:this.state};
    window.__speechQA.resumes.push(window.__speechQA.running);
  };
  const start=AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start=function(...args){
    const value=start.apply(this,args);
    window.__speechQA.starts.push({at:performance.now(),offset:args[1]||0,sampleRate:this.buffer.sampleRate,state:this.context.state,running:window.__speechQA.running});
    const scheduledAt=window.__speechQA.starts.at(-1).at;
    this.addEventListener('ended',()=>window.__speechQA.ends.push({scheduledAt,at:performance.now()}),{once:true});
    window.__speechQA.pcm=this.buffer.getChannelData(0).slice();
    return value;
  };
},{origin:base,profile});
context.on('page',p=>p.on('pageerror',e=>report.errors.push(e.message)));
const page=await context.newPage();

async function seedModel(){
  await page.goto(base+'/__test-model/config.json');
  await page.evaluate(async files=>{
    const cache=await caches.open('sentence-dock-kokoro-q8-v1');
    for(const [file,size] of Object.entries(files)){
      const response=await fetch('/__test-model/'+file);
      const data=await response.arrayBuffer();
      if(!response.ok||data.byteLength!==size)throw Error('Invalid existing local model artifact');
      await cache.put('/speech/models/kokoro/'+file,new Response(data,{headers:{'x-sentence-dock-verified':String(size)}}));
    }
    localStorage.setItem('sentence-dock.speech.v1',JSON.stringify({consent:true,preload:false,cacheMB:64,usVoice:'af_heart',gbVoice:'bf_emma'}));
  },modelFiles);
}

function wav(pcm,rate,offset) {
  const count=pcm.length/4,trim=Math.min(count,Math.round(offset*rate));
  const b=Buffer.alloc(44+(count-trim)*2);
  b.write('RIFF'); b.writeUInt32LE(b.length-8,4); b.write('WAVEfmt ',8);
  b.writeUInt32LE(16,16); b.writeUInt16LE(1,20); b.writeUInt16LE(1,22);
  b.writeUInt32LE(rate,24); b.writeUInt32LE(rate*2,28); b.writeUInt16LE(2,32); b.writeUInt16LE(16,34);
  b.write('data',36);b.writeUInt32LE(b.length-44,40);
  for(let i=trim;i<count;i++)b.writeInt16LE(Math.round(Math.max(-1,Math.min(1,pcm.readFloatLE(i*4)))*32767),44+(i-trim)*2);
  return b;
}
async function play(p,control,{id,word,voice,clip=false,child=false}){
  const before=await p.evaluate(()=>({starts:window.__speechQA.starts.length,jobs:window.__speechQA.requests.length,replies:window.__speechQA.replies.length,resumes:window.__speechQA.resumes.length,cacheOps:window.__speechQA.cacheOps.length}));
  const controlLabel=await control.getAttribute('aria-label')??'';
  const prepare=/^准备 /.test(controlLabel);
  if(child)await p.evaluate(()=>{
    const doc=window.documentPictureInPicture?.window?.document;
    if(!doc)throw Error('Owned PiP document unavailable');
    if(doc.__speechQAClicks)return;doc.__speechQAClicks=true;
    doc.addEventListener('click',event=>{const el=event.target.closest?.('button');if(el?.matches('.accent-play, .pronunciation .speech-actions button[aria-label]'))window.__speechQA.clicks.push(performance.now());},true);
  });
  await control.click();
  if(prepare){
    const label=controlLabel.replace(/^准备 /,'');
    await control.page().waitForFunction(label=>[...document.querySelectorAll('.accent-play')].some(el=>el.getAttribute('data-audio-ready')==='true'&&el.getAttribute('aria-label')==='播放 '+label),label,{timeout:90000});
    await control.click();
  }
  await p.waitForFunction(n=>window.__speechQA.starts.length>n,before.starts,{timeout:90000});
  const actual=await p.evaluate(({jobs,replies,resumes,cacheOps})=>{
    const q=window.__speechQA, a=q.pcm;
    const bytes=new Uint8Array(a.buffer);
    let bin='';
    for(let i=0;i<bytes.length;i+=8192)bin+=String.fromCharCode(...bytes.subarray(i,i+8192));
    return {pcm:btoa(bin),timeOrigin:performance.timeOrigin,frames:a.length,peak:a.reduce((max,v)=>Math.max(max,Math.abs(v)),0),
      start:q.starts.at(-1),firstClick:q.clicks.at(-1),preparationClick:q.clicks.at(-2),jobs:q.requests.slice(jobs),replies:q.replies.slice(replies),resumes:q.resumes.slice(resumes),cacheOps:q.cacheOps.slice(cacheOps)};
  },before);
  const pcm=Buffer.from(actual.pcm,'base64');
  const digest=createHash('sha256').update(pcm).digest('hex');
  assert.ok(Number.isFinite(actual.peak)&&actual.peak>0.01&&actual.frames>2000,id+' playable PCM');
  assert.equal(actual.start.sampleRate,24000);
  assert.equal(actual.start.state,'running');
  assert.equal(actual.start.running.state,'running');
  const timings=actual.replies[0]?.workerTimings;
  const onnxStart=timings?.inferenceStartedAt===undefined?undefined:timings.inferenceStartedAt-actual.timeOrigin;
  const onnxEnd=timings?.inferenceFinishedAt===undefined?undefined:timings.inferenceFinishedAt-actual.timeOrigin;
  if(process.env.SD_QA_ASSERT_ONNX&&actual.jobs.length){
    assert.ok(Number.isFinite(onnxStart)&&Number.isFinite(onnxEnd),id+' measured ONNX boundaries');
    assert.ok(onnxStart>=actual.jobs[0].at-0.5&&onnxEnd>=onnxStart&&onnxEnd<=actual.replies[0].at+0.5,id+' ONNX chronology');
  }
  const rec={id,word,voice,digest,measurement:child?'pip-click-event-to-start':'click-event-to-start',samples:actual.frames,peak:actual.peak,sampleRate:actual.start.sampleRate,
    playbackOffsetSeconds:actual.start.offset,clickToStartMs:actual.start.at-actual.firstClick,firstClickToStartMs:actual.start.at-(prepare?actual.preparationClick:actual.firstClick),
    timeline:{clickAt:prepare?actual.preparationClick:actual.firstClick,workerRequestAt:actual.jobs[0]?.at,
      onnxStartAt:onnxStart,onnxEndAt:onnxEnd,pcmReplyAt:actual.replies[0]?.at,scheduledAt:actual.start.at,audioContextRunningAt:actual.start.running.at,
      previousAudioContextState:actual.start.running.before,resumes:actual.resumes,inferenceMs:actual.replies[0]?.workerTimings?.inferenceMs},
    prepareThenPlay:prepare,newJobs:actual.jobs,replies:actual.replies};
  if(expectedThreads&&actual.jobs.length)assert.equal(timings?.threads,Number(expectedThreads),id+' applied WASM threads');
  if(profile)rec.cacheOps=actual.cacheOps.filter(op=>op.at<=actual.start.at);
  if(clip){
    const file=phase+'-'+id+'-'+voice+'.wav';
    await writeFile(out+'/audio/'+file,wav(pcm,actual.start.sampleRate,actual.start.offset));
    rec.wav='audio/'+file;
  }
  return rec;
}
async function app(){
  await page.goto(base);
  await page.locator('#source-text').fill(cases.map(c=>c.sentence).join(' '));
  await button(page,'开始阅读').click();
}
async function openCard(sample){
  const readWord=page.getByRole('button',{name:'学习单词 '+sample.word,exact:true});
  const index=cases.filter(c=>c.word===sample.word).findIndex(c=>c.id===sample.id);
  await readWord.nth(index).click();
  await page.locator('.reading-mini-card .mini-meaning').first().waitFor();
  await button(page,'展开完整词卡').click();
  await page.locator('.core-meanings li').first().waitFor();
  await page.waitForFunction(()=>document.querySelectorAll('.accent-play').length===2&&!document.querySelector('.accent-pair')?.textContent.includes('正在读取音标'));
}
async function verifyAudioBindings(){
  const baseline=JSON.parse(await readFile('docs/v0322/before-audio.json'));
  assert.ok(baseline.pass);
  const pronunciationTable=JSON.parse(await readFile('src/speech/contextual-phonemes.json'));
  const anchorCases={'reed':'read-modal','red':'read-perfect','led':'lead-metal','wined':'wind-clock'};
  const samples=report.samples;
  for(const sample of cases)for(const [,voice] of accents){
    const audio=samples.find(row=>row.id===sample.id&&row.voice===voice);
    assert.equal(audio.newJobs.length,1);
    assert.equal(audio.newJobs[0].text,sample.word);
    assert.equal(audio.newJobs[0].voice,voice);
    const region=voice.startsWith('a')?'us':'gb';
    assert.deepEqual(audio.displayed,sample.reading[region]?[sample.reading[region].ipa]:[]);
    if(sample.reading.status==='matched'){
      const expected=sample.reading[region]??sample.reading.unscoped;
      const binding=pronunciationTable.rows.find(row=>row.word===sample.word&&row.accent===expected.accent&&row.ipa===expected.ipa&&(row.sourceRecord??null)===(expected.sourceRecord??null));
      assert.equal(audio.newJobs[0].phonemes,binding.phonemes);
    } else {
      assert.equal(audio.newJobs[0].phonemes,undefined);
      const prior=baseline.samples.find(row=>row.id===sample.id&&row.voice===voice);
      assert.equal(audio.digest,prior.digest);
    }
  }
  for(const [,voice] of accents)for(const word of new Set(cases.map(row=>row.word))){
    const old=baseline.samples.filter(row=>row.word===word&&row.voice===voice);
    assert.equal(new Set(old.map(row=>row.digest)).size,1);
    const current=samples.filter(row=>row.word===word&&row.voice===voice);
    assert.equal(new Set(current.map(row=>row.digest)).size,2,word+' distinct real PCM');
  }
  for(const anchor of report.anchors){
    const target=samples.find(s=>s.id===anchorCases[anchor.word]&&s.voice===anchor.voice);
    if(target)assert.equal(anchor.digest,target.digest,anchor.id+' independent reference');
    if(anchor.word==='read'){
      assert.equal(anchor.newJobs.length,1);
      assert.equal(anchor.newJobs[0].phonemes,undefined);
    }
  }
}
const past=()=>cases.find(c=>c.id==='read-perfect');
const present=()=>cases.find(c=>c.id==='read-modal');
const us=p=>p.getByRole('button',{name:/read 的美音$/});
const gb=p=>p.getByRole('button',{name:/read 的英音$/});
async function checkBrowser(){
  const shots=process.env.SD_QA_OUT ? out+'/screenshots' : 'docs/screenshots/v0322';
  await mkdir(shots,{recursive:true});
  report.browserChecks={viewports:[]};
  await page.goto(base);
  for(const width of [320,390,768,1100,1440]){
    await page.setViewportSize({width,height:960});
    await button(page,'学习单词 read').nth(1).click();
    const mini=page.locator('.reading-mini-card');
    await mini.getByText('美 /ɹɛd/ · 英 /ɹɛd/',{exact:true}).waitFor();
    await mini.locator('.mini-audio > summary').click();
    assert.equal(await mini.locator('.accent-play[data-speech-mode=contextual]').count(),2);
    if(width===390){
      const result=await play(page,us(mini),{id:'reading-mini-past',word:'read',voice:'af_heart'});
      assert.equal(result.digest,report.replay.digest);
      report.browserChecks.mini=result;
      await page.screenshot({path:shots+'/mini-390.png'});
    }
    await button(page,'展开完整词卡').click();
    await page.locator('.core-meanings li').first().waitFor();
    await page.waitForFunction(()=>document.querySelectorAll('.accent-play[data-speech-mode=contextual] .ipa-reading').length===2);
    const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth);
    assert.equal(overflow,false);
    report.browserChecks.viewports.push({width,overflow,ipa:await page.locator('.accent-play .ipa-reading').allTextContents()});
    await page.screenshot({path:shots+'/full-'+width+'.png'});
    await button(page,'关闭单词卡片').click();
  }
  // Schedule cancellation immediately after the real Worker receives its job.
  await openCard(past());
  await page.locator('.more-learning > summary').click();
  await page.getByLabel('单词发音语速').selectOption('slow');
  const cancelledAt=await page.evaluate(()=>{
    const q=window.__speechQA;
    q.onSend=job=>{
      if(job.speed!==.8)return;
      q.onSend=undefined;
      queueMicrotask(()=>document.querySelector('[aria-label="关闭单词卡片"]').click());
    };
    return {starts:q.starts.length,replies:q.replies.length};
  });
  await us(page).click();
  await page.waitForFunction(n=>window.__speechQA.replies.length>n,cancelledAt.replies);
  assert.equal(await page.evaluate(()=>window.__speechQA.starts.length),cancelledAt.starts);
  report.browserChecks.cancelledAfterSend=true;
  // Race two voices while a slow reading is still in the real inference queue.
  await openCard(present());
  const race=await page.evaluate(()=>{
    const q=window.__speechQA;
    q.onSend=job=>{
      if(job.voice!=='af_heart'||job.speed!==.8)return;
      q.onSend=undefined;
      queueMicrotask(()=>document.querySelector('.accent-play[aria-label$="的英音"]').click());
    };
    return {starts:q.starts.length,jobs:q.requests.length};
  });
  await us(page).click();
  await page.waitForFunction(n=>window.__speechQA.starts.length>n,race.starts);
  const rapid=await page.evaluate(({jobs,starts})=>({
    voices:window.__speechQA.requests.slice(jobs).map(({voice,speed,phonemes})=>({voice,speed,phonemes})),
    starts:window.__speechQA.starts.length-starts,
  }),race);
  assert.deepEqual(rapid,{voices:['af_heart','bf_emma'].map(voice=>({voice,speed:.8,phonemes:'ɹˈiːd'})),starts:1});
  report.browserChecks.rapidAccentSwitch=rapid;
  await page.locator('.more-learning > summary').click();
  await page.getByLabel('单词发音语速').selectOption('normal');
  await button(page,'关闭单词卡片').click();
  await checkSubtitle(shots);

  const profile=await mkdtemp(join(tmpdir(),'sd-v0322-zoom-'));
  try{
    await mkdir(join(profile,'Default'),{recursive:true});
    await writeFile(join(profile,'Default/Preferences'),JSON.stringify({partition:{default_zoom_level:{x:Math.log(2)/Math.log(1.2)}}}));
    const zoom=await chromium.launchPersistentContext(profile,{channel:'chrome',headless:true,viewport:null,args:['--window-size=1440,1100']});
    try {
      await zoom.route('**/*',route=>{
        if(new URL(route.request().url()).origin===base)return route.continue();
        report.external.push(route.request().url());
        return route.abort();
      });
      const p=zoom.pages()[0];
      p.on('pageerror',e=>report.errors.push(e.message));
      await p.goto(base);
      await p.locator('#source-text').fill(past().sentence);
      await button(p,'开始阅读').click();
      await button(p,'学习单词 read').click();
      await button(p,'展开完整词卡').click();
      await p.waitForFunction(()=>document.querySelectorAll('.accent-play[data-speech-mode=contextual] .ipa-reading').length===2);
      const metrics=await p.evaluate(()=>({dpr:devicePixelRatio,width:innerWidth,overflow:document.documentElement.scrollWidth>innerWidth}));
      assert.equal(metrics.dpr,2);
      assert.equal(metrics.overflow,false);
      report.browserChecks.zoom=metrics;
      await p.locator('.accent-pair').scrollIntoViewIfNeeded();
      const cdp=await zoom.newCDPSession(p);
      await writeFile(shots+'/zoom200.png',Buffer.from((await cdp.send('Page.captureScreenshot')).data,'base64'));
    }finally{await zoom.close();}
  }finally{await rm(profile,{recursive:true,force:true});}
}
async function checkSubtitle(shots){
  await context.addInitScript(({origin,sentence,stability})=>{
    if(location.origin!==origin||!navigator.mediaDevices)return;
    const qa=window.__captureQA={attempts:0,releases:0};
    navigator.mediaDevices.getDisplayMedia=async()=>{
      qa.attempts++;
      if(stability&&qa.attempts===1)throw new DOMException('QA cancelled selection','NotAllowedError');
      const canvas=document.createElement('canvas');
      canvas.width=1280;canvas.height=720;
      const draw=()=>{
        const ctx=canvas.getContext('2d');
        ctx.fillStyle='#173b30';ctx.fillRect(0,0,1280,720);
        ctx.font='46px Arial';ctx.textAlign='center';ctx.fillStyle='#fff';
        ctx.fillText(sentence,640,620);
      };
      draw();
      const stream=canvas.captureStream(4),timer=setInterval(draw,250);
      const track=stream.getVideoTracks()[0],stop=track.stop.bind(track);
      track.stop=()=>{if(track.readyState!=='ended')qa.releases++;clearInterval(timer);stop();};
      return stream;
    };
  },{origin:base,sentence:past().sentence,stability});
  await page.reload();
  await button(page,'字幕学习').click();
  await button(page,'开始共享画面').click();
  if(stability){
    await page.getByText(/未获得共享权限或你已取消/).waitFor();
    await button(page,'开始共享画面').click();
  }
  const launcher=button(page,'开启独立悬浮窗');
  const created=context.waitForEvent('page');
  if(stability){await launcher.focus();await page.keyboard.press('Enter');}
  else await launcher.click();
  const pip=await created;
  await button(pip,'展开独立悬浮窗').click();
  await button(pip,'学习字幕单词 read').waitFor({timeout:45000});
  assert.equal((await pip.locator('.mini-sentence').innerText()).trim(),past().sentence);
  await button(pip,'学习字幕单词 read').click();
  await pip.locator('.mini-audio > summary').click();
  await pip.waitForFunction(()=>document.querySelectorAll('.accent-play[data-speech-mode=contextual] .ipa-reading').length===2);
  const playback=await play(page,us(pip),{id:'native-pip-read',word:'read',voice:'af_heart',child:true});
  assert.equal(playback.digest,report.replay.digest);
  report.browserChecks.nativePiP=playback;
  await pip.locator('.mini-audio').scrollIntoViewIfNeeded();
  await pip.screenshot({path:shots+'/native-pip.png'});
  await button(pip,'收藏单词').click();
  await button(pip,'已收藏').waitFor();
  if(stability){
    await pip.evaluate(()=>{
      window.__pipKeys=[];
      document.addEventListener('keydown',e=>window.__pipKeys.push({key:e.key,trusted:e.isTrusted,
        target:e.target.getAttribute?.('aria-label'),wordCard:!!document.querySelector('.mini-word-card')}),true);
    });
    await pip.bringToFront();
    await button(pip,'已收藏').press('Escape');
    await pip.locator('.mini-word-card').waitFor({state:'hidden'});
    assert.equal(await button(pip,'学习字幕单词 read').evaluate(el=>el===document.activeElement),true);
  }
  if(stability&&await pip.getByRole('tooltip').count()){
    await button(pip,'学习字幕单词 read').press('Escape');
    await pip.getByRole('tooltip').waitFor({state:'hidden'});
  }
  const closed=pip.waitForEvent('close',{timeout:4000}).then(()=>true,()=>false);
  if(stability){
    // The native window can close on keydown, before Playwright sends keyup.
    await pip.keyboard.press('Escape').catch(error=>{if(!pip.isClosed())throw error;});
  }else await button(pip,'关闭独立悬浮窗').click();
  const escaped=await closed;
  if(stability){
    report.browserChecks.pipClosedByEscape=escaped;
    if(!escaped){
      report.browserChecks.pipKeyTrace=await pip.evaluate(()=>({keys:window.__pipKeys,
        active:document.activeElement?.getAttribute('aria-label'),visible:document.visibilityState,
        wordCard:!!document.querySelector('.mini-word-card'),closed:window.closed}));
      assert.notEqual(process.env.SD_QA_BUILD,'after','Pending hint must not swallow Escape');
      const manuallyClosed=pip.waitForEvent('close');
      await button(pip,'关闭独立悬浮窗').click();
      await manuallyClosed;
    }
  }else assert.equal(escaped,true);
  if(stability){
    assert.equal(await launcher.evaluate(el=>el===document.activeElement),true);
    const reopened=context.waitForEvent('page');
    await launcher.click();
    const second=await reopened;
    const ended=second.waitForEvent('close');
    await button(second,'关闭独立悬浮窗').click();
    await ended;
  }
  await button(page,'停止共享').click();
  if(stability){
    await page.waitForFunction(()=>window.__captureQA.releases===1);
    await button(page,'开始共享画面').click();
    await button(page,'停止共享').click();
    await page.waitForFunction(()=>window.__captureQA.releases===2);
    report.browserChecks.captureRecovery=await page.evaluate(()=>window.__captureQA);
    assert.deepEqual(report.browserChecks.captureRecovery,{attempts:3,releases:2});
    report.browserChecks.pipEscapeAndReopen=true;
  }
  await button(page,'阅读空间').click();
  await page.getByRole('tab',{name:'字幕摘录',exact:true}).click();
  await button(page,past().sentence).first().click();
  await button(page,'学习字幕单词 read').click();
  await page.waitForFunction(()=>document.querySelectorAll('.accent-play[data-speech-mode=contextual] .ipa-reading').length===2);
  const subtitle=await play(page,gb(page),{id:'subtitle-history-read',word:'read',voice:'bf_emma'});
  assert.equal(subtitle.digest,report.samples.find(s=>s.id==='read-perfect'&&s.voice==='bf_emma').digest);
  report.browserChecks.subtitle=subtitle;
  await page.screenshot({path:shots+'/subtitle.png'});
  await page.reload();
  await button(page,'我的词库').click();
  const saved=page.locator('.collection-card').filter({has:button(page,'read')});
  await saved.waitFor();
  report.browserChecks.persisted=(await saved.locator('blockquote').innerText()).trim();
  assert.equal(report.browserChecks.persisted,past().sentence);
}


async function checkCitationForms(words){
  const sourcePage=await context.newPage();
  await sourcePage.goto(base+'/dictionary-benchmark.html');
  await sourcePage.waitForFunction(()=>window.__dictionaryBench);
  await page.bringToFront();
  await page.goto(base);
  const example=word=>process.env.SD_QA_SEMANTICS&&word==='can'?'We can finish the work today.':
    process.env.SD_QA_SEMANTICS&&word==='journey'?'The journey took two days.':'We examined '+word+'.';
  await page.locator('#source-text').fill(words.map(example).join(' '));
  await button(page,'开始阅读').click();
  for(const word of words){
    const lexical=await sourcePage.evaluate(word=>window.__dictionaryBench.lookup(word),word);
    await button(page,'学习单词 '+word).click();
    const mini=page.locator('.reading-mini-card .mini-meaning').first();
    await mini.waitFor();
    const preview=await mini.innerText();
    await button(page,'展开完整词卡').click();
    await page.waitForFunction(()=>document.querySelectorAll('.accent-play').length===2&&!document.querySelector('.accent-pair')?.textContent.includes('正在读取音标'),undefined,{polling:100});
    if(process.env.SD_QA_SEMANTICS){
      const full=page.locator('.full-word-card');
      const core=await full.locator('.core-meanings').innerText();
      const roots=await full.locator('.word-form-note').allTextContents();
      (report.semantics??=[]).push({word,preview,core,roots});
      if(process.env.SD_QA_BUILD==='after'&&word==='can'){
        assert.match(core,/能够/);
        assert.doesNotMatch(core,/不会|不能|不了/);
        assert.deepEqual(roots,[]);
      }
      if(process.env.SD_QA_BUILD==='after'&&word==='journey'){
        assert.match(core,/旅程/);
        assert.doesNotMatch(core,/旅游/);
      }
      if(['can','journey'].includes(word))await page.screenshot({path:out+'/'+word+'.png'});
    }
    for(const [accent,voice] of accents){
      const control=page.getByRole('button',{name:new RegExp(word+' 的'+accent+'$')});
      const displayed=await control.locator('.ipa-reading').allTextContents();
      const text=await control.innerText();
      const audio=await play(page,control,{id:'citation-'+word,word,voice,clip:phase==='after'&&process.env.SD_QA_BUILD==='after'&&['are','the','you','bath','go','water'].includes(word)});
      const candidates=lexical.ipa[voice.startsWith('a')?'us':'gb'];
      const sources=candidates.filter(row=>displayed.includes(row.ipa));
      assert.ok(!displayed.length||sources.length>0,word+' sourced IPA');
      report.samples.push({...audio,displayed,form:text,displayedSources:sources,
        sentence:example(word),review:'PCM and source verified; pronunciation pending human listening'});
    }
    if(word==='the')await page.screenshot({path:out+'/the.png'});
    await button(page,'关闭单词卡片').click();
  }
  for(const word of words.slice(0,3)){
    await button(page,'学习单词 '+word).click();
    await button(page,'展开完整词卡').click();
    await page.waitForFunction(()=>document.querySelectorAll('.accent-play').length===2);
    for(const [accent,voice] of accents){
      const control=page.getByRole('button',{name:new RegExp(word+' 的'+accent+'$')});
      await page.evaluate(()=>window.__speechQA.audioContext.suspend());
      let visibility;
      if(process.env.SD_QA_BACKGROUND){
        await sourcePage.bringToFront();
        // Some isolated headless sessions report both tabs as visible.
        const hidden=await page.waitForFunction(()=>document.hidden,null,{timeout:800}).then(()=>true,error=>{
          if(error.name!=='TimeoutError')throw error;
          return false;
        });
        const background=await page.evaluate(()=>({visibility:document.visibilityState,focus:document.hasFocus()}));
        await page.bringToFront();
        const returned=await page.evaluate(()=>({visibility:document.visibilityState,focus:document.hasFocus()}));
        if(process.env.SD_QA_REQUIRE_HIDDEN)assert.equal(hidden,true);
        assert.equal(returned.focus,true);
        visibility={background,returned,hiddenObserved:hidden};
      }
      const replay=await play(page,control,{id:'resume-'+word,word,voice});
      assert.deepEqual(replay.newJobs,[]);
      assert.ok(replay.timeline.resumes.some(event=>event.before==='suspended'&&event.state==='running'));
      assert.equal(replay.digest,report.samples.find(row=>row.word===word&&row.voice===voice).digest);
      (report.memoryReplays??=[]).push({...replay,...(visibility?{visibility}:{})});
    }
    await button(page,'关闭单词卡片').click();
  }
  await sourcePage.close();
}

async function checkPendingPronunciation(){
  const sample=past();
  let hash=2166136261;
  for(const code of new TextEncoder().encode(sample.word))hash=Math.imul(hash^code,16777619)>>>0;
  const shard=(hash%512).toString(16).padStart(3,'0');
  let release;
  const held=new Promise(resolve=>{release=resolve;});
  await page.route(base+'/lexicon-v0315/'+shard+'.json.gz',async route=>{
    await held;await route.continue();
  });
  try{
    await page.goto(base);
    await page.locator('#source-text').fill(sample.sentence);
    await button(page,'开始阅读').click();
    await button(page,'学习单词 read').click();
    await button(page,'展开完整词卡').click();
    const control=page.locator('.full-word-card .accent-play').first();
    await control.waitFor();
    const disabled=await control.isDisabled(),mode=await control.getAttribute('data-speech-mode');
    report.pending={disabled,mode};
    if(build==='before'){
      assert.equal(disabled,false);
      const wrong=await play(page,control,{id:'early-standalone-read',word:'read',voice:'af_heart'});
      assert.equal(wrong.newJobs.length,1);
      assert.equal(wrong.newJobs[0].phonemes,undefined);
      report.pending.early=wrong;
    }else{
      assert.equal(disabled,true);
      assert.equal(mode,'pending');
      assert.equal(await control.getAttribute('data-audio-ready'),'false');
      const bounds=await control.boundingBox();
      assert.ok(bounds);
      await page.mouse.click(bounds.x+bounds.width/2,bounds.y+bounds.height/2);
      assert.equal(await page.evaluate(()=>window.__speechQA.starts.length),0);
      assert.equal(await page.getByText('本地发音已就绪',{exact:true}).count(),0);
    }
    release();
    await page.locator('.accent-play[data-speech-mode=contextual] .ipa-reading').first().waitFor();
    const expected=await play(page,control,{id:'settled-contextual-read',word:'read',voice:'af_heart'});
    assert.equal(expected.newJobs[0].phonemes,'ɹˈɛd');
    if(report.pending.early)assert.notEqual(expected.digest,report.pending.early.digest);
    report.pending.settled=expected;
  }finally{release();}
}

async function checkNewContext(){
  const command='Please wind the clock before bedtime.';
  const title='The Wind Is Blowing is the headline.';
  await page.goto(base);
  await page.locator('#source-text').fill(command+' '+title);
  await button(page,'开始阅读').click();
  for(const [word,confirmed] of [['wind',build==='after'],['Wind',build==='before']]){
    await button(page,'学习单词 '+word).click();
    await page.locator('.reading-mini-card .mini-meaning').first().waitFor();
    const reading=page.locator('.reading-mini-card .knowledge-note').filter({hasText:confirmed?(word==='wind'?/waɪnd/:/美 /):/原句读音待确认/});
    await reading.first().waitFor();
    await button(page,'展开完整词卡').click();
    const cards=page.locator('.full-word-card .accent-play');
    await page.waitForFunction(state=>[...document.querySelectorAll('.full-word-card .accent-play')].every(el=>el.dataset.pronunciationState===state)&&document.querySelectorAll('.full-word-card .accent-play').length===2,
      confirmed?'matched':'uncertain');
    const text=await page.locator('.core-meanings').innerText();
    if(word==='wind'&&confirmed)assert.match(text,/上发条/);
    if(word==='Wind'&&!confirmed)assert.match(await page.locator('.accent-pronunciation').innerText(),/原句读音待确认/);
    (report.contextCases??=[]).push({word,confirmed,text,states:await cards.evaluateAll(els=>els.map(el=>el.dataset.pronunciationState))});
    await page.screenshot({path:out+'/context-'+(word==='wind'?'command':'title')+'.png'});
    if(word==='wind'&&confirmed)for(const [accent,voice] of accents){
      const control=page.getByRole('button',{name:new RegExp('wind 的'+accent+'$')});
      const sample=await play(page,control,{id:'wind-explicit-instruction',word:'wind',voice});
      assert.equal(sample.newJobs[0].phonemes,'wˈaɪnd');
      const prior=JSON.parse(await readFile('docs/v03228/after-audio.json'));
      assert.equal(sample.digest,prior.samples.find(row=>row.id==='wind-clock'&&row.voice===voice).digest);
      report.samples.push(sample);
    }
    await button(page,'关闭单词卡片').click();
  }
}

async function checkSemanticQuality(){
  await page.goto(base);
  await page.locator('#source-text').fill('The wind Is Blowing was the heading of that page. The run lasted all night.');
  await button(page,'开始阅读').click();
  for(const word of ['wind','run']){
    await button(page,'学习单词 '+word).click();
    await page.locator('.reading-mini-card .mini-meaning').first().waitFor();
    await button(page,'展开完整词卡').click();
    if(word==='wind'){
      const wanted=build==='after'?'uncertain':'matched';
      await page.waitForFunction(state=>[...document.querySelectorAll('.accent-play')].length===2&&[...document.querySelectorAll('.accent-play')].every(el=>el.dataset.pronunciationState===state),wanted);
      const text=await page.locator('.accent-pronunciation').innerText();
      const modes=await page.locator('.accent-play').evaluateAll(els=>els.map(el=>el.dataset.speechMode));
      if(build==='after'){
        assert.deepEqual(modes,['standalone','standalone']);
        assert.match(text,/原句读音待确认/);
      }
      report.title={wanted,text,modes};
    }else{
      const expected=build==='after'?'连续运行期':'经营时期';
      await page.locator('.core-meanings').getByText(expected,{exact:true}).waitFor();
      const core=await page.locator('.core-meanings').innerText();
      if(build==='after')assert.doesNotMatch(core,/经营时期/);
      report.translation={expected,core};
    }
    await page.screenshot({path:out+'/semantic-'+word+'.png'});
    await button(page,'关闭单词卡片').click();
  }
}

async function checkSpeechProfile(){
  const inputs=[
    {kind:'word',text:'beautiful'},
    {kind:'word',text:'schedule'},
    {kind:'sentence',text:'I realized that learning English could be interesting.'},
    {kind:'sentence',text:'For all our scientific advances, we still have a lot to learn.'},
    {kind:'sentence',text:'When the rain stopped, we walked through the quiet streets and talked about the stories we had read.'},
  ];
  const perf=base+'/tts-perf.html';
  await page.goto(perf);
  const cdp=await context.newCDPSession(page);
  const heaps=async()=>{await cdp.send('HeapProfiler.collectGarbage');return (await cdp.send('Runtime.getHeapUsage')).usedSize;};
  report.profile={samples:[],heapStart:await heaps(),longTasks:[],environment:await page.evaluate(()=>({isolated:crossOriginIsolated,logicalCores:navigator.hardwareConcurrency}))};
  async function speak(input,voice,tier){
    await page.getByLabel('测试文本',{exact:true}).fill(input.text);
    await page.getByLabel('测试声线',{exact:true}).selectOption(voice);
    const row=await play(page,button(page,'播放并计时'),{id:input.kind+'-'+tier,word:input.text,voice});
    await page.waitForFunction(()=>document.querySelector('[aria-label="计时记录"]')?.textContent.includes('"phase": "playing"'));
    const displayed=JSON.parse(await page.getByLabel('计时记录').textContent());
    assert.equal(displayed.diagnostic.engine,'kokoro');
    assert.equal(displayed.diagnostic.voice,voice);
    assert.equal(displayed.metrics.cacheTier,tier);
    assert.equal(row.newJobs.length,tier==='none'?1:0);
    const base=report.profile.samples.find(s=>s.tier==='none'&&s.word===input.text&&s.voice===voice);
    if(base)assert.equal(row.digest,base.digest);
    report.profile.samples.push({...row,kind:input.kind,tier,metrics:displayed.metrics,diagnostic:displayed.diagnostic});
    await button(page,'停止').click();
  }
  for(const input of inputs)for(const [,voice] of accents){
    await speak(input,voice,'none');
    await speak(input,voice,'memory');
  }
  await page.waitForFunction(()=>{
    const data=document.querySelector('[aria-label="计时记录"]')?.textContent;
    return data&&JSON.parse(data).stats?.disk?.entries===10;
  });
  report.profile.longTasks.push(...await page.evaluate(()=>window.__speechQA.longTasks));
  await page.reload();
  for(const input of [inputs[0],inputs.at(-1)])for(const [,voice] of accents)await speak(input,voice,'disk');
  report.profile.longTasks.push(...await page.evaluate(()=>window.__speechQA.longTasks));
  report.profile.heapEnd=await heaps();
  await page.screenshot({path:out+'/speech-profile.png'});
}

async function checkStartupProfile(){
  const inputs=[
    {id:'beautiful-us',text:'beautiful',voice:'af_heart'},
    {id:'beautiful-gb',text:'beautiful',voice:'bf_emma'},
    {id:'read-present',text:'read',voice:'af_heart',phonemes:'ɹˈiːd'},
    {id:'read-past',text:'read',voice:'af_heart',phonemes:'ɹˈɛd'},
    {id:'sentence-us',text:'I realized that learning English could be interesting.',voice:'af_heart'},
    {id:'sentence-gb',text:'I realized that learning English could be interesting.',voice:'bf_emma'},
    {id:'long-us',text:'We must preserve these historical documents for future generations.',voice:'af_heart'},
    {id:'long-gb',text:'We must preserve these historical documents for future generations.',voice:'bf_emma'},
  ];
  const cdp=await context.newCDPSession(page);
  const heap=async()=>{await cdp.send('HeapProfiler.collectGarbage');return (await cdp.send('Runtime.getHeapUsage')).usedSize;};
  const system=await browser.newBrowserCDPSession();
  const resources=async()=>{
    const {processInfo}=await system.send('SystemInfo.getProcessInfo');
    const ids=processInfo.map(p=>Number(p.id));
    assert.ok(ids.length&&ids.every(id=>Number.isSafeInteger(id)&&id>0));
    const rss=execFileSync('ps',['-o','rss=','-p',ids.join(',')],{encoding:'utf8'}).trim().split(/\s+/).map(Number);
    return {at:Date.now(),processes:ids.length,rssBytes:rss.reduce((n,v)=>n+v*1024,0),cpuSeconds:processInfo.reduce((n,p)=>n+p.cpuTime,0)};
  };
  report.startup={conditions:'Same cached model, fixed 1300ms post-navigation window, empty reading material, cacheMB=0 in this isolated context. Cold disables optional preload. Allowed-idle enables it. Time before clicking and heap are included.',samples:[]};
  for(const condition of ['cold','allowed-idle'])for(const input of inputs){
    await page.evaluate(preload=>localStorage.setItem('sentence-dock.speech.v1',JSON.stringify({consent:true,preload,cacheMB:0,usVoice:'af_heart',gbVoice:'bf_emma'})),condition==='allowed-idle');
    await page.goto(base+'/ocr-benchmark.html');
    await page.waitForFunction(()=>window.__subtitleBench?.speech());
    const heapStart=await heap();
    const resourcesStart=await resources();
    await page.waitForTimeout(1300);
    const preparation=await page.evaluate(()=>({at:performance.now(),requests:window.__speechQA.requests,replies:window.__speechQA.replies,starts:window.__speechQA.starts.length}));
    assert.equal(preparation.starts,0,'idle preparation must not play');
    assert.ok(preparation.requests.every(r=>r.action==='warm'),'empty material must not generate speech');
    const heapPrepared=await heap();
    const resourcesPrepared=await resources();
    await page.evaluate(input=>{
      window.__startupInput=input;
      const button=document.createElement('button');button.id='startup-play';button.textContent='播放并计时';button.style.cssText='position:fixed;right:12px;top:120px;z-index:1000';button.onclick=()=>{
        const {text,voice,phonemes}=window.__startupInput;
        void window.__subtitleBench.speak(text,voice,phonemes===undefined?{}:{phonemes});
      };document.body.prepend(button);
    },input);
    const record=await play(page,page.locator('#startup-play'),{id:input.id,word:input.text,voice:input.voice,clip:condition==='allowed-idle'});
    await page.waitForFunction(()=>window.__subtitleBench.speech()?.phase==='playing');
    const speech=await page.evaluate(()=>window.__subtitleBench.speech());
    assert.equal(speech.diagnostic.engine,'kokoro');assert.equal(speech.diagnostic.voice,input.voice);
    assert.equal(record.newJobs.length,1);assert.equal(record.newJobs[0].phonemes,input.phonemes);
    await page.evaluate(()=>window.__subtitleBench.stopSpeech());
    const replay=await play(page,page.locator('#startup-play'),{id:input.id+'-memory',word:input.text,voice:input.voice});
    assert.deepEqual(replay.newJobs,[]);assert.equal(replay.digest,record.digest);
    await page.evaluate(()=>window.__subtitleBench.stopSpeech());
    report.startup.samples.push({condition,input,preparation,heapStart,heapPrepared,resourcesStart,resourcesPrepared,resourcesAfter:await resources(),heapAfter:await heap(),record,replay,metrics:speech.metrics,diagnostic:speech.diagnostic,longTasks:await page.evaluate(()=>window.__speechQA.longTasks)});
  }
  await page.screenshot({path:out+'/startup-profile.png'});
}

async function checkRealWorld(){
 const fixtureBytes=await readFile('docs/v0337/scenarios.json');
 const fixture=JSON.parse(fixtureBytes);
 assert.equal(createHash('sha256').update(fixtureBytes).digest('hex'),(await readFile('docs/v0337/frozen.sha256','utf8')).split(/\s+/)[0]);
 const expected=JSON.parse(await readFile(process.env.SD_QA_REAL_CONTEXT));
 assert.equal(fixture.contextSamples.length,24);assert.equal(new Set(fixture.contextSamples.map(row=>row.id)).size,24);
 assert.deepEqual(fixture.contextSamples.map(({id,word,kind,evidence,sentence})=>({id,word,kind,evidence,sentence})),expected.rows.map(({id,word,kind,evidence,sentence})=>({id,word,kind,evidence,sentence})));
 report.real={article:[],contexts:[],audio:[],evaluationScope:'Functional UI/audio/data assertions only; not linguistic or human-listening certification.',semanticQualityGate:process.env.SD_QA_REMEDIATION?'not-certified: remediation semantic review is reported separately from these functional assertions':'not-passed: developer review documents 9 unsuitable contextual first meanings in the 24-case set',humanListening:'pending'};
 await page.goto(base+'/ocr-benchmark.html');
 await page.locator('#source-title').fill(fixture.article.title);
 await page.locator('#source-text').fill(fixture.article.text);
 await button(page,'开始阅读').click();
 const open=async(control,word)=>{
  await control.click();await page.locator('.reading-mini-card .mini-meaning').first().waitFor();
  const mini=await page.locator('.reading-mini-card .mini-meaning').first().innerText();
  await button(page,'展开完整词卡').click();
  await page.locator('.core-meanings li').first().waitFor();
  await page.waitForFunction(()=>document.querySelectorAll('.accent-play').length===2&&!document.querySelector('.accent-pair')?.textContent.includes('正在读取音标'));
  assert.equal(await page.locator('.full-word-card h2').innerText(),word);
  return {mini,surface:word,first:await page.locator('.core-meanings li').first().innerText(),accentText:await page.locator('.accent-play').allTextContents(),core:await page.locator('.core-meanings').innerText(),example:await page.locator('.primary-example blockquote').innerText(),ipa:await page.locator('.accent-play .ipa-reading').allTextContents(),reading:await page.locator('.accent-play').evaluateAll(nodes=>nodes.map(el=>({state:el.dataset.pronunciationState,mode:el.dataset.speechMode})))};
 };
 for(const word of fixture.article.targets){
  const control=button(page,'学习单词 '+word).first();
  const view=await open(control,word);report.real.article.push({word,...view});
  if(word==='bank'){
   report.real.audio.push(await play(page,page.getByRole('button',{name:/bank 的美音$/}),{id:'article-bank',word,voice:'af_heart',clip:true}));
   await page.evaluate(()=>window.__subtitleBench.stopSpeech());
   for(const width of [320,390,768,1100,1440]){
    await page.setViewportSize({width,height:980});
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    await page.waitForTimeout(100);
    const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);assert.equal(overflow,false);
    await page.screenshot({path:out+'/article-bank-'+width+'.png'});
   }
   await page.setViewportSize({width:1440,height:980});
   await page.locator('.more-learning > summary').click();await page.locator('.manual-notes > summary').click();
   await page.locator('#meaning').fill('手动学习笔记：本段的 bank 指河岸，保留这条个人记录。');
   await button(page,'收藏到词库').focus();await page.keyboard.press('Enter');await button(page,'保存修改').waitFor();
   await page.waitForFunction(()=>!document.querySelector('.word-card-footer button')?.disabled);
   assert.equal(await button(page,'保存修改').evaluate(el=>el===document.activeElement),true);
  }
  await button(page,'关闭单词卡片').click();
 }
 const articleSentence=fixture.article.text.split('\n\n').at(-1);
 await open(button(page,'学习单词 went'), 'went');
 await page.locator('.more-learning > summary').click();
 report.real.sentenceAudio=[];
 for(const [accent,voice] of [['us','af_heart'],['gb','bf_emma']]){
  await page.getByRole('combobox',{name:'句子口音',exact:true}).selectOption(accent);
  const control=page.locator('.more-learning .pronunciation .speech-actions button[aria-label]').first();
  const before=await page.evaluate(()=>({at:performance.now(),jobs:window.__speechQA.requests.length}));
  if(/^准备 /.test(await control.getAttribute('aria-label'))){await control.click();}
  await control.locator('xpath=.').evaluate(el=>el.scrollIntoView({block:'nearest'}));
  await page.waitForFunction(()=>document.querySelector('.more-learning .pronunciation .speech-actions button[aria-label]')?.getAttribute('data-audio-ready')==='true',null,{timeout:90000});
  const preparation=await page.evaluate(from=>({ms:performance.now()-from.at,jobs:window.__speechQA.requests.slice(from.jobs)}),before);
  if(preparation.jobs.length){assert.equal(preparation.jobs.length,1);assert.equal(preparation.jobs[0].text,articleSentence);assert.equal(preparation.jobs[0].voice,voice);assert.equal(preparation.jobs[0].phonemes,undefined);}
  const audio=await play(page,control,{id:'article-sentence',word:articleSentence,voice,clip:true});
  assert.deepEqual(audio.newJobs,[],'prepared complete sentence must not infer on play');
  await page.waitForFunction(()=>window.__subtitleBench.speech()?.phase==='idle'&&window.__subtitleBench.speech()?.activeText==='',null,{timeout:30000});
  const endedAt=await page.evaluate(()=>performance.now());
  const actualEnd=await page.evaluate(at=>window.__speechQA.ends.find(end=>end.scheduledAt===at),audio.timeline.scheduledAt);
  const durationMs=(audio.samples/audio.sampleRate-audio.playbackOffsetSeconds)*1000;
  const sentenceResult={accent,preparation,audio,endedAt,actualEnd,durationMs};
  report.real.sentenceAudio.push(sentenceResult);
  assert.ok(actualEnd&&actualEnd.at-audio.timeline.scheduledAt>=durationMs-150,'full sentence must reach natural end before accent switch');
  sentenceResult.naturalEndObserved=true;
 }
 await page.getByRole('combobox',{name:'句子口音',exact:true}).selectOption('us');
 await button(page,'关闭单词卡片').click();
 await page.screenshot({path:out+'/article.png'});
 await page.reload();await button(page,'我的词库').click();
 await page.getByText('手动学习笔记：本段的 bank 指河岸，保留这条个人记录。',{exact:true}).waitFor();
 report.real.articlePersisted=true;
 await button(page,'阅读空间').click();await button(page,'新建材料').click();
 await page.locator('#source-title').fill('独立语境场景 V0.3.37');
 await page.locator('#source-text').fill(fixture.contextSamples.map(row=>row.sentence).join(' '));await button(page,'开始阅读').click();
 for(const [index,sample] of fixture.contextSamples.entries()){
  const row=page.locator('.sentence-row').filter({hasText:sample.sentence});
  await row.waitFor({timeout:20000});
  assert.equal(await row.count(),1,sample.id+' sentence row');
  const token=row.getByRole('button',{name:new RegExp('^学习单词 '+sample.word+'$','i')}).first();
  const surface=await token.innerText();
  const view=await open(token,surface);
  const reference=expected.rows.find(r=>r.id===sample.id);
  assert.ok(reference);
  if(reference.display){assert.ok(view.first.includes(reference.display),sample.id+' shared first concept');
   if(sample.word==='bank')assert.ok(view.mini.includes('手动学习笔记：本段的 bank 指河岸，保留这条个人记录。'));
   else assert.ok(view.mini.includes(reference.display),sample.id+' automatic mini concept');
  }
  assert.equal(view.example,sample.sentence,sample.id+' original source sentence');
  for(const [i,accent] of ['us','gb'].entries()){
   assert.equal(view.reading[i].state,reference.reading?.status??'unconfirmed',sample.id+' pronunciation state');
   assert.equal(view.reading[i].mode,reference.phonemes[accent]?'contextual':'standalone',sample.id+' actual phoneme mode');
  }
  if(reference.reading?.status==='matched')assert.deepEqual(view.ipa,['us','gb'].map(accent=>reference.reading[accent]?.ipa).filter(Boolean),sample.id+' selected IPA');
  report.real.contexts.push({...sample,...view,baselineEvidenceClass:reference.outcome,manualPriority:sample.word==='bank'});
  if(process.env.SD_QA_REMEDIATION&&['03','05','10','13'].includes(sample.id))await page.screenshot({path:out+'/'+phase+'-'+sample.id+'-'+sample.word+'.png'});
  if(index<4){
   for(const [accent,voice] of accents){
    const control=page.getByRole('button',{name:new RegExp(sample.word+' 的'+accent+'$')});
    const record=await play(page,control,{id:'new-'+sample.id,word:sample.word,voice,clip:true});
    const phonemes=reference.phonemes[voice.startsWith('a')?'us':'gb'];
    if(record.newJobs.length){
     assert.equal(record.newJobs.length,1);assert.equal(record.newJobs[0].text,sample.word);assert.equal(record.newJobs[0].voice,voice);assert.equal(record.newJobs[0].phonemes,phonemes??undefined);
    }else{
     const prior=report.real.audio.find(row=>row.word===sample.word&&row.voice===voice&&(row.newJobs[0]?.phonemes??null)===(phonemes??null));
     assert.ok(prior,sample.id+' prior matching audio identity');assert.equal(record.digest,prior.digest,sample.id+' cached audio identity');
    }
    report.real.audio.push(record);
   }
  }
  await button(page,'关闭单词卡片').click();
 }
 const sentence=fixture.contextSamples[1].sentence;
 await page.evaluate(sentence=>window.__subtitleBench.draw(sentence),sentence);
 await button(page,'字幕学习').click();await button(page,'开始共享画面').click();
 await page.waitForFunction(s=>document.querySelector('.capture-caption')?.textContent===s,sentence,{timeout:25000});
 await page.screenshot({path:out+'/new-ocr.png'});
 const created=context.waitForEvent('page');await button(page,'开启独立悬浮窗').click();const pip=await created;
 await pip.setViewportSize({width:420,height:500});
 report.real.pipLayout={width:420,height:500,scope:'Explicit headless test viewport; native macOS window size/always-on-top not verified.'};
 await button(pip,'展开独立悬浮窗').click();await button(pip,'学习字幕单词 read').click();
 await pip.locator('.mini-audio > summary').click();
 await pip.waitForFunction(()=>document.querySelectorAll('.accent-play[data-speech-mode=contextual] .ipa-reading').length===2);
 const audio=await play(page,us(pip),{id:'new-pip-read',word:'read',voice:'af_heart',child:true});
 const equivalent=report.real.audio.find(r=>r.id==='new-02'&&r.voice==='af_heart');assert.equal(audio.digest,equivalent.digest);assert.deepEqual(audio.newJobs,[]);
 report.real.audio.push(audio);
 await button(pip,'收藏单词').click();await button(pip,'已收藏').waitFor();
 await pip.screenshot({path:out+'/new-pip.png'});
 await button(pip,'关闭悬浮窗词卡').click();
 await button(pip,'学习字幕单词 report').click();await pip.locator('.mini-audio > summary').click();
 const reportAudio=pip.getByRole('button',{name:/report 的美音$/});
 const speechFrom=await page.evaluate(()=>({at:performance.now(),jobs:window.__speechQA.requests.length}));
 await reportAudio.click();
 await page.evaluate(()=>{
  let n=0;window.__concurrentTimer=setInterval(()=>window.__subtitleBench.draw(++n%2?'The report is waiting on the desk.':'Please keep the report beside the window.'),250);
 });
 await pip.waitForFunction(()=>document.querySelector('.accent-play[aria-label*="report 的美音"]')?.getAttribute('data-audio-ready')==='true',{},{timeout:25000});
 await page.evaluate(()=>clearInterval(window.__concurrentTimer));
 const work=await page.evaluate(from=>({requests:window.__speechQA.requests.slice(from.jobs),replies:window.__speechQA.replies.filter(r=>r.at>=from.at),ocr:window.__subtitleBench.data.jobs.filter(j=>j.at+j.ms>=from.at&&['locate','recognize'].includes(j.action))}),speechFrom);
 assert.equal(work.requests.length,1);assert.equal(work.requests[0].text,'report');
 const inference=work.replies.find(r=>r.id===work.requests[0].id)?.workerTimings;
 assert.ok(inference);const start=inference.inferenceStartedAt- await page.evaluate(()=>performance.timeOrigin),end=inference.inferenceFinishedAt-await page.evaluate(()=>performance.timeOrigin);
 const overlapping=work.ocr.filter(j=>j.at<=end&&j.at+j.ms>=start);
 assert.ok(overlapping.length,'actual OCR jobs must overlap new speech inference');
 report.real.concurrent={...work,overlapping,inferenceMs:inference.inferenceMs};
 report.real.audio.push(await play(page,reportAudio,{id:'new-pip-report',word:'report',voice:'af_heart',child:true}));
 await page.evaluate(sentence=>window.__subtitleBench.draw(sentence),sentence);
 await page.waitForFunction(s=>document.querySelector('.capture-caption')?.textContent===s,sentence,{timeout:15000});
 await button(pip,'关闭悬浮窗词卡').click();
 const closed=pip.waitForEvent('close');await button(pip,'关闭独立悬浮窗').click();await closed;
 await button(page,'停止共享').click();await page.reload();await button(page,'我的词库').click();
 await button(page,'read').waitFor();report.real.pipPersisted=true;
 await button(page,'每日复习').click();
 await button(page,'查看我的释义').click();await page.getByText('手动学习笔记：本段的 bank 指河岸，保留这条个人记录。',{exact:true}).waitFor();
 await page.getByRole('button',{name:/基本记住/}).click();
 await button(page,'查看我的释义').click();await page.getByRole('button',{name:/基本记住/}).click();
 await page.getByText('暂无到期复习',{exact:true}).waitFor();report.real.reviewed=2;
 await button(page,'数据与设置').click();const downloading=page.waitForEvent('download');await button(page,'导出学习数据').click();
 const backup=JSON.parse(await readFile(await (await downloading).path(),'utf8'));
 assert.equal(backup.words.length,2);assert.equal(backup.words.find(w=>w.original==='bank').meaningOrigin,'manual');assert.equal(backup.words.find(w=>w.original==='bank').meaning,'手动学习笔记：本段的 bank 指河岸，保留这条个人记录。');
 assert.equal(backup.words.find(w=>w.original==='read').sentence,sentence);
 assert.ok(backup.words.every(word=>word.reviews===1));
 const bank=backup.words.find(word=>word.original==='bank');assert.equal(bank.sentence,report.real.article.find(row=>row.word==='bank').example);assert.equal(bank.sourceTitle,fixture.article.title);
 const upload=page.locator('input[type=file][accept=".json,application/json"]');
 await upload.setInputFiles({name:'scenario-backup.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(backup))});
 await button(page,'确认合并导入').click();await page.getByRole('heading',{name:'备份已校验，等待你确认'}).waitFor({state:'hidden'});
 const downloadedAgain=page.waitForEvent('download');await button(page,'导出学习数据').click();
 const merged=JSON.parse(await readFile(await (await downloadedAgain).path(),'utf8'));
 const preserved=data=>data.words.map(({id,meaning,meaningOrigin,sentence,sourceTitle,reviews})=>({id,meaning,meaningOrigin,sentence,sourceTitle,reviews})).sort((a,b)=>a.id.localeCompare(b.id));
 assert.deepEqual(preserved(merged),preserved(backup));assert.equal(merged.documents.length,backup.documents.length);
 report.real.backup={documents:backup.documents.length,words:backup.words.length,idempotentMerge:true,postMergeFieldsVerified:true,missingDataRestoreTested:false,reviewCounts:backup.words.map(w=>w.reviews)};
}

try {
  await mkdir(out+'/audio',{recursive:true});
  await seedModel();
  if(process.env.SD_QA_V0346){
    const {checkFinalExperience}=await import('./lib/v0346-experience.mjs');
    await checkFinalExperience({page,context,base,report,out,button,play,phase});
  }else if(process.env.SD_QA_V0342){
    const {checkIndependentExperience}=await import('./lib/v0342-experience.mjs');
    await checkIndependentExperience({page,context,base,report,out,button,play,phase});
  }else if(process.env.SD_QA_V0339){
    const {checkExperience}=await import('./lib/v0339-experience.mjs');
    await checkExperience({page,context,base,report,out,button,play,phase});
  }else if(process.env.SD_QA_REAL_CONTEXT){
    await checkRealWorld();
  }else if(process.env.SD_QA_STARTUP_PROFILE){
    await checkStartupProfile();
  }else if(profile&&process.env.SD_QA_PROFILE_ONLY){
    await checkSpeechProfile();
  }else if(process.env.SD_QA_SEMANTIC_NEW){
    await checkSemanticQuality();
  }else if(process.env.SD_QA_CONTEXT_NEW){
    await checkNewContext();
  }else if(process.env.SD_QA_PENDING_CHECK){
    await checkPendingPronunciation();
  }else if(process.env.SD_QA_CAPTURE_ONLY){
    report.browserChecks={};
    await app();
    await openCard(past());
    for(const [accent,voice] of accents){
      const record=await play(page,page.getByRole('button',{name:new RegExp('read 的'+accent+'$')}),{id:'read-perfect',word:'read',voice});
      report.samples.push(record);
    }
    report.replay=report.samples[0];
    await checkSubtitle(out);
  }else if(process.env.SD_QA_CITATION){
    await checkCitationForms(process.env.SD_QA_CITATION.split(','));
  }else{
  await app();
  for(const sample of cases){
    await openCard(sample);
    for(const [accent,voice] of accents){
      const control=page.getByRole('button',{name:new RegExp(sample.word+' 的'+accent+'$')});
      const record=await play(page,control,{id:sample.id,word:sample.word,voice,clip:keepClips.has(sample.word)});
      const displayed=await control.locator('.ipa-reading').allTextContents();
      report.samples.push({...record,displayed,pronunciationState:await control.getAttribute('data-pronunciation-state')});
    }
    await button(page,'关闭单词卡片').click();
  }
  await openCard(cases.find(c=>c.id==='read-perfect'));
  const readUS=page.getByRole('button',{name:/read 的美音$/});
  report.replay=await play(page,readUS,{id:'memory-read-perfect',word:'read',voice:'af_heart'});
  if(process.env.SD_QA_OUT){
    report.memoryReplays=[];
    for(let i=0;i<6;i++)for(const [accent,voice] of accents){
      const control=page.getByRole('button',{name:new RegExp('read 的'+accent+'$')});
      const replay=await play(page,control,{id:'memory-read-perfect-'+i,word:'read',voice});
      assert.deepEqual(replay.newJobs,[]);
      assert.equal(replay.digest,report.samples.find(s=>s.id==='read-perfect'&&s.voice===voice).digest);
      report.memoryReplays.push(replay);
    }
  }
  await button(page,'关闭单词卡片').click();
  await page.reload();
  await openCard(cases.find(c=>c.id==='read-perfect'));
  report.reload=await play(page,readUS,{id:'disk-read-perfect',word:'read',voice:'af_heart'});
  assert.equal(report.reload.digest,report.replay.digest);
  assert.deepEqual(report.replay.newJobs,[]);
  assert.deepEqual(report.reload.newJobs,[]);
  if(phase==='after'){
    await button(page,'关闭单词卡片').click();
    await openCard(cases.find(c=>c.id==='read-modal'));
    report.reloadPresent=await play(page,readUS,{id:'disk-read-modal',word:'read',voice:'af_heart'});
    assert.notEqual(report.reloadPresent.digest,report.reload.digest);
    assert.deepEqual(report.reloadPresent.newJobs,[]);
    await page.goto(base+'/tts-perf.html');
    for(const word of ['reed','red','led','wined','read'])for(const [,voice] of accents){
      await page.getByLabel('测试文本',{exact:true}).fill(word);
      await page.getByLabel('测试声线',{exact:true}).selectOption(voice);
      report.anchors.push(await play(page,button(page,'播放并计时'),{id:'reference-'+word,word,voice}));
      await button(page,'停止').click();
    }
    await verifyAudioBindings();
    await checkBrowser();
  }
  }
  assert.deepEqual(report.errors,[]);
  assert.deepEqual(report.external,[]);
  if(threadOverride){report.overrideResponses=overrideResponses;assert.ok(overrideResponses>0);}
  if(stability){assert.deepEqual(report.consoleErrors,[]);assert.deepEqual(report.resourceErrors,[]);if(Number(expectedThreads)>1)assert.deepEqual(report.threadFallbackWarnings,[]);}
  report.pass=true;
} catch(error) {
  report.failure=error.stack;
  process.exitCode=1;
} finally {
  await browser.close();
  await writeFile(out+'/'+phase+'-audio.json',JSON.stringify(report,null,2)+'\n');
}
console.log({phase,samples:report.samples.length,pass:report.pass,failure:report.failure});
