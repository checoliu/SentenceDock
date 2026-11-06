import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFile,writeFile} from 'node:fs/promises';
import {gzipSync,gunzipSync} from 'node:zlib';
import {createServer} from 'vite';
import {queries} from './lib/v0316-query.mjs';

const [phase,out,base]=process.argv.slice(2);
assert.ok(['before','after'].includes(phase)&&out&&base);
const head=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
assert.equal(head,base);
if(phase==='before')execFileSync('git',['diff','--quiet','HEAD','--','src','public']);
const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const fixed=JSON.parse(await readFile('docs/v0318/sample-words.json')).map(row=>row.word);
const targets='she he him her whom English American run learn make hold preserve lead bank record of the beside journey call can plant face train light minute spring issue mean paper fair sound learned held running children'.split(' ');
assert.equal(new Set(fixed).size,500);
const words=[...new Set([...fixed,...targets])];
const heldOut=JSON.parse(await readFile('docs/v03224/held-out.json'));
const server=await createServer({configFile:false,server:{middlewareMode:true,ws:false},appType:'custom'});
try {
  const {dict,details}=await queries(server);
  const {buildWordPresentation}=await server.ssrLoadModule('/src/word-presentation.ts');
  const {dictionaryPronunciations}=await server.ssrLoadModule('/src/word-details.ts');
  const compact=groups=>groups.map(g=>({pos:g.pos,text:g.concepts.map(c=>c.text)}));
  const summary=model=>({core:compact(model.precision.core),common:compact(model.precision.common),
    special:compact(model.precision.special),first:model.precision.core[0]?.concepts[0]?.text??null});
  const rows=[],fixtures={},contexts=[];
  for(const word of words){
    const raw=await dict.lookup(word);
    const detail=await details.lookup(word,raw.lemmas);
    const view=buildWordPresentation(raw,detail,'','手写繁體 notes');
    rows.push({word,...summary(view),manual:view.manual,raw:hash(raw),detail:hash(detail),
      sourceCount:view.sourceRecords.length,sources:hash(view.sourceRecords),
      associations:hash(view.semanticAssociations),ipa:hash(dictionaryPronunciations(detail,word)),forms:view.inflections});
    if(phase==='before'&&['can','plant','face','train','journey','she'].includes(word))fixtures[word]={raw,detail};
  }
  for(const row of heldOut){
    const raw=await dict.lookup(row.word,row.sentence);
    const detail=await details.lookup(row.word,raw.lemmas);
    const view=buildWordPresentation(raw,detail,row.sentence,'手写繁體 notes');
    const match=view.contextMatch;
    const group=view.precision.core[0];
    const first=group?.concepts[0]?.text??'';
    const verified=match?.senseMatched||match?.reading?.status==='matched';
    const outcome=row.abstain?(verified?'incorrect':'reasonable-abstention'):
      group?.pos===row.pos&&first.includes(row.meaning)&&(!row.excluded||!first.includes(row.excluded))&&
      (!row.reading||match?.reading?.status===row.reading)?'correct':
      !verified&&row.reading?'missing-evidence':'incorrect';
    contexts.push({...row,outcome,actualPOS:group?.pos??null,actualMeaning:first,readingMatch:match?.reading??null});
  }
  await writeFile(out+'/'+phase+'.json.gz',gzipSync(JSON.stringify({head,rows,contexts})));
  if(phase==='before')await writeFile(out+'/fixtures.json.gz',gzipSync(JSON.stringify(fixtures)));
  else {
    const before=JSON.parse(gunzipSync(await readFile(out+'/before.json.gz')));
    const changes=rows.flatMap((row,index)=>{
      const prior=before.rows[index];
      assert.equal(row.word,prior.word);
      for(const key of ['manual','raw','detail','sourceCount','sources','associations','ipa'])assert.equal(row[key],prior[key],row.word+' '+key);
      const changed=['core','common','special','first','forms'].filter(key=>JSON.stringify(row[key])!==JSON.stringify(prior[key]));
      return changed.length?[{word:row.word,changed,before:prior,after:row}]:[];
    });
    const totals=items=>Object.fromEntries(['correct','reasonable-abstention','incorrect','missing-evidence'].map(k=>[k,items.filter(row=>row.outcome===k).length]));
    const report={head,words:words.length,fixed:fixed.length,withSource:rows.filter(r=>fixed.includes(r.word)&&r.sourceCount>0).length,
      beforeContext:totals(before.contexts),afterContext:totals(contexts),changed:changes,contexts,beforeCases:before.contexts};
    await writeFile(out+'/comparison.json',JSON.stringify(report,null,2)+'\n');
    console.log(JSON.stringify({...report,changed:changes.map(({word,changed})=>({word,changed})),contexts:undefined,beforeCases:undefined},null,2));
  }
} finally {await server.close();}
