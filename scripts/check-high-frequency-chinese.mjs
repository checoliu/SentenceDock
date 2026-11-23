import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile as read,writeFile as write} from 'node:fs/promises';
import {createServer} from 'vite';
import {queries} from './lib/v0316-query.mjs';

const output='artifacts/high-frequency-chinese';
const baseline='/.test-tools/high-frequency-chinese/baseline/src';
const hashes=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const readJson=async file=>JSON.parse(await read(file,'utf8'));
const save=(file,data)=>write(output+'/'+file,JSON.stringify(data,null,2)+'\n');
const inventory=await readJson(output+'/inventory.json');
const added=await readJson('src/high-frequency-chinese.json');
const band=Object.fromEntries(inventory.rows.flatMap(row=>[[row.word,{tier:row.band,kind:'lemma',rank:row.rank,tokens:row.tokens,previous:row.usable,pos:row.pos}],
 ...row.forms.map(f=>[f.word,{tier:row.band,kind:'form',rank:row.rank,tokens:f.count,previous:f.usable,indexed:f.indexed,proof:f.proof}])]));
const han=/\p{Script=Han}/u;
const accepted=text=>han.test(text)&&!/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffd]/.test(text);
const eligible=model=>[...model.precision.core,...model.precision.common,...model.precision.special];
const compact=(group,displayRows)=>{const row=group&&displayRows(group.concepts)[0];return row?{pos:group.pos,text:row.text,id:row.id}:null;};
const s=await createServer({configFile:false,server:{middlewareMode:true,ws:false},appType:'custom'});
async function load(root){
 const {dict,details}=await queries(s,root);
 const {buildWordPresentation}=await s.ssrLoadModule(root+'/word-presentation.ts');
 const {miniMeaningPreference,miniMeaningText}=await s.ssrLoadModule(root+'/mini-meanings.ts');
 const {displayRows}=await s.ssrLoadModule(root+'/meaning-display.ts');
 return async(word,sentence='')=>{
  const raw=await dict.lookup(word,sentence), detail=await details.lookup(word,raw.lemmas);
  const model=buildWordPresentation(raw,detail,sentence);
  const preference=miniMeaningPreference(model,sentence);
  const group=preference.groups[0],row=compact(group,displayRows);
  return {raw,detail,model,mini:row?{...row,text:miniMeaningText(group,row.text,!!preference.pos)}:null,
   full:compact(model.precision.core[0]??model.precision.common[0],displayRows),
   rawChinese:model.sourceRecords.some(r=>accepted(r.gloss)),
   usableChinese:eligible(model).some(g=>g.concepts.some(c=>accepted(c.text)))};
 };
}

try{
 const before=await load(baseline), after=await load('/src');
 const queue=[];
 const counts={};
 const priorFull=(await read('artifacts/chinese-meaning-quality/word-coverage-after.tsv','utf8')).trimEnd().split('\n').slice(1);
 const frozen=new Map(priorFull.map(line=>{const [word,raw,usable]=line.split('\t');return [word,[+raw,+usable]];}));
 const delta=[], unexpected=[];
 const {wordBucket}=await s.ssrLoadModule('/src/lexicon-assets.ts');
 const todo=Object.keys(band).map(word=>({word,bucket:wordBucket(word)})).sort((a,b)=>a.bucket.localeCompare(b.bucket)||a.word.localeCompare(b.word));
 const started=performance.now();
 for(const {word} of todo){
  const row=band[word], key=row.tier+'-'+row.kind;
  const stat=counts[key]??={checked:0,baselineUsable:0,currentUsable:0,baselineRaw:0,currentRaw:0,byPos:{}};
  const result=await after(word);
  const present=Boolean(result.raw.entries.length||result.detail?.entries.length);
  assert.ok(present,JSON.stringify({word,rank:row.rank}));
  const [raw,usable]=frozen.get(word)??[0,0];
  stat.checked++;stat.baselineUsable+=usable;stat.currentUsable+=Number(result.usableChinese);
  stat.baselineRaw+=raw;stat.currentRaw+=Number(result.rawChinese);
  const posWithUsable=new Set(eligible(result.model).filter(g=>g.concepts.some(c=>accepted(c.text))).map(g=>g.pos));
  for(const pos of row.pos??[row.proof.pos]){
   const bucket=stat.byPos[pos]??={sourceHeadwords:0,hasChinese:0};
   bucket.sourceHeadwords++;bucket.hasChinese+=Number(posWithUsable.has(pos));
  }
  if(Object.hasOwn(added,word)){
   const original=await before(word);
   assert.equal(original.usableChinese,false,word);
   assert.deepEqual(result.detail,original.detail,word+' details and IPA');
   const ids=new Set(result.model.sourceRecords.map(r=>r.identity));
   assert.ok(original.model.sourceRecords.every(r=>ids.has(r.identity)),word+' source evidence');
   const all=added[word].flatMap(entry=>entry.senses.map(sense=>[entry.pos,sense]));
   const represented=all.filter(([pos,sense])=>eligible(result.model).some(g=>g.pos===pos&&g.concepts.some(c=>c.senses.some(p=>p.sourceRecord===sense.sourceRecord&&p.sourceId===added[word].find(e=>e.senses.includes(sense)).sourceUrl))));
   delta.push({word,...row,previousRaw:original.rawChinese,rawChinese:result.rawChinese,usableChinese:result.usableChinese,
    previousMini:original.mini,previousFull:original.full,mini:result.mini,full:result.full,senses:all.length,displayedSenses:represented.length});
  }else if(result.usableChinese!==Boolean(usable)||result.rawChinese!==Boolean(raw)){
   unexpected.push({word,...row,raw,usable,currentRaw:result.rawChinese,currentUsable:result.usableChinese,
    first:result.mini});
  }
  if(!result.usableChinese){
   const reason=row.kind==='form'?'declared-form-needs-same-pos-source-review':
    !result.detail?.entries.length?'no-local-english-definition':'no-accepted-aligned-chinese';
   queue.push({word,...row,reason});
  }
 }
 queue.sort((a,b)=>a.rank-b.rank||b.tokens-a.tokens||a.word.localeCompare(b.word));
 await write(output+'/pending.jsonl',queue.map(row=>JSON.stringify(row)).join('\n')+'\n');
 const deltas=new Set(delta.map(r=>r.word));
 assert.deepEqual(Object.keys(added).filter(key=>!deltas.has(key)),[]);
 await save('coverage.json',{counts,total:todo.length,elapsedMs:performance.now()-started,unexpected,delta,
  fullBaseline:{indexed:frozen.size,rawChinese:priorFull.reduce((n,line)=>n+Number(line.split('\t')[1]),0)},
  addedNotPreviouslyIndexed:delta.filter(r=>!frozen.has(r.word)).map(r=>r.word)});
 console.log({inventory:todo.length,counts,unexpected:unexpected.length,acceptedQueries:delta.filter(d=>d.usableChinese).length,
  definedButNotProjected:delta.filter(d=>d.displayedSenses!==d.senses).map(d=>d.word)});

 const fixtures=(await read('artifacts/SentenceDock-Final-Upload/02-Semantic-Failures.jsonl','utf8')).trim().split('\n').map(JSON.parse).filter(r=>r.type==='checkable_reference_context');
 const scored=await readJson('artifacts/chinese-meaning-quality/case-comparison.json');
 assert.equal(fixtures.length,279);
 const history=[];
 for(const {id,data} of fixtures){
  const result=await before(data.targetWord,data.sentence),next=await after(data.targetWord,data.sentence);
  const snapshot=x=>({mini:x.mini,full:x.full,context:x.model.contextSelection,reading:x.model.contextMatch?.reading,
   sources:hashes(x.model.sourceRecords),associations:hashes(x.model.semanticAssociations),detail:hashes(x.detail)});
  const old=snapshot(result), current=snapshot(next);
  assert.deepEqual(current,old,id);
  history.push({id,sentence:data.sentence,word:data.targetWord,expected:data.expectedChinese,old,current});
 }
 await save('history-279.json',{knownPrevious:scored.totals.historical,unchanged:history.length,cases:history});
 console.log({unchangedContext:history.length});
}finally{await s.close();}
