// Isolated, local-only visual regression; no personal profile or model download.
const {chromium}=await import(process.env.SENTENCEDOCK_PLAYWRIGHT||'playwright');
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const phase=process.env.SD_PHASE||'before',base='http://127.0.0.1:4186',out=`docs/screenshots/v03102/${phase}`;
await mkdir(out,{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true});
const results=[];
try {
 for(const width of [320,390,768,1100,1440]){
  const context=await browser.newContext({viewport:{width,height:width<700?844:1000},reducedMotion:'reduce'});
  await context.route('**/*',route=>new URL(route.request().url()).origin===base?route.continue():route.abort());
  const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base);await page.locator('#source-title').fill('A careful reader');await page.locator('#source-text').fill('We preserve our notes and return to them tomorrow.');await page.getByRole('button',{name:'开始阅读',exact:true}).click();
  await page.getByRole('button',{name:'学习单词 preserve',exact:true}).click();await page.locator('.reading-mini-card .mini-meaning').first().waitFor();
  const toast=await page.evaluate(()=>{const box=e=>{let r=e.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom}};const a=document.querySelector('.reading-heading h1'),b=document.querySelector('.toast');if(!a||!b)return null;const range=document.createRange();range.selectNodeContents(a);const h=box(range),t=box(b);return {heading:h,toast:t,overlap:h.x<t.right&&h.right>t.x&&h.y<t.bottom&&h.bottom>t.y};});
  await page.screenshot({path:`${out}/visual-mini-${width}.png`});
  await page.getByRole('button',{name:'展开完整词卡',exact:true}).click();await page.locator('.meaning-group').first().waitFor();
  const styles=await page.evaluate(()=>{const read=s=>{const e=document.querySelector(s),c=getComputedStyle(e);return{weight:c.fontWeight,background:c.backgroundColor,borderBottom:c.borderBottomWidth,decoration:c.textDecorationLine}};return{title:read('.full-word-card h2'),meaning:read('.meaning-group'),pos:read('.meaning-group .pos-badge'),accent:read('.full-word-card .accent-play'),accentLabel:read('.full-word-card .accent-play>span:first-child'),ipa:read('.full-word-card .accent-play .ipa-reading'),example:read('.primary-example blockquote'),more:read('.more-learning>summary'),footer:read('.word-card-footer>.button'),overflow:document.documentElement.scrollWidth>innerWidth};});
  await page.screenshot({path:`${out}/visual-full-${width}.png`});
  results.push({width,toast,styles,errors});
  await context.close();
 }
 await writeFile(`docs/V03102-visual-${phase}.json`,JSON.stringify(results,null,2)+'\n');
 if(process.env.SD_EXPECT_FIXED==='1'){
  assert.ok(results.every(x=>x.styles.title.weight==='400'&&x.styles.meaning.weight==='400'));
  assert.ok(results.every(x=>x.styles.accent.background==='rgba(0, 0, 0, 0)'));
  assert.ok(results.filter(x=>x.width<=390).every(x=>x.toast&&!x.toast.overlap));
  assert.ok(results.every(x=>!x.styles.overflow&&x.errors.length===0));
 }
 console.log(JSON.stringify(results,null,2));
}finally{await browser.close();}
