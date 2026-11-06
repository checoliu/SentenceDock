import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';

const [phase,root]=process.argv.slice(2);
assert.ok(['before','after'].includes(phase)&&root);
const ports=JSON.parse(await readFile(root+'/ports.json'));
const base='http://127.0.0.1:'+ports[phase];
const {chromium}=await import(process.env.SENTENCEDOCK_PLAYWRIGHT || 'playwright');
const browser=await chromium.launch({channel:'chrome',headless:true});
const context=await browser.newContext({viewport:{width:390,height:900},reducedMotion:'reduce'});
const report={phase,browser:browser.version(),consoleErrors:[],pageErrors:[],resourceErrors:[],external:[]};
const button=(p,name)=>p.getByRole('button',{name,exact:true});
const sentence='We have already read the report.';
const note='手写繁體释义。用于验证长中文释义换行、键盘焦点、复习和备份恢复。'.repeat(9);
let intentionalOffline=false;
try{
  await mkdir(root+'/'+phase,{recursive:true});
  await context.route('**/*',r=>{
    if(new URL(r.request().url()).origin===base)return r.continue();
    report.external.push(r.request().url());
    return r.abort();
  });
  const page=await context.newPage();
  page.on('console',m=>{if(m.type()==='error'&&!intentionalOffline)report.consoleErrors.push(m.text());});
  page.on('pageerror',e=>report.pageErrors.push(e.message));
  page.on('requestfailed',r=>{
    if(!intentionalOffline&&r.failure()?.errorText!=='net::ERR_ABORTED')report.resourceErrors.push({url:r.url(),reason:r.failure()?.errorText});
  });
  page.on('response',r=>{if(r.status()>=400)report.resourceErrors.push({url:r.url(),status:r.status()});});
  await page.goto(base);
  await page.locator('#source-text').fill(sentence);
  await button(page,'开始阅读').click();
  const opener=button(page,'学习单词 read');
  const openCard=async()=>{
    await opener.click();
    await button(page,'展开完整词卡').click();
    await page.locator('.core-meanings li').first().waitFor();
    await page.locator('.accent-play .ipa-reading').first().waitFor();
  };
  await openCard();
  await page.locator('.more-learning > summary').click();
  await page.locator('.manual-notes > summary').click();
  await page.locator('#meaning').fill(note);
  const submit=button(page,'收藏到词库');
  await submit.focus();
  await page.keyboard.press('Enter');
  const saved=button(page,'保存修改');
  await saved.waitFor();
  await page.waitForFunction(()=>!document.querySelector('.word-card-footer button')?.disabled);
  report.focus=await page.evaluate(()=>({tag:document.activeElement.tagName,label:document.activeElement.textContent?.trim().slice(0,24),
    retained:document.activeElement===document.querySelector('.word-card-footer button')}));
  await page.screenshot({path:root+'/'+phase+'/keyboard-save-390.png'});
  if(phase==='after')assert.equal(report.focus.retained,true);
  if(report.focus.retained){
    await page.keyboard.press('Escape');
    assert.equal(await opener.evaluate(el=>el===document.activeElement),true);
    report.escapeRestored=true;
  }else await button(page,'关闭单词卡片').click();
  await button(page,'我的词库').click();
  const library=page.locator('.collection-card').filter({has:button(page,'read')});
  await library.getByText(note,{exact:true}).waitFor();
  assert.equal(await library.locator('blockquote').innerText(),sentence);
  await page.reload();
  await button(page,'每日复习').click();
  await button(page,'查看我的释义').click();
  await page.getByText(note,{exact:true}).waitFor();
  await page.getByRole('button',{name:/基本记住/}).click();
  await page.getByText('暂无到期复习',{exact:true}).waitFor();
  report.review=true;

  await button(page,'数据与设置').click();
  const downloading=page.waitForEvent('download');
  await button(page,'导出学习数据').click();
  const file=await downloading;
  const backup=JSON.parse(await readFile(await file.path(),'utf8'));
  assert.equal(backup.words[0].meaning,note);
  assert.equal(backup.words[0].reviews,1);
  assert.equal(backup.words[0].meaningOrigin,'manual');
  const upload=page.locator('input[type=file][accept=".json,application/json"]');
  await upload.setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from('{')});
  await page.getByRole('alert').waitFor();
  await upload.setInputFiles({name:'good.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(backup))});
  await button(page,'确认合并导入').click();
  await page.getByRole('heading',{name:'备份已校验，等待你确认'}).waitFor({state:'hidden'});
  report.backup={invalidRejected:true,words:backup.words.length,documents:backup.documents.length,reviews:backup.words[0].reviews};
  await button(page,'阅读空间').click();
  await openCard();
  await page.locator('.saved-chinese').getByText(note,{exact:true}).waitFor();
  await page.setViewportSize({width:320,height:850});
  const card=await page.evaluate(()=>{
    const bounds=selector=>document.querySelector(selector).getBoundingClientRect();
    const footer=bounds('.word-card-footer'),scroll=bounds('.word-card-scroll');
    return {horizontalOverflow:document.documentElement.scrollWidth>innerWidth,
      cardOverflow:document.querySelector('.word-card-scroll').scrollWidth>document.querySelector('.word-card-scroll').clientWidth,
      footerBelowScroll:footer.top>=scroll.bottom-1,footerOnScreen:footer.bottom<=innerHeight+1};
  });
  assert.deepEqual(card,{horizontalOverflow:false,cardOverflow:false,footerBelowScroll:true,footerOnScreen:true});
  report.narrowLongNote=card;
  await page.screenshot({path:root+'/'+phase+'/long-note-320.png'});

  // The static localhost server is required for cold assets. A warm word should
  // remain usable even with Chromium network transport completely disabled.
  await button(page,'关闭单词卡片').click();
  intentionalOffline=true;
  await context.setOffline(true);
  await openCard();
  await page.locator('.saved-chinese').getByText(note,{exact:true}).waitFor();
  report.offlineWarm=true;
  await context.setOffline(false);
  intentionalOffline=false;
  assert.deepEqual(report.consoleErrors,[]);
  assert.deepEqual(report.pageErrors,[]);
  assert.deepEqual(report.resourceErrors,[]);
  assert.deepEqual(report.external,[]);
  report.pass=true;
}catch(error){
  report.failure=error.stack;
  process.exitCode=1;
}finally{
  await browser.close();
  await writeFile(root+'/'+phase+'/stability.json',JSON.stringify(report,null,2)+'\n');
}
console.log(JSON.stringify(report,null,2));
