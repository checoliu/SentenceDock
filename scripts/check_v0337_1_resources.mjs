// Serial, isolated resource probe. Does not launch servers or download models.
// SENTENCEDOCK_PLAYWRIGHT=/absolute/path/to/playwright/index.mjs \
//   node scripts/check_v0337_1_resources.mjs before .test-tools/v0337-1
// Repeat with after. Set SD_QA_ASSERT_RELEASE=1 only after the release policy is frozen.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';

const [phase, rootArg] = process.argv.slice(2);
assert.ok(['before', 'after'].includes(phase) && rootArg, 'Usage: script before|after test-root');
const root = resolve(rootArg), ports = JSON.parse(await readFile(join(root, 'ports.json'), 'utf8'));
assert.ok(Number.isInteger(ports[phase]) && ports[phase] > 0 && ports[phase] < 65536);
const origin = 'http://127.0.0.1:' + ports[phase];
const out = resolve(process.env.SD_QA_OUT || join(root, phase + '-resources'));
const assertRelease = process.env.SD_QA_ASSERT_RELEASE === '1';
assert.ok(!assertRelease || phase === 'after', 'Release assertions are after-only and opt-in.');
await mkdir(out, {recursive: true});
const {chromium} = await import(process.env.SENTENCEDOCK_PLAYWRIGHT || 'playwright');
const files = {'config.json': 44, 'tokenizer.json': 3497, 'tokenizer_config.json': 113, 'onnx/model_quantized.onnx': 92361116};
const report = {
  phase, origin, startedAt: Date.now(), assertRelease, conditions: [], samples: [], errors: [], resourceErrors: [], blockedRequests: [],
  measurement: {
    resourceSamplesPerStage: 1, browser: 'Fresh temporary Chrome per condition; isolated nonpersistent contexts.',
    network: 'Only this phase origin is allowed. Existing local __test-model fixtures only.',
    memory: 'Sum of RSS for this browser CDP process IDs; not private/unique memory or whole-machine pressure. GC JS heap is the main page only and excludes Worker/WASM/native audio.',
    cpu: 'Absolute live-process CPU sum; interval lower bound uses surviving/new process IDs. Exited processes can contribute unobserved CPU.',
    workers: 'Instrumented application Worker alive means not explicitly terminated. Separately, this owned main page Playwright dedicated Worker create/close events and page.workers() show observable lifecycle. Internal ORT/Tesseract nested workers are not enumerated. Neither terminate nor close proves physical RSS reclamation.',
    timing: 'Trusted QA-button click event to successful AudioBufferSourceNode.start call; scheduling, not speaker onset or human perception.',
    hiding: 'Synthetic main-document visibility getters plus visibilitychange, real PiP document and trusted button click. Not macOS background throttling or native always-on-top validation.',
    duration: 'Small serial probe, typically 1-2 minutes; no soak, leak proof, 8GB-device certification, or human listening.',
  },
};
let active;
const button = (page, name) => page.getByRole('button', {name, exact: true});

function systemSummary() {
  if (process.platform !== 'darwin') return {available: false, reason: 'macOS summary commands unavailable'};
  const run = (cmd, args) => execFileSync(cmd, args, {encoding: 'utf8', timeout: 3000});
  try {
    const vm = run('vm_stat', []), pageBytes = Number(vm.match(/page size of (\d+) bytes/)?.[1]);
    const count = label => Number(vm.match(new RegExp(label + ':\\s+(\\d+)'))?.[1] || 0);
    const swap = run('sysctl', ['-n', 'vm.swapusage']);
    const size = key => {const m = swap.match(new RegExp(key + '\\s*=\\s*([\\d.]+)([KMGTP])')); return m ? Number(m[1]) * 1024 ** ('KMGTP'.indexOf(m[2]) + 1) : null;};
    return {available: true, pageBytes, freeBytes: count('Pages free') * pageBytes, inactiveBytes: count('Pages inactive') * pageBytes,
      wiredBytes: count('Pages wired down') * pageBytes, compressedPhysicalBytes: count('Pages occupied by compressor') * pageBytes,
      pageouts: count('Pageouts'), swapins: count('Swapins'), swapouts: count('Swapouts'),
      swap: {totalBytes: size('total'), usedBytes: size('used'), freeBytes: size('free')}};
  } catch (error) {return {available: false, reason: error.message.split('\n')[0]};}
}

async function openCondition(id, consent, preload) {
  const browser = await chromium.launch({channel: 'chrome', headless: true});
  active = {browser};
  const context = await browser.newContext({viewport: {width: 1440, height: 980}, reducedMotion: 'reduce', serviceWorkers: 'block'});
  Object.assign(active, {context});
  const condition = {id, consent, initialPreload: preload, browser: browser.version(), stages: [], screenshotFiles: [], dedicatedWorkerEvents: []};
  report.conditions.push(condition);
  context.on('page', page => page.on('pageerror', error => report.errors.push({condition: id, message: error.message})));
  context.on('response', response => {if (response.status() >= 400) {const url = new URL(response.url());report.resourceErrors.push({condition: id, path: url.pathname, status: response.status()});}});
  context.on('requestfailed', request => {if (request.failure()?.errorText !== 'net::ERR_ABORTED') {const url = new URL(request.url());report.resourceErrors.push({condition: id, path: url.pathname, reason: request.failure()?.errorText});}});
  await context.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin === origin) return route.continue();
    report.blockedRequests.push({condition: id, url: url.origin + url.pathname});
    return route.abort();
  });
  await context.addInitScript(({origin}) => {
    if (location.origin !== origin) return;
    const q = window.__resourceQA = {workers: [], requests: [], replies: [], starts: [], clicks: [], resumes: [], longTasks: [], faults: [], complete: 0, contexts: new Set()};
    const NativeWorker = window.Worker;
    window.Worker = class extends NativeWorker {
      constructor(url, ...options) {
        super(url, ...options);
        const pathname = new URL(String(url), location.href).pathname;
        const row = {index: q.workers.length + 1, kind: pathname.includes('kokoro.worker') ? 'speech' : pathname.includes('ocr-host') ? 'ocr' : 'other', path: pathname, createdAt: performance.now(), terminatedAt: null};
        q.workers.push(row);
        row.aliveOnCreate = q.workers.filter(w => w.terminatedAt === null).length;
        row.sameKindAliveOnCreate = q.workers.filter(w => w.kind === row.kind && w.terminatedAt === null).length;
        const post = this.postMessage.bind(this), terminate = this.terminate.bind(this);
        this.postMessage = (job, ...rest) => {
          if (row.kind === 'speech') q.requests.push({worker: row.index, id: job.id, text: job.text, voice: job.voice, action: job.action || 'generate', at: performance.now()});
          return post(job, ...rest);
        };
        this.terminate = () => {row.terminatedAt ??= performance.now(); return terminate();};
        this.addEventListener('message', event => {
          if (row.kind !== 'speech') return;
          const {id, error, cold, loadMs, generateMs, workerTimings} = event.data;
          q.replies.push({worker: row.index, id, error, cold, loadMs, generateMs, workerTimings, at: performance.now()});
        });
      }
    };
    const resume = AudioContext.prototype.resume;
    AudioContext.prototype.resume = async function(...args) {
      q.contexts.add(this); const before = this.state, at = performance.now();
      try {return await resume.apply(this, args);} finally {q.resumes.push({at, doneAt: performance.now(), before, state: this.state});}
    };
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function(...args) {
      const value = start.apply(this, args);
      q.contexts.add(this.context);
      q.starts.push({at: performance.now(), contextState: this.context.state, sampleRate: this.buffer?.sampleRate, frames: this.buffer?.length, duration: this.buffer?.duration, offset: args[1] || 0});
      return value;
    };
    try {new PerformanceObserver(list => q.longTasks.push(...list.getEntries().map(e => ({at: e.startTime, duration: e.duration})))).observe({type: 'longtask', buffered: true});} catch {}
    q.snapshot = () => ({at: performance.now(), timeOrigin: performance.timeOrigin, visibility: document.visibilityState, hidden: document.hidden,
      workers: q.workers, requests: q.requests, replies: q.replies, starts: q.starts, clicks: q.clicks, resumes: q.resumes, longTasks: q.longTasks, faults: q.faults,
      contexts: [...q.contexts].map(c => ({state: c.state, sampleRate: c.sampleRate, baseLatency: c.baseLatency, outputLatency: c.outputLatency})),
      workerCounts: Object.fromEntries(['speech', 'ocr', 'other'].map(kind => {const rows = q.workers.filter(w => w.kind === kind);return [kind, {created: rows.length, alive: rows.filter(w => w.terminatedAt === null).length, maxAlive: Math.max(0, ...rows.map(w => w.sameKindAliveOnCreate))}];}))});
  }, {origin});
  const page = await context.newPage();
  let dedicatedWorkerId = 0;
  page.on('worker', worker => {
    const id = ++dedicatedWorkerId, url = worker.url();
    condition.dedicatedWorkerEvents.push({event: 'created', id, url, at: Date.now()});
    worker.on('close', () => condition.dedicatedWorkerEvents.push({event: 'closed', id, url, at: Date.now()}));
  });
  Object.assign(active, {page, condition});
  await page.goto(origin + '/__test-model/config.json');
  await page.evaluate(async ({files, consent, preload}) => {
    const cache = await caches.open('sentence-dock-kokoro-q8-v1');
    for (const [file, size] of Object.entries(files)) {
      const response = await fetch('/__test-model/' + file), data = await response.arrayBuffer();
      if (!response.ok || data.byteLength !== size) throw Error('Invalid existing local model fixture: ' + file);
      if (file.endsWith('.onnx')) {
        const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', data))].map(x => x.toString(16).padStart(2, '0')).join('');
        if (hash !== 'fbae9257e1e05ffc727e951ef9b9c98418e6d79f1c9b6b13bd59f5c9028a1478') throw Error('Local model fixture hash mismatch');
      }
      await cache.put('/speech/models/kokoro/' + file, new Response(data, {headers: {'x-sentence-dock-verified': String(size)}}));
    }
    localStorage.setItem('sentence-dock.speech.v1', JSON.stringify({engine: 'kokoro', consent, preload, cacheMB: 0, usVoice: 'af_heart', gbVoice: 'bf_emma', speed: 'normal'}));
  }, {files, consent, preload});
  const cdp = await context.newCDPSession(page), system = await browser.newBrowserCDPSession();
  Object.assign(active, {cdp, system});
  await snapshot('fixture-seeded-before-app');
  await page.goto(origin + '/ocr-benchmark.html');
  await page.waitForFunction(() => window.__subtitleBench?.speech());
  await page.waitForTimeout(800);
  condition.environment = await page.evaluate(() => ({isolated: crossOriginIsolated, logicalCores: navigator.hardwareConcurrency, deviceMemory: navigator.deviceMemory, userAgent: navigator.userAgent}));
  return active;
}

async function snapshot(name) {
  const {page, cdp, system, condition} = active;
  await cdp.send('HeapProfiler.collectGarbage');
  const usage = await cdp.send('Runtime.getHeapUsage'), {processInfo} = await system.send('SystemInfo.getProcessInfo');
  const ids = processInfo.map(p => Number(p.id));
  assert.ok(ids.length && ids.every(id => Number.isSafeInteger(id) && id > 0));
  const rss = new Map();
  const output = execFileSync('ps', ['-o', 'pid=,rss=', '-p', ids.join(',')], {encoding: 'utf8', timeout: 3000});
  for (const line of output.trim().split('\n')) {const [id, kb] = line.trim().split(/\s+/).map(Number);if (id && Number.isFinite(kb)) rss.set(id, kb * 1024);}
  const processes = processInfo.map(p => ({pid: Number(p.id), type: p.type, rssBytes: rss.get(Number(p.id)) ?? null, cpuSeconds: p.cpuTime}));
  const diagnostic = await page.evaluate(() => window.__resourceQA?.snapshot?.() || null);
  const audioCache = await page.evaluate(() => window.__subtitleBench?.speechCacheStats?.() || null);
  const workerUrls = page.workers().map(worker => worker.url());
  const playwrightWorkers = {count: workerUrls.length, urls: workerUrls,
    speechCount: workerUrls.filter(url => url.includes('kokoro.worker')).length,
    ocrCount: workerUrls.filter(url => url.includes('ocr-host')).length,
    events: condition.dedicatedWorkerEvents.map(event => ({...event}))};
  const row = {name, at: Date.now(), jsHeapAfterGCBytes: usage.usedSize, jsHeapTotalBytes: usage.totalSize, processes,
    rssBytes: processes.reduce((sum, p) => sum + (p.rssBytes || 0), 0), cpuLiveSumSeconds: processes.reduce((sum, p) => sum + p.cpuSeconds, 0),
    byType: {}, diagnostic, playwrightWorkers, audioCache, system: systemSummary()};
  for (const p of processes) {const group = row.byType[p.type] ??= {count: 0, rssBytes: 0, cpuLiveSumSeconds: 0};group.count++;group.rssBytes += p.rssBytes || 0;group.cpuLiveSumSeconds += p.cpuSeconds;}
  const previous = condition.stages.at(-1);
  if (previous) {
    const old = new Map(previous.processes.map(p => [p.pid, p])), current = new Set(ids);
    row.interval = {ms: row.at - previous.at, rssDeltaBytes: row.rssBytes - previous.rssBytes,
      cpuSecondsLowerBound: processes.reduce((sum, p) => sum + Math.max(0, p.cpuSeconds - (old.get(p.pid)?.cpuSeconds || 0)), 0),
      vanishedPids: previous.processes.filter(p => !current.has(p.pid)).map(p => p.pid), addedPids: processes.filter(p => !old.has(p.pid)).map(p => p.pid)};
  }
  condition.stages.push(row);
  return row;
}

async function screenshot(name, page = active.page) {
  const file = name + '.png';
  await page.screenshot({path: join(out, file), fullPage: true});
  active.condition.screenshotFiles.push(file);
}

async function setPreload(value) {
  const {page} = active;
  await button(page, '数据与设置').click();
  const settings = page.getByRole('article', {name: '声音设置'});
  const disclosure = settings.locator('.speech-cache-settings');
  if (!await disclosure.evaluate(el => el.open)) await disclosure.locator('summary').click();
  await settings.getByRole('checkbox', {name: /^空闲准备/}).setChecked(value);
  await page.waitForFunction(value => window.__subtitleBench.speech()?.preferences.preload === value, value);
}

async function waitWarm(from) {
  await active.page.waitForFunction(from => {
    const q = window.__resourceQA, jobs = q.requests.slice(from).filter(j => j.action === 'warm');
    return jobs.length && jobs.every(j => q.replies.some(r => r.worker === j.worker && r.id === j.id && !r.error));
  }, from, {timeout: 30000});
}

async function installPlayButton(target = active.page) {
  // The closure stays in the owner JS realm even when the native button is in PiP.
  const child = target !== active.page;
  await active.page.evaluate(({child}) => {
    const doc = child ? window.documentPictureInPicture?.window?.document : document;
    if (!doc) throw Error('Native Document PiP document unavailable');
    if (doc.getElementById('sd-resource-play')) return;
    const button = doc.createElement('button');button.id = 'sd-resource-play';button.textContent = 'QA 播放并采样';
    button.style.cssText = 'position:fixed;right:6px;top:48px;z-index:2147483647;background:white;color:black;padding:8px';
    button.onclick = event => {
      const q = window.__resourceQA, input = window.__resourceInput;
      q.clicks.push({at: performance.now(), trusted: event.isTrusted, active: navigator.userActivation.isActive, child, ...input});
      Promise.resolve(window.__subtitleBench.speak(input.text, input.voice)).catch(error => q.faults.push(error.message)).finally(() => q.complete++);
    };
    doc.body.append(button);
  }, {child});
}

async function play(id, text, voice, category, target = active.page) {
  const {page} = active;
  await installPlayButton(target);
  const before = await page.evaluate(input => {window.__resourceInput = input;const q = window.__resourceQA;return {starts: q.starts.length, jobs: q.requests.length, replies: q.replies.length, complete: q.complete};}, {text, voice});
  await target.locator('#sd-resource-play').click();
  await page.waitForFunction(n => window.__resourceQA.starts.length > n, before.starts, {timeout: 90000});
  await page.waitForFunction(n => window.__resourceQA.complete > n, before.complete, {timeout: 90000});
  const result = await page.evaluate(before => {
    const q = window.__resourceQA, click = q.clicks.at(-1), start = q.starts.at(-1), state = window.__subtitleBench.speech();
    return {click, start, clickToScheduleMs: start.at - click.at, jobs: q.requests.slice(before.jobs), replies: q.replies.slice(before.replies), metrics: state?.metrics, diagnostic: state?.diagnostic, timeOrigin: performance.timeOrigin};
  }, before);
  assert.ok(result.click.trusted && result.click.active, id + ': trusted user activation');
  assert.equal(result.start.contextState, 'running', id + ': running AudioContext');
  assert.equal(result.start.sampleRate, 24000);
  assert.ok(result.start.frames > 100 && Number.isFinite(result.clickToScheduleMs));
  assert.equal(result.diagnostic?.engine, 'kokoro', id + ': no silent system fallback');
  assert.equal(result.diagnostic?.voice, voice);
  report.samples.push({id, text, voice, category, ...result});
  await page.evaluate(() => window.__subtitleBench.stopSpeech());
  return result;
}

async function closeCondition() {
  if (!active) return;
  const current = active;active = undefined;
  try {
    if (current.page && !current.page.isClosed()) await current.page.evaluate(() => {clearInterval(window.__resourceSceneTimer);window.__subtitleBench?.stopSpeech();for (const track of window.__resourceOwnedTracks || []) track.stop();});
  } catch {}
  try {await current.context?.close();} finally {await current.browser.close();}
}

function summarize() {
  const percentile = (rows, q) => {const values = rows.map(r => r.clickToScheduleMs).sort((a, b) => a - b);return values.length ? values[Math.max(0, Math.ceil(values.length * q) - 1)] : null;};
  report.scheduleSummary = Object.fromEntries([...new Set(report.samples.map(r => r.category))].map(category => {
    const rows = report.samples.filter(r => r.category === category);
    return [category, {n: rows.length, p50Ms: percentile(rows, .5), p95Ms: percentile(rows, .95), voices: [...new Set(rows.map(r => r.voice))]}];
  }));
}

try {
  await openCondition('no-consent-no-warm', false, true);
  const unconsented = await snapshot('no-consent-no-warm');
  assert.equal(unconsented.diagnostic.workerCounts.speech.created, 0);
  assert.equal(unconsented.diagnostic.starts.length, 0);
  await screenshot('no-consent-no-warm');
  await closeCondition();

  await openCondition('authorized-lifecycle', true, false);
  const cold = await snapshot('authorized-not-warmed');
  assert.equal(cold.diagnostic.workerCounts.speech.created, 0);
  assert.equal(cold.diagnostic.starts.length, 0);
  await screenshot('authorized-not-warmed');
  const warmFrom = cold.diagnostic.requests.length;
  await setPreload(true);
  await waitWarm(warmFrom);
  const warmed = await snapshot('explicit-preload-enabled-warm-complete');
  assert.equal(warmed.diagnostic.workerCounts.speech.created, 1);
  assert.equal(warmed.diagnostic.starts.length, 0);
  assert.ok(warmed.diagnostic.requests.every(j => j.action === 'warm'));
  await screenshot('warm-complete');

  const inputs = ['beautiful', 'understood', 'We preserve the forest.', 'Please keep this window open.'];
  for (const [i, text] of inputs.entries()) for (const voice of ['af_heart', 'bf_emma']) await play('new-' + i + '-' + voice, text, voice, 'new-word-or-sentence');
  await snapshot('after-eight-real-new-us-gb-word-sentence-plays');
  for (const [i, text] of inputs.entries()) for (const voice of ['af_heart', 'bf_emma']) {
    const result = await play('cached-' + i + '-' + voice, text, voice, 'memory-replay');
    assert.equal(result.jobs.length, 0, 'cached replay must not infer');
  }
  await snapshot('after-eight-cache-replays');

  await setPreload(false);
  await active.page.waitForTimeout(350);
  const disabled = await snapshot('preload-disabled-after-warm');
  if (assertRelease) assert.equal(disabled.diagnostic.workerCounts.speech.alive, 0, 'explicitly disabled preload releases runtime');
  await screenshot('preload-disabled');
  await active.page.waitForTimeout(2500);
  const disabledStable = await snapshot('preload-disabled-after-warm-stable-2500ms');
  if (assertRelease) assert.equal(disabledStable.playwrightWorkers.speechCount, 0, 'owned speech dedicated Worker closed; no physical RSS claim');
  const disabledCacheInputs = [{text: 'beautiful', voice: 'af_heart'}, {text: 'understood', voice: 'bf_emma'}];
  for (const [i, {text, voice}] of disabledCacheInputs.entries()) {
    const result = await play('preload-disabled-cache-' + i, text, voice, 'preload-disabled-memory-cache');
    assert.equal(result.jobs.length, 0, 'disabled preload cached audio must not infer');
  }
  const disabledCached = await snapshot('preload-disabled-after-two-us-gb-cache-plays');
  if (phase === 'after') {
    assert.equal(disabledCached.diagnostic.workerCounts.speech.created, disabledStable.diagnostic.workerCounts.speech.created, 'cached playback while disabled must not create an application speech Worker');
    const createdSpeech = row => row.playwrightWorkers.events.filter(event => event.event === 'created' && event.url.includes('kokoro.worker')).length;
    assert.equal(createdSpeech(disabledCached), createdSpeech(disabledStable), 'cached playback while disabled must not create a Playwright dedicated speech Worker');
  }
  const reopenFrom = disabled.diagnostic.requests.length;
  await setPreload(true);
  if (assertRelease) await waitWarm(reopenFrom);
  else await active.page.waitForTimeout(900);
  await snapshot('preload-reenabled');
  await play('after-reopen-new-us', 'carefully', 'af_heart', 'after-reopen-new');
  await play('after-reopen-new-gb', 'carefully', 'bf_emma', 'after-reopen-new');
  const reopened = await snapshot('after-reopen-and-explicit-new-generation');
  if (assertRelease) assert.equal(reopened.diagnostic.workerCounts.speech.created, disabled.diagnostic.workerCounts.speech.created + 1);
  assert.equal(reopened.diagnostic.workerCounts.speech.maxAlive, 1, 'one owned speech worker at a time');

  const {page, context} = active;
  await button(page, '字幕学习').click();
  await page.evaluate(() => window.__subtitleBench.draw('We preserve the forest.'));
  await button(page, '开始共享画面').click();
  await page.waitForFunction(() => window.__subtitleBench.data.jobs.some(j => ['locate', 'recognize'].includes(j.action) && j.text.trim()), null, {timeout: 45000});
  const childCreated = context.waitForEvent('page', {timeout: 10000});
  await button(page, '开启独立悬浮窗').click();
  const pip = await childCreated;
  await pip.getByRole('main', {name: '独立字幕学习窗'}).waitFor();
  await pip.setViewportSize({width: 420, height: 500});
  await button(pip, '展开独立悬浮窗').click();
  await snapshot('real-ocr-and-native-pip-ready');
  const workAt = await page.evaluate(() => {
    let n = 0;window.__resourceSceneTimer = setInterval(() => window.__subtitleBench.draw(++n % 2 ? 'The forest is waiting for the rain.' : 'Please preserve the forest for tomorrow.'), 250);
    return performance.now();
  });
  for (const voice of ['af_heart', 'bf_emma']) await play('ocr-pip-' + voice, 'The quiet river runs beside the forest.', voice, 'ocr-pip-concurrent-new', pip);
  await page.evaluate(() => clearInterval(window.__resourceSceneTimer));
  const work = await page.evaluate(at => ({ocr: window.__subtitleBench.data.jobs.filter(j => j.at + j.ms >= at), profiles: window.__subtitleBench.profiles(), states: window.__subtitleBench.states()}), workAt);
  const inferenceIntervals = report.samples.filter(s => s.category === 'ocr-pip-concurrent-new').flatMap(s => s.replies.flatMap(reply => {
    const timing = reply.workerTimings;
    return timing?.inferenceStartedAt === undefined ? [] : [{start: timing.inferenceStartedAt - s.timeOrigin, end: timing.inferenceFinishedAt - s.timeOrigin}];
  }));
  report.concurrent = {...work, inferenceIntervals, overlappingOcr: work.ocr.filter(j => ['locate', 'recognize'].includes(j.action) && inferenceIntervals.some(t => j.at <= t.end && j.at + j.ms >= t.start))};
  report.concurrent.observedOverlap = report.concurrent.overlappingOcr.length > 0;
  await snapshot('after-real-ocr-plus-pip-speech');
  await screenshot('ocr-main');
  await screenshot('ocr-native-pip', pip);

  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', {configurable: true, get: () => 'hidden'});
    Object.defineProperty(document, 'hidden', {configurable: true, get: () => true});
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await snapshot('synthetic-main-hidden-native-pip-open');
  for (const voice of ['af_heart', 'bf_emma']) await play('hidden-pip-' + voice, 'beautiful', voice, 'synthetic-hidden-pip-cache', pip);
  await screenshot('synthetic-hidden-pip', pip);
  await page.evaluate(() => {delete document.visibilityState;delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));});
  await snapshot('main-visibility-restored');
  await screenshot('main-restored');
  await button(pip, '关闭独立悬浮窗').click();
  await button(page, '停止共享').click();
  await snapshot('ocr-stopped-pip-closed');

  // One additional bounded warm/disable cycle after the original workload.
  // Before retains its runtime when disabled; after may close and reinitialize it.
  await setPreload(false);
  await page.waitForTimeout(2500);
  const cycleStart = await snapshot('bounded-repeat-initial-disable-stable-2500ms');
  if (assertRelease) assert.equal(cycleStart.playwrightWorkers.speechCount, 0);
  await setPreload(true);
  if (assertRelease) await waitWarm(cycleStart.diagnostic.requests.length);
  else await page.waitForTimeout(900);
  await snapshot('bounded-repeat-preload-reenabled');
  await setPreload(false);
  await page.waitForTimeout(2500);
  const cycleEnd = await snapshot('bounded-repeat-disabled-stable-2500ms');
  if (assertRelease) assert.equal(cycleEnd.playwrightWorkers.speechCount, 0);
  assert.equal(report.errors.length, 0, 'No page errors');
  assert.equal(report.resourceErrors.length, 0, 'No failed resources');
  assert.equal(report.blockedRequests.length, 0, 'No off-origin requests');
  for (const condition of report.conditions) for (const stage of condition.stages) {
    if (!stage.diagnostic) continue; // A JSON fixture document may have no app instrumentation.
    assert.ok(stage.diagnostic.faults.length === 0, 'No QA playback errors');
    assert.ok(stage.diagnostic.replies.every(reply => !reply.error), 'No speech Worker error replies');
  }
  report.pass = true;
} catch (error) {
  report.pass = false;report.failure = error.stack;process.exitCode = 1;
  if (active?.page && !active.page.isClosed()) {
    try {await snapshot('failure');await screenshot('failure');} catch {}
    // Diagnostic only: retain the original failing 2500ms assertion above.
    // Worker.terminate(), Chrome close events and RSS reclamation are separate.
    if(process.env.SD_QA_RELEASE_FOLLOWUP==='1'){
      const from=Date.now();
      while(active.page.workers().some(w=>w.url().includes('kokoro.worker'))&&Date.now()-from<10000)await active.page.waitForTimeout(250);
      report.releaseFollowup={limitMs:10000,waitMs:Date.now()-from,closed:!active.page.workers().some(w=>w.url().includes('kokoro.worker')),originalFailureRetained:true};
      await snapshot('after-failure-close-observation');
    }
  }
} finally {
  await closeCondition().catch(error => {report.cleanupFailure = error.message;report.pass = false;process.exitCode = 1;});
  summarize();report.finishedAt = Date.now();report.elapsedMs = report.finishedAt - report.startedAt;
  await writeFile(join(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({phase, pass: report.pass, samples: report.samples.length, elapsedMs: report.elapsedMs, failure: report.failure?.split('\n')[0], output: join(out, 'report.json')}));
}
