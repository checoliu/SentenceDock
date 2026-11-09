import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {createServer} from 'vite';
import {queries} from './lib/v0316-query.mjs';
const [root]=process.argv.slice(2);assert.ok(root);
const read=async p=>JSON.parse(await readFile(p));
const sha=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const bytes=await readFile('docs/v0337-1/holdout.json');
assert.equal(createHash('sha256').update(bytes).digest('hex'),(await readFile('docs/v0337-1/holdout.sha256','utf8')).split(/\s/)[0]);
const held=JSON.parse(bytes);assert.equal(held.cases.length,36);
const old=[];
for(const file of ['docs/v0321/cases.json','docs/v03224/held-out.json'])for(const [index,row]of (await read(file)).entries())old.push({...row,id:file+':'+index,corpus:file});
for(const file of ['docs/v03226/held-out.tsv','docs/v0330/held-out.tsv','docs/v0333/held-out.tsv']){
 const lines=(await readFile(file,'utf8')).trim().split('\n').filter(x=>!x.startsWith('#'));
 for(const [index,line]of lines.entries()){
  const parts=line.split('|'),word=parts[0],sentence=parts.at(-1);
  // Later five-column fixtures start with an ID rather than the word.
  old.push({id:file+':'+index,corpus:file,word:file.includes('v03226')?word:parts[1],sentence});
 }
}
for(const row of (await read('docs/v0337/scenarios.json')).contextSamples)old.push({...row,id:'v0337:'+row.id,corpus:'v0337'});
const server=await createServer({configFile:false,server:{middlewareMode:true,ws:false},appType:'custom'});
const output={baseline:'4bd02470968b8da83be03ff61c39fc85f2b878cc',holdoutHash:createHash('sha256').update(bytes).digest('hex'),historicalRows:old.length,historicalUnique:new Set(old.map(r=>r.word+'|'+r.sentence)).size,sets:{},changes:[]};
try{
 for(const [phase,src]of [['before','/.test-tools/v0338/baseline/src'],['after','/src']]){
  const {dict,details}=await queries(server,src),{buildWordPresentation}=await server.ssrLoadModule(src+'/word-presentation.ts'),{dictionaryPronunciations}=await server.ssrLoadModule(src+'/word-details.ts');
  const run=async sample=>{
   const word=sample.surface??sample.word,raw=await dict.lookup(word,sample.sentence),detail=await details.lookup(word,raw.lemmas),view=buildWordPresentation(raw,detail,sample.sentence,'保留手寫');
   const g=view.precision.core[0],c=g?.concepts[0];
   const members=['core','common','special'].flatMap(t=>view.precision[t].flatMap(g=>g.concepts)).concat(view.precision.review).flatMap(c=>c.senses.map(s=>s.sourceIdentity)).sort();
   return {id:sample.id,word,sentence:sample.sentence,first:{pos:g?.pos??null,id:c?.id??null,text:c?.text??null,sourceFacts:view.sourceRecords.filter(s=>c?.senses.some(x=>x.sourceIdentity===s.identity))},
    match:view.contextMatch??null,candidatePOS:view.candidatePos??null,forms:view.inflections,
    concepts:['core','common','special'].flatMap(t=>view.precision[t].flatMap(g=>g.concepts.map(c=>({tier:t,pos:g.pos,id:c.id,text:c.text,sourceIdentities:c.senses.map(s=>s.sourceIdentity)})))),
    manual:view.manual,sourceRecords:view.sourceRecords,
    invariants:{raw:sha(raw),details:sha(detail),source:sha(view.sourceRecords),links:sha(view.semanticAssociations),ipa:sha(dictionaryPronunciations(detail,word)),members:sha(members)}};
  };
  const rows={historical:[],holdout:[]};
  for(const row of old){assert.ok(row.word&&row.sentence);rows.historical.push(await run(row));}
  for(const row of held.cases)rows.holdout.push(await run(row));
  output.sets[phase]=rows;
 }
 for(const set of ['historical','holdout'])for(const [i,row]of output.sets.after[set].entries()){
  const prior=output.sets.before[set][i];assert.equal(row.id,prior.id);assert.deepEqual(row.invariants,prior.invariants,row.id+' facts/IPA/concept membership');assert.equal(row.manual,prior.manual);
  if(prior.match?.senseMatched){assert.equal(row.match?.senseMatched,true,row.id+' lost confirmed sense');assert.equal(row.first.id,prior.first.id,row.id+' changed previously confirmed source');}
  if(prior.match?.reading?.status==='matched')assert.deepEqual(row.match?.reading,prior.match.reading,row.id+' lost/changed existing matched reading');
  const changed=['first','match','candidatePOS','concepts'].filter(k=>JSON.stringify(row[k])!==JSON.stringify(prior[k]));
  if(changed.length)output.changes.push({set,id:row.id,word:row.word,sentence:row.sentence,changed,before:{first:prior.first,match:prior.match},after:{first:row.first,match:row.match}});
 }
 await writeFile(root+'/regressions.json.gz',gzipSync(JSON.stringify(output)));
 await writeFile(root+'/changes.json',JSON.stringify({historicalRows:output.historicalRows,historicalUnique:output.historicalUnique,changes:output.changes},null,2)+'\n');
 console.log({historical:output.historicalRows,unique:output.historicalUnique,holdout:held.cases.length,changes:output.changes.map(c=>[c.set,c.id,c.word])});
}finally{await server.close();}
