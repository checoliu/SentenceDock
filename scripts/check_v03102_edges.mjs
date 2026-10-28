const {chromium}=await import(process.env.SENTENCEDOCK_PLAYWRIGHT||'playwright');
import {writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const base='http://127.0.0.1:4186',browser=await chromium.launch({channel:'chrome',headless:true}),results=[];
const meaning='这是一条用于检查长释义换行与保存的本地测试笔记。'.repeat(12);
try{
 for(const width of [320,390,1440]){
  const context=await browser.newContext({viewport:{width,height:width===1440?1000:844},reducedMotion:'reduce'});await context.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(base);
  await page.locator('#source-title').fill('Long word check');await page.locator('#source-text').fill('Antidisestablishmentarianism is a long word. We preserve our notes.');await page.getByRole('button',{name:'开始阅读',exact:true}).click();
  const long=page.getByRole('button',{name:'学习单词 Antidisestablishmentarianism',exact:true});await long.click();await page.getByRole('button',{name:'展开完整词卡'}).click();await page.locator('.full-word-card').waitFor();await page.waitForTimeout(250);
  await page.screenshot({path:`docs/screenshots/v03102/after/long-word-${width}.png`});
  if(width<700){const collision=await page.evaluate(()=>{const t=document.querySelector('.toast')?.getBoundingClientRect(),h=document.querySelector('.article-card>h2')?.getBoundingClientRect();return !!(t&&h&&t.left<h.right&&t.right>h.left&&t.top<h.bottom&&t.bottom>h.top);});assert.equal(collision,false,'toast obscures article title');}
  await page.locator('.more-learning>summary').click();await page.locator('.manual-notes>summary').click();await page.locator('#meaning').fill(meaning);await page.getByRole('button',{name:'收藏到词库'}).click();await page.locator('.full-word-card .collection-state').getByText('已收藏',{exact:true}).waitFor({state:'attached'});
  if(!await page.locator('.more-learning').evaluate(e=>e.open))await page.locator('.more-learning>summary').click();if(!await page.locator('.manual-notes').evaluate(e=>e.open))await page.locator('.manual-notes>summary').click();await page.locator('#meaning').scrollIntoViewIfNeeded();await page.waitForTimeout(150);
  const rect=await page.evaluate(()=>{const card=document.querySelector('.word-card-scroll'),field=document.querySelector('#meaning'),footer=document.querySelector('.word-card-footer').getBoundingClientRect(),r=field.getBoundingClientRect();const edge=card.getBoundingClientRect().right;const offenders=[...card.querySelectorAll('*')].map(e=>({name:e.tagName,class:e.className,right:e.getBoundingClientRect().right,text:e.textContent?.slice(0,70)})).filter(e=>e.right>edge+1);const wide=[...card.querySelectorAll('*')].filter(e=>e.clientWidth>0&&e.scrollWidth>e.clientWidth+1).map(e=>({tag:e.tagName,cls:e.className,sw:e.scrollWidth,cw:e.clientWidth,text:e.textContent?.slice(0,50)}));return{wide,scrollLeft:card.scrollLeft,overflow:document.documentElement.scrollWidth>innerWidth,scrollWidth:card.scrollWidth,clientWidth:card.clientWidth,fieldBottom:r.bottom,footerTop:footer.top,offenders};});
  await page.screenshot({path:`docs/screenshots/v03102/after/long-meaning-${width}.png`});console.log('geometry',width,rect);
  assert.equal(rect.overflow,false);assert.ok(rect.scrollWidth<=rect.clientWidth);assert.ok(rect.fieldBottom<=rect.footerTop+1);
  await page.getByRole('button',{name:'关闭单词卡片'}).click();await page.reload();await page.getByRole('button',{name:'学习单词 Antidisestablishmentarianism',exact:true}).click();await page.getByRole('button',{name:'展开完整词卡'}).click();await page.locator('.more-learning>summary').click();await page.locator('.manual-notes>summary').click();assert.equal(await page.locator('#meaning').inputValue(),meaning);
  if(width===1440){await page.locator('.word-card-scroll').evaluate(e=>e.scrollTop=e.scrollHeight);await page.getByRole('button',{name:'学习单词 preserve',exact:true}).click();await page.getByRole('button',{name:'展开完整词卡'}).click();await page.getByRole('heading',{name:'preserve',exact:true}).waitFor();assert.ok(await page.locator('.word-card-scroll').evaluate(e=>e.scrollTop)<5);await page.getByRole('button',{name:'关闭单词卡片'}).focus();await page.keyboard.press('Escape');assert.equal(await page.evaluate(()=>document.activeElement.getAttribute('aria-label')),'学习单词 preserve');}
  assert.deepEqual(errors,[]);results.push({width,...rect,persistence:true,errors});await context.close();
 }
 await writeFile('docs/V03102-edges.json',JSON.stringify(results,null,2)+'\n');console.log(JSON.stringify(results));
}finally{await browser.close();}
