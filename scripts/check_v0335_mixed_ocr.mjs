import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const [root,phase]=process.argv.slice(2);
assert.ok(root&&['before','after'].includes(phase));
const fixtures=JSON.parse(await readFile('docs/v0335/fixtures.json'));
const ports=JSON.parse(await readFile(root+'/ports.json'));
const origin='http://127.0.0.1:'+ports[phase],out=root+'/'+phase+'/mixed';
const {chromium}=await import(process.env.SENTENCEDOCK_PLAYWRIGHT||'playwright');
const browser=await chromium.launch({channel:'chrome',headless:true});
const report={phase,browser:browser.version(),fixtureSHA:createHash('sha256').update(JSON.stringify(fixtures)).digest('hex'),external:[],errors:[],samples:[]};
try{
 await mkdir(out+'/frames',{recursive:true});
 const context=await browser.newContext();
 await context.route('**/*',r=>{if(new URL(r.request().url()).origin===origin)return r.continue();report.external.push(r.request().url());return r.abort();});
 const page=await context.newPage();page.on('pageerror',e=>report.errors.push(e.message));
 await page.goto(origin+'/ocr-benchmark.html');await page.addScriptTag({url:origin+'/__qa-tesseract.js'});
 for(const fixture of fixtures.samples){
 const result=await page.evaluate(async({fixture,phase})=>{
  if(!window.__mixedEngine){window.__mixedEngine=await Tesseract.createWorker('eng',1,{workerPath:location.origin+'/ocr/worker.min.js',corePath:location.origin+'/ocr/core/',langPath:location.origin+'/ocr/',workerBlobURL:false,cacheMethod:'none',gzip:true});await window.__mixedEngine.setParameters({tessedit_pageseg_mode:'6',preserve_interword_spaces:'1'});}
  const canvas=document.createElement('canvas');canvas.width=1280;canvas.height=220;const c=canvas.getContext('2d');
  c.fillStyle=fixture.bright?'#ede1c9':'#101a17';c.fillRect(0,0,1280,220);
  if(fixture.busy){for(let x=0;x<1280;x+=14){c.fillStyle=x%28?'#23332c':'#142820';c.fillRect(x,0,7,220);}}
  c.fillStyle=fixture.bright?'#172c24':'#fffefa';c.textAlign='center';c.font=(fixture.bold?'bold ':'')+fixture.size+'px '+fixture.font;
  fixture.lines.forEach((s,i)=>c.fillText(s,640,55+i*58));
  const image=canvas.toDataURL('image/png').split(',')[1],at=performance.now();
  const {data}=await window.__mixedEngine.recognize(canvas.toDataURL(),{},{text:true,blocks:true});
  const elapsedMs=performance.now()-at;
  const lines=(data.blocks??[]).flatMap(b=>b.paragraphs.flatMap(p=>p.lines));
  const selected=phase==='after'?window.__subtitleBench.filterLines(data.text,data.confidence,lines):{text:data.text,confidence:data.confidence,excludedLines:[]};
  return {image,elapsedMs,raw:data.text,confidence:data.confidence,lines,selected};
 },{fixture,phase});
 await writeFile(out+'/frames/'+fixture.id+'.png',Buffer.from(result.image,'base64'));delete result.image;
 const {lines:ocrLines,...details}=result;
 report.samples.push({...fixture,...details,ocrLines});
 }
 await page.evaluate(()=>window.__mixedEngine.terminate());
 if(phase==='after'){
  await page.evaluate(()=>window.__subtitleBench.draw('We are leaving after lunch.'));
  await page.getByRole('button',{name:'字幕学习',exact:true}).click();
  await page.getByRole('button',{name:'开始共享画面',exact:true}).click();
  await page.waitForFunction(()=>window.__subtitleBench.states().some(s=>/已锁定/.test(s.trackingNotice??'')),null,{timeout:20000});
  await page.evaluate(()=>{window.__mixedAssemblyStart=window.__subtitleBench.data.assembly.length;window.__subtitleBench.draw('We are leaving after lunch.\n我们午饭后出发。');});
  await page.waitForFunction(()=>document.querySelector('.capture-caption')?.textContent==='We are leaving after lunch.',null,{timeout:20000});
  await page.waitForTimeout(3000);
  report.transitionObservations=await page.evaluate(()=>window.__subtitleBench.data.assembly.slice(window.__mixedAssemblyStart));
  assert.ok(report.transitionObservations.length>0);
  assert.deepEqual([...new Set(report.transitionObservations.map(r=>r.raw.trim()))],['We are leaving after lunch.'],'No intermediate Chinese fragments in the accepted transition');
  await page.screenshot({path:out+'/mixed-ui.png'});
  await page.getByRole('button',{name:'停止共享',exact:true}).click();
  report.mixedUI=true;
 }

 const normal=text=>text.replace(/\s+/g,' ').trim();
 const excludedEnglish=[];
 let chineseLines=0,chineseLeaked=0;
 for(const row of report.samples){
  const chineseIndex=row.chinese?row.lines.indexOf(row.chinese):-1;
  const retained=row.lines.map(()=>[]);
  const rawLines=row.ocrLines;
  for(const line of rawLines){
    const i=Math.round(((line.bbox.y0+line.bbox.y1)/2-40)/58);
    const removed=row.selected.excludedLines.includes(line.text.trim());
    if(i<0||i>=row.lines.length)continue;
    if(i===chineseIndex){if(!removed&&/[A-Za-z]/.test(line.text))chineseLeaked++;}
    else {if(removed)excludedEnglish.push({id:row.id,text:line.text});else retained[i].push(line.text);}
  }
  if(chineseIndex>=0)chineseLines++;
  row.englishActual=normal(retained.flatMap((lines,i)=>i===chineseIndex?[]:lines).join(' '));
  row.englishExact=row.englishActual===normal(row.english);
 }
 report.quality={chineseLines,chineseLeaked,excludedEnglish,englishCases:report.samples.filter(r=>r.english).length,englishExact:report.samples.filter(r=>r.english&&r.englishExact).length};
 assert.deepEqual(excludedEnglish,[],'Do not exclude the fixture English lines');
 if(phase==='after'){
  const before=JSON.parse(await readFile(root+'/before/mixed/result.json'));
  assert.equal(before.fixtureSHA,report.fixtureSHA);
  assert.ok(report.quality.chineseLeaked<before.quality.chineseLeaked,'Reduce verified Chinese-line contamination');
  assert.deepEqual(report.samples.map(row=>[row.id,row.englishActual]),before.samples.map(row=>[row.id,row.englishActual]),'Preserve each English OCR result');
 }
 assert.deepEqual(report.errors,[]);assert.deepEqual(report.external,[]);report.pass=true;
}catch(error){report.failure=error.stack;process.exitCode=1;}finally{await browser.close();await writeFile(out+'/result.json',JSON.stringify(report,null,2)+'\n');}
console.log({phase,pass:report.pass,samples:report.samples.length,failure:report.failure});
