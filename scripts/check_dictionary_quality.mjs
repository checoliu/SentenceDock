// Reproducible structural coverage, not a claim of human semantic correctness.
import { createServer } from 'vite';
import { readFile,writeFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
const server=await createServer({server:{middlewareMode:true},appType:'custom'});
try {
 const {createDictionary,usableChinese}=await server.ssrLoadModule('/src/dictionary.ts');
 const {createWordDetails,lemmaPartsOfSpeech}=await server.ssrLoadModule('/src/word-details.ts');
 const load=async n=>JSON.parse(await readFile('public/dictionary/'+n,'utf8'));
 const lexical=createWordDetails(async n=>JSON.parse(gunzipSync(await readFile('public/word-details/'+n)).toString()));
 const before=createDictionary(load),after=createDictionary(load,{supplement:load,lemmas:async w=>(await lexical.lookup(w)).lemmas, partsOfSpeech:async(w,r)=>lemmaPartsOfSpeech(await lexical.lookup(w),w,r)});
 const lists=JSON.parse(await readFile('scripts/quality-wordlists.json','utf8'));
 const result={date:'2026-10-24',notice:lists.notice,groups:{}};
 async function inspect(words){
  const rows=[];
  for(const word of words){
   const [a,b,en]=await Promise.all([before.lookup(word),after.lookup(word),lexical.lookup(word)]);
   const senses=b.entries.flatMap(e=>e.senses.map(s=>({word:e.word,pos:e.pos,gloss:s.gloss})));
   rows.push({word,before:a.entries.some(e=>e.senses.some(s=>usableChinese(s.gloss))),chinese:senses.length>0,english:en.entries.some(e=>e.senses.length),unknownPOS:senses.some(s=>s.pos==='unknown'),malformed:senses.some(s=>!usableChinese(s.gloss)),sample:senses.slice(0,2)});
  }
  return {denominator:rows.length,before:rows.filter(r=>r.before).length,chinese:rows.filter(r=>r.chinese).length,english:rows.filter(r=>r.english).length,malformed:rows.filter(r=>r.malformed).length,unknownPOS:rows.filter(r=>r.unknownPOS).length,missing:rows.filter(r=>!r.chinese).map(r=>r.word),rows};
 }
 for(const [name,group] of Object.entries(lists.groups))result.groups[name]={source:group.source,...await inspect(group.words)};
 const population=new Set();for(const b of 'abcdefghijklmnopqrstuvwxyz'){for(const word of Object.keys(await load(b+'.json')))population.add(word);for(const word of Object.keys(JSON.parse(gunzipSync(await readFile('public/word-details/'+b+'.json.gz')).toString())))population.add(word);}
 const keys=[...population].sort();let seed=303;const picked=[];
 while(picked.length<100){seed=(Math.imul(1664525,seed)+1013904223)>>>0;const w=keys[seed%keys.length];if(!picked.includes(w))picked.push(w);}
 result.groups.random={source:'100 unique headwords uniformly selected from union of Chinese and English headwords; LCG seed303, fixed sorted population '+keys.length,...await inspect(picked)};
 result.semanticErrorRate='Not inferable automatically. malformed/unknownPOS are structural flags, not measured meaning errors; manual audit documented separately.';
 await writeFile('docs/dictionary-quality-v03.json',JSON.stringify(result,null,2)+'\n');
 console.log(JSON.stringify(Object.fromEntries(Object.entries(result.groups).map(([k,v])=>[k,{n:v.denominator,before:v.before,chinese:v.chinese,english:v.english,malformed:v.malformed,unknownPOS:v.unknownPOS,missing:v.missing}])),null,2));
}finally{await server.close();}
