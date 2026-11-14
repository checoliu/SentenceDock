import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFile,writeFile} from 'node:fs/promises';
import {gzipSync,gunzipSync} from 'node:zlib';
import {createServer} from 'vite';
import {queries} from './lib/v0316-query.mjs';

const [phase,dir,baseline,sourceRoot="/src"]=process.argv.slice(2);
const allowedTiers=new Set(['flat','sharp','atmosphere','caught','catch']);
assert.ok(['before','after'].includes(phase)&&dir&&baseline);
assert.equal(execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),process.env.SD_QA_EXPECT_HEAD||baseline);
if(phase==='before'&&sourceRoot==='/src')execFileSync('git',['diff','--quiet','HEAD','--','src','public']);
const json=async p=>JSON.parse(await readFile(p));
const readGzip=async p=>JSON.parse(gunzipSync(await readFile(p)));
const store=async(p,obj)=>writeFile(p,gzipSync(JSON.stringify(obj)));
const sha=obj=>createHash('sha256').update(JSON.stringify(obj)).digest('hex');
const fixed=(await json('docs/v0318/sample-words.json')).map(r=>r.word);
const targets='she he him her whom English American run learn make hold preserve lead bank record of the beside journey call can plant face train light minute spring issue mean paper fair sound learned held running children';
const historic=[...new Set([...fixed,...targets.split(' ')])];
assert.equal(historic.length,517);
const {lists}=await json('docs/v0313/wordlists.json');
const frequency=new Set([...lists.ngsl,...lists.frequency3000,...lists.nawl]);
const pools={
  function:'although though whilst since while despite until toward beyond rather besides around underneath elsewhere whereby hence nevertheless whereas likewise scarcely either neither wherever whenever',
  verb:'acquire adapt adjust adopt affect allow apologize approach approve arise arrange avoid belong bother calculate compare consider control count determine establish expect express gain handle identify include indicate involve join observe perform raise remove require respond supply support tend treat value visit wonder',
  noun:'album alarm animal audience branch bridge budget cabinet chain climate crowd debt device district dust engine entrance feature framework fuel grocery habit ingredient journey kitchen landscape lesson machine magazine method novel package pattern platform policy population prize roof route scene signal site stage station survey task traffic victim volume',
  multi:'advance arm bill charge concern contract cover date deal draw drop figure interest level line mark matter measure note practice process subject term voice',
  heteronym:'bass bow console content contest desert entrance excuse invalid minute permit refuse resume sow tear wound',
  collocation:'accept account agree arrive attempt attention depend effort insist invest listen maintain obtain protect refer rely succeed contribute',
};
const excluded=new Set(historic.map(w=>w.toLowerCase())),sample=[];
for(const [stratum,words] of Object.entries(pools)){
  const max={function:14,verb:24,noun:20,multi:17,heteronym:12,collocation:12}[stratum];
  let n=0;
  for(const word of words.split(' ')){
    if(excluded.has(word)||!frequency.has(word))continue;
    sample.push({word,stratum,list:lists.ngsl.includes(word)?'NGSL':'FrequencyWords 3000'});
    excluded.add(word);
    if(++n>=max)break;
  }
}
for(const word of lists.nawl){
  if(excluded.has(word))continue;
  excluded.add(word);sample.push({word,stratum:'academic',list:'NAWL'});
  if(sample.length>=120&&sample.filter(x=>x.stratum==='academic').length>=20)break;
}
assert.ok(sample.length>=100);
const headwords='concern measure date line note support'.split(' ');
const derived='concerns measures measured measuring dates lines notes supports'.split(' ');
const cases=[...new Set([...headwords,...derived,...(process.env.SD_QA_REVIEW_WORDS||'').split(',').filter(Boolean)])];
const rawSnapshot=process.env.SD_QA_VERIFIED_RAW?await readGzip(process.env.SD_QA_VERIFIED_RAW):null;
if(rawSnapshot)assert.equal(rawSnapshot.baseline,baseline);
const universe=gunzipSync(await readFile('docs/v0318/all-word-results.jsonl.gz')).toString().trim().split('\n').map(line=>JSON.parse(line).word);
assert.equal(new Set(universe).size,10888);
const server=await createServer({configFile:false,server:{middlewareMode:true,ws:false},appType:'custom'});
try{
  const {dict,details}=await queries(server,sourceRoot);
  const {buildWordPresentation}=await server.ssrLoadModule(sourceRoot+'/word-presentation.ts');
  const {dictionaryPronunciations}=await server.ssrLoadModule(sourceRoot+'/word-details.ts');
  const {wordBucket}=await server.ssrLoadModule(sourceRoot+'/lexicon-assets.ts');
  const words=[...new Set([...universe,...historic,...sample.map(x=>x.word),...cases])];
  const order=new Map(words.map((word,i)=>[word,i]));
  const projected=new Set([...historic,...sample.map(x=>x.word),...cases]);
  const verifiedRaw=new Map(rawSnapshot?.rawRecords??[]);
  if(rawSnapshot){
    assert.deepEqual([...verifiedRaw.keys()],words.filter(word=>verifiedRaw.has(word)));
    assert.ok(universe.every(word=>verifiedRaw.has(word)));
  }
  const sorted=words.filter(word=>!rawSnapshot||projected.has(word)).map(word=>[word,wordBucket(word)]).sort((a,b)=>a[1].localeCompare(b[1]));
  const rawRecords=[], rows=[], ledger=[], fixtures={};
  for(const [word] of sorted){
    const raw=await dict.lookup(word);
    const hash=sha(raw);
    if(verifiedRaw.has(word))assert.equal(hash,verifiedRaw.get(word),word+' frozen raw result');
    else rawRecords.push([word,hash]);
    if(!projected.has(word))continue;
    const detail=await details.lookup(word,raw.lemmas);
    const model=buildWordPresentation(raw,detail,'','手寫保留');
    const tiers=['core','common','special'].map(tier=>model.precision[tier].map(g=>[g.pos,g.label,g.concepts.map(c=>c.text)]));
    const members=[...model.precision.core,...model.precision.common,...model.precision.special]
      .flatMap(g=>g.concepts).concat(model.precision.review).flatMap(c=>c.senses.map(s=>s.sourceIdentity)).sort();
    rows.push({word,tiers,source:sha(model.sourceRecords),links:sha(model.semanticAssociations),
      review:sha(model.precision.review),members:sha(members),
      ipa:sha(dictionaryPronunciations(detail,word)),manual:model.manual});
    if(sample.some(x=>x.word===word)||cases.includes(word)){
      ledger.push({word,...sample.find(x=>x.word===word),tiers,
        records:model.sourceRecords.map(s=>({id:s.sourceId,record:s.sourceRecord,synset:s.sourceSynset,
          meaning:s.gloss,definition:s.sourceSense,pos:s.pos,tags:s.tags,topics:s.topics,license:s.license,
          order:s.sourceOrder,taggedCount:s.taggedCount,isPhrase:s.isPhrase})),
        associations:model.semanticAssociations});
    }
    if(cases.includes(word))fixtures[word]={raw,detail};
  }
  if(rawSnapshot)rawRecords.push(...verifiedRaw);
  rawRecords.sort((a,b)=>order.get(a[0])-order.get(b[0]));
  rows.sort((a,b)=>order.get(a.word)-order.get(b.word));
  ledger.sort((a,b)=>order.get(a.word)-order.get(b.word));
  await store(dir+'/'+phase+'.json.gz',{baseline,rawRecords,rows});
  await store(dir+'/'+phase+'-ledger.json.gz',ledger);
  if(phase==='before')await store(dir+'/fixtures.json.gz',fixtures);
  else{
    const before=await readGzip(dir+'/before.json.gz');
    assert.equal(before.baseline,baseline);
    assert.deepEqual(rawRecords,before.rawRecords);
    const changed=[];
    for(const [i,row] of rows.entries()){
      const prior=before.rows[i];assert.equal(row.word,prior.word);
      for(const key of ['source','links','ipa','manual','review','members'])if(!(row.word==='sharp'&&key==='review'))assert.equal(row[key],prior[key],row.word+' '+key);
      if(JSON.stringify(row.tiers)!==JSON.stringify(prior.tiers)){
        assert.ok(allowedTiers.has(row.word),row.word+' unexpected change');
        changed.push({word:row.word,before:prior.tiers,after:row.tiers});
      }
    }
    const report={baseline,universe:rawRecords.length,historic:historic.length,fixed:fixed.length,projected:rows.length,derived,
      rawDigest:sha(rawRecords),sample,changed};
    await writeFile(dir+'/comparison.json',JSON.stringify(report,null,2)+'\n');
    console.log({queries:rawRecords.length,newWords:sample.length,changed:changed.map(x=>x.word)});
  }
}finally{await server.close();}
