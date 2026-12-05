import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {access,readFile,writeFile} from 'node:fs/promises';
import {createServer} from 'vite';
import {queries} from './lib/v0316-query.mjs';

const partial='artifacts/accuracy-first-round3';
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
  const first=c?{pos:group.pos,text:miniMeaningText(group,c.text,!!pref.pos),label:formatLearningPOS(group.pos,c.senses[0].tags,group.label),sources:c.senses.map(x=>x.sourceRecord??x.sourceSynset??x.sourceId),definitions:c.senses.map(x=>x.sourceSense??x.definition)}:null;
  return {first,full:model.precision.core[0]?.concepts[0]?.text??null,hasChinese:layers.some(g=>g.concepts.some(c=>/\p{Script=Han}/u.test(c.text))),
   lemma:raw.lemmas, manual:model.manual, inflections:model.inflections,context:model.contextSelection,ipa:hash(detail.pronunciations),sources:hash(model.sourceRecords),associations:hash(model.semanticAssociations),
   choices:layers.flatMap(g=>g.concepts.map(c=>({pos:g.pos,text:c.text}))),
   reading:model.contextMatch?.reading??null,identities:model.sourceRecords.map(r=>r.identity),visible:layers.flatMap(g=>g.concepts.flatMap(c=>c.senses.map(sense=>({pos:g.pos,id:sense.sourceRecord,source:sense.sourceId}))))};
 };
}
const view=({identities,visible,choices,...row})=>row;
const score=(test,actual)=>{
 const first=actual.first?.text?.split(/[；;]/)[0]??'';
 const pos=!!test.pos&&actual.first?.pos===test.pos;
 const term=test.acceptable.some(item=>first.includes(item));
 const wrong=test.rejected.some(item=>first.includes(item));
 return {pos,suitable:pos&&term&&!wrong,whollyWrong:wrong&&!term,
  chinese:!!first&&/\p{Script=Han}/u.test(first),confirmed:actual.context?.status==='confirmed',
  mitigated:!!actual.context&&actual.context.status!=='confirmed'};
};
const count=(rows,match)=>rows.filter(match).length;
function diagnosis(test,actual,score){
 if(!test.scored||score.suitable)return null;
 if(!score.chinese)return '缺可用中文首项';
 if(!score.pos)return '词性不匹配';
 if(test.category==='collocation')return '搭配未选取';
 if(test.category==='modal')return '情态或语法用法未区分';
 if(actual.choices.some(choice=>choice.pos===test.pos&&test.acceptable.some(term=>choice.text.includes(term))))return '已有同词性候选，首项不合适';
 return '对应译义未命中，需核对来源或词形';
}
function summarize(rows){
 const gold=rows.filter(r=>r.scored);
 const ambiguity=rows.filter(r=>r.expectedAmbiguity);
 const metrics=rs=>Object.fromEntries(['before','after'].map(side=>[side,Object.fromEntries(
  ['pos','suitable','whollyWrong','chinese','confirmed','mitigated'].map(key=>[key,count(rs,r=>r[side+'Score'][key])])
 )]));
 return {total:rows.length,scored:gold.length,unscored:rows.length-gold.length,metrics:metrics(gold),
  byOrigin:Object.fromEntries([...new Set(gold.map(r=>r.origin))].map(o=>[o,{total:count(gold,r=>r.origin===o),...metrics(gold.filter(r=>r.origin===o))}])),
  ambiguity:{total:ambiguity.length,...metrics(ambiguity)},
  failures:Object.fromEntries([...new Set(gold.map(r=>r.category))].map(c=>[c,{total:count(gold,r=>r.category===c),before:count(gold,r=>r.category===c&&!r.beforeScore.suitable),after:count(gold,r=>r.category===c&&!r.afterScore.suitable)}])),
  byDiagnostic:Object.fromEntries(['before','after'].map(side=>[side,Object.fromEntries(
   [...new Set(gold.map(r=>r[side+'Diagnosis']).filter(Boolean))].map(key=>[key,count(gold,r=>r[side+'Diagnosis']===key)])
  )])),
  contextStatuses:Object.fromEntries(['before','after'].map(side=>[side,Object.fromEntries(
   [...new Set(rows.map(r=>r[side].context?.status??'none'))].map(key=>[key,count(rows,r=>(r[side].context?.status??'none')===key)])
  )])),
  gains:gold.filter(r=>!r.beforeScore.suitable&&r.afterScore.suitable).map(r=>r.id),
  regressions:gold.filter(r=>r.beforeScore.suitable&&!r.afterScore.suitable).map(r=>r.id)};
}
const mode=process.argv[2];
assert.ok(['development','regression','coverage','locked'].includes(mode),'Pass development, regression, coverage or locked');
try{
 const before=await load('/.test-tools/accuracy-first-round3/baseline/src');
 const after=mode==='development'&&process.argv.includes('--baseline')?before:await load('/src');
 async function pair(word,sentence){
  const a=await before(word,sentence),b=await after(word,sentence);
  assert.equal(a.ipa,b.ipa,word+' IPA');
  assert.equal(a.manual,b.manual,word+' manual');
  assert.ok(a.identities.every(id=>b.identities.includes(id)),word+' source retention');
  return [a,b];
 }
 if(mode==='coverage'){
  const records=[];
  const checklist=await jsonLines(partial+'/pending-reviewed.jsonl');
  for(const row of checklist){
   const [a,b]=await pair(row.word,'');
   records.push({word:row.word,kind:row.kind,tier:row.tier,decision:row.decision,before:a.hasChinese,after:b.hasChinese,
    first:b.first,posMatches:row.added?b.first?.pos===row.added.pos:null});
   if(row.decision==='added'){
    assert.equal(a.hasChinese,false,row.word);
    assert.equal(b.hasChinese,true,row.word);
    assert.equal(b.first?.pos,row.added.pos,row.word);
   }
  }
  const counts={total:records.length,lemmas:count(records,r=>r.kind==='lemma'),forms:count(records,r=>r.kind==='form'),
   added:count(records,r=>r.after&&!r.before),lost:count(records,r=>r.before&&!r.after)};
  await store('coverage.json',{counts,records});
  console.log(JSON.stringify(counts));
 }else if(mode!=='regression'){
  if(mode==='locked'){
   const priorResult=await access(partial+'/locked.json').then(()=>true,()=>false);
   assert.equal(priorResult,false,'Preserve the first locked evaluation');
   const freeze=JSON.parse(await read(partial+'/engine-freeze.json'));
   for(const [file,expected] of Object.entries(freeze))assert.equal(createHash('sha256').update(await readFile(file)).digest('hex'),expected,file);
  }
  const manifest=JSON.parse(await read('tests/fixtures/accuracy-first-round3-freeze.json'));
  const input=manifest.files[mode],payload=await read(input.path);
  assert.equal(createHash('sha256').update(payload).digest('hex'),input.sha256);
  const cases=JSON.parse(payload),records=[];
  assert.equal(cases.length,input.count);
  for(const test of cases){
   const [a,b]=await pair(test.word,test.sentence);
   const beforeScore=score(test,a),afterScore=score(test,b);
   records.push({...test,before:view(a),after:view(b),beforeScore,afterScore,beforeDiagnosis:diagnosis(test,a,beforeScore),afterDiagnosis:diagnosis(test,b,afterScore)});
  }
  const summary=summarize(records);
  await store(mode+(process.argv.includes('--baseline')?'-baseline':'')+'.json',{summary,records});
  console.log(JSON.stringify(summary));
 }else{
  const raw=(await read('tests/fixtures/high-frequency-accuracy.tsv')).trimEnd().split('\n');
  const keys=raw.shift().split('\t');
  const fixed=raw.map(line=>Object.fromEntries(line.split('\t').map((field,index)=>[keys[index],field])));
  const existingScore=(test,actual)=>actual.first?.pos===test.pos&&new RegExp(test.acceptable).test(actual.first.text)&&
    (!test.rejected||!new RegExp(test.rejected).test(actual.first.text));
  const older=[];
  for(const test of fixed){
   const [a,b]=await pair(test.word,test.sentence);
   older.push({...test,before:view(a),after:view(b),beforeSuitable:existingScore(test,a),afterSuitable:existingScore(test,b)});
  }
  const captured=(await jsonLines('artifacts/SentenceDock-Final-Upload/02-Semantic-Failures.jsonl')).filter(r=>r.type==='checkable_reference_context');
  assert.equal(captured.length,279);
  const history=[];
  for(const {id,data} of captured){
   const [a,b]=await pair(data.targetWord,data.sentence);
   history.push({id,...data,before:view(a),after:view(b),changed:JSON.stringify(view(a))!==JSON.stringify(view(b))});
  }
  const controlLines=(await read('tests/fixtures/high-frequency-accuracy-round2.tsv')).trimEnd().split('\n');
  const controlKeys=controlLines.shift().split('\t');
  const controls=[];
  for(const line of controlLines){
   const test=Object.fromEntries(line.split('\t').map((field,index)=>[controlKeys[index],field]));
   const [a,b]=await pair(test.word,test.sentence);
   controls.push({...test,before:view(a),after:view(b),beforeSuitable:existingScore(test,a),afterSuitable:existingScore(test,b)});
  }
  assert.equal(controls.length,17);
  assert.equal(count(controls,r=>r.status==='CONFIRMED'&&r.beforeSuitable&&r.afterSuitable),16);
  await store('regression.json',{fixed:older,history,controls});
  const gold=older.filter(r=>r.status==='CONFIRMED');
  assert.equal(gold.length,62);
  assert.equal(gold.filter(r=>r.beforeSuitable&&r.afterSuitable).length,62);
  console.log(JSON.stringify({fixed:62,history:history.length,changes:history.filter(r=>r.changed).map(r=>[r.id,r.targetWord,r.before.first?.text,r.after.first?.text])}));
 }
}finally{await s.close();}
