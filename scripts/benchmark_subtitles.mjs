// Explicitly isolated, local-only benchmark. No desktop/microphone/system audio capture.
const tag=process.env.SENTENCEDOCK_REPORT_TAG??'V039';if(!['V039','V0391','V0392'].includes(tag))throw Error('Unsupported report tag');const slug=tag.toLowerCase();
import {writeFile,mkdir,access} from 'node:fs/promises';import {execFileSync} from 'node:child_process';
const {chromium}=await import(process.env.SENTENCEDOCK_PLAYWRIGHT||'playwright');
const stage=process.argv[2];if(!['before','after'].includes(stage))throw Error('before|after required');
const output=`docs/${tag}-browser-${stage}.json`;if(stage==='before'){try{await access(output);throw Error('Baseline already exists');}catch(e){if(e.code!=='ENOENT')throw e;}}
const base='http://127.0.0.1:4181';await mkdir(`docs/screenshots/${slug}`,{recursive:true});
const server=await chromium.launchServer({channel:'chrome',headless:true}),browser=await chromium.connect(server.wsEndpoint()),context=await browser.newContext({viewport:{width:1440,height:1000}}),errors=[],runtimeDiagnostics=[],blocked=[],requests=[],resources=[];
await context.route('**/*',r=>{const u=new URL(r.request().url());requests.push(u.href);if(u.origin===base)return r.continue();blocked.push(u.origin);return r.abort();});
const p=await context.newPage();p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error'){if(/^Estimating resolution as \d+$/.test(m.text()))runtimeDiagnostics.push(m.text());else errors.push(m.text());}});
const snapshot=()=>{try{const rows=execFileSync('ps',['-axo','pid=,ppid=,%cpu=,rss='],{encoding:'utf8'}).trim().split('\n').map(l=>l.trim().split(/\s+/).map(Number)),ids=new Set([server.process().pid]);for(let i=0;i<8;i++)for(const [pid,parent]of rows)if(ids.has(parent))ids.add(pid);const own=rows.filter(([pid])=>ids.has(pid));resources.push({at:Date.now(),rssMiB:own.reduce((n,r)=>n+r[3]/1024,0),cpuPercent:own.reduce((n,r)=>n+r[2],0)});}catch{}};
const timer=setInterval(snapshot,1000);let data,rows,tracks,initAt;
try{
 await p.goto(base+'/ocr-benchmark.html');await p.getByRole('button',{name:'字幕学习',exact:true}).click();initAt=Date.now();await p.getByRole('button',{name:'开始共享画面',exact:true}).click();await p.getByRole('button',{name:'冻结当前字幕',exact:true}).waitFor({timeout:60000});
 await p.getByRole('button',{name:'阅读空间',exact:true}).click();await p.getByRole('tab',{name:'字幕摘录',exact:true}).click();await p.waitForTimeout(4500);
 const sequence=[['Children are running beside the river.',4500],['g beside the river.',4500],['Small discoveries make learning enjoyable.',7000],['I never thought we would',4500],['meet again.I really wanted to tell you',4500],['the truth.',4500],['---',2200],['We meet again.',2200],['A second scene begins.',2200],['We meet again.',2200]];
 for(const [text,duration]of sequence){await p.evaluate(text=>window.__subtitleBench.draw(text),text);await p.waitForTimeout(duration);}
 await p.getByRole('button',{name:'字幕学习',exact:true}).click();await p.getByRole('button',{name:'停止共享',exact:true}).click();await p.waitForTimeout(150);tracks=await p.evaluate(()=>window.__subtitleBench.tracks());await p.getByRole('button',{name:'阅读空间',exact:true}).click();
 rows=await p.locator('.history-main-text').allTextContents();
 for(const width of [1440,390,320]){await p.setViewportSize({width,height:1000});await p.screenshot({path:`docs/screenshots/${slug}/${stage}-${width}.png`,fullPage:true});if(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth))errors.push('overflow '+width);}
 data=await p.evaluate(()=>({...window.__subtitleBench.data,captureProfiles:window.__subtitleBench.profiles?.(),textProfiles:window.__subtitleBench.textProfiles?.()}));
 const image=await p.evaluate(()=>window.__subtitleBench.frame());await writeFile(`docs/screenshots/${slug}/${stage}-source.png`,Buffer.from(image.split(',')[1],'base64'));
}finally{clearInterval(timer);await writeFile(output,JSON.stringify({stage,revision:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),browser:await browser.version(),initClickWallMs:initAt,data,rows,tracks,resources,errors,runtimeDiagnostics,blocked,requests,method:'Owned Canvas captureStream(5) through real browserCapture, CaptureSession, Tesseract, App, history and React. No getDisplayMedia system permission or private video. UI time is first mutation+rAF, not physical display.'},null,2)+'\n');await browser.close();await server.close();}
console.log(stage,rows,errors);
