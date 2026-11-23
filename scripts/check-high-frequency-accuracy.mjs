import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {createServer} from 'vite';
import {queries} from './lib/v0316-query.mjs';

const partial='artifacts/high-frequency-accuracy';
const prior='artifacts/high-frequency-chinese';
const grammar=new Set(['can','could','cannot',"can't","couldn't",'used']);
const read=async path=>readFile(path,'utf8');
const jsonLines=async path=>(await read(path)).trim().split('\n').map(JSON.parse);
const store=(name,value)=>writeFile(partial+'/'+name,JSON.stringify(value,null,2)+'\n');
const hash=x=>createHash('sha256').update(JSON.stringify(x??null)).digest('hex');
const s=await createServer({configFile:false,server:{middlewareMode:true,ws:false},appType:'custom'});
async function load(root){
 const {dict,details}=await queries(s,root);
 const {buildWordPresentation,formatLearningPOS}=await s.ssrLoadModule(root+'/word-presentation.ts');
 const {miniMeaningPreference,miniMeaningText}=await s.ssrLoadModule(root+'/mini-meanings.ts');
 const {displayRows}=await s.ssrLoadModule(root+'/meaning-display.ts');
 return async(word,sentence='')=>{
  const raw=await dict.lookup(word,sentence), detail=await details.lookup(word,raw.lemmas);
  const model=buildWordPresentation(raw,detail,sentence),pref=miniMeaningPreference(model,sentence);
  const group=pref.groups[0],c=group&&displayRows(group.concepts)[0];
  const layers=[...model.precision.core,...model.precision.common,...model.precision.special];
  const first=c?{pos:group.pos,text:miniMeaningText(group,c.text,!!pref.pos),label:formatLearningPOS(group.pos,c.senses[0].tags,group.label),sources:c.senses.map(x=>x.sourceRecord??x.sourceSynset??x.sourceId)}:null;
  return {first,full:model.precision.core[0]?.concepts[0]?.text??null,hasChinese:layers.some(g=>g.concepts.some(c=>/\p{Script=Han}/u.test(c.text))),
   inflections:model.inflections,context:model.contextSelection,ipa:hash(detail.pronunciations),sources:hash(model.sourceRecords),associations:hash(model.semanticAssociations),
   identities:model.sourceRecords.map(r=>r.identity),visible:layers.flatMap(g=>g.concepts.flatMap(c=>c.senses.map(sense=>({pos:g.pos,id:sense.sourceRecord,source:sense.sourceId}))))};
 };
}
const view=({identities,visible,...row})=>row;
const score=(test,actual)=>{
 const text=actual.first?.text??'';
 return {pos:!!test.pos&&actual.first?.pos===test.pos,
  suitable:!!test.acceptable&&actual.first?.pos===test.pos&&new RegExp(test.acceptable).test(text)&&(!test.rejected||!new RegExp(test.rejected).test(text)),
  whollyWrong:!!test.rejected&&new RegExp(test.rejected).test(text)&&(!test.acceptable||!new RegExp(test.acceptable).test(text)),
  unnatural:!!test.acceptable&&new RegExp(test.acceptable).test(text)&&!!test.rejected&&new RegExp(test.rejected).test(text)};
};

try{
 const before=await load('/.test-tools/high-frequency-accuracy/baseline/src'),after=await load('/src');
 const source=(await read('tests/fixtures/high-frequency-accuracy.tsv')).trimEnd().split('\n');
 const fields=source.shift().split('\t');
 const cases=source.map(line=>Object.fromEntries(line.split('\t').map((field,j)=>[fields[j],field])));
 const result=[];
 for(const test of cases){
  const a=view(await before(test.word,test.sentence)),b=view(await after(test.word,test.sentence));
  assert.equal(a.ipa,b.ipa,test.id+' IPA');
  result.push({...test,before:a,after:b,beforeScore:score(test,a),afterScore:score(test,b)});
 }
 const gold=result.filter(r=>r.status==='CONFIRMED');
 const summary={total:result.length,confirmed:gold.length,partial:result.filter(r=>r.status==='PARTIALLY_VERIFIED').length,
  unverified:result.filter(r=>r.status==='UNVERIFIED').length,
  regressions:gold.filter(r=>r.beforeScore.suitable&&!r.afterScore.suitable).map(r=>r.id)};
 for(const side of ['before','after'])summary[side]=Object.fromEntries(['pos','suitable','whollyWrong','unnatural'].map(k=>[k,gold.filter(r=>r[side+'Score'][k]).length]));
 await store('new-contexts.json',{summary,result});
 const historical=(await jsonLines('artifacts/SentenceDock-Final-Upload/02-Semantic-Failures.jsonl')).filter(r=>r.type==='checkable_reference_context');
 assert.equal(historical.length,279);
 const history=[];
 for(const {id,data} of historical){
  const a=view(await before(data.targetWord,data.sentence)),b=view(await after(data.targetWord,data.sentence));
  assert.equal(a.ipa,b.ipa,id+' IPA');
  const changed=JSON.stringify(a)!==JSON.stringify(b);
  history.push({id,word:data.targetWord,sentence:data.sentence,expected:data.expectedChinese,changed,before:a,after:b});
 }
 await store('history-279.json',history);
 const changes=history.filter(r=>r.changed);
 assert.ok(changes.every(r=>grammar.has(r.word.toLowerCase())),changes.map(r=>r.id).join(' '));
 const pending=(await jsonLines(prior+'/pending.jsonl')).filter(r=>r.tier!=='P2');
 const entries=JSON.parse(await read('src/high-frequency-chinese.json'));
 const baseEntries=JSON.parse(await read('.test-tools/high-frequency-accuracy/baseline/src/high-frequency-chinese.json'));
 const coverage=[];
 for(const row of pending){
  const a=await before(row.word),b=await after(row.word);
  assert.equal(a.ipa,b.ipa,row.word+' IPA');
  assert.ok(a.identities.every(id=>b.identities.includes(id)),row.word+' source retention');
  const newRows=Object.hasOwn(entries,row.word)&&!Object.hasOwn(baseEntries,row.word)?entries[row.word]:[];
  const senses=newRows.flatMap(entry=>entry.senses.map(sense=>({pos:entry.pos,id:sense.sourceRecord,source:entry.sourceUrl})));
  assert.ok(senses.every(e=>b.visible.some(r=>r.pos===e.pos&&r.id===e.id&&r.source===e.source)),row.word+' source POS projection');
  coverage.push({...row,before:a.hasChinese,after:b.hasChinese,newSenses:senses.length,first:b.first});
 }
 await store('coverage.json',coverage);
 const counts=Object.fromEntries(['lemma','form'].map(k=>[k,{checked:coverage.filter(r=>r.kind===k).length,
  filled:coverage.filter(r=>r.kind===k&&!r.before&&r.after).length,senses:coverage.filter(r=>r.kind===k).reduce((n,r)=>n+r.newSenses,0)}]));
 assert.deepEqual(pending.filter(r=>r.kind==='lemma').length,48);
 assert.deepEqual(pending.filter(r=>r.kind==='form').length,138);
 console.log(JSON.stringify({summary,counts,historyChanges:changes.map(r=>[r.id,r.word,r.before.first?.text,r.after.first?.text])},null,2));
}finally{await s.close();}
