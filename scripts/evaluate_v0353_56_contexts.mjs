import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {gzipSync,gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {createServer} from 'vite';
import {queries} from './lib/v0316-query.mjs';
const root=process.argv[2];assert.ok(root);
const reviewChanges=new Set((process.env.SD_QA_REVIEW_CHANGES??'').split(',').filter(Boolean));
const old60=JSON.parse(await readFile('docs/v0346/independent-gold.json')).items;
const fresh=JSON.parse(await readFile('docs/v0342/independent-gold.json')).items;
const gold=JSON.parse(await readFile('docs/v0338/independent-60.json')).rows;
const historical=JSON.parse(gunzipSync(await readFile('docs/v0338/regressions.json.gz'))).sets.after;
const recent40=JSON.parse(await readFile('docs/v0352/blind-gold.json')).items,recent20=JSON.parse(await readFile('docs/v0350/check-gold.json')).items;
const sets={recent40:recent40.map(x=>({id:x.id,word:x.target,sentence:x.sentence})),recent20:recent20.map(x=>({id:x.id,word:x.target,sentence:x.sentence})),old60:old60.map(x=>({id:x.id,word:x.target,sentence:x.sentence})),known100:fresh.map(x=>({id:x.id,word:x.target,sentence:x.sentence})),development:gold.map(x=>({id:x.id,word:x.surface,sentence:x.sentence})),historical:historical.historical,holdout:historical.holdout};
const sha=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const s=await createServer({configFile:false,server:{middlewareMode:true,ws:false},appType:'custom'}),out={baseline:'633c37310a3692b46fda59145bdd5f2e6cad7607',sets:{},changes:[]};
try{
 for(const[phase,src]of [['before','/.test-tools/v0353/baseline/src'],['after','/src']]){
  const {dict,details}=await queries(s,src),{buildWordPresentation,suggestedLemma}=await s.ssrLoadModule(src+'/word-presentation.ts'),{dictionaryPronunciations}=await s.ssrLoadModule(src+'/word-details.ts'),{contextualPhonemes}=await s.ssrLoadModule(src+'/speech/contextual-phonemes.ts');
  out.sets[phase]={};
  for(const[set,inputs]of Object.entries(sets)){
   assert.ok(Array.isArray(inputs),set);const rows=[];
   for(const x of inputs){
    const raw=await dict.lookup(x.word,x.sentence),detail=await details.lookup(x.word,raw.lemmas),p=buildWordPresentation(raw,detail,x.sentence,'人工保留原筆記');
    const concepts=['core','common','special'].flatMap(t=>p.precision[t].flatMap(g=>g.concepts.map(c=>({tier:t,pos:g.pos,id:c.id,text:c.text,definition:c.definition,sourceIdentities:c.senses.map(s=>s.sourceIdentity)}))));
    const members=concepts.flatMap(c=>c.sourceIdentities).concat(p.precision.review.flatMap(c=>c.senses.map(s=>s.sourceIdentity))).sort();
    rows.push({id:x.id,word:x.word,sentence:x.sentence,lemmas:raw.lemmas,suggestedLemma:suggestedLemma(p)??null,first:concepts[0],concepts,match:p.contextMatch??null,candidatePOS:p.candidatePos??null,note:p.meaningContextNote,sourceRecords:p.sourceRecords,ipa:dictionaryPronunciations(detail,x.word),routes:Object.fromEntries(['us','gb'].map(a=>[a,contextualPhonemes(x.word,p.contextMatch?.reading,a)??null])),invariants:{raw:sha(raw),details:sha(detail),source:sha(p.sourceRecords),links:sha(p.semanticAssociations),members:sha(members),ipa:sha(dictionaryPronunciations(detail,x.word)),manual:p.manual,review:sha(p.precision.review)}});
   }
   out.sets[phase][set]=rows;
  }
 }
 for(const set of Object.keys(sets))for(const[i,r]of out.sets.after[set].entries()){
  const b=out.sets.before[set][i];assert.equal(r.id,b.id);const aFacts={...r.invariants},bFacts={...b.invariants};if(reviewChanges.has(r.word)){delete aFacts.review;delete bFacts.review;}assert.deepEqual(aFacts,bFacts,set+' '+r.id+' immutable facts');
  if(b.match?.senseMatched)assert.ok(r.match?.senseMatched&&r.first.id===b.first.id,set+' '+r.id+' existing confirmed sense');
  if(b.match?.reading?.status==='matched')assert.deepEqual(r.match?.reading,b.match.reading,set+' '+r.id+' confirmed reading');
  assert.deepEqual(r.routes,b.routes,set+' '+r.id+' original phoneme route');
  if(sha([r.first,r.match,r.candidatePOS,r.suggestedLemma])!==sha([b.first,b.match,b.candidatePOS,b.suggestedLemma]))out.changes.push({set,id:r.id,word:r.word,sentence:r.sentence,before:b.first,after:r.first,beforePOS:b.candidatePOS,afterPOS:r.candidatePOS,beforeMatch:b.match,afterMatch:r.match,beforeLemma:b.suggestedLemma,afterLemma:r.suggestedLemma});
 }
 await writeFile(root+'/comparison.json.gz',gzipSync(JSON.stringify(out)));await writeFile(root+'/changes.json',JSON.stringify(out.changes,null,2)+'\n');console.log({sets:Object.fromEntries(Object.entries(sets).map(([k,x])=>[k,x.length])),changed:out.changes.map(x=>[x.set,x.id,x.word])});
}finally{await s.close();}
