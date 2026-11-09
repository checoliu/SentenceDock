import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {readFile,writeFile} from 'node:fs/promises';
import {gzipSync,gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {queries} from './lib/v0316-query.mjs';
const root=process.argv[2]??'.test-tools/v0340';
const old=JSON.parse(gunzipSync(await readFile('docs/v0338/frozen-results.json.gz'))).sets.after;
const s=await createServer({configFile:false,server:{middlewareMode:true,ws:false},appType:'custom'});
const sha=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
try{
 const {dict,details}=await queries(s),{buildWordPresentation}=await s.ssrLoadModule('/src/word-presentation.ts');
 const {dictionaryPronunciations}=await s.ssrLoadModule('/src/word-details.ts');
 const rows=[];
 for(const x of old){
  const raw=await dict.lookup(x.word,x.sentence),detail=await details.lookup(x.word,raw.lemmas),p=buildWordPresentation(raw,detail,x.sentence,'人工笔记原樣');
  const cs=['core','common','special'].flatMap(t=>p.precision[t].flatMap(g=>g.concepts.map(c=>({tier:t,pos:g.pos,id:c.id,text:c.text,definition:c.definition,sourceIdentities:c.senses.map(z=>z.sourceIdentity)}))));
  assert.deepEqual(JSON.parse(JSON.stringify(cs)),x.concepts,x.id+' context projection at actual formal HEAD');
  assert.deepEqual(JSON.parse(JSON.stringify(p.contextMatch??null)),x.match,x.id+' match at actual formal HEAD');
  assert.equal(sha(raw),x.invariants.raw);assert.equal(sha(detail),x.invariants.details);assert.equal(sha(p.sourceRecords),x.invariants.source);assert.equal(sha(p.semanticAssociations),x.invariants.associations);
  rows.push({id:x.id,word:x.word,sentence:x.sentence,raw,detail,presentation:p,sourceDigest:sha(p.sourceRecords),ipaDigest:sha(dictionaryPronunciations(detail,x.word))});
 }
 await writeFile(root+'/all76.json.gz',gzipSync(JSON.stringify({baseline:'e4e14f413095e3c8da1d7088a0d91688a1f6ebda',rows})));console.log({n:rows.length,identicalToV0339:true});
}finally{await s.close();}
