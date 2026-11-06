import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const {chromium} = await import(process.env.SENTENCEDOCK_PLAYWRIGHT || 'playwright');
const ports = JSON.parse(await readFile(process.env.SD_QA_PORTS));
const browser = await chromium.launch({channel:'chrome',headless:true});
const report = {external:[],errors:[]};
try {
  for (const phase of ['before','after']) {
    const origin = 'http://127.0.0.1:' + ports[phase];
    const context = await browser.newContext({reducedMotion:'reduce'});
    try {
      await context.route('**/*', route => {
        if(new URL(route.request().url()).origin===origin)return route.continue();
        report.external.push(route.request().url());return route.abort();
      });
      await context.addInitScript(() => {
        localStorage.setItem('sentence-dock.speech.v1',JSON.stringify({consent:true,preload:false}));
        window.__systemSpeech=[];
        // Inject a deterministic local voice and observe the fallback boundary.
        window.SpeechSynthesisUtterance=class { constructor(text){this.text=text;} };
        speechSynthesis.getVoices=()=>[{name:'Fixture',voiceURI:'fixture',localService:true,lang:'en-US'}];
        speechSynthesis.speak=utterance=>window.__systemSpeech.push(utterance.text);
      });
      const page = await context.newPage();
      page.on('pageerror',error=>report.errors.push(error.message));
      await page.goto(origin);
      await page.locator('#source-text').fill('We have already read the report.');
      await page.getByRole('button',{name:'开始阅读',exact:true}).click();
      await page.getByRole('button',{name:'学习单词 read',exact:true}).click();
      await page.getByRole('button',{name:'展开完整词卡',exact:true}).click();
      const play = page.locator('.accent-play[data-speech-mode=contextual]').filter({hasText:'美音'});
      await play.click();
      await page.waitForFunction(() => window.__systemSpeech.length ||
        document.querySelector('.accent-pronunciation')?.textContent.includes('语境发音未播放'));
      report[phase] = {systemCalls:await page.evaluate(() => window.__systemSpeech),
        message:await page.locator('.accent-pronunciation').innerText()};
    } finally { await context.close(); }
  }
  const both=Boolean(process.env.SD_QA_EXPECT_BOUND_BOTH);
  assert.deepEqual(report.before.systemCalls,both?[]:['read']);
  if(both)assert.match(report.before.message,/语境发音未播放/);
  assert.deepEqual(report.after.systemCalls,[]);
  assert.match(report.after.message,/语境发音未播放/);
  assert.deepEqual(report.external,[]);
  assert.deepEqual(report.errors,[]);
} finally { await browser.close(); }
console.log(JSON.stringify(report,null,2));
