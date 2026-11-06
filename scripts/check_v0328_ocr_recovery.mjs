import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
const root=process.argv[2];
const ports=JSON.parse(await readFile(root+'/ports.json'));
const {chromium}=await import(process.env.SENTENCEDOCK_PLAYWRIGHT||'playwright');
const browser=await chromium.launch({channel:'chrome',headless:true});
const button=(p,name)=>p.getByRole('button',{name,exact:true});
const report={browser:browser.version(),results:{},pageErrors:[],consoleErrors:[],resourceErrors:[],external:[]};
try{
  for(const phase of ['before','after']){
    const origin='http://127.0.0.1:'+ports[phase],context=await browser.newContext({reducedMotion:'reduce'});
    try{
      await context.route('**/*',r=>{
        if(new URL(r.request().url()).origin===origin)return r.continue();
        report.external.push(r.request().url());return r.abort();
      });
      context.on('page',p=>{
        p.on('pageerror',e=>report.pageErrors.push(e.message));
        p.on('console',m=>{if(m.type()==='error'&&!/^Estimating resolution as \d+$/.test(m.text()))report.consoleErrors.push(m.text());});
      });
      context.on('response',r=>{if(r.status()>=400)report.resourceErrors.push({url:r.url(),status:r.status()});});
      const page=await context.newPage();
      await page.goto(origin+'/cross-tab-test.html');
      const opened=context.waitForEvent('page');
      await page.locator('#test-source').click();
      const source=await opened;
      await source.locator('#scene').waitFor();
      await page.bringToFront();
      await button(page,'字幕学习').click();
      await button(page,'开始共享画面').click();
      await button(page,'冻结当前字幕').waitFor({timeout:35000});
      const before=await page.evaluate(()=>({
        init:window.__crossTab.jobs.filter(j=>j.action==='init').length,
        count:window.__crossTab.jobs.length,
      }));
      assert.ok(before.init>0);
      await page.evaluate(()=>window.__crossTab.crash());
      await source.locator('#next').click();
      await page.bringToFront();
      await page.waitForFunction(before=>{
        const jobs=window.__crossTab.jobs;
        const replacement=jobs.findIndex((j,i)=>i>=before.count&&j.action==='init');
        return replacement>=0&&jobs.slice(replacement+1).some(j=>j.action==='recognize'&&j.text.trim());
      },before,{timeout:45000,polling:100});
      await button(page,'停止共享').click();
      await page.waitForFunction(()=>window.__crossTab.tracks().every(ts=>ts.every(s=>s==='ended')));
      report.results[phase]=await page.evaluate(()=>({jobs:window.__crossTab.jobs,tracks:window.__crossTab.tracks()}));
    }finally{await context.close();}
  }
  for(const errors of [report.external,report.pageErrors,report.consoleErrors,report.resourceErrors])assert.deepEqual(errors,[]);
  report.pass=true;
}finally{
  await browser.close();
  await writeFile(root+'/ocr-recovery.json',JSON.stringify(report,null,2)+'\n');
}
console.log('Real OCR host replaced and recovered in both isolated builds');
