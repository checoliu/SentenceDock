import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';

const [root]=process.argv.slice(2);
const ports=JSON.parse(await readFile(root+'/ports.json'));
const {chromium}=await import(process.env.SENTENCEDOCK_PLAYWRIGHT||'playwright');
const browser=await chromium.launch({channel:'chrome',headless:true});
const sentence='Hold the cup in your hand until I return.';
const captureSentence='Hold the cup in your hand until we return.';
const report={browser:browser.version(),runs:{},errors:[],external:[]};
const button=(p,name)=>p.getByRole('button',{name,exact:true});
try{
  for(const phase of ['before','after']){
    const origin='http://127.0.0.1:'+ports[phase];
    const context=await browser.newContext({viewport:{width:390,height:900},reducedMotion:'reduce'});
    try{
      context.on('page',p=>p.on('pageerror',e=>report.errors.push(e.message)));
      await context.route('**/*',route=>{
        if(new URL(route.request().url()).origin===origin)return route.continue();
        report.external.push(route.request().url());return route.abort();
      });
      await context.addInitScript(({sentence,origin})=>{
        if(location.origin!==origin||!navigator.mediaDevices)return;
        navigator.mediaDevices.getDisplayMedia=async()=>{
          const canvas=document.createElement('canvas');canvas.width=1280;canvas.height=720;
          const ctx=canvas.getContext('2d');
          const draw=()=>{
            ctx.fillStyle='#183a30';ctx.fillRect(0,0,1280,720);
            ctx.fillStyle='white';ctx.textAlign='center';ctx.font='46px Arial';
            ctx.fillText(sentence,640,620);
          };
          draw();
          const stream=canvas.captureStream(4),timer=setInterval(draw,250);
          const track=stream.getVideoTracks()[0],stop=track.stop.bind(track);
          track.stop=()=>{clearInterval(timer);stop();};
          return stream;
        };
      },{sentence:captureSentence,origin});
      const page=await context.newPage();
      await page.goto(origin);
      await page.locator('#source-text').fill(sentence);
      await button(page,'开始阅读').click();
      const expected=phase==='after'?'抓，拿，持':'使保持某状态';
      const settled=(p,selector)=>p.waitForFunction(({selector,expected})=>
        document.querySelector(selector)?.textContent.includes(expected),{selector,expected},{polling:50});
      const started=Date.now();
      await button(page,'学习单词 Hold').click();
      const mini=page.locator('.reading-mini-card .mini-meaning').first();
      await settled(page,'.reading-mini-card .mini-meaning');
      const miniMs=Date.now()-started;
      const firstMini=await mini.innerText();
      const expanded=Date.now();
      await button(page,'展开完整词卡').click();
      const full=page.locator('.core-meanings li').first();
      await settled(page,'.core-meanings li');
      const fullMs=Date.now()-expanded;
      const firstFull=await full.innerText();
      await page.screenshot({path:root+'/'+phase+'/hold-card.png'});
      await button(page,'关闭单词卡片').click();
      await button(page,'字幕学习').click();
      await button(page,'开始共享画面').click();
      const newWindow=context.waitForEvent('page');
      await button(page,'开启独立悬浮窗').click();
      const pip=await newWindow;
      await button(pip,'展开独立悬浮窗').click();
      const token=pip.getByRole('button',{name:/^学习字幕单词 hold$/i});
      await token.waitFor({timeout:45000});
      assert.equal((await pip.locator('.mini-sentence').innerText()).trim(),captureSentence);
      await token.click();
      const pipMeaning=pip.locator('.mini-meaning').first();
      await settled(pip,'.mini-meaning');
      const firstPip=await pipMeaning.innerText();
      await pip.screenshot({path:root+'/'+phase+'/hold-pip.png'});
      const closed=pip.waitForEvent('close');
      await button(pip,'关闭独立悬浮窗').click();
      await closed;
      await button(page,'停止共享').click();
      await button(page,'阅读空间').click();
      await page.getByRole('tab',{name:'字幕摘录',exact:true}).click();
      await button(page,captureSentence).first().click();
      await page.getByRole('button',{name:/^学习字幕单词 hold$/i}).click();
      await settled(page,'.core-meanings li');
      const firstSubtitle=await full.innerText();
      const core=phase==='after'?/抓，拿，持/:/使保持某状态/;
      for(const text of [firstMini,firstFull,firstPip,firstSubtitle])assert.match(text,core);
      report.runs[phase]={firstMini,firstFull,firstPip,firstSubtitle,miniMs,fullMs};
    }finally{await context.close();}
  }
  assert.deepEqual(report.errors,[]);
  assert.deepEqual(report.external,[]);
}finally{
  await browser.close();
  await writeFile(root+'/cards.json',JSON.stringify(report,null,2)+'\n');
}
console.log(report);
