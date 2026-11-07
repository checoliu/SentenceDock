import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
const [root]=process.argv.slice(2);
const ports=JSON.parse(await readFile(root+'/ports.json'));
const {chromium}=await import(process.env.SENTENCEDOCK_PLAYWRIGHT||'playwright');
const report={conditions:'Each row uses a fresh isolated Chrome process. Seed only existing local model files; no speech synthesis. RSS covers only process IDs from that test browser CDP session. JS heap excludes worker WASM.',rows:[]};
for(const phase of ['before','after'])for(const preload of [false,true]){
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  const origin='http://127.0.0.1:'+ports[phase],context=await browser.newContext();
  await context.route('**/*',r=>{assert.equal(new URL(r.request().url()).origin,origin);return r.continue();});
  await context.addInitScript(()=>{
   window.__residency={jobs:[],replies:[],starts:0};
   const Native=Worker;
   window.Worker=class extends Native{constructor(url,...options){super(url,...options);if(!String(url).includes('kokoro.worker'))return;const post=this.postMessage.bind(this);this.postMessage=(m,...rest)=>{window.__residency.jobs.push({...m,at:performance.now()});return post(m,...rest);};this.addEventListener('message',e=>window.__residency.replies.push({id:e.data.id,loadMs:e.data.loadMs,error:e.data.error,at:performance.now()}));}};
   const start=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...args){window.__residency.starts++;return start.apply(this,args);};
  });
  const page=await context.newPage();await page.goto(origin+'/__test-model/config.json');
  await page.evaluate(async preload=>{
   const cache=await caches.open('sentence-dock-kokoro-q8-v1');
   for(const [file,size] of Object.entries({'config.json':44,'tokenizer.json':3497,'tokenizer_config.json':113,'onnx/model_quantized.onnx':92361116})){
    const response=await fetch('/__test-model/'+file),buffer=await response.arrayBuffer();if(!response.ok||buffer.byteLength!==size)throw Error('Invalid local model fixture');
    await cache.put('/speech/models/kokoro/'+file,new Response(buffer,{headers:{'x-sentence-dock-verified':String(size)}}));
   }
   localStorage.setItem('sentence-dock.speech.v1',JSON.stringify({consent:true,preload,cacheMB:0,usVoice:'af_heart',gbVoice:'bf_emma'}));
  },preload);
  const cdp=await context.newCDPSession(page),system=await browser.newBrowserCDPSession();
  async function resource(){
   await cdp.send('HeapProfiler.collectGarbage');
   const {processInfo}=await system.send('SystemInfo.getProcessInfo'),ids=processInfo.map(p=>Number(p.id));
   assert.ok(ids.length&&ids.every(id=>Number.isSafeInteger(id)&&id>0));
   const rss=execFileSync('ps',['-o','rss=','-p',ids.join(',')],{encoding:'utf8'}).trim().split(/\s+/).map(Number);
   return {at:Date.now(),jsHeapBytes:(await cdp.send('Runtime.getHeapUsage')).usedSize,rssBytes:rss.reduce((s,n)=>s+n*1024,0),cpuSeconds:processInfo.reduce((s,p)=>s+p.cpuTime,0)};
  }
  const before=await resource();await page.goto(origin+'/ocr-benchmark.html');await page.waitForFunction(()=>window.__subtitleBench?.speech());await page.waitForTimeout(1600);
  const after=await resource(),diagnostic=await page.evaluate(()=>window.__residency);
  assert.equal(diagnostic.starts,0);assert.ok(diagnostic.jobs.every(j=>j.action==='warm'));
  assert.equal(diagnostic.jobs.length,phase==='after'&&preload?1:0);
  assert.ok(diagnostic.replies.every(r=>!r.error));
  report.rows.push({phase,preload,before,after,diagnostic});
 }finally{await browser.close();}
}
report.pass=true;await writeFile(root+'/residency.json',JSON.stringify(report,null,2)+'\n');console.log({pass:true,rows:report.rows.length});
