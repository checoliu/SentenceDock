const{chromium}=await import(process.env.SENTENCEDOCK_PLAYWRIGHT||'playwright');import{readFile,writeFile,mkdir}from'node:fs/promises';import assert from'node:assert/strict';
const ports=JSON.parse(await readFile('.test-tools/v0320-3-ports.json')),b=await chromium.launch({channel:'chrome',headless:true}),r={errors:[],external:[],cards:[]};
try{for(const phase of['before','after']){const base='http://127.0.0.1:'+ports[phase],out='docs/screenshots/v0320-3/'+phase;await mkdir(out,{recursive:true});for(const width of[320,390,768,1100,1440]){const c=await b.newContext({viewport:{width,height:1000},reducedMotion:'reduce'});await c.route('**/*',q=>new URL(q.request().url()).origin===base?q.continue():(r.external.push(q.request().url()),q.abort()));const p=await c.newPage();p.on('pageerror',e=>r.errors.push(e.message));await p.goto(base);await p.locator('#source-text').fill('I told him that he can help. We know my book is mine. The cat has its food. I saw them near this river.');await p.getByRole('button',{name:'开始阅读',exact:true}).click();const words=[390,1440].includes(width)?['I','him','he','We','my','mine','its','them','this']:['I','he','We'];for(const w of words){await p.getByRole('button',{name:'学习单词 '+w,exact:true}).first().click();await p.waitForFunction(()=>{const e=document.querySelector('.mini-meaning-body');return e&&!e.textContent.includes('正在查词');});const mini=await p.locator('.mini-meaning-body').innerText();if([320,390,1440].includes(width)&&['I','he','We','him','my'].includes(w))await p.screenshot({path:`${out}/mini-${w}-${width}.png`});await p.getByRole('button',{name:'展开完整词卡',exact:true}).click();await p.locator('.full-word-card h2').waitFor();await p.locator('.lookup-state').waitFor({state:'hidden'});const text=await p.locator('.word-form').innerText(),overflow=await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth);const core=(await p.locator('.core-meanings').allTextContents()).join('\n');const ipa=await p.locator('.ipa-reading').allTextContents();r.cards.push({phase,width,w,text,mini,core,ipa,overflow});assert.equal(overflow,false);if(phase==='after'){
 if(w==='I')assert.doesNotMatch(core,/adj\./);
 if(w==='We')assert.doesNotMatch(core,/阮|咱人|朕|寡人/);
 if(w==='he')assert.ok(!(await p.locator('.core-meanings .pos-badge').allTextContents()).includes('n.')); 
 if(['my','mine','its','them','this'].includes(w))assert.ok(text.includes('暂无音标'));
 }
 if([320,390,1440].includes(width)||w==='he')await p.screenshot({path:`${out}/full-${w}-${width}.png`});
 if(phase==='before'&&width===390&&w==='We'){await p.locator('.core-meanings li').filter({hasText:'阮'}).scrollIntoViewIfNeeded();await p.screenshot({path:out+'/We-unscoped-390.png'});}
 if(phase==='after'&&width===390&&['I','We'].includes(w)){
  await p.locator('.special-meanings>summary').click();
  const extra=await p.locator('.special-meanings').innerText();
  assert.ok(extra.includes(w==='I'?'数值用法':'闽南语表达'));
  r.cards.at(-1).special=extra;
  await p.locator('.special-meanings li').filter({hasText:w==='I'?'数值用法':'阮'}).first().scrollIntoViewIfNeeded();
  await p.screenshot({path:out+'/'+w+'-scoped-390.png'});
 }
 await p.getByRole('button',{name:'关闭单词卡片',exact:true}).click();}await c.close();}}assert.equal(r.errors.length,0);assert.equal(r.external.length,0);r.pass=true;}catch(e){r.failure=e.stack;process.exitCode=1;}finally{await b.close();await writeFile('docs/v0320-3/visual.json',JSON.stringify(r,null,2));}console.log(JSON.stringify({pass:r.pass,failure:r.failure},null,2));
