import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const {chromium} = await import(process.env.SENTENCEDOCK_PLAYWRIGHT || 'playwright');
const ports = JSON.parse(await readFile('.test-tools/v0321-ports.json'));
const browser = await chromium.launch({channel:'chrome',headless:true});
const out = 'docs/screenshots/v0321';
const report = {browser:browser.version(), viewports:[], checks:{}, errors:[], external:[]};
const sentence = 'We have already read the report.';
const authorText = 'I will read the report tonight. '+sentence+' They read the report.';
const button = (p,name) => p.getByRole('button',{name,exact:true});

async function isolate(context,base) {
  await context.route('**/*', route => {
    if (new URL(route.request().url()).origin === base) return route.continue();
    report.external.push(route.request().url());
    return route.abort();
  });
  context.on('page',p => p.on('pageerror',e=>report.errors.push(e.message)));
  return context;
}
async function setupReader(page,base) {
  await page.goto(base);
  await page.locator('#source-text').fill(authorText);
  await button(page,'开始阅读').click();
}
async function overflow(page) {
  return page.evaluate(()=>document.documentElement.scrollWidth>innerWidth);
}
async function openRead(page,index) {
  await button(page,'学习单词 read').nth(index).click();
  await page.locator('.reading-mini-card .mini-meaning').first().waitFor();
}
async function readFull(page) {
  await button(page,'展开完整词卡').click();
  await page.locator('.core-meanings li').first().waitFor();
  await page.locator('.accent-play').first().waitFor();
  await page.locator('.accent-play .ipa-reading').first().waitFor();
  return page.locator('.accent-play .ipa-reading').allTextContents();
}
async function checkCapture(phase,base) {
  const context = await isolate(await browser.newContext({viewport:{width:1100,height:980},reducedMotion:'reduce'}),base);
  // Feed the real local OCR a synthetic Canvas stream in this context. No desktop API or personal page is opened.
  await context.addInitScript(({sentence,origin}) => {
    if (location.origin !== origin || !navigator.mediaDevices) return;
    navigator.mediaDevices.getDisplayMedia = async () => {
      const canvas = document.createElement('canvas');
      canvas.width=1280; canvas.height=720;
      const ctx = canvas.getContext('2d');
      const draw = () => {
        ctx.fillStyle='#173b30'; ctx.fillRect(0,0,1280,720);
        ctx.font='46px Arial'; ctx.textAlign='center'; ctx.fillStyle='#fff';
        ctx.fillText(sentence,640,620);
      };
      draw();
      const stream=canvas.captureStream(4);
      const timer=setInterval(draw,250);
      const track=stream.getVideoTracks()[0],stop=track.stop.bind(track);
      track.stop=()=>{clearInterval(timer);stop();};
      return stream;
    };
  },{sentence,origin:base});
  const page=await context.newPage();
  try {
    await page.goto(base);
    await button(page,'字幕学习').click();
    await button(page,'开始共享画面').click();
    const created=context.waitForEvent('page');
    await button(page,'开启独立悬浮窗').click();
    const pip=await created;
    await button(pip,'展开独立悬浮窗').click();
    await button(pip,'学习字幕单词 read').waitFor({timeout:45000});
    assert.match(await pip.locator('.mini-sentence').innerText(),/We have already read the report/i);
    await button(pip,'学习字幕单词 read').click();
    await pip.locator('.mini-meaning .pos-badge').first().waitFor();
    await pip.locator('.mini-audio > summary').click();
    await pip.locator('.accent-play .ipa-reading').first().waitFor();
    const ipa=await pip.locator('.accent-play .ipa-reading').allTextContents();
    const meaning=await pip.locator('.mini-meaning').first().innerText();
    if(phase==='after') {
      assert.deepEqual(ipa,['/ɹɛd/','/ɹɛd/']);
      assert.match(meaning,/阅读/);
    }
    report.checks[phase+'Pip']={ipa,meaning,source:await pip.locator('.mini-sentence').innerText()};
    await pip.locator('.mini-audio').scrollIntoViewIfNeeded();
    await pip.screenshot({path:out+'/'+phase+'-pip-subtitle.png'});
    if(phase==='after') {
      await button(pip,'收藏单词').click();
      await button(pip,'已收藏').waitFor();
    }
    const closed=pip.waitForEvent('close');
    await button(pip,'关闭独立悬浮窗').click();
    await closed;
    await button(page,'停止共享').click();
    await button(page,'阅读空间').click();
    await page.getByRole('tab',{name:'字幕摘录',exact:true}).click();
    const history=page.getByRole('region',{name:'识别历史',exact:true});
    const row=history.getByRole('button',{name:/We have already read the report/i});
    await row.first().click();
    await button(page,'学习字幕单词 read').click();
    await page.locator('.core-meanings li').first().waitFor();
    await page.locator('.accent-play .ipa-reading').first().waitFor();
    const subtitleIPA=await page.locator('.accent-play .ipa-reading').allTextContents();
    if(phase==='after') assert.deepEqual(subtitleIPA,['/ɹɛd/','/ɹɛd/']);
    report.checks[phase+'Subtitle']=subtitleIPA;
    await page.screenshot({path:out+'/'+phase+'-subtitle.png'});
    if(phase==='after') {
      await page.reload();
      await button(page,'我的词库').click();
      const card=page.locator('.collection-card').filter({has:button(page,'read')});
      await card.waitFor();
      assert.match(await card.innerText(),/阅读/);
      assert.match(await card.locator('blockquote').innerText(),/We have already read the report/i);
      report.checks.persisted=await card.locator('blockquote').innerText();
    }
  } finally {
    await context.close();
  }
}
try {
  await mkdir(out,{recursive:true});
  for (const phase of ['before','after']) {
    const base='http://127.0.0.1:'+ports[phase];
    for (const width of [320,390,768,1100,1440]) {
      const c=await isolate(await browser.newContext({viewport:{width,height:960},reducedMotion:'reduce'}),base);
      try {
        const p=await c.newPage();
        await setupReader(p,base);
        await openRead(p,1);
        if(phase==='after') await p.locator('.reading-mini-card').getByText('美 /ɹɛd/ · 英 /ɹɛd/',{exact:true}).waitFor();
        if(width===390) await p.screenshot({path:out+'/'+phase+'-mini-390.png'});
        const past=await readFull(p);
        assert.equal(await overflow(p),false);
        if(phase==='after') assert.deepEqual(past,['/ɹɛd/','/ɹɛd/']);
        await p.screenshot({path:out+'/'+phase+'-full-'+width+'.png'});
        if(width===390) {
          await button(p,'关闭单词卡片').click();
          await openRead(p,0);
          const baseForm=await readFull(p);
          if(phase==='after') assert.deepEqual(baseForm,['/ɹid/','/ɹiːd/']);
          report.checks[phase+'BaseForm']=baseForm;
          await button(p,'关闭单词卡片').click();
          await openRead(p,2);
          if(phase==='after') await p.locator('.reading-mini-card').getByText('原句读音待确认',{exact:true}).waitFor();
          await button(p,'展开完整词卡').click();
          await p.locator('.core-meanings li').first().waitFor();
          if(phase==='after') {
            await p.getByText('原句读音待确认，可展开候选。',{exact:true}).waitFor();
            assert.equal(await p.locator('.accent-play .ipa-reading').count(),0);
          }
          await p.screenshot({path:out+'/'+phase+'-uncertain-390.png'});
        }
        report.viewports.push({phase,width,past,overflow:false});
      } finally {
        await c.close();
      }
    }
    const profile=await mkdtemp(join(tmpdir(),'sentencedock-v0321-zoom-'));
    try {
      await mkdir(join(profile,'Default'),{recursive:true});
      await writeFile(join(profile,'Default/Preferences'),JSON.stringify({partition:{default_zoom_level:{x:Math.log(2)/Math.log(1.2)}}}));
      const z=await isolate(await chromium.launchPersistentContext(profile,{channel:'chrome',headless:true,viewport:null,args:['--window-size=1440,1100']}),base);
      try {
        const p=z.pages()[0];
        await setupReader(p,base);
        await openRead(p,1);
        const ipa=await readFull(p);
        const metrics=await p.evaluate(()=>({width:innerWidth,dpr:devicePixelRatio,overflow:document.documentElement.scrollWidth>innerWidth}));
        assert.equal(metrics.dpr,2);
        assert.equal(metrics.overflow,false);
        if(phase==='after') assert.deepEqual(ipa,['/ɹɛd/','/ɹɛd/']);
        await p.locator('.core-meanings li').first().scrollIntoViewIfNeeded();
        const cd=await z.newCDPSession(p);
        await writeFile(out+'/'+phase+'-zoom200.png',Buffer.from((await cd.send('Page.captureScreenshot')).data,'base64'));
        report.checks[phase+'Zoom']={...metrics,ipa};
      } finally {
        await z.close();
      }
    } finally {
      await rm(profile,{recursive:true,force:true});
    }
    await checkCapture(phase,base);
  }
  assert.deepEqual(report.errors,[]);
  assert.deepEqual(report.external,[]);
  report.pass=true;
} catch(error) {
  report.failure=error.stack;
  process.exitCode=1;
} finally {
  await browser.close();
  await writeFile('docs/v0321/browser.json',JSON.stringify(report,null,2)+'\n');
}
console.log(JSON.stringify({pass:report.pass,failure:report.failure,viewports:report.viewports.length,checks:Object.keys(report.checks)},null,2));
