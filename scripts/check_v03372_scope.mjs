import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
const [root,phase='after']=process.argv.slice(2);assert.ok(root);
const ports=JSON.parse(await readFile(root+'/ports.json')),base='http://127.0.0.1:'+ports[phase];
const ids=['H02','H04','H06','H07','H09','H12','H15','H20','H22'];
const fixture=JSON.parse(gunzipSync(await readFile(root+'/'+phase+'-contexts.json.gz'))).rows.filter(x=>ids.includes(x.id));assert.equal(fixture.length,9);
const {chromium}=await import(process.env.SENTENCEDOCK_PLAYWRIGHT||'playwright');
const browser=await chromium.launch({channel:'chrome',headless:true}),ctx=await browser.newContext({viewport:{width:1440,height:980},reducedMotion:'reduce'});
const report={phase,scope:'Actual old-nine UI consistency, not human semantic certification.',rows:[],widths:[],errors:[],consoleErrors:[],external:[],resourceErrors:[]};
const out=root+'/scope-'+phase;await mkdir(out,{recursive:true});
try{
 await ctx.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():(report.external.push(r.request().url()),r.abort()));
 const p=await ctx.newPage();p.on('pageerror',e=>report.errors.push(e.message));p.on('console',m=>{if(m.type()==='error')report.consoleErrors.push(m.text());});p.on('response',r=>{if(r.status()>=400)report.resourceErrors.push([r.url(),r.status()]);});
 await p.goto(base+'/ocr-benchmark.html');await p.locator('#source-text').fill(fixture.map(s=>s.sentence).join('\n\n'));await p.getByRole('button',{name:'开始阅读',exact:true}).click();
 for(const sample of fixture){
  const row=p.locator('.sentence-row').filter({hasText:sample.sentence});await row.waitFor({timeout:20000});assert.equal(await row.count(),1,sample.id);
  await row.getByRole('button',{name:new RegExp('^学习单词 '+sample.word+'$','i')}).first().click();
  await p.locator('.reading-mini-card .mini-meaning').first().waitFor();
  const expected=sample.meaningContextNote;await p.locator('.reading-mini-card').getByText(expected,{exact:true}).waitFor();
  const mini=await p.locator('.reading-mini-card').innerText();await p.screenshot({path:out+'/'+sample.id+'-mini.png'});
  await p.getByRole('button',{name:'展开完整词卡',exact:true}).click();await p.locator('.core-meanings li').first().waitFor();
  await p.waitForFunction(()=>document.querySelectorAll('.accent-play').length===2&&!document.querySelector('.accent-pair')?.textContent.includes('正在读取音标'));
  await p.locator('.chinese-definitions').getByText(expected,{exact:true}).waitFor();
  const first=await p.locator('.core-meanings li').first().innerText();assert.ok(first.includes(sample.first.text),sample.id+' raw projection to rendered first');
  report.rows.push({id:sample.id,word:sample.word,sentence:sample.sentence,first,mini,note:expected,confirmed:sample.match?.senseMatched===true,ipa:await p.locator('.accent-play .ipa-reading').allTextContents(),readingButtons:await p.locator('.accent-play').evaluateAll(ns=>ns.map(n=>({state:n.dataset.pronunciationState,mode:n.dataset.speechMode,hint:n.title})))});
  if(sample.id==='H09')for(const width of [320,390,768,1100,1440]){
   await p.setViewportSize({width,height:980});const overflow=await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth);assert.equal(overflow,false);report.widths.push({width,overflow});await p.screenshot({path:out+'/lead-'+width+'.png'});
  }
  await p.setViewportSize({width:1440,height:980});await p.screenshot({path:out+'/'+sample.id+'-full.png'});await p.getByRole('button',{name:'关闭单词卡片',exact:true}).click();
 }
 for(const k of ['errors','consoleErrors','external','resourceErrors'])assert.deepEqual(report[k],[],k);report.pass=true;
}catch(e){report.failure=e.stack;process.exitCode=1;}finally{await browser.close();await writeFile(out+'/report.json',JSON.stringify(report,null,2)+'\n');}
console.log({phase,n:report.rows.length,pass:report.pass,failure:report.failure});
