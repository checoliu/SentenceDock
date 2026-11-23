import {createHash} from 'node:crypto';
import {readFile,writeFile,mkdir,open} from 'node:fs/promises';
import {performance} from 'node:perf_hooks';
import {createServer} from 'vite';
import {queries} from './lib/v0316-query.mjs';

const archive='artifacts/dictionary-full-audit/run-20261114-final';
const retained='artifacts/SentenceDock-Final-Upload/02-Semantic-Failures.jsonl';
const output='artifacts/chinese-meaning-quality';
const [mode,phase]=process.argv.slice(2);
if(!['sample','full'].includes(mode)||!['before','after'].includes(phase))throw new Error('Usage: node scripts/check-chinese-meaning-quality.mjs sample|full before|after');
await mkdir(output,{recursive:true});
const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const write=(file,value)=>writeFile(output+'/'+file,JSON.stringify(value,null,2)+'\n');
const server=await createServer({configFile:false,server:{middlewareMode:true,ws:false},appType:'custom'});
try{
 const {dict,details}=await queries(server);
 const {buildWordPresentation}=await server.ssrLoadModule('/src/word-presentation.ts');
 const {wordBucket}=await server.ssrLoadModule('/src/lexicon-assets.ts');
 const {miniMeaningPreference,miniMeaningText}=await server.ssrLoadModule('/src/mini-meanings.ts');
 const {displayRows}=await server.ssrLoadModule('/src/meaning-display.ts');
 async function lookup(word,sentence=''){
  const raw=await dict.lookup(word,sentence);
  const detail=await details.lookup(word,raw.lemmas);
  return {raw,detail,model:buildWordPresentation(raw,detail,sentence)};
 }
 const visible=(model,sentence)=>{
  const preference=miniMeaningPreference(model,sentence);
  const group=preference.groups[0],sense=group&&displayRows(group.concepts)[0];
  return sense?{pos:group.pos,id:sense.id,text:miniMeaningText(group,sense.text,!!preference.pos),definition:sense.definition,sources:sense.senses.map(s=>s.sourceIdentity)}:null;
 };
 if(mode==='sample'){
  const source=(await readFile(retained,'utf8')).trim().split('\n').map(JSON.parse).filter(row=>row.type==='checkable_reference_context');
  if(source.length!==279||new Set(source.map(r=>r.id)).size!==279)throw new Error('Frozen inputs must have 279 distinct results');
  const words='a able across account bank big book bring build call can care carry case charge close could current cut day fall feel fine first follow get go good hand hard have head hold interest kind last lead learn leave let life light live long look make match May mean mind move need next note open part place plant play point port present put read real record right round run say see set show side sit sound spring stand start state still stop take talk tell thing think time turn use view walk want watch way well wind work world yield'.split(' ');
  const cases=source.map(({id,data})=>({id,word:data.targetWord,sentence:data.sentence,historical:{text:data.actualChinese,pos:data.actualPOS,id:data.actualSense,status:data.firstMeaningStatus,expectedChinese:data.expectedChinese}}));
  for(const word of words)cases.push({id:'default:'+word,word,sentence:''});
  let extra=[];
  try{extra=JSON.parse(await readFile('tests/fixtures/chinese-meaning-quality.json','utf8')).cases;}catch(e){if(e.code!=='ENOENT')throw e;}
  cases.push(...extra.map(c=>({...c,id:'checked:'+c.id})));
  const discovery=new Set('current plant spring bank charge run set lead present case interest light right could can account record May'.split(' '));
  const rows=[],durations=[];
  for(const item of cases){
   const start=performance.now(),{raw,detail,model}=await lookup(item.word,item.sentence);
   durations.push(performance.now()-start);
   const current=visible(model,item.sentence);
   const fullCore=model.precision.core.map(g=>({pos:g.pos,first:displayRows(g.concepts)[0]?.text}));
   rows.push({...item,first:current,fullCore,context:model.contextSelection?.status,
    fingerprints:{details:hash(detail),sources:hash(model.sourceRecords),associations:hash(model.semanticAssociations),reading:hash(model.contextMatch?.reading??null)},
    ...(item.id.startsWith('default:')&&discovery.has(item.word)?{
      tiers:Object.fromEntries(['core','common','special'].map(t=>[t,model.precision[t].flatMap(g=>g.concepts.slice(0,35).map(c=>({pos:g.pos,id:c.id,text:c.text,definition:c.definition,proof:c.senses.map(s=>({identity:s.sourceIdentity,count:s.taggedCount}))})))])),
      evidence:detail?.entries.filter(e=>['simple','ewn'].includes(e.source)).flatMap(e=>e.senses.slice(0,45).map(s=>({word:e.word,pos:e.pos,source:e.source,id:s.id,definition:s.definition,examples:s.examples.map(x=>x.text),tags:s.tags,frames:s.frames}))),
      roots:raw.lemmas
    }:{})});
  }
  // Warm measurements include the same input order and one measured repeat immediately after each request.
  const warm=[];
  for(const c of cases){await lookup(c.word,c.sentence);const t=performance.now();await lookup(c.word,c.sentence);warm.push(performance.now()-t);}
  const stats=values=>{const a=[...values].sort((x,y)=>x-y);return Object.fromEntries([50,95,99].map(n=>['p'+n,a[Math.ceil(a.length*n/100)-1]]));};
  await write('sample-'+phase+'.json',{inputHash:hash(source.map(r=>r.id)),rows,performance:{cases:cases.length,mixed:stats(durations),repeat:stats(warm),memory:process.memoryUsage()}});
  console.log({referenceCases:source.length,total:rows.length,phase});
 }else{
  const words=JSON.parse(await readFile(archive+'/input.json','utf8'));
  const inventory=JSON.parse(await readFile(archive+'/01-inventory.json','utf8'));
  if(new Set(words).size!==words.length||hash(words)!==inventory.inputSha256)throw new Error('Frozen index integrity check failed');
  const ordered=words.map(word=>({word,bucket:wordBucket(word)})).sort((a,b)=>a.bucket.localeCompare(b.bucket)||a.word.localeCompare(b.word));
  const frequency=JSON.parse(await readFile('docs/v0313/wordlists.json','utf8')).lists.frequency10000;
  const priority=new Map(frequency.map((w,i)=>[w,i+1]));
  const queue=[],coverageFile=await open(output+'/word-coverage-'+phase+'.tsv','w');
  let coverageRows=[];
  await coverageFile.write('word\trawHan\tusableHan\tcoreHan\tsourceRecords\tissues\n');
  const count={processed:0,rawHan:0,usableHan:0,coreHan:0,noUsableChinese:0,error:0,sourceOccurrences:0,independentEnglishDefinitionLinks:0,rankedFirst:0,firstWithHistoricalSenseCount:0};
  const errors=[],pos={},issues={},lemmas=new Set(),identities=new Set();
  const hist=new Uint32Array(12001),han=/\p{Script=Han}/u,bad=/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffd]/;
  const t=performance.now();
  let peakRSS=0,peakHeap=0;
  const tally=(map,key)=>{map[key]=(map[key]??0)+1;};
  for(const {word} of ordered){
   const start=performance.now();
   try{
    const {raw,model}=await lookup(word),records=model.sourceRecords;
    const rawHan=records.some(s=>han.test(s.gloss));if(rawHan)count.rawHan++;
    const eligible=[...model.precision.core,...model.precision.common,...model.precision.special];
    const usable=g=>g.concepts.some(c=>han.test(c.text)&&!bad.test(c.text));
    const usableHan=eligible.some(usable),coreHan=model.precision.core.some(usable);
    if(usableHan)count.usableHan++;else count.noUsableChinese++;
    if(coreHan)count.coreHan++;
    const flags=[];
    if(!usableHan)flags.push('no-display-Chinese');
    if(records.some(s=>bad.test(s.gloss)))flags.push('control-or-replacement');
    if(records.length&&records.every(s=>!s.sourceSense))flags.push('no-source-definition');
    if(model.precision.review.length)flags.push('quarantined-candidates');
    coverageRows.push([word,+rawHan,+usableHan,+coreHan,records.length,flags.join('|')].join('\t'));
    if(flags.length&&priority.has(word))queue.push({word,rank:priority.get(word),flags});
    const lead=eligible[0]?.concepts[0];
    if(lead){count.rankedFirst++;if(lead.senses.some(s=>typeof s.taggedCount==='number'))count.firstWithHistoricalSenseCount++;}
    for(const s of records){
     identities.add(s.identity);lemmas.add(s.word);count.sourceOccurrences++;
     if(s.sourceSense)count.independentEnglishDefinitionLinks++;
     tally(pos,s.pos);
     if(!han.test(s.gloss))tally(issues,'sourceWithoutHan');
     if(bad.test(s.gloss))tally(issues,'controlOrReplacement');
     if(!s.sourceId||!s.license)tally(issues,'missingSourceMetadata');
    }
    for(const c of model.precision.review)tally(issues,c.reason);
    if(raw.unavailableSources?.length||model.details?.unavailableSources?.length){count.error++;errors.push({word,sources:[...(raw.unavailableSources??[]),...(model.details?.unavailableSources??[])]});}
   }catch(error){count.error++;errors.push({word,error:String(error)});}
   if(coverageRows.length>=1000){await coverageFile.write(coverageRows.join('\n')+'\n');coverageRows=[];}
   count.processed++;hist[Math.min(12000,Math.round((performance.now()-start)*10))]++;
   if(count.processed%1000===0){const m=process.memoryUsage();peakRSS=Math.max(peakRSS,m.rss);peakHeap=Math.max(peakHeap,m.heapUsed);}
   if(count.processed%20000===0)console.log(JSON.stringify({words:count.processed,total:words.length,elapsedSeconds:Math.round((performance.now()-t)/1000)}));
  }
  if(coverageRows.length)await coverageFile.write(coverageRows.join('\n')+'\n');
  await coverageFile.close();
  await write('priority-'+phase+'.json',queue.sort((a,b)=>a.rank-b.rank));
  const percentile=n=>{let sum=0;return hist.findIndex(x=>(sum+=x)>=count.processed*n/100)/10;};
  await write('full-'+phase+'.json',{...count,total:words.length,inputHash:hash(words),uniqueSourceHeadwords:lemmas.size,uniqueSourceIdentities:identities.size,posOccurrences:pos,issues,errors,performance:{elapsedMs:performance.now()-t,p50:percentile(50),p95:percentile(95),p99:percentile(99),peakRSS,peakHeap},semantics:'Structure and usable display only. No independently verified meaning claim.'});
  console.log({phase,...count});
 }
}finally{await server.close();}
