import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
export async function checkExperience({page,context,base,report,out,button,play,phase}){
 const fixture=JSON.parse(await readFile('docs/v0339/scenarios.json'));
 const gold=JSON.parse(await readFile('docs/v0338/independent-60.json'));
 const priority=fixture.priorityIDs.map(id=>gold.rows.find(r=>r.id===id));assert.ok(priority.every(Boolean));
 const result=report.experience={article:[],priority:[],audio:[],humanListening:'pending',physicalOnset:'not measured',semanticScope:'Developer review separately; UI assertions do not establish language accuracy.',articleSource:fixture.article.source};
 await page.goto(base+'/ocr-benchmark.html');
 await page.locator('#source-title').fill(fixture.article.title);await page.locator('#source-text').fill(fixture.article.text);await button(page,'开始阅读').click();
 const open=async(opener,word)=>{
  await opener.click();await page.locator('.reading-mini-card .mini-meaning').first().waitFor();
  const mini=await page.locator('.reading-mini-card').innerText();
  await button(page,'展开完整词卡').click();await page.locator('.core-meanings li').first().waitFor();
  await page.waitForFunction(()=>document.querySelectorAll('.accent-play').length===2&&!document.querySelector('.accent-pair')?.textContent.includes('正在读取音标'));
  assert.equal(await page.locator('.full-word-card h2').innerText(),word);
  return {word,mini,first:await page.locator('.core-meanings li').first().innerText(),core:await page.locator('.core-meanings').innerText(),ipa:await page.locator('.accent-play').allTextContents(),note:await page.locator('.chinese-definitions .knowledge-note').allTextContents(),example:await page.locator('.primary-example blockquote').innerText()};
 };
 for(const word of fixture.article.targets){
  const opener=button(page,'学习单词 '+word).first(),r=await open(opener,word);
  result.article.push(r);await page.screenshot({path:out+'/'+phase+'-article-'+word+'.png'});
  if(word==='mind'&&phase==='after'){
   for(const [accent,voice] of [['美音','af_heart'],['英音','bf_emma']]){
    result.audio.push(await play(page,page.getByRole('button',{name:new RegExp(word+' 的'+accent+'$')}),{id:'article-'+word,word,voice,clip:true}));
    await page.evaluate(()=>window.__subtitleBench.stopSpeech());
   }
   await page.locator('.more-learning > summary').click();await page.locator('.manual-notes > summary').click();
   await page.locator('#meaning').fill('个人保留：本段mind指心智；这条手动学习笔记不被自动改写。');
   await button(page,'收藏到词库').focus();await page.keyboard.press('Enter');await button(page,'保存修改').waitFor();
   await page.waitForFunction(()=>!document.querySelector('.word-card-footer button')?.disabled);
  }
  await page.keyboard.press('Escape');assert.equal(await opener.evaluate(e=>e===document.activeElement),true,'return reading focus');
 }
 await page.screenshot({path:out+'/'+phase+'-article.png'});
 await button(page,'新建材料').click();await page.locator('#source-title').fill('Frozen candidates — review only');
 await page.locator('#source-text').fill(priority.map(r=>r.sentence).join('\n\n'));await button(page,'开始阅读').click();
 for(const sample of priority){
  const row=page.locator('.sentence-row').filter({hasText:sample.sentence});await row.waitFor();assert.equal(await row.count(),1,sample.id);
  const opener=row.getByRole('button',{name:new RegExp('^学习单词 '+sample.surface+'$','i')}).first();
  const surface=await opener.innerText();const r=await open(opener,surface);result.priority.push({id:sample.id,sentence:sample.sentence,...r});
  await page.screenshot({path:out+'/'+phase+'-'+sample.id+'-full.png'});
  await page.keyboard.press('Escape');assert.equal(await opener.evaluate(e=>e===document.activeElement),true);
 }
 const sentence=fixture.subtitle.text;
 await page.evaluate(s=>window.__subtitleBench.draw(s),sentence);await button(page,'字幕学习').click();await button(page,'开始共享画面').click();
 await page.waitForFunction(s=>document.querySelector('.capture-caption')?.textContent===s,sentence,{timeout:25000});
 await page.screenshot({path:out+'/'+phase+'-ocr.png'});
 const pending=context.waitForEvent('page');await button(page,'开启独立悬浮窗').click();const pip=await pending;await pip.setViewportSize({width:420,height:500});
 await button(pip,'展开独立悬浮窗').click();const target=button(pip,'学习字幕单词 lead');await target.click();
 await pip.locator('.mini-meaning').first().waitFor();await pip.getByText(/当前句义尚未确定/).waitFor();
 const candidate=pip.locator('.mini-candidates');result.pip={native:true,first:await pip.locator('.mini-meaning').first().innerText(),candidateEntry:await candidate.count()===1,viewport:{width:420,height:500}};
 await pip.screenshot({path:out+'/'+phase+'-pip-collapsed.png'});
 assert.equal(result.pip.candidateEntry,phase==='after');
 if(phase==='after'){
  const summary=candidate.locator('summary');await summary.focus();await pip.keyboard.press('Enter');await candidate.getByText(fixture.subtitle.candidate,{exact:true}).waitFor();
  result.pip.candidateVisible=true;assert.ok(await candidate.locator('li').count()<=6);
  await pip.screenshot({path:out+'/'+phase+'-pip-metal-visible.png'});
  const beforeBody=await pip.locator('.pip-learning-body').boundingBox();
  const more=button(pip,'显示更多候选');if(await more.count()){
   await more.focus();await pip.keyboard.press('Enter');assert.equal(await more.evaluate(e=>e===document.activeElement),true);
   result.pip.boundedCount=await candidate.locator('li').count();assert.ok(result.pip.boundedCount<=12);
   result.pip.paginationFocusVisible=await more.evaluate(el=>{const r=el.getBoundingClientRect(),area=el.closest('.mini-meaning-body').getBoundingClientRect();return r.top>=area.top-1&&r.bottom<=area.bottom+1;});assert.equal(result.pip.paginationFocusVisible,true);
  }
  result.pip.bodyHeightBefore=beforeBody?.height;result.pip.bodyHeightAfter=(await pip.locator('.pip-learning-body').boundingBox())?.height;
  assert.equal(result.pip.bodyHeightBefore,result.pip.bodyHeightAfter,'candidates scroll inside existing native window');
  await pip.screenshot({path:out+'/'+phase+'-pip-candidates.png'});
  result.pip.widths=[];for(const width of [320,390,420]){await pip.setViewportSize({width,height:500});await pip.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));await pip.waitForTimeout(250);const overflow=await pip.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);assert.equal(overflow,false);result.pip.widths.push({width,overflow,dom:await pip.evaluate(()=>({width:innerWidth,root:document.querySelectorAll('.pip-compact').length,cards:document.querySelectorAll('.mini-word-card').length}))});await pip.screenshot({path:out+'/'+phase+'-pip-candidates-'+width+'.png'});}
  await pip.setViewportSize({width:420,height:500});
  await pip.locator('.mini-audio > summary').click();
  for(const [accent,voice] of [['美音','af_heart'],['英音','bf_emma']]){
   result.audio.push(await play(page,pip.getByRole('button',{name:new RegExp('lead 的'+accent+'$')}),{id:'pip-lead',word:'lead',voice,child:true,clip:true}));
   await page.evaluate(()=>window.__subtitleBench.stopSpeech());
  }
  await button(pip,'收藏单词').click();await button(pip,'已收藏').waitFor();
  await pip.keyboard.press('Escape');await pip.locator('.mini-word-card').waitFor({state:'hidden'});
  assert.equal(await target.evaluate(e=>e===document.activeElement),true);result.pip.escapeFocus=true;
 }
 const closing=pip.waitForEvent('close');await button(pip,'关闭独立悬浮窗').click();await closing;await button(page,'停止共享').click();
 result.ocr=await page.evaluate(()=>({jobs:window.__subtitleBench.data.jobs,tracks:window.__subtitleBench.tracks()}));
 assert.ok(result.ocr.jobs.some(j=>j.action==='recognize'&&j.text.includes('lead')));assert.ok(result.ocr.tracks.flat().every(x=>x==='ended'));
 if(phase!=='after')return;
 await page.reload();await button(page,'我的词库').click();await button(page,'lead').waitFor();await button(page,'mind').waitFor();
 await button(page,'每日复习').click();for(let i=0;i<2;i++){await button(page,'查看我的释义').click();await page.getByRole('button',{name:/基本记住/}).click();}await page.getByText('暂无到期复习',{exact:true}).waitFor();
 await button(page,'数据与设置').click();const download=page.waitForEvent('download');await button(page,'导出学习数据').click();const backup=JSON.parse(await readFile(await(await download).path(),'utf8'));
 assert.equal(backup.words.length,2);assert.ok(backup.words.every(w=>w.reviews===1));assert.equal(backup.words.find(w=>w.original==='mind').meaningOrigin,'manual');assert.equal(backup.words.find(w=>w.original==='lead').sentence,sentence);
 // A distinct new context starts empty: restore absent data without clearing any DB.
 const fresh=await context.browser().newContext({viewport:{width:390,height:900},reducedMotion:'reduce'});
 try{
  await fresh.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():(report.external.push(r.request().url()),r.abort()));
  fresh.on('page',p=>{p.on('pageerror',e=>report.errors.push(e.message));p.on('console',m=>{if(m.type()==='error')report.consoleErrors.push(m.text());});});
  fresh.on('response',r=>{if(r.status()>=400)report.resourceErrors.push({url:r.url(),status:r.status()});});
  const p=await fresh.newPage();await p.goto(base);await button(p,'我的词库').click();assert.equal(await button(p,'lead').count(),0);
  await button(p,'数据与设置').click();await p.locator('input[type=file][accept=".json,application/json"]').setInputFiles({name:'owned-test-backup.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(backup))});
  await button(p,'确认合并导入').click();await p.getByRole('heading',{name:'备份已校验，等待你确认'}).waitFor({state:'hidden'});
  await p.reload();await button(p,'我的词库').click();await button(p,'lead').waitFor();await button(p,'mind').waitFor();
  await p.getByText('个人保留：本段mind指心智；这条手动学习笔记不被自动改写。',{exact:true}).waitFor();
  await button(p,'数据与设置').click();const again=p.waitForEvent('download');await button(p,'导出学习数据').click();const restored=JSON.parse(await readFile(await(await again).path(),'utf8'));
  const fields=data=>data.words.map(({id,meaning,meaningOrigin,sentence,sourceTitle,reviews,status,dueAt})=>({id,meaning,meaningOrigin,sentence,sourceTitle,reviews,status,dueAt})).sort((a,b)=>a.id.localeCompare(b.id));
  assert.deepEqual(fields(restored),fields(backup));assert.deepEqual(restored.documents,backup.documents);
  result.backup={freshContextInitiallyEmpty:true,clearedDatabase:false,words:2,documents:backup.documents.length,fieldsAndReviewEqual:true,reloaded:true};
  await p.screenshot({path:out+'/after-restored-library-390.png'});
 }finally{await fresh.close();}
 await writeFile(out+'/article-audit-input.json',JSON.stringify(result.article,null,2)+'\n');
}
