import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {createServer} from 'vite';
import {queries} from './lib/v0316-query.mjs';

const [phase,output,baseline]=process.argv.slice(2);
assert.ok(output&&['before','after'].includes(phase));
const read=async file=>JSON.parse(await readFile(file));
const anchors=await read('docs/v0321/cases.json');
const fixture=(await readFile(process.env.SD_QA_CONTEXT_FIXTURE||'docs/v0330/held-out.tsv','utf8')).trim().split('\n').filter(row=>!row.startsWith('#')).map(row=>{
  const [id,word,kind,evidence,sentence]=row.split('|');
  assert.ok(id&&word&&evidence&&sentence);
  return {id,word,kind,evidence,sentence};
});
assert.equal(new Set(fixture.map(row=>row.id)).size,fixture.length);
const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const server=await createServer({configFile:false,server:{middlewareMode:true,ws:false},appType:'custom'});
try{
  const {dict,details}=await queries(server);
  const {buildWordPresentation}=await server.ssrLoadModule('/src/word-presentation.ts');
  const {dictionaryPronunciations}=await server.ssrLoadModule('/src/word-details.ts');
  const {contextualPhonemes}=await server.ssrLoadModule('/src/speech/contextual-phonemes.ts');
  const rows=[];
  for(const sample of fixture){
    const {word,sentence,kind,evidence}=sample;
    const raw=await dict.lookup(word,sentence);
    const detail=await details.lookup(word,raw.lemmas);
    const view=buildWordPresentation(raw,detail,sentence,'保留手寫');
    const group=view.precision.core[0],concept=group?.concepts[0],match=view.contextMatch;
    const proof=anchors.find(row=>row.id===evidence);
    const manual=view.manual;
    assert.equal(manual,'保留手寫');
    const display=concept?.text??null,reading=match?.reading,certainty=!!match?.senseMatched||reading?.status==='matched';
    const phonemes=Object.fromEntries(['us','gb'].map(a=>[a,contextualPhonemes(word,reading,a)??null]));
    if(reading?.status!=='matched')assert.deepEqual(phonemes,{us:null,gb:null});
    let outcome;
    if(kind==='candidate'){
      outcome=certainty?'wrong-certainty':view.precision.core.length||view.precision.common.length?'retained-candidate':'insufficient-evidence';
    }else if(kind==='reading'){
      assert.ok(proof&&Object.keys(proof.ipa).length);
      outcome=reading?.status!=='matched'?'insufficient-evidence':
        match.pos===proof.expectedPOS&&Object.entries(proof.ipa).every(([region,ipas])=>ipas.includes(reading[region]?.ipa))?'correct-certain':'wrong-certainty';
    }else if(kind==='sense'){
      assert.ok(proof?.meaningIncludes);
      outcome=!match?.senseMatched?'insufficient-evidence':
        match.pos===proof.expectedPOS&&display?.includes(proof.meaningIncludes)?'correct-certain':'wrong-certainty';
    }else{
      assert.equal(kind,'display');
      const [pos,meaning]=proof?[proof.expectedPOS,proof.meaningIncludes]:evidence.split(':');
      outcome=group?.pos===pos&&display?.includes(meaning)?'correct-display-only':'unverified-display';
    }
    const neutral=await dict.lookup(word);
    const neutralDetails=await details.lookup(word,neutral.lemmas);
    const neutralView=buildWordPresentation(neutral,neutralDetails,'',manual);
    rows.push({...sample,outcome,display,pos:group?.pos??null,sourceIdentities:concept?.senses.map(s=>s.sourceIdentity)??[],reading:reading??null,phonemes,
      raw:hash(raw),source:hash(view.sourceRecords),links:hash(view.semanticAssociations),ipa:hash(dictionaryPronunciations(detail,word)),manual,
      neutral:hash({raw:neutral,precision:neutralView.precision,links:neutralView.semanticAssociations})});
  }
  const counts=Object.fromEntries(['correct-certain','correct-display-only','retained-candidate','wrong-certainty','insufficient-evidence','unverified-display'].map(key=>[key,rows.filter(row=>row.outcome===key).length]));
  const report={phase,total:rows.length,counts,rows};
  if(phase==='after'){
    const prior=await read(baseline);
    assert.equal(prior.total,report.total);
    for(const [i,row] of rows.entries()){
      const old=prior.rows[i];
      for(const key of ['id','sentence','raw','source','links','ipa','manual','neutral']){
        if(key==='neutral'&&(process.env.SD_QA_REVIEW_WORDS||'').split(',').includes(row.word))continue;
        assert.equal(row[key],old[key],row.id+' '+key);
      }
      if(old.outcome==='correct-certain')assert.equal(row.outcome,old.outcome,row.id+' lost certainty');
      if(row.outcome==='wrong-certainty')assert.equal(old.outcome,row.outcome,row.id+' new wrong certainty');
    }
  }
  await writeFile(output,JSON.stringify(report,null,2)+'\n');
  console.log(counts);
}finally{await server.close();}
