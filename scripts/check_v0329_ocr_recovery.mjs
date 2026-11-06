import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';

const [root,phase]=process.argv.slice(2);
assert.ok(root&&['before','after'].includes(phase));
const ports=JSON.parse(await readFile(root+'/ports.json'));
const origin='http://127.0.0.1:'+ports[phase];
const {chromium}=await import(process.env.SENTENCEDOCK_PLAYWRIGHT||'playwright');
const browser=await chromium.launch({channel:'chrome',headless:true});
const context=await browser.newContext({viewport:{width:1440,height:980},reducedMotion:'reduce'});
const button=(p,name)=>p.getByRole('button',{name,exact:true});
const normalize=text=>text.replace(/\s+/g,' ').trim();
const report={phase,browser:browser.version(),errors:[],external:[]};
const short=['She went to the hospital.'];
const long=['Children are running beside the river.'];
const suite=[
  {id:'short',lines:['We can learn together.']},
  {id:'long',lines:['Careful readers notice small details in every sentence.']},
  {id:'two-lines',lines:['The children read their letters,','then walked across the park.']},
  {id:'three-lines',lines:['The train arrived early.','We found two empty seats.','The journey was quiet.']},
  {id:'near-edges',lines:['They carried the small wooden boxes across the narrow bridge.'],fontSize:42},
  {id:'long-word',lines:['Good communication helps every team.']},
  {id:'punctuation',lines:['Wait, please! Is this the right train?']},
  {id:'continuous-long',lines:['The young students finished their work before the bell rang.']},
];
const dir=root+'/'+phase;
try{
  await mkdir(dir,{recursive:true});
  await context.route('**/*',r=>{
    if(new URL(r.request().url()).origin===origin)return r.continue();
    report.external.push(r.request().url());return r.abort();
  });
  context.on('page',page=>{
    page.on('pageerror',error=>report.errors.push(error.message));
    page.on('console',m=>{if(m.type()==='error'&&!/^Estimating resolution as \d+$/.test(m.text()))report.errors.push(m.text());});
  });
  context.on('response',r=>{if(r.status()>=400)report.errors.push(r.status()+' '+r.url());});
  await context.addInitScript(origin=>{
    if(location.origin!==origin)return;
    const qa=window.__recoveryQA={jobs:[],held:null,hold:false,draw:null,workers:0};
    const snapshots=new WeakMap(),bitmap=window.createImageBitmap;
    const draw=CanvasRenderingContext2D.prototype.drawImage;
    const probe=document.createElement('canvas');probe.width=probe.height=1;
    const pixel=probe.getContext('2d',{willReadFrequently:true});
    function sourceMarker(source){
      draw.call(pixel,source,10,10,1,1,0,0,1,1);
      return Math.round((pixel.getImageData(0,0,1,1).data[0]-25)/16);
    }
    window.createImageBitmap=async (source,...args)=>{
      const time=source instanceof HTMLVideoElement?source.currentTime:null;
      const image=await bitmap(source,...args);
      if(time!==null)snapshots.set(image,{time,marker:sourceMarker(image)});
      return image;
    };
    CanvasRenderingContext2D.prototype.drawImage=function(source,...args){
      if(args.length===8){
        const video=source instanceof HTMLVideoElement, snapshot=video?{time:source.currentTime,marker:sourceMarker(source)}:snapshots.get(source);
        if(snapshot)qa.draw={x:args[0],y:args[1],width:args[2],height:args[3],videoWidth:video?source.videoWidth:source.width,videoHeight:video?source.videoHeight:source.height,...snapshot};
      }
      return draw.call(this,source,...args);
    };
    const Native=window.Worker;
    window.Worker=class extends Native{
      constructor(url,...args){
        super(url,...args);
        if(!String(url).includes('ocr-host'))return;
        const host=++qa.workers,posted=new Map(),post=this.postMessage.bind(this);
        this.postMessage=(message,...transfer)=>{
          const job={id:message.id,action:message.action,host,requestAt:performance.now(),
            ...(message.image?{crop:qa.draw,width:message.width,height:message.height,bytes:message.image.byteLength}: {})};
          qa.jobs.push(job);posted.set(message.id,job);
          return post(message,...transfer);
        };
        this.addEventListener('message',event=>{
          const {id,progress,text,lines,confidence,timing}=event.data;
          const job=posted.get(id);
          if(!job||progress)return;
          Object.assign(job,{replyAt:performance.now(),text,lines,confidence,timing});
          if(qa.hold&&host===2&&job.action==='locate'){
            qa.hold=false;qa.held=job;
            event.stopImmediatePropagation();
            qa.release=()=>this.onmessage?.(event);
          }
        },true);
      }
    };
  },origin);
  const page=await context.newPage();
  await page.goto(origin+'/cross-tab-test.html');
  const opened=context.waitForEvent('page');
  await page.locator('#test-source').click();
  const source=await opened;
  await source.locator('#pause').click();
  let stamp=0;
  async function setFrame(lines,fontSize=44){
    const marker=++stamp;
    const ink=await source.evaluate(({lines,fontSize,marker})=>{
      const canvas=document.querySelector('#scene'),c=canvas.getContext('2d');
      c.fillStyle='#142c27';c.fillRect(0,0,1280,720);
      c.fillStyle='#0b1210';c.fillRect(0,470,1280,230);
      c.fillStyle='rgb('+(25+marker*16)+',0,0)';c.fillRect(0,0,30,30);
      c.fillStyle='#fff';c.font='bold '+fontSize+'px Arial';c.textAlign='center';
      return lines.map((line,i)=>{
        const baseline=610-50*(lines.length-1-i);
        const m=c.measureText(line);c.fillText(line,640,baseline);
        return {left:640-m.actualBoundingBoxLeft,right:640+m.actualBoundingBoxRight,top:baseline-m.actualBoundingBoxAscent,bottom:baseline+m.actualBoundingBoxDescent};
      });
    },{lines,fontSize,marker});
    return {marker,ink,expected:lines.join(' ')};
  }
  const initial=await setFrame(short);
  await page.bringToFront();
  await button(page,'字幕学习').click();
  await button(page,'开始共享画面').click();
  await button(page,'冻结当前字幕').waitFor({timeout:35000});
  const caption=page.locator('.capture-caption');
  await page.waitForFunction(expected=>document.querySelector('.capture-caption')?.textContent===expected,initial.expected);
  await page.waitForFunction(()=>window.__recoveryQA.jobs.filter(j=>j.action==='locate'&&j.text?.includes('hospital')).length>=2);
  const crash=await page.evaluate(()=>{
    window.__recoveryQA.hold=true;
    window.__crossTab.crash();
    return performance.now();
  });
  await page.waitForFunction(()=>window.__recoveryQA.held,null,{timeout:35000});
  const target=await setFrame(long);
  async function waitFrame(marker){
    await page.waitForFunction(marker=>{
      const video=document.querySelector('video');
      if(!video?.videoWidth)return false;
      const c=document.createElement('canvas');c.width=c.height=1;
      const ctx=c.getContext('2d',{willReadFrequently:true});
      ctx.drawImage(video,10,10,1,1,0,0,1,1);
      return Math.abs(ctx.getImageData(0,0,1,1).data[0]-(25+marker*16))<10;
    },marker,{timeout:10000});
  }
  await waitFrame(target.marker);
  await page.evaluate(()=>window.__recoveryQA.release());
  const first=await page.waitForFunction(()=>window.__recoveryQA.jobs.find(j=>j.host===2&&j.action==='recognize'&&j.replyAt!==undefined),null,{timeout:15000}).then(h=>h.jsonValue());
  const covers=(job,ink)=>!!job.crop&&ink.every(box=>job.crop.x<=box.left&&job.crop.x+job.crop.width>=box.right&&job.crop.y<=box.top&&job.crop.y+job.crop.height>=box.bottom);
  report.recovery={crash,first,firstCropCoversTargetInk:covers(first,target.ink),target,
    held:await page.evaluate(()=>window.__recoveryQA.held),captionAfterFirst:await caption.textContent()};
  await page.waitForFunction(expected=>document.querySelector('.capture-caption')?.textContent===expected,target.expected,{timeout:15000});
  const visible=await page.evaluate(expected=>({at:performance.now(),jobs:window.__recoveryQA.jobs.filter(j=>j.host===2),caption:document.querySelector('.capture-caption')?.textContent,expected}),target.expected);
  const correct=visible.jobs.find(j=>normalize(j.text??'')===target.expected&&j.action==='recognize');
  assert.ok(correct,'expected complete subtitle from OCR Worker');
  report.recovery={...report.recovery,firstComplete:correct,completeCropCovered:covers(correct,target.ink),recoveredMs:visible.at-crash,caption:visible.caption};
  if(process.env.SD_QA_OCR_SUITE){
    const opened=context.waitForEvent('page');
    await button(page,'开启独立悬浮窗').click();
    const pip=await opened;
    await button(pip,'展开独立悬浮窗').click();
    await button(pip,'学习字幕单词 running').waitFor({timeout:15000});
    await button(pip,'学习字幕单词 running').click();
    await pip.locator('.mini-meaning').first().waitFor();
    await pip.screenshot({path:dir+'/recovery-pip.png'});
    await button(pip,'关闭悬浮窗词卡').click();
    await button(pip,'关闭独立悬浮窗').click();
    report.suite=[];
    for(const fixture of suite){
      const from=await page.evaluate(()=>({at:performance.now(),count:window.__recoveryQA.jobs.length}));
      const target=await setFrame(fixture.lines,fixture.fontSize);
      await waitFrame(target.marker);
      const handle=await page.waitForFunction(({count,marker})=>window.__recoveryQA.jobs.slice(count).find(j=>j.action==='recognize'&&j.crop?.marker===marker&&j.replyAt!==undefined),{count:from.count,marker:target.marker},{timeout:12000});
      const first=await handle.jsonValue();
      let complete=false;
      try{
        await page.waitForFunction(expected=>document.querySelector('.capture-caption')?.textContent===expected,target.expected,{timeout:7500,polling:100});
        complete=true;
      }catch(error){if(error.name!=='TimeoutError')throw error;}
      const actual=await page.evaluate(()=>({text:document.querySelector('.capture-caption')?.textContent,at:performance.now()}));
      report.suite.push({...fixture,...target,first,firstCropCovered:covers(first,target.ink),complete,actual,latencyMs:actual.at-from.at});
    }
    await page.screenshot({path:dir+'/recovery-capture.png'});
  }
  await button(page,'停止共享').click();
  await page.waitForFunction(()=>window.__crossTab.tracks().every(ts=>ts.every(s=>s==='ended')));
  report.tracks=await page.evaluate(()=>window.__crossTab.tracks());
  if(process.env.SD_QA_OCR_SUITE){
    await button(page,'阅读空间').click();
    await page.getByRole('tab',{name:'字幕摘录',exact:true}).click();
    report.history={
      short:await button(page,initial.expected).count(),
      recovered:await button(page,target.expected).count(),
      clipped:await button(page,'Iren are running beside the 1').count(),
    };
  }
  assert.deepEqual(report.errors,[]);
  assert.deepEqual(report.external,[]);
  const newReads=visible.jobs.filter(j=>j.action==='recognize'&&normalize(j.text??'')!==initial.expected);
  assert.equal(normalize(newReads[0]?.text??''),target.expected,'first distinct recognition after recovery must not be clipped');
  if(phase==='after'){
    assert.equal(first.crop.time,report.recovery.held.crop.time,'localization and its recognition read the same frame');
    assert.equal(report.recovery.completeCropCovered,true);
    if(report.suite)assert.deepEqual(report.suite.filter(row=>!row.complete).map(row=>row.id),[]);
    if(report.history)assert.deepEqual(report.history,{short:1,recovered:1,clipped:0});
  }
  report.pass=true;
}catch(error){
  report.failure=error.stack;
  process.exitCode=1;
}finally{
  await browser.close();
  await writeFile(dir+'/ocr-recovery.json',JSON.stringify(report,null,2)+'\n');
}
console.log(JSON.stringify({phase,pass:report.pass,first:report.recovery?.first?.text,covered:report.recovery?.firstCropCoversTargetInk,recoveredMs:report.recovery?.recoveredMs,failure:report.failure}));
