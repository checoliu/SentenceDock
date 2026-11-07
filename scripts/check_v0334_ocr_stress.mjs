import assert from 'node:assert/strict';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {Buffer} from 'node:buffer';

const [root, phase] = process.argv.slice(2);
assert.ok(root && ['before', 'after'].includes(phase));
const ports = JSON.parse(await readFile(root + '/ports.json'));
const origin = 'http://127.0.0.1:' + ports[phase];
const {chromium} = await import(process.env.SENTENCEDOCK_PLAYWRIGHT || 'playwright');
const browser = await chromium.launch({channel: 'chrome', headless: true});
const context = await browser.newContext({viewport: {width: 1440, height: 980}, reducedMotion: 'reduce'});
const dir = root + '/' + phase + '/stress';
const report = {phase, browser: browser.version(), errors: [], external: [], fixtures: [], faults: []};
const button = (page, name) => page.getByRole('button', {name, exact: true});
const normalize = text => (text ?? '').replace(/\s+/g, ' ').trim();
const dwellMs = Number(process.env.SD_QA_OCR_DWELL_MS ?? 22_000);
assert.ok(Number.isSafeInteger(dwellMs) && dwellMs >= 22_000 && dwellMs <= 300_000);
const fixtures = [
  {id: 'long', lines: ['Careful readers notice small details in every sentence.']},
  {id: 'two-lines', lines: ['The children read their letters,', 'then walked across the park.']},
  {id: 'three-lines', lines: ['The train arrived early.', 'We found two empty seats.', 'The journey was quiet.']},
  {id: 'upper', lines: ['A bright moon rose over the hills.'], y: 240},
  {id: 'serif', lines: ['A small boat crossed the wide lake.'], family: 'Georgia'},
  {id: 'monospace', lines: ['They checked the weather report.'], family: 'monospace'},
  {id: 'warm-background', lines: ['The kitchen smelled of fresh bread.'], color: '#62422c'},
  {id: 'bright-panel', lines: ['The red bicycle belongs to my sister.'], color: '#ebddbc', ink: '#181a17'},
  {id: 'left-edge', lines: ['They carried the small wooden boxes across the narrow bridge.'], align: 'left', x: 12, size: 40},
  {id: 'right-edge', lines: ['The children brought their lunch to the busy railway station.'], align: 'right', x: 1267, size: 40},
  {id: 'repeated', lines: ['We can learn together.']},
  {id: 'long-word', lines: ['Good communication helps every team.']},
  {id: 'punctuation', lines: ['Wait, please! Is this the right train?']},
  {id: 'incomplete', lines: ['The train is about to'], short: true},
  {id: 'rapid-old', lines: ['We are still waiting outside.'], short: true},
  {id: 'rapid-next', lines: ['Please take your seats now.']},
  {id: 'mixed', lines: ['We are leaving after lunch.', '我们午饭后出发。'], mixed: true},
  {id: 'continuous-long', lines: ['The young students finished their work before the bell rang.']},
];

try {
  await mkdir(dir + '/frames', {recursive: true});
  await context.route('**/*', route => {
    if (new URL(route.request().url()).origin === origin) return route.continue();
    report.external.push(route.request().url());
    return route.abort();
  });
  context.on('page', page => {
    page.on('pageerror', error => report.errors.push(error.message));
    page.on('console', message => {
      if (message.type() === 'error' && !/^Estimating resolution as \d+$/.test(message.text()))
        report.errors.push(message.text());
    });
  });
  context.on('response', response => {
    if (response.status() >= 400) report.errors.push(response.status() + ' ' + response.url());
  });
  await context.addInitScript(origin => {
    if (location.origin !== origin) return;
    const qa = window.__ocrStress = {jobs: [], lifecycle: [], alive: new Set(), hosts: 0, maxAlive: 0, failInit: false};
    const snapshots = new WeakMap(), bitmap = window.createImageBitmap;
    const draw = CanvasRenderingContext2D.prototype.drawImage;
    const probe = document.createElement('canvas');
    probe.width = probe.height = 1;
    const pixel = probe.getContext('2d', {willReadFrequently: true});
    function marker(source) {
      draw.call(pixel, source, 10, 10, 1, 1, 0, 0, 1, 1);
      const [red, green] = pixel.getImageData(0, 0, 1, 1).data;
      return Math.round((red - 8) / 16) + 15 * Math.round((green - 8) / 16);
    }
    window.createImageBitmap = async (source, ...args) => {
      const image = await bitmap(source, ...args);
      if (source instanceof HTMLVideoElement) snapshots.set(image, marker(image));
      return image;
    };
    CanvasRenderingContext2D.prototype.drawImage = function (source, ...args) {
      if (args.length === 8) {
        const id = source instanceof HTMLVideoElement ? marker(source) : snapshots.get(source);
        if (id !== undefined) qa.crop = {marker: id, x: args[0], y: args[1], width: args[2], height: args[3]};
      }
      return draw.call(this, source, ...args);
    };
    const Native = window.Worker;
    window.Worker = class extends Native {
      constructor(url, ...options) {
        super(url, ...options);
        if (!String(url).includes('ocr-host')) return;
        const host = ++qa.hosts;
        qa.alive.add(host);
        qa.maxAlive = Math.max(qa.maxAlive, qa.alive.size);
        qa.lifecycle.push({type: 'start', host, at: performance.now()});
        const posted = new Map(), post = this.postMessage.bind(this), terminate = this.terminate.bind(this);
        this.terminate = () => {
          if (qa.alive.delete(host)) qa.lifecycle.push({type: 'end', host, at: performance.now()});
          posted.clear();
          return terminate();
        };
        this.postMessage = (message, ...transfer) => {
          const job = {action: message.action, host, id: message.id, requestAt: performance.now(),
            ...(message.image ? {crop: qa.crop, width: message.width, height: message.height} : {})};
          qa.jobs.push(job);
          posted.set(message.id, job);
          if (qa.failInit && message.action === 'init') {
            qa.failInit = false;
            qa.lifecycle.push({type: 'failed-init', host, at: performance.now()});
            setTimeout(() => { this.terminate(); this.dispatchEvent(new Event('error')); }, 0);
            return;
          }
          return post(message, ...transfer);
        };
        this.addEventListener('message', event => {
          const {id, progress, text, confidence, timing} = event.data;
          const job = posted.get(id);
          if (!job || progress) return;
          Object.assign(job, {replyAt: performance.now(), text, confidence, timing});
          posted.delete(id);
        });
      }
    };
  }, origin);
  const page = await context.newPage();
  await page.goto(origin + '/cross-tab-test.html');
  async function openSource() {
    const opened = context.waitForEvent('page');
    await page.locator('#test-source').click();
    const source = await opened;
    await source.locator('#pause').click();
    return source;
  }
  let source = await openSource();
  let stamp = 0;
  const caption = page.locator('.capture-caption');
  const retry = button(page, '重试本地识别');
  const start = async () => {
    await page.bringToFront();
    await button(page, '开始共享画面').click();
    await button(page, '冻结当前字幕').waitFor({timeout: 35000});
  };
  const readState = () => page.evaluate(() => ({
    caption: document.querySelector('.capture-caption')?.textContent ?? '',
    at: performance.now(),
    hosts: window.__ocrStress.hosts,
    alive: [...window.__ocrStress.alive],
  }));
  async function setFrame(fixture) {
    const marker = ++stamp;
    const from = await readState();
    const {image, ink} = await source.evaluate(({fixture, marker}) => {
      const canvas = document.querySelector('#scene'), c = canvas.getContext('2d');
      c.fillStyle = '#142c27';
      c.fillRect(0, 0, 1280, 720);
      c.fillStyle = fixture.color ?? '#0b1210';
      c.fillRect(0, 0, 1280, 720);
      c.fillStyle = 'rgb(' + (8 + (marker % 15) * 16) + ',' + (8 + Math.floor(marker / 15) * 16) + ',0)';
      c.fillRect(0, 0, 30, 30);
      c.fillStyle = fixture.ink ?? '#fff';
      c.font = 'bold ' + (fixture.size ?? 44) + 'px ' + (fixture.family ?? 'Arial');
      c.textAlign = fixture.align ?? 'center';
      const x = fixture.x ?? 640;
      const ink = fixture.lines.map((line, i) => {
        const y = (fixture.y ?? 610) - 50 * (fixture.lines.length - 1 - i);
        const m = c.measureText(line);
        c.fillText(line, x, y);
        return {left: x - m.actualBoundingBoxLeft, right: x + m.actualBoundingBoxRight,
          top: y - m.actualBoundingBoxAscent, bottom: y + m.actualBoundingBoxDescent};
      });
      return {ink, image: canvas.toDataURL('image/png').split(',')[1]};
    }, {fixture, marker});
    await writeFile(dir + '/frames/' + fixture.id + '.png', Buffer.from(image, 'base64'));
    const row = {...fixture, marker, ink, expected: (fixture.mixed&&process.env.SD_QA_MIXED_ENGLISH_ONLY?fixture.lines.filter(line=>/[A-Za-z]/.test(line)):fixture.lines).join(' '), from};
    report.fixtures.push(row);
    return row;
  }
  async function observe(row, timeout = 3900) {
    try {
      await page.waitForFunction(expected => document.querySelector('.capture-caption')?.textContent === expected,
        row.expected, {timeout, polling: 50});
    } catch (error) {
      if (error.name !== 'TimeoutError') throw error;
    }
    row.observed = await readState();
    row.complete = row.observed.caption === row.expected;
  }
  const initial = await setFrame({id: 'initial', lines: ['We can learn together.']});
  await button(page, '字幕学习').click();
  await start();
  await observe(initial, 15000);
  assert.equal(initial.complete, true);
  const client = await context.newCDPSession(page);
  async function heap() {
    await client.send('HeapProfiler.collectGarbage');
    return (await client.send('Runtime.getHeapUsage')).usedSize;
  }
  report.heap = {initial: await heap()};
  async function crash(fixture, shouldAuto) {
    const row = await setFrame(fixture);
    const previous = await readState();
    await page.evaluate(() => window.__crossTab.crash());
    const result = {id: fixture.id, previous, shouldAuto};
    report.faults.push(result);
    if (shouldAuto) {
      await observe(row, 22000);
      assert.equal(row.complete, true);
      assert.equal(row.observed.hosts, previous.hosts + 1);
      result.recoveryMs = row.observed.at - previous.at;
    } else {
      await retry.waitFor({timeout: 18000});
      result.failure = await readState();
      assert.equal(result.failure.caption, previous.caption, 'a failed worker must retain the last confirmed caption');
      assert.deepEqual(result.failure.alive, []);
      await retry.click();
      await observe(row, 20000);
      assert.equal(row.complete, true);
      result.manualRecovery = true;
    }
  }
  await crash({id: 'first-recovery', lines: ['Children are running beside the river.', ...(process.env.SD_QA_MIXED_ENGLISH_ONLY?['孩子们在河边奔跑。']:[])],mixed: !!process.env.SD_QA_MIXED_ENGLISH_ONLY}, true);
  const runningAt = (await readState()).at;
  for (const fixture of fixtures) {
    const row = await setFrame(fixture);
    if (fixture.short) {
      await page.waitForTimeout(fixture.id === 'incomplete' ? 550 : 180);
      row.observed = await readState();
      continue;
    }
    await observe(row, fixture.mixed ? 1600 : 3000);
    // Give the production pipeline time to confirm normal subtitles before advancing.
    await page.waitForTimeout(1150);
  }
  // Keep the same real stream and worker processing the static final frame.
  let remaining = dwellMs;
  if (remaining > 30_000) report.dwell = [];
  while (remaining > 30_000) {
    await page.waitForTimeout(30_000);
    remaining -= 30_000;
    report.dwell.push({...await readState(), gcHeapBytes: await heap()});
  }
  await page.waitForTimeout(remaining);
  const runningEnd = await readState();
  report.continuous = {ms: runningEnd.at - runningAt, hosts: runningEnd.hosts};
  assert.equal(runningEnd.hosts, 2, 'stable capture must keep one replacement worker');
  report.heap.continuous = await heap();
  await crash({id: 'second-recovery', lines: ['The last train left the platform a few minutes before midnight.']}, phase === 'after');
  // Force a new failure before the replacement has had time to prove it is stable.
  await page.evaluate(() => window.__crossTab.crash());
  await retry.waitFor({timeout: 12000});
  const failed = await readState();
  await page.waitForTimeout(2400);
  assert.deepEqual(await readState().then(s => [s.hosts, s.alive, s.caption]), [failed.hosts, [], failed.caption]);
  report.burst = failed;
  await page.evaluate(() => { window.__ocrStress.failInit = true; });
  await retry.click();
  await retry.waitFor({timeout: 12000});
  const initFailure = await readState();
  assert.deepEqual(initFailure.alive, []);
  assert.match(initFailure.caption, /midnight/);
  report.initFailure = initFailure;
  await retry.click();
  const manual = await setFrame({id: 'manual-retry', lines: ['The river flows under the stone bridge.']});
  await observe(manual, 20000);
  assert.equal(manual.complete, true);
  await page.screenshot({path: dir + '/capture.png'});
  const opened = context.waitForEvent('page');
  await button(page, '开启独立悬浮窗').click();
  const pip = await opened;
  await button(pip, '展开独立悬浮窗').click();
  await button(pip, '学习字幕单词 river').waitFor({timeout: 15000});
  await button(pip, '学习字幕单词 river').click();
  await pip.locator('.mini-meaning').first().waitFor();
  await pip.screenshot({path: dir + '/pip.png'});
  await button(pip, '关闭悬浮窗词卡').click();
  const pipClosed = pip.waitForEvent('close');
  await button(pip, '关闭独立悬浮窗').click();
  await pipClosed;
  await button(page, '停止共享').click();
  report.firstTracks = await page.evaluate(() => window.__crossTab.tracks());
  assert.deepEqual(report.firstTracks, [['ended']]);
  await button(page, '阅读空间').click();
  await page.getByRole('tab', {name: '字幕摘录', exact: true}).click();
  report.history = {
    reappearing: await button(page, initial.expected).count(),
    firstRecovery: await button(page, report.fixtures[1].expected).count(),
    staticLong: await button(page, fixtures.at(-1).lines[0]).count(),
  };
  assert.deepEqual(report.history, {reappearing: 2, firstRecovery: 1, staticLong: 1});
  await source.close();
  source = await openSource();
  const next = await setFrame({id: 'new-source', lines: ['A different video starts at noon.']});
  await button(page, '字幕学习').click();
  await start();
  await observe(next, 18000);
  assert.equal(next.complete, true);
  const newPip = context.waitForEvent('page');
  await button(page, '开启独立悬浮窗').click();
  const child = await newPip;
  const childClosed = child.waitForEvent('close');
  await page.screenshot({path: dir + '/second-source.png'});
  const state = await page.evaluate(() => {
    const {jobs, lifecycle, maxAlive, hosts, alive} = window.__ocrStress;
    return {jobs, lifecycle, maxAlive, hosts, alive: [...alive], tracks: window.__crossTab.tracks()};
  });
  Object.assign(report, state);
  report.heap.restarted = await heap();
  await page.close();
  await childClosed;
  report.ownerClosesPiP = true;
  for (const row of report.fixtures) {
    const first = report.jobs.find(job => job.action === 'recognize' && job.crop?.marker === row.marker && job.replyAt !== undefined);
    row.firstOcr = first ?? null;
    if (first) {
      const {x, y, width, height} = first.crop;
      row.cropCovered = row.ink.every(box => x <= box.left && y <= box.top && x + width >= box.right && y + height >= box.bottom);
      row.firstExact = normalize(first.text) === row.expected;
    }
    if (row.complete) row.displayLatencyMs = row.observed.at - row.from.at;
  }
  const stable = report.fixtures.filter(row => !row.short && !row.mixed);
  assert.deepEqual(stable.filter(row => !row.complete || !row.firstExact || !row.cropCovered).map(row => row.id), [],
    'stable English fixtures must be complete on the first OCR, inside the ROI, and complete in the UI');
  assert.equal(report.maxAlive, 1);
  assert.deepEqual(report.errors, []);
  assert.deepEqual(report.external, []);
  report.pass = true;
} catch (error) {
  report.failure = error.stack;
  process.exitCode = 1;
} finally {
  await browser.close();
  await writeFile(dir + '/result.json', JSON.stringify(report, null, 2) + '\n');
}
console.log({phase, pass: report.pass, faults: report.faults, continuous: report.continuous, failure: report.failure});
