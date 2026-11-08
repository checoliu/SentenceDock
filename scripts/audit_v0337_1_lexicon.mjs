import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {gzipSync,gunzipSync} from 'node:zlib';
import {createServer} from 'vite';
import {queries} from './lib/v0316-query.mjs';
const [root]=process.argv.slice(2);assert.ok(root);
const old=JSON.parse(gunzipSync(await readFile(root+'/lexicon/before.json.gz')));
assert.equal(old.baseline,'2988757bc91587e476135ef2ac9c1e5a91e1efd4');
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const server=await createServer({configFile:false,server:{middlewareMode:true,ws:false},appType:'custom'});
const targetIDs=new Set(['v0337-1-record-team-results-quarantine','v0337-1-record-team-results-cow-quarantine']);
try{
 const {dict,details}=await queries(server),{buildWordPresentation:build}=await server.ssrLoadModule('/src/word-presentation.ts'),{buildWordPresentation:priorBuild}=await server.ssrLoadModule('/.test-tools/v0337-1/baseline/src/word-presentation.ts'),{dictionaryPronunciations}=await server.ssrLoadModule('/src/word-details.ts'),{wordBucket}=await server.ssrLoadModule('/src/lexicon-assets.ts');
 const records=old.rawRecords.map(([word,digest])=>[word,digest,wordBucket(word)]).sort((a,b)=>a[2].localeCompare(b[2]));
 for(const[word,digest]of records)assert.equal(hash(await dict.lookup(word)),digest,word+' raw query');
 const words=[...new Set([...old.rows.map(r=>r.word),'record','records','recorded','recording'])],changes=[];
 const all=(p)=>['core','common','special'].flatMap(t=>p[t].flatMap(g=>g.concepts)).concat(p.review);
 const tiers=p=>['core','common','special'].map(t=>p[t].map(g=>[g.pos,g.label,g.concepts.map(c=>c.text)]));
 const projection=p=>['core','common','special'].flatMap(t=>p[t].flatMap(g=>g.concepts.flatMap(c=>c.senses.map(s=>({id:s.sourceIdentity,pos:g.pos,text:c.text,label:c.label,tier:t,synset:s.sourceSynset,group:s.semanticGroup})))));
 for(const word of words){
  const raw=await dict.lookup(word),detail=await details.lookup(word,raw.lemmas),before=priorBuild(raw,detail,'','手寫保留'),after=build(raw,detail,'','手寫保留');
  const row=old.rows.find(r=>r.word===word);
  if(row){assert.equal(hash(raw),old.rawRecords.find(([w])=>w===word)[1]);assert.deepEqual(tiers(before.precision),row.tiers,word+' exact formal HEAD baseline');}
  assert.deepEqual(after.sourceRecords,before.sourceRecords,word+' raw identities');assert.deepEqual(after.semanticAssociations,before.semanticAssociations,word+' unresolved associations');assert.equal(after.manual,before.manual);
  const members=p=>all(p).flatMap(c=>c.senses.map(s=>s.sourceIdentity)).sort();assert.deepEqual(members(after.precision),members(before.precision),word+' every source projection member');
  if(row){assert.equal(hash(after.sourceRecords),row.source);assert.equal(hash(after.semanticAssociations),row.links);assert.equal(hash(dictionaryPronunciations(detail,word)),row.ipa);assert.equal(after.manual,row.manual);}
  const quarantined=after.precision.review.flatMap(c=>c.senses).filter(s=>targetIDs.has(s.sourceCorrection?.id));
  if(!quarantined.length){assert.deepEqual(after.precision,before.precision,word+' unexpected neutral change');continue;}
  assert.ok(['record','records','recorded','recording'].includes(word),word+' only verified surface family');
  assert.equal(quarantined.length,2,word+' exact two separately sourced records');
  const ids=new Set(quarantined.map(s=>s.sourceIdentity));
  assert.ok(quarantined.every(s=>s.sourceSense==='the number of wins versus losses and ties a team has had'&&s.sourceCorrection.displayTier==='review'&&s.sourceCorrection.correctedMeaning===s.sourceCorrection.originalMeaning));
  const reviewIDs=p=>p.review.flatMap(c=>c.senses.map(s=>s.sourceIdentity)).filter(id=>!ids.has(id)).sort();assert.deepEqual(reviewIDs(after.precision),reviewIDs(before.precision),word+' no other quarantine change');
  const legalID='noun|pwn3:00063014-n';
  const stable=p=>['core','common','special'].flatMap(t=>p[t].flatMap(g=>g.concepts.filter(c=>c.id!==legalID&&!c.senses.some(s=>ids.has(s.sourceIdentity))).map(c=>({pos:g.pos,groupLabel:g.label,concept:c})))).concat(p.review.filter(c=>!c.senses.some(s=>ids.has(s.sourceIdentity))).map(c=>({concept:c}))).sort((a,b)=>a.concept.id.localeCompare(b.concept.id));
  assert.deepEqual(stable(after.precision),stable(before.precision),word+' full unrelated concepts and tiers');
  const legal=p=>all(p).find(c=>c.id===legalID);
  const {tier:oldTier,label:oldLabel,reason:oldReason,...oldLegal}=legal(before.precision);
  const {tier:newTier,label:newLabel,reason:newReason,...newLegal}=legal(after.precision);
  assert.deepEqual(newLegal,oldLegal,word+' full independent valid highest-record concept');
  assert.deepEqual([oldTier,newTier],['common','core']);assert.deepEqual([oldLabel,newLabel],['其他来源，语境待核对','']);
  assert.equal(oldReason,newReason+'；同译文独立来源义，收纳至展开层，不合并概念');
  assert.ok(!projection(after.precision).some(s=>ids.has(s.id)),word+' bad text is not an authoritative definition');
  changes.push({word,firstBefore:before.precision.core[0]?.concepts[0]?.text,firstAfter:after.precision.core[0]?.concepts[0]?.text,before:tiers(before.precision),after:tiers(after.precision),quarantinedIdentities:[...ids]});
 }
 const report={baseline:old.baseline,rawQueries:old.rawRecords.length,projected:words.length,fixed500:500,changed:changes,unexpectedChanges:0,rawSourceChanges:0,associationChanges:0,ipaChanges:0,manualChanges:0,sourceProjectionMembersLost:0};
 await writeFile(root+'/lexicon-final.json.gz',gzipSync(JSON.stringify(report)));await writeFile(root+'/lexicon-final-summary.json',JSON.stringify({...report,changed:changes.map(({word,firstBefore,firstAfter,quarantinedIdentities})=>({word,firstBefore,firstAfter,quarantinedIdentities}))},null,2)+'\n');console.log({raw:report.rawQueries,projected:report.projected,changed:changes.map(c=>c.word)});
}finally{await server.close();}
