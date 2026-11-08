import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {createServer} from 'vite';
import {queries} from './lib/v0316-query.mjs';
const [phase,root]=process.argv.slice(2);
assert.ok(['before','after'].includes(phase)&&root);
const gold=JSON.parse(await readFile('docs/v0337/scenarios.json'));
const review=JSON.parse(await readFile('docs/v0337/developer-review.json'));
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const server=await createServer({configFile:false,server:{middlewareMode:true,ws:false},appType:'custom'});
try{
 const {dict,details}=await queries(server);
 const {buildWordPresentation}=await server.ssrLoadModule('/src/word-presentation.ts');
 const {dictionaryPronunciations}=await server.ssrLoadModule('/src/word-details.ts');
 const rows=[];
 for(const sample of gold.contextSamples){
  const raw=await dict.lookup(sample.word,sample.sentence),detail=await details.lookup(sample.word,raw.lemmas);
  const view=buildWordPresentation(raw,detail,sample.sentence,'保留手寫'),first=view.precision.core[0];
  const compact=layer=>layer.map(g=>({pos:g.pos,label:g.label,concepts:g.concepts.map(c=>({id:c.id,text:c.text,tier:c.tier,reason:c.reason,sourceIdentities:c.senses.map(s=>s.sourceIdentity)}))}));
  rows.push({...sample,reviewClass:review.rows.find(r=>r.id===sample.id).reviewClass,
   first:{pos:first?.pos,text:first?.concepts[0]?.text},surface:sample.word,lemmas:raw.lemmas,forms:view.inflections,
   contextMatch:view.contextMatch??null,manual:view.manual,core:compact(view.precision.core),common:compact(view.precision.common),special:compact(view.precision.special),
   ipa:dictionaryPronunciations(detail,sample.word),sourceRecords:view.sourceRecords,
   hashes:{raw:hash(raw),detail:hash(detail),sources:hash(view.sourceRecords),links:hash(view.semanticAssociations),ipa:hash(dictionaryPronunciations(detail,sample.word))},
   ...(review.rows.find(r=>r.id===sample.id).reviewClass==='unsuitable-first-meaning'?{raw,detail}:{}),
  });
 }
 if(phase==='after'){
  const old=JSON.parse(await readFile(root+'/before.json'));
  for(const [i,row]of rows.entries()){
   assert.equal(row.id,old.rows[i].id);assert.deepEqual(row.hashes,old.rows[i].hashes,row.id+' immutable facts');assert.equal(row.manual,old.rows[i].manual);
  }
 }
 await writeFile(root+'/'+phase+'.json',JSON.stringify({phase,total:rows.length,rows},null,2)+'\n');
 console.log(rows.map(r=>({id:r.id,word:r.word,first:r.first,reading:r.contextMatch?.reading?.status,sense:r.contextMatch?.senseMatched})));
}finally{await server.close();}
