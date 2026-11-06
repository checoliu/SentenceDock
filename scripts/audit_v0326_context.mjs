import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {readFile,writeFile} from 'node:fs/promises';
import {queries} from './lib/v0316-query.mjs';

const [phase,output,baseline]=process.argv.slice(2);
assert.ok(['before','after'].includes(phase)&&output);
if(phase==='after')assert.ok(baseline&&baseline!==output);
const previous=JSON.parse(await readFile('docs/v03224/held-out.json'));
const frozen=(await readFile('docs/v03226/held-out.tsv','utf8')).trim().split('\n').filter(s=>!s.startsWith('#')).map(line=>{
  const [word,kind,pos,expected,sentence]=line.split('|');
  return {word,kind,pos,expected,sentence};
});
assert.ok(frozen.length>=60);
assert.equal(new Set(frozen.map(c=>c.sentence)).size,frozen.length);
const server=await createServer({configFile:false,server:{middlewareMode:true,ws:false},appType:'custom'});
try{
  const {dict,details}=await queries(server);
  const {buildWordPresentation}=await server.ssrLoadModule('/src/word-presentation.ts');
  const {contextualPhonemes}=await server.ssrLoadModule('/src/speech/contextual-phonemes.ts');
  const run=async sample=>{
    const raw=await dict.lookup(sample.word,sample.sentence);
    const detail=await details.lookup(sample.word,raw.lemmas);
    const view=buildWordPresentation(raw,detail,sample.sentence,'手寫原文');
    assert.equal(view.manual,'手寫原文');
    const group=view.precision.core[0],concept=group?.concepts[0],match=view.contextMatch;
    const reading=match?.reading,phonemes=Object.fromEntries(['us','gb'].map(a=>[a,contextualPhonemes(sample.word,reading,a)??null]));
    if(reading?.status!=='matched')assert.deepEqual(phonemes,{us:null,gb:null});
    const certain=Boolean(match?.senseMatched||reading?.status==='matched');
    const display=group?.concepts[0]?.text??null;
    let outcome;
    if(sample.kind==='candidate'||sample.abstain)outcome=certain?'wrong-certainty':'retained-candidate';
    else if(sample.kind==='reading'){
      const [region,...ipa]=sample.expected.split(':');
      outcome=reading?.status!=='matched'?'insufficient-evidence':
        match.pos===sample.pos&&reading[region]?.ipa===ipa.join(':')?'correct-certain':'wrong-certainty';
    }else if(sample.kind==='sense'){
      outcome=match?.senseMatched?match.pos===sample.pos&&display?.includes(sample.expected)?'correct-certain':'wrong-certainty':'insufficient-evidence';
    }else if(group?.pos===sample.pos&&display?.includes(sample.meaning)&&(!sample.excluded||!display.includes(sample.excluded))&&
      (!sample.reading||reading?.status===sample.reading))outcome=certain?'correct-certain':'correct-display-only';
    else outcome=certain?'wrong-certainty':sample.reading?'insufficient-evidence':'wrong-display-only';
    return {...sample,outcome,actualPOS:group?.pos??null,display,senseMatched:!!match?.senseMatched,reading:reading??null,phonemes,
      sourceIdentities:concept?.senses.map(s=>s.sourceIdentity).filter(Boolean)??[]};
  };
  const evaluated={previous:[],independent:[]};
  for(const row of previous)evaluated.previous.push(await run(row));
  for(const row of frozen)evaluated.independent.push(await run(row));
  const counts=rows=>Object.fromEntries([...new Set(rows.map(x=>x.outcome))].sort().map(k=>[k,rows.filter(x=>x.outcome===k).length]));
  const report={phase,totals:Object.fromEntries(Object.entries(evaluated).map(([k,rows])=>[k,counts(rows)])),...evaluated};
  await writeFile(output,JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify(report.totals));
  if(phase==='after'){
    const prior=JSON.parse(await readFile(baseline));
    assert.equal(prior.phase,'before');
    for(const set of ['previous','independent'])for(const [i,row] of report[set].entries()){
      assert.equal(row.sentence,prior[set][i].sentence);
      if(prior[set][i].outcome==='correct-certain')assert.equal(row.outcome,'correct-certain',row.sentence+' lost a correct match');
      if(row.outcome==='wrong-certainty')assert.equal(prior[set][i].outcome,'wrong-certainty',row.sentence+' new certainty');
    }
    assert.equal(report.previous.find(row=>row.word==='hold').outcome,'correct-certain');
  }
}finally{await server.close();}
