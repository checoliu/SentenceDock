import assert from'node:assert/strict';import{readFile}from'node:fs/promises';
import{checkIndependentExperience}from'./v0342-experience.mjs';
export async function checkFinalExperience(args){
 await checkIndependentExperience(args);
 const{page,report,out,phase,button}=args;
 const gold=JSON.parse(await readFile('docs/v0346/independent-gold.json'));
 const ids=[1,2,7,8,13,14,23,29,31,40,54,58,59].map(n=>'V346-'+String(n).padStart(3,'0'));
 const rows=ids.map(id=>gold.items.find(r=>r.id===id));report.finalHoldout={rows:[],scope:'UI observations only; independent source review is separate'};
 await button(page,'阅读空间').click();await button(page,'新建材料').click();await page.locator('#source-title').fill('V346 frozen holdout observations');await page.locator('#source-text').fill(rows.map(r=>r.sentence).join('\n\n'));await button(page,'开始阅读').click();
 for(const sample of rows){
  const row=page.locator('.sentence-row').filter({hasText:sample.sentence}),opener=row.getByRole('button',{name:'学习单词 '+sample.target,exact:true}).first();await opener.click();await page.locator('.reading-mini-card').waitFor();await page.waitForFunction(()=>[...document.querySelectorAll('.reading-mini-card button')].some(b=>b.textContent?.trim()==='收藏单词'&&!b.disabled));
  const mini=await page.locator('.reading-mini-card').innerText();await button(page,'展开完整词卡').click();await page.locator('.full-word-card h2').waitFor();await page.waitForFunction(()=>document.querySelectorAll('.accent-play').length===2&&!document.querySelector('.accent-pair')?.textContent.includes('正在读取音标'));
  const first=page.locator('.core-meanings li').first();report.finalHoldout.rows.push({id:sample.id,target:sample.target,sentence:sample.sentence,mini,first:await first.count()?await first.innerText():null,definitions:await page.locator('.chinese-definitions').innerText(),ipa:await page.locator('.accent-play').allTextContents()});
  if(['V346-007','V346-054','V346-059'].includes(sample.id))for(const width of [320,390,1440]){await page.setViewportSize({width,height:1000});await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));await page.waitForTimeout(200);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);await page.screenshot({path:out+'/'+phase+'-'+sample.id+'-'+width+'.png'});}
  await page.keyboard.press('Escape');assert.ok(await opener.evaluate(e=>e===document.activeElement));
 }
 report.finalHoldout.functionalPass=true;
}
