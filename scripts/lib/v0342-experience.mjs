import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {checkExperience} from './v0339-experience.mjs';
export async function checkIndependentExperience(args){
 const {page,context,base,report,out,button,play,phase}=args;
 await checkExperience(args);
 const gold=JSON.parse(await readFile('docs/v0342/independent-gold.json'));
 const ids=['N001','N002','N003','N007','N009','N011','N019','N023','N025','N031','N036','N039','N046','N051','N054','N057','N071','N076','N081','N091','N093','N096','N099','N100'];
 const samples=ids.map(id=>gold.items.find(r=>r.id===id));
 const result=report.independent={rows:[],audio:[],languageQuality:'Graded separately against frozen source definitions; UI completion is not semantic correctness.',multiwordTargets:'Eight gold phrase lookups are evaluated at the dictionary API, not pretended to be single clickable tokens.'};
 await page.goto(base+'/ocr-benchmark.html');await button(page,'阅读空间').click();if(await button(page,'新建材料').count())await button(page,'新建材料').click();
 await page.locator('#source-title').fill('Independent frozen contexts — validation');await page.locator('#source-text').fill(samples.map(r=>r.sentence).join('\n\n'));await button(page,'开始阅读').click();
 for(const sample of samples){
  const sentence=page.locator('.sentence-row').filter({hasText:sample.sentence});const opener=sentence.getByRole('button',{name:'学习单词 '+sample.target,exact:true}).first();await opener.click();
  const mini=page.locator('.reading-mini-card .mini-meaning').first();await mini.waitFor();
  const earlyMini=await mini.innerText();
  await page.waitForFunction(()=>[...document.querySelectorAll('.reading-mini-card button')].some(b=>b.textContent?.trim()==='收藏单词'&&!b.disabled));
  const miniText=await mini.innerText();
  if(['N019','N046','N093'].includes(sample.id))await page.screenshot({path:out+'/'+phase+'-'+sample.id+'-mini.png'});
  await button(page,'展开完整词卡').click();await page.locator('.core-meanings li').first().waitFor();
  await page.waitForFunction(()=>document.querySelectorAll('.accent-play').length===2&&!document.querySelector('.accent-pair')?.textContent.includes('正在读取音标'));
  const row={id:sample.id,sentence:sample.sentence,target:sample.target,earlyMini,mini:miniText,first:await page.locator('.core-meanings li').first().innerText(),core:await page.locator('.core-meanings').innerText(),ipa:await page.locator('.accent-play').allTextContents(),note:await page.locator('.chinese-definitions .knowledge-note').allTextContents()};result.rows.push(row);
  if(['N019','N046','N093'].includes(sample.id)){
   for(const width of [320,390,768,1100,1440]){await page.setViewportSize({width,height:1000});await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));await page.waitForTimeout(200);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);await page.screenshot({path:out+'/'+phase+'-'+sample.id+'-full-'+width+'.png'});}
  }
  if(sample.id==='N019')for(const [accent,voice]of[['美音','af_heart'],['英音','bf_emma']]){result.audio.push(await play(page,page.getByRole('button',{name:new RegExp(sample.target+' 的'+accent+'$')}),{id:'independent-train',word:sample.target,voice,clip:true}));await page.evaluate(()=>window.__subtitleBench.stopSpeech());}
  await page.keyboard.press('Escape');assert.ok(await opener.evaluate(e=>e===document.activeElement));
 }
 const text=gold.items.find(r=>r.id==='N019').sentence;
 await page.evaluate(s=>window.__subtitleBench.draw(s),text);await button(page,'字幕学习').click();await button(page,'开始共享画面').click();await page.waitForFunction(s=>document.querySelector('.capture-caption')?.textContent===s,text,{timeout:25000});
 await page.screenshot({path:out+'/'+phase+'-independent-ocr.png'});const pending=context.waitForEvent('page');await button(page,'开启独立悬浮窗').click();const pip=await pending;await pip.setViewportSize({width:390,height:500});await button(pip,'展开独立悬浮窗').click();const target=button(pip,'学习字幕单词 train');await target.click();await pip.locator('.mini-meaning').first().waitFor();
 const earlyFirst=await pip.locator('.mini-meaning').first().innerText();
 await pip.waitForFunction(()=>{const b=document.querySelector('.mini-collect');return b&&!b.disabled;});
 result.pip={native:true,text,earlyFirst,lookupAndDetailsReady:true,first:await pip.locator('.mini-meaning').first().innerText(),note:await pip.locator('.mini-word-card').innerText()};
 const readingFirst=result.rows.find(r=>r.id==='N019').first;assert.ok(result.pip.first.includes(readingFirst),'same completed lookup first across reading and PiP');
 await pip.locator('.mini-audio > summary').click();for(const[accent,voice]of[['美音','af_heart'],['英音','bf_emma']]){result.audio.push(await play(page,pip.getByRole('button',{name:new RegExp('train 的'+accent+'$')}),{id:'independent-pip-train',word:'train',voice,child:true,clip:true}));await page.evaluate(()=>window.__subtitleBench.stopSpeech());}
 await button(pip,'收藏单词').click();await button(pip,'已收藏').waitFor();
 result.pip.afterSaveFirst=await pip.locator('.mini-meaning').first().innerText();assert.equal(result.pip.afterSaveFirst,result.pip.first);
 await pip.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));await pip.waitForTimeout(200);await pip.screenshot({path:out+'/'+phase+'-independent-pip.png'});await pip.keyboard.press('Escape');await pip.locator('.mini-word-card').waitFor({state:'hidden'});assert.ok(await target.evaluate(e=>e===document.activeElement));const closed=pip.waitForEvent('close');await button(pip,'关闭独立悬浮窗').click();await closed;await button(page,'停止共享').click();
 result.ocr=await page.evaluate(()=>({jobs:window.__subtitleBench.data.jobs,tracks:window.__subtitleBench.tracks()}));assert.ok(result.ocr.tracks.flat().every(x=>x==='ended'));
 await page.reload();await button(page,'我的词库').click();await button(page,'train').waitFor();result.persisted=true;
 result.functionalPass=true;result.semanticFirstFitsReference=result.pip.first.includes('列车');
 // Preserve the expected language requirement as a failing final gate; do not
 // stop the functional walkthrough before collecting its independent evidence.
 assert.ok(result.semanticFirstFitsReference,'N019 should prioritize the railway train; unresolved semantic failure, not a functional pass');
}
