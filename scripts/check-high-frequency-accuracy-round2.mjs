import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {createServer} from 'vite';
import {queries} from './lib/v0316-query.mjs';

const partial='artifacts/high-frequency-accuracy-round2';
const prior='artifacts/high-frequency-accuracy';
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
 const before=await load('/.test-tools/high-frequency-accuracy-round2/baseline/src'),after=await load('/src');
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

 assert.deepEqual(summary.before,{pos:57,suitable:49,whollyWrong:7,unnatural:2});
 assert.deepEqual(summary.regressions,[]);
 if(process.argv.includes('--p0-only')){
  assert.equal(summary.after.suitable,62);
 }else{
  const supplemental=(await read('tests/fixtures/high-frequency-accuracy-round2.tsv')).trimEnd().split('\n');
  const columns=supplemental.shift().split('\t');
  const controls=[];
  for(const line of supplemental){
   const test=Object.fromEntries(line.split('\t').map((field,i)=>[columns[i],field]));
   const a=view(await before(test.word,test.sentence)),b=view(await after(test.word,test.sentence));
   assert.equal(a.ipa,b.ipa,test.id+' IPA');
   controls.push({...test,before:a,after:b,beforeScore:score(test,a),afterScore:score(test,b)});
  }
  assert.equal(controls.length,17);
  await store('controls.json',controls);
  assert.deepEqual(controls.filter(c=>c.status==='CONFIRMED'&&c.beforeScore.suitable&&!c.afterScore.suitable),[]);
  const historical=(await jsonLines('artifacts/SentenceDock-Final-Upload/02-Semantic-Failures.jsonl')).filter(r=>r.type==='checkable_reference_context');
  assert.equal(historical.length,279);
  const history=[];
  for(const {id,data} of historical){
   const a=view(await before(data.targetWord,data.sentence)),b=view(await after(data.targetWord,data.sentence));
   assert.equal(a.ipa,b.ipa,id+' IPA');
   history.push({id,word:data.targetWord,sentence:data.sentence,expected:data.expectedChinese,changed:JSON.stringify(a)!==JSON.stringify(b),before:a,after:b});
  }
  await store('history-279.json',history);
  const pending=await jsonLines(prior+'/pending-reviewed.jsonl');
  assert.equal(pending.filter(r=>r.kind==='lemma').length,36);
  assert.equal(pending.filter(r=>r.kind==='form').length,87);
  const coverage=[];
  for(const row of pending){
   const a=await before(row.word),b=await after(row.word);
   assert.equal(a.ipa,b.ipa,row.word+' IPA');
   assert.ok(a.identities.every(id=>b.identities.includes(id)),row.word+' source retention');
   coverage.push({...row,before:a.hasChinese,after:b.hasChinese,first:b.first});
  }
  await store('coverage.json',coverage);
  console.log(JSON.stringify({summary,historyChanges:history.filter(r=>r.changed).map(r=>[r.id,r.word,r.before.first?.text,r.after.first?.text]),filled:coverage.filter(r=>r.after&&!r.before).map(r=>r.word)},null,2));
 }
}finally{await s.close();}
