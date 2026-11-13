import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {gzipSync,gunzipSync} from 'node:zlib';
const root=process.argv[2]??'.test-tools/v0341';
const ports=JSON.parse(await readFile(root+'/ports.json'));
const comparison=JSON.parse(gunzipSync(await readFile(process.env.SD_QA_COMPARE||'.test-tools/v0341/comparison.json.gz')));
const ids=process.env.SD_QA_CARD_IDS?.split(',')??['I005','I019','I022','I043','I053','I065','I075'];
const {chromium}=await import(process.env.SENTENCEDOCK_PLAYWRIGHT||'playwright');
const browser=await chromium.launch({channel:'chrome',headless:true});
const report={browser:browser.version(),errors:[],external:[],rows:[],humanExpertReviewed:false};
await mkdir(root+'/cards',{recursive:true});
try{
 for(const phase of ['before','after']){
  const base='http://127.0.0.1:'+ports[phase],context=await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
  try{
   await context.route('**/*',r=>{if(new URL(r.request().url()).origin===base)return r.continue();report.external.push(r.request().url());return r.abort();});
   const page=await context.newPage();page.on('pageerror',e=>report.errors.push(e.message));page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text());});
   await page.goto(base);const samples=comparison.sets[phase].development.filter(r=>ids.includes(r.id));
   await page.locator('#source-text').fill(samples.map(r=>r.sentence).join('\n\n'));await page.getByRole('button',{name:'开始阅读',exact:true}).click();
   for(const sample of samples){
    const row=page.locator('.sentence-row').filter({hasText:sample.sentence});const opener=row.getByRole('button',{name:'学习单词 '+sample.word,exact:true}).first();
    await opener.click();const mini=page.locator('.reading-mini-card .mini-meaning').first();await mini.waitFor();await page.waitForFunction(()=>[...document.querySelectorAll('.reading-mini-card button')].some(b=>b.textContent?.trim()==='收藏单词'&&!b.disabled));const miniText=await mini.innerText();
    await page.setViewportSize({width:1440,height:1000});await page.waitForTimeout(200);await page.screenshot({path:root+'/cards/'+phase+'-'+sample.id+'-mini-1440.png'});
    await page.getByRole('button',{name:'展开完整词卡',exact:true}).click();const first=page.locator('.core-meanings li').first();await first.waitFor();
    await page.waitForFunction(()=>document.querySelectorAll('.accent-play').length===2&&!document.querySelector('.accent-pair')?.textContent.includes('正在读取音标'));
    const full=await first.innerText();assert.ok(full.includes(sample.first.text),sample.id+' full projection');assert.ok(miniText.includes(sample.first.text),sample.id+' mini projection');
    const r={phase,id:sample.id,word:sample.word,sentence:sample.sentence,mini:miniText,full,ipa:await page.locator('.accent-play').allTextContents(),note:await page.locator('.chinese-definitions .knowledge-note').allTextContents()};report.rows.push(r);
    for(const width of (process.env.SD_QA_WIDTHS?.split(',').map(Number)??[320,390,768,1100,1440])){await page.setViewportSize({width,height:1000});await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));await page.waitForTimeout(200);await page.screenshot({path:root+'/cards/'+phase+'-'+sample.id+'-full-'+width+'.png'});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);}
    await page.keyboard.press('Escape');assert.ok(await opener.evaluate(e=>e===document.activeElement));
   }
  }finally{await context.close();}
 }
 assert.deepEqual(report.errors,[]);assert.deepEqual(report.external,[]);report.pass=true;
} catch(e){report.failure=e.stack;process.exitCode=1;}
finally{await browser.close();await writeFile(root+'/cards.json.gz',gzipSync(JSON.stringify(report)));}
console.log({pass:report.pass,n:report.rows.length,failure:report.failure});
