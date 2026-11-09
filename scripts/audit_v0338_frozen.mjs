import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {createServer} from 'vite';
import {queries} from './lib/v0316-query.mjs';
const [root]=process.argv.slice(2);assert.ok(root);
const bytes=await readFile('docs/v0338/independent-60.json');
const hash=v=>createHash('sha256').update(typeof v==='string'||Buffer.isBuffer(v)?v:JSON.stringify(v)).digest('hex');
assert.equal(hash(bytes),(await readFile('docs/v0338/independent-60.sha256','utf8')).split(/\s/)[0]);
const gold=JSON.parse(bytes);assert.equal(gold.rows.length,76);
const out={baseline:'4bd02470968b8da83be03ff61c39fc85f2b878cc',goldHash:hash(bytes),sets:{},changes:[]};
const s=await createServer({configFile:false,server:{middlewareMode:true,ws:false},appType:'custom'});
try{
 for(const [phase,src]of [['before','/.test-tools/v0338/baseline/src'],['after','/src']]){
  const {dict,details}=await queries(s,src),{buildWordPresentation}=await s.ssrLoadModule(src+'/word-presentation.ts');
  const {dictionaryPronunciations}=await s.ssrLoadModule(src+'/word-details.ts'),{contextualPhonemes}=await s.ssrLoadModule(src+'/speech/contextual-phonemes.ts');
  const rows=[];
  for(const x of gold.rows){
   const word=x.surface,raw=await dict.lookup(word,x.sentence),detail=await details.lookup(word,raw.lemmas),p=buildWordPresentation(raw,detail,x.sentence,'人工笔记原樣');
   const concepts=['core','common','special'].flatMap(t=>p.precision[t].flatMap(g=>g.concepts.map(c=>({tier:t,pos:g.pos,id:c.id,text:c.text,definition:c.definition,sourceIdentities:c.senses.map(s=>s.sourceIdentity)}))));
   rows.push({id:x.id,word,sentence:x.sentence,lemmas:raw.lemmas,forms:p.inflections,first:concepts[0]??null,concepts,match:p.contextMatch??null,candidatePOS:p.candidatePos??null,note:p.meaningContextNote,sourceRecords:p.sourceRecords,
    ipa:dictionaryPronunciations(detail,word),routes:Object.fromEntries(['us','gb'].map(a=>[a,contextualPhonemes(word,p.contextMatch?.reading,a)??null])),
    invariants:{raw:hash(raw),details:hash(detail),source:hash(p.sourceRecords),associations:hash(p.semanticAssociations),ipa:hash(dictionaryPronunciations(detail,word)),manual:p.manual,members:hash(['core','common','special'].flatMap(t=>p.precision[t].flatMap(g=>g.concepts)).concat(p.precision.review).flatMap(c=>c.senses.map(s=>s.sourceIdentity)).sort())}});
  }
  out.sets[phase]=rows;
 }
 for(const [i,row]of out.sets.after.entries()){
  const old=out.sets.before[i];assert.equal(row.id,old.id);assert.deepEqual(row.invariants,old.invariants,row.id+' immutable facts');
  if(JSON.stringify([row.first,row.concepts,row.match,row.candidatePOS])!==JSON.stringify([old.first,old.concepts,old.match,old.candidatePOS]))out.changes.push({id:row.id,word:row.word,before:old.first,after:row.first,beforeMatch:old.match,afterMatch:row.match});
 }
 await writeFile(root+'/frozen-results.json.gz',gzipSync(JSON.stringify(out)));await writeFile(root+'/frozen-changes.json',JSON.stringify(out.changes,null,2)+'\n');console.log({n:gold.rows.length,changes:out.changes.map(x=>x.id)});
}finally{await s.close();}
