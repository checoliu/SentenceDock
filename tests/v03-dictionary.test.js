import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { expect,it } from 'vitest';
import { createDictionary } from '../src/dictionary';
import { createWordDetails, lemmaPartsOfSpeech } from '../src/word-details';
const load = async(name)=>JSON.parse(await readFile(new URL('../public/dictionary/'+name,import.meta.url),'utf8'));
const details=createWordDetails(async(name)=>JSON.parse(gunzipSync(await readFile(new URL('../public/word-details/'+name,import.meta.url))).toString()));
const dictionary=createDictionary(load,{ supplement:load, lemmas:async(w)=>(await details.lookup(w)).lemmas, partsOfSpeech:async(w,r)=>lemmaPartsOfSpeech(await details.lookup(w),w,r) });
it('provides real Chinese meanings for the V0.3 priority reading words',async()=>{
 for(const word of "love English realized realize learning preserve advance record schedule comfortable beautiful understand understood better went going opportunity institution significant environment development the is have would let's".split(' ')){
  const r=await dictionary.lookup(word);
  expect(r.entries.some(e=>e.senses.some(s=>/[\u3400-\u9fff]/.test(s.gloss)&&!/Template:|模板:|\{\{/.test(s.gloss))),word).toBe(true);
 }
});
it('restores missing inflected Chinese through licensed lexical relations without unrelated homographs',async()=>{
 const r=await dictionary.lookup('realized');
 expect(r.entries.some(e=>e.word==='realize'&&e.senses.some(s=>/意识|认识|实现/.test(s.gloss)))).toBe(true);
 expect(r.query).toBe('realized');
 expect((await dictionary.lookup('going')).entries.some(e=>e.word==='go')).toBe(true);
 expect((await dictionary.lookup('better')).entries.some(e=>e.word==='good')).toBe(true);
 expect((await dictionary.lookup('news')).entries.some(e=>e.word==='new')).toBe(false);
});
it('filters malformed templates centrally, while preserving primary data and rejecting English-only senses',async()=>{
 const row={word:'test',pos:'verb',phonetics:[],senses:[{gloss:':Template:之過去式',tags:[],topics:[]},{gloss:'English definition',tags:[],topics:[]}]};
 const d=createDictionary(async n=>n==='inflections.json'?{}:{test:[row]});
 expect((await d.lookup('test')).entries).toEqual([]);
 expect(row.senses[0].gloss).toBe(':Template:之過去式');
});

it('collapses identical simplified/traditional spelling alternatives without merging distinct meanings',async()=>{
 const {dictionaryChinese}=await import('../src/chinese');
 expect(dictionaryChinese('機關 /机关')).toBe('机关');
 expect(dictionaryChinese('愛 /喜歡')).toBe('爱 /喜欢');
});

it('does not attach the noun go to went/going or pronunciation metadata to would',async()=>{
  for(const word of ['went','going']) expect((await dictionary.lookup(word)).entries.filter(e=>e.word==='go').every(e=>e.pos==='verb')).toBe(true);
  expect((await dictionary.lookup('would')).entries.flatMap(e=>e.senses).some(s=>/^同音词/.test(s.gloss))).toBe(false);
});

it('deduplicates equivalent punctuation within a POS without merging different meanings or mutating raw data',async()=>{
 const {groupChineseSenses}=await import('../src/word-details');
 const sense=gloss=>({gloss,tags:[],topics:[]});
 const rows=[{word:'advance',pos:'noun',phonetics:[],senses:[sense('前进；进步。'),sense('前进; 进步'),sense('预付款')]},{word:'advance',pos:'verb',phonetics:[],senses:[sense('前进；进步')]}];
 const raw=JSON.stringify(rows);const groups=groupChineseSenses(rows);
 expect(groups[0].senses).toHaveLength(2);expect(groups[1].senses).toHaveLength(1);expect(JSON.stringify(rows)).toBe(raw);
});
it('combines Chinese aliases only when the source explicitly assigns the same sense and qualifiers',async()=>{
 const {groupChineseSenses}=await import('../src/word-details');const rows=[{word:'advance',pos:'adj',phonetics:[],senses:[{gloss:'提前的',tags:[],topics:[],sourceSense:'completed before necessary'},{gloss:'预先的',tags:[],topics:[],sourceSense:'completed before necessary'},{gloss:'高级的',tags:[],topics:[],sourceSense:'high level'}]}];
 const raw=JSON.stringify(rows),groups=groupChineseSenses(rows);expect(groups[0].senses.map(s=>s.gloss)).toEqual(['提前的；预先的','高级的']);expect(JSON.stringify(rows)).toBe(raw);
});
