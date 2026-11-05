import{createServer}from'vite';
import{readFile,writeFile,mkdir}from'node:fs/promises';
import{execFileSync}from'node:child_process';
import{gzipSync}from'node:zlib';
import assert from'node:assert/strict';
import{queries}from'./lib/v0316-query.mjs';
const BASE='de0577fba989e784cac3def6fe056d0d767ade11',root='/.test-tools/v0319/before-project/src',out='docs/v0319';
assert.equal(execFileSync('git',['diff','--name-only',BASE,'--','public']).toString(),'','Shared dictionary assets differ from baseline');
const names=execFileSync('git',['ls-tree','-r','--name-only',BASE,'src']).toString().trim().split('\n');
for(const name of names)assert.deepEqual(await readFile('.test-tools/v0319/before-project/'+name),execFileSync('git',['show',BASE+':'+name]),'Wrong baseline '+name);
await mkdir(out,{recursive:true});const v=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'});
const json=x=>JSON.stringify(x),shape=p=>p.precision.core.map(g=>({pos:g.pos,label:g.label,concepts:g.concepts.map(c=>({id:c.id,text:c.text,label:c.label}))}));
const first=p=>p.precision.core[0]?.concepts[0]?.text??null;
const concepts=p=>[...p.precision.core,...p.precision.common,...p.precision.special].flatMap(g=>g.concepts.map(c=>json([g.pos,g.label,c.id,c.label,c.text]))).concat(p.precision.review.map(c=>json(['review',c.id,c.label,c.text]))).sort();
const refs=p=>[...p.precision.core,...p.precision.common,...p.precision.special].flatMap(g=>g.concepts.flatMap(c=>c.senses.map(s=>s.sourceIdentity))).concat(p.precision.review.flatMap(c=>c.senses.map(s=>s.sourceIdentity))).sort();
try{const a=await queries(v,root),b=await queries(v),old=await v.ssrLoadModule(root+'/word-presentation.ts'),now=await v.ssrLoadModule('/src/word-presentation.ts'),{accentIPA}=await v.ssrLoadModule('/src/word-details.ts');
 if(process.env.SD_WRITE_FIXTURE==='1'){const fixture={};for(const word of['hold','preserve','make','of','the']){const result=await a.dict.lookup(word);fixture[word]={result,details:await a.details.lookup(word,result.lemmas)};}await writeFile('tests/fixtures/v0319/source-results.json.gz',gzipSync(JSON.stringify(fixture)));}
 const words=JSON.parse(await readFile('docs/v0318/sample-words.json','utf8')).map(r=>r.word),rows=[],contexts=[];
 const s={baseline:BASE,sampleWords:words.length,withSource:0,withoutSource:[],changedPresentationWords:[],changedFirstWords:[],addedConcepts:0,removedConcepts:0,sourceChanges:0,associationChanges:0,unresolvedChanges:0,ipaChanges:0,manualChanges:0,rawChanges:0,referenceChanges:0,orderDependent:0};
 for(const word of words){const ar=await a.dict.lookup(word),ad=await a.details.lookup(word,ar.lemmas),br=await b.dict.lookup(word),bd=await b.details.lookup(word,br.lemmas),raw=json(br),x=old.buildWordPresentation(ar,ad,'','手写繁體释义'),y=now.buildWordPresentation(br,bd,'','手写繁體释义');
  if(y.sourceRecords.length)s.withSource++;else s.withoutSource.push(word);
  if(json(shape(x))!==json(shape(y)))s.changedPresentationWords.push(word);if(first(x)!==first(y))s.changedFirstWords.push({word,before:first(x),after:first(y)});
  const ac=concepts(x),bc=concepts(y);s.addedConcepts+=bc.filter(c=>!ac.includes(c)).length;s.removedConcepts+=ac.filter(c=>!bc.includes(c)).length;
  s.sourceChanges+=Number(json(x.sourceRecords)!==json(y.sourceRecords));s.associationChanges+=Number(json(x.semanticAssociations)!==json(y.semanticAssociations));
  s.unresolvedChanges+=Number(json(x.semanticAssociations.filter(c=>c.status==='unresolved'))!==json(y.semanticAssociations.filter(c=>c.status==='unresolved')));
  s.ipaChanges+=Number(json(['us','gb'].map(accent=>accentIPA(ad,word,accent)))!==json(['us','gb'].map(accent=>accentIPA(bd,word,accent))));
  s.manualChanges+=Number(x.manual!==y.manual||y.manual!=='手写繁體释义');s.rawChanges+=Number(json(ar)!==json(br)||raw!==json(br));s.referenceChanges+=Number(json(refs(x))!==json(refs(y)));
  const reverse=now.buildWordPresentation({...br,entries:[...br.entries].reverse()},bd,'','手写繁體释义');s.orderDependent+=Number(json(y.precision)!==json(reverse.precision));
  rows.push({word,sourceRecords:y.sourceRecords.length,before:shape(x),after:shape(y)});
 }
 const cases=[['hold','I hold the book in my hand.',true],['hold','We hold a bowl in our right hands.',true],['hold','I hold the book.',false],['hold','The rule may hold true.',false],['hold','I hold power in my hand.',false],['hold','I hold the book in my hand luggage.',false],['hold','I hold it in my hand and hold a meeting.',false],['preserve','A fruit preserve is on the table.',true],['preserve','This fruit preserve was delicious.',true],['preserve','Will fruit preserve its color?',false],['preserve','Does fruit preserve well?',false],['preserve','We preserve these historical documents.',false],['preserve','The hunting preserve is protected.',false],['preserve','Medicine is no longer a male preserve.',false]];
 for(const[word,sentence,want]of cases){const ar=await a.dict.lookup(word,sentence),ad=await a.details.lookup(word,ar.lemmas),br=await b.dict.lookup(word,sentence),bd=await b.details.lookup(word,br.lemmas),x=old.buildWordPresentation(ar,ad,sentence,'原手写释义'),y=now.buildWordPresentation(br,bd,sentence,'原手写释义'),changed=json(shape(x))!==json(shape(y));
  contexts.push({word,sentence,expectedChange:want,changed,before:shape(x),after:shape(y)});assert.deepEqual(x.sourceRecords,y.sourceRecords);assert.deepEqual(x.semanticAssociations,y.semanticAssociations);assert.deepEqual(refs(x),refs(y));assert.equal(x.manual,y.manual);
 }
 const targetWords='of the tha to for by with from at in on as than that which while since before after English American learn run hold preserve lead make bank record present object call journey'.split(' '),targets=[];
 for(const word of targetWords){const r=await b.dict.lookup(word),d=await b.details.lookup(word,r.lemmas),br=await a.dict.lookup(word),bd=await a.details.lookup(word,br.lemmas),x=old.buildWordPresentation(br,bd,''),y=now.buildWordPresentation(r,d,'');assert.deepEqual(y.sourceRecords,x.sourceRecords,word+' raw');assert.deepEqual(y.semanticAssociations,x.semanticAssociations,word+' associations');assert.deepEqual(refs(y),refs(x),word+' membership');for(const accent of ['us','gb'])assert.deepEqual(accentIPA(d,word,accent),accentIPA(bd,word,accent));if(JSON.stringify(shape(x))!==JSON.stringify(shape(y)))assert.ok(['of','the','tha'].includes(word),'Unexpected target change '+word);targets.push({word,layers:Object.fromEntries(['core','common','special','review'].map(t=>[t,{before:t==='review'?x.precision[t].length:x.precision[t].flatMap(g=>g.concepts).length,after:t==='review'?y.precision[t].length:y.precision[t].flatMap(g=>g.concepts).length}])),firstBefore:first(x),firstAfter:first(y),before:shape(x),after:shape(y),grammarNotes:y.grammarNotes,retainedSourceRecords:y.sourceRecords.length});}
 await writeFile(out+'/target-comparison.json',JSON.stringify(targets,null,2));
 await writeFile(out+'/comparison.jsonl.gz',gzipSync(rows.map(json).join('\n')));await writeFile(out+'/contexts.json',JSON.stringify(contexts,null,2));await writeFile(out+'/audit-summary.json',JSON.stringify(s,null,2));
 assert.equal(s.sampleWords,500);assert.equal(s.withSource,484);for(const[k,value]of Object.entries(s))if(typeof value==='number'&&!['sampleWords','withSource'].includes(k))(['sourceChanges','associationChanges','unresolvedChanges','ipaChanges','manualChanges','rawChanges','referenceChanges','orderDependent'].includes(k)?assert.equal(value,0,k):null);console.log(s);console.log('Context cases passed',contexts.length);
}finally{await v.close();}
