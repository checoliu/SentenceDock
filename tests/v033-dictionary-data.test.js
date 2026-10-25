import {expect,it} from 'vitest';
import {readFile} from 'node:fs/promises';
import {createDictionary,primaryChineseEntries} from '../src/dictionary';
const load=async(name)=>JSON.parse(await readFile(new URL('../public/dictionary/'+name,import.meta.url),'utf8'));
const dictionary=createDictionary(load,{supplement:load,lemmas:async w=>({interesting:['interest'],interested:['interest'],learning:['learn'],learned:['learn'],realized:['realize']}[w]??[])});
it('ships traceable exact-form Chinese for lexical adjectives without substituting the verb root',async()=>{
 for(const [word,pos,meaning] of [['interesting','adj','有趣'],['interested','adj','感兴趣'],['learned','adj','博学'],['learning','noun','学习']]){const result=await dictionary.lookup(word);const entries=primaryChineseEntries(result);expect(entries.every(e=>e.word===word)).toBe(true);expect(entries.some(e=>e.pos===pos&&e.senses.some(s=>s.gloss.includes(meaning)))).toBe(true);}
 const learned=await dictionary.lookup('learned');expect(primaryChineseEntries(learned).some(e=>e.pos==='verb'&&e.senses.some(s=>s.gloss==='学习'))).toBe(true);
 const interest=await dictionary.lookup('interest');expect(interest.entries.some(e=>e.pos==='verb')).toBe(true);const realized=await dictionary.lookup('realized');expect(primaryChineseEntries(realized).some(e=>e.word==='realize')).toBe(true);
});
