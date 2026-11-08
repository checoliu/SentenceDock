import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const [root,phase]=process.argv.slice(2);assert.ok(root&&['before','after'].includes(phase));
const fixtures=JSON.parse(await readFile('docs/v0335/fixtures.json')),ports=JSON.parse(await readFile(root+'/ports.json'));
const base='http://127.0.0.1:'+ports[phase],out=root+'/ocr-'+phase;
await mkdir(out,{recursive:true});
const {chromium}=await import(process.env.SENTENCEDOCK_PLAYWRIGHT||'playwright');
const browser=await chromium.launch({channel:'chrome',headless:true});
const report={phase,samples:[],external:[],errors:[],scope:'Three original PNGs and full-image 1280x220 fixed ROI; real local English Tesseract and current production line filter. Not a native-screen test or automatic ROI measurement.'};
try{
 const context=await browser.newContext();await context.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():(report.external.push(r.request().url()),r.abort()));
 const page=await context.newPage();page.on('pageerror',e=>report.errors.push(e.message));await page.goto(base+'/ocr-benchmark.html');await page.addScriptTag({url:base+'/__qa-tesseract.js'});
 for(const id of ['14-mixed2','22-serif2','32-mixed4']){
  const image=await readFile(root+'/ocr-original/'+id+'.png'),fixture=fixtures.samples.find(f=>f.id===id);
  const actual=await page.evaluate(async image=>{
   if(!window.__mixedEngine){window.__mixedEngine=await Tesseract.createWorker('eng',1,{workerPath:location.origin+'/ocr/worker.min.js',corePath:location.origin+'/ocr/core/',langPath:location.origin+'/ocr/',workerBlobURL:false,cacheMethod:'none',gzip:true});await window.__mixedEngine.setParameters({tessedit_pageseg_mode:'6',preserve_interword_spaces:'1'});}
   const img=new Image();img.src='data:image/png;base64,'+image;await img.decode();
   const canvas=document.createElement('canvas');canvas.width=img.width;canvas.height=img.height;canvas.getContext('2d').drawImage(img,0,0);
   const at=performance.now(),{data}=await window.__mixedEngine.recognize(canvas.toDataURL(),{},{text:true,blocks:true});
   const lines=(data.blocks??[]).flatMap(b=>b.paragraphs.flatMap(p=>p.lines));
   const output=window.__subtitleBench.filterLines(data.text,data.confidence,lines);
   return {raw:data.text,confidence:data.confidence,lines,output,ms:performance.now()-at,crop:{x:0,y:0,width:canvas.width,height:canvas.height}};
  },image.toString('base64'));
  const chineseIndex=fixture.lines.indexOf(fixture.chinese),lineEvidence=actual.lines.map(line=>{
   const symbols=line.words.flatMap(w=>w.symbols??[]).filter(s=>/^[A-Za-z]$/.test(s.text));
   const capitals=symbols.filter(s=>/^[A-Z]$/.test(s.text)).length,square=symbols.filter(s=>{const w=s.bbox.x1-s.bbox.x0,h=s.bbox.y1-s.bbox.y0;return h>0&&w/h>=.8&&w/h<=1.2;}).length;
   return {text:line.text,confidence:line.confidence,bbox:line.bbox,expectedLineIndex:Math.round(((line.bbox.y0+line.bbox.y1)/2-40)/58),letterCount:symbols.length,capitalRatio:capitals/symbols.length,squareRatio:square/symbols.length,excluded:actual.output.excludedLines.includes(line.text.trim())};
  });
  const retainedEnglish=lineEvidence.filter(l=>l.expectedLineIndex!==chineseIndex&&!l.excluded).map(l=>l.text.trim()).join(' ').replace(/\s+/g,' ').trim();
  const englishExcluded=lineEvidence.filter(l=>l.expectedLineIndex!==chineseIndex&&l.excluded);
  const chineseRetained=lineEvidence.filter(l=>l.expectedLineIndex===chineseIndex&&!l.excluded&&/[A-Za-z]/.test(l.text));
  assert.equal(retainedEnglish,fixture.english);assert.deepEqual(englishExcluded,[]);
  await writeFile(out+'/'+id+'.png',image);
  report.samples.push({id,fixture,imageSHA:createHash('sha256').update(image).digest('hex'),...actual,lineEvidence,englishExact:true,chineseRetained});
 }
 await page.evaluate(()=>window.__mixedEngine.terminate());assert.deepEqual(report.errors,[]);assert.deepEqual(report.external,[]);report.executionPass=true;
 report.qualityPass=report.samples.every(s=>!s.chineseRetained.length);
}finally{await browser.close();await writeFile(out+'/result.json',JSON.stringify(report,null,2)+'\n');}
console.log({phase,executionPass:report.executionPass,qualityPass:report.qualityPass,samples:report.samples.map(s=>({id:s.id,english:s.englishExact,chineseLeak:s.chineseRetained.length}))});
