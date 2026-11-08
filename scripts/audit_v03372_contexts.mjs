import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {createServer} from 'vite';
import {queries} from './lib/v0316-query.mjs';
const [root,phase,src='/src']=process.argv.slice(2);assert.ok(root&&phase);
const gold=JSON.parse(await readFile('docs/v0337-1/holdout.json'));
const old=JSON.parse(await readFile('docs/v0337/scenarios.json'));
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const server=await createServer({configFile:false,server:{middlewareMode:true,ws:false},appType:'custom'});
try{
 const {dict,details}=await queries(server,src),{buildWordPresentation}=await server.ssrLoadModule(src+'/word-presentation.ts');
 const {dictionaryPronunciations}=await server.ssrLoadModule(src+'/word-details.ts');
 const {contextualPhonemes}=await server.ssrLoadModule(src+'/speech/contextual-phonemes.ts');
 const rows=[];
 for(const sample of [...gold.cases.map(s=>({...s,set:'old36'})),...old.contextSamples.map(s=>({...s,id:'L'+s.id,set:'old24'}))]){
  const word=sample.surface??sample.word,raw=await dict.lookup(word,sample.sentence),detail=await details.lookup(word,raw.lemmas);
  const view=buildWordPresentation(raw,detail,sample.sentence,'手動内容不改');
  const concepts=['core','common','special'].flatMap(t=>view.precision[t].flatMap(g=>g.concepts.map(c=>({tier:t,pos:g.pos,label:g.label,id:c.id,text:c.text,sourceIdentities:c.senses.map(s=>s.sourceIdentity)}))));
  rows.push({id:sample.id,set:sample.set,word,sentence:sample.sentence,lemmas:raw.lemmas,forms:view.inflections,
   first:concepts[0]??null,concepts,meaningContextNote:view.meaningContextNote??'',match:view.contextMatch??null,sourceRecords:view.sourceRecords,
   pronunciationCandidates:dictionaryPronunciations(detail,word),routes:Object.fromEntries(['us','gb'].map(a=>[a,{text:word,phonemes:contextualPhonemes(word,view.contextMatch?.reading,a)??null,interpretation:'Derived request parameters; not acoustic/human certification'}])),
   invariants:{raw:hash(raw),details:hash(detail),sources:hash(view.sourceRecords),links:hash(view.semanticAssociations),ipa:hash(dictionaryPronunciations(detail,word)),manual:view.manual}});
 }
 await writeFile(root+'/'+phase+'-contexts.json.gz',gzipSync(JSON.stringify({phase,sourceRoot:src,rows})));
 console.log({phase,n:rows.length});
}finally{await server.close();}
