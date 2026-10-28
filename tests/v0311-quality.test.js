import {readFile,writeFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {expect,it} from 'vitest';
import {createDictionary} from '../src/dictionary';
import {createWordDetails,lemmaPartsOfSpeech} from '../src/word-details';
import {buildWordPresentation} from '../src/word-presentation';
import fixture from './fixtures/v0311-meaning-quality.json';
const load=async(n)=>JSON.parse(await readFile(new URL('../public/dictionary/'+n,import.meta.url),'utf8'));
const lexical=createWordDetails(async n=>JSON.parse(gunzipSync(await readFile(new URL('../public/word-details/'+n,import.meta.url))).toString()));
const dictionary=createDictionary(load,{supplement:load,reviewed:load,lemmas:async w=>(await lexical.lookup(w)).lemmas,partsOfSpeech:async(w,r)=>lemmaPartsOfSpeech(await lexical.lookup(w),w,r)});
it('audits 150 stratified actual-asset lookups, preserving inputs and manual notes without AI',async()=>{
 const rows=[];
 for(const sample of fixture.rows){const r=await dictionary.lookup(sample.word,sample.sentence),raw=JSON.stringify(r),details=await lexical.lookup(sample.word,r.lemmas),manual='manual' in sample?sample.manual:undefined,v=buildWordPresentation(r,details,sample.sentence,manual);expect(JSON.stringify(r)).toBe(raw);if(manual)expect(v.manual).toBe(manual);if(sample.expectedPos==='none')expect(v.missingChinese).toBe(true);expect(v.groups.flatMap(g=>g.senses).every(s=>s.sourceId&&/\p{Script=Han}/u.test(s.gloss))).toBe(true);rows.push({...sample,inflections:v.inflections,groups:v.groups.map(g=>({pos:g.pos,mappedFrom:g.mappedFrom,senses:g.senses.map(s=>({gloss:s.gloss,tags:s.tags,source:s.sourceId}))})),manual:v.manual});}
 expect(rows).toHaveLength(150);
 const actual=rows.filter(x=>x.expectedPos!=="none"&&x.stratum!=="用户手动释义");
 expect(actual.filter(x=>x.groups.length).length,"release regression: a failed maintenance build must not empty the Chinese supplement").toBeGreaterThanOrEqual(120);
 if(process.env.SENTENCEDOCK_QUALITY_REPORT)await writeFile(process.env.SENTENCEDOCK_QUALITY_REPORT,JSON.stringify({notice:fixture.notice,dataLicense:"Chinese lexical derivatives: Wiktionary contributors, CC BY-SA 4.0; public/dictionary/NOTICE.md",rows},null,2)+'\n');
},20000);
