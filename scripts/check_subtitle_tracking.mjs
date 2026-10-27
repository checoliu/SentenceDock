import {writeFile} from 'node:fs/promises';import assert from 'node:assert/strict';
const {chromium}=await import(process.env.SENTENCEDOCK_PLAYWRIGHT||'playwright'),base='http://127.0.0.1:4181',b=await chromium.launch({channel:'chrome',headless:true}),c=await b.newContext({viewport:{width:1440,height:1000}}),result={errors:[],blocked:[],samples:[]};
await c.route('**/*',r=>{if(new URL(r.request().url()).origin===base)return r.continue();result.blocked.push(r.request().url());return r.abort();});const p=await c.newPage();p.on('pageerror',e=>result.errors.push(e.message));
try{await p.goto(base+'/ocr-benchmark.html');await p.getByRole('button',{name:'字幕学习',exact:true}).click();await p.getByRole('button',{name:'开始共享画面',exact:true}).click();await p.getByText('字幕区域已锁定；手动拖动可停止跟踪。',{exact:true}).waitFor({timeout:15000});
 for(const [name,y]of [['two-line',610],['moved',500]]){
  await p.evaluate(y=>window.__subtitleBench.draw('We preserve these documents\nfor future generations.',y),y);
  await p.waitForFunction(name=>{const box=document.querySelector('.crop-overlay'),y=parseFloat(box?.style.top??'100'),h=parseFloat(box?.style.height??'0');return h>=12&&h<25&&(name!=='moved'||y<62)&&document.body.textContent.includes('字幕区域已锁定；手动拖动可停止跟踪。');},name,{timeout:15000});
  const sample=await p.evaluate(name=>{const box=document.querySelector('.crop-overlay');return{name,sourceToLockedDomMs:performance.now()-window.__subtitleBench.data.scenes.at(-1).at,region:{y:parseFloat(box.style.top),height:parseFloat(box.style.height)}};},name);result.samples.push(sample);
 }
 await p.getByRole('button',{name:'阅读空间',exact:true}).click();await p.getByRole('tab',{name:'字幕摘录',exact:true}).click();await p.getByRole('button',{name:'We preserve these documents for future generations.',exact:true}).waitFor();result.exactTextRecovered=true;assert.deepEqual(result.errors,[]);assert.deepEqual(result.blocked,[]);
}catch(e){result.failure=e.stack;throw e;}finally{await writeFile('docs/V039-tracking.json',JSON.stringify(result,null,2)+'\n');await b.close();}
console.log(result);
