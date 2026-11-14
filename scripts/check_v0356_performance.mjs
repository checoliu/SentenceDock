import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';

const {chromium} = await import(process.env.SENTENCEDOCK_PLAYWRIGHT || 'playwright');
const ports = JSON.parse(await readFile(process.env.SD_QA_PORTS || '.test-tools/v0321-ports.json'));
const cases = JSON.parse(await readFile('docs/v0321/cases.json'));
const ids = ['lead-metal','record-verb','present-gift','object-verb','read-perfect','wind-clock','live-verb','use-noun','bank-deposit','recorded-perfect'];
const samples = ids.map(id=>cases.find(sample=>sample.id===id));
samples.push({id:'held-hand',word:'held',sentence:'The toddler held a warm cup with both hands.'},{id:'round-boxing',word:'round',sentence:'The boxer returned to his corner when the bell ended the second round.'});
ids.push('held-hand','round-boxing');
const browser = await chromium.launch({channel:'chrome',headless:true});
const report = {
  browser:browser.version(),
  conditions:'Same local static handler, Chrome and samples. Cold is the first lookup in a fresh browser context. Hot is the same word and sentence with a warm result cache. OS cache is retained. No audio or OCR work overlaps the benchmark.',
  ids, errors:[], external:[], modes:{},
};
function stats(values) {
  const sorted = values.toSorted((a,b)=>a-b);
  return {n:sorted.length,p50:sorted[Math.ceil(sorted.length*.5)-1],p95:sorted[Math.ceil(sorted.length*.95)-1],max:sorted.at(-1)};
}
try {
  for (const mode of ['contextual','neutral']) {
    report.modes[mode]={};
    for (const phase of ['before','after']) {
      const base='http://127.0.0.1:'+ports[phase];
      const cold=[],hot=[],long=[];
      let gcHeapBytes;
      const resources=[],sustained=[];
      let heapAfterSustained;
      for (const [index,sample] of samples.entries()) {
        const context=await browser.newContext();
        try {
          await context.route('**/*',route=>{
            if(new URL(route.request().url()).origin===base) return route.continue();
            report.external.push(route.request().url());
            return route.abort();
          });
          const page=await context.newPage();
          page.on('pageerror',e=>report.errors.push(e.message));
          await page.goto(base+'/dictionary-benchmark.html');
          await page.waitForFunction(()=>window.__dictionaryBench);
          await page.evaluate(()=>{
            window.__long=[];
            new PerformanceObserver(list=>window.__long.push(...list.getEntries().map(e=>e.duration))).observe({type:'longtask'});
          });
          const lookup = (word,sentence) => page.evaluate(([w,s])=>window.__dictionaryBench.lookup(w,s),[word,mode==='contextual'?sentence:'']);
          cold.push((await lookup(sample.word,sample.sentence)).ms);
          for(let i=0;i<5;i++) hot.push((await lookup(sample.word,sample.sentence)).ms);
          if(index===samples.length-1) {
            for (const {word,sentence} of samples) await lookup(word,sentence);
            const cdp=await context.newCDPSession(page);
            await cdp.send('HeapProfiler.collectGarbage');
            gcHeapBytes=(await cdp.send('Runtime.getHeapUsage')).usedSize;
            if(process.env.SD_QA_STABILITY){
              for(let run=0;run<12;run++)for(const {word,sentence} of samples)sustained.push((await lookup(word,sentence)).ms);
              await cdp.send('HeapProfiler.collectGarbage');
              heapAfterSustained=(await cdp.send('Runtime.getHeapUsage')).usedSize;
            }
          }
          long.push(...await page.evaluate(()=>window.__long));
          resources.push(await page.evaluate(()=>{
            const entries=performance.getEntriesByType('resource');
            return {count:entries.length,transferBytes:entries.reduce((n,e)=>n+e.transferSize,0),
              lastEndMs:Math.max(0,...entries.map(e=>e.responseEnd))};
          }));
        } finally {
          await context.close();
        }
      }
      report.modes[mode][phase]={cold:stats(cold),hot:stats(hot),gcHeapBytes,resources,...(sustained.length?{sustained:stats(sustained),heapAfterSustained}:{}),longTasks:{n:long.length,max:Math.max(0,...long)}};
    }
  }
  assert.deepEqual(report.errors,[]);
  assert.deepEqual(report.external,[]);
  report.pass=true;
} catch(error) {
  report.failure=error.stack;
  process.exitCode=1;
} finally {
  await browser.close();
  await writeFile(process.env.SD_QA_PERF || 'docs/v0321/performance.json',JSON.stringify(report,null,2)+'\n');
}
console.log(JSON.stringify(report,null,2));
