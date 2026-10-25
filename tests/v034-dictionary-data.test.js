import {it,expect} from 'vitest';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {createDictionary} from '../src/dictionary';
import {createWordDetails,lemmaPartsOfSpeech} from '../src/word-details';
import {buildWordPresentation} from '../src/word-presentation';
const load=async name=>JSON.parse(await readFile(new URL('../public/dictionary/'+name,import.meta.url),'utf8'));
const lexical=createWordDetails(async name=>JSON.parse(gunzipSync(await readFile(new URL('../public/word-details/'+name,import.meta.url))).toString()));
const dictionary=createDictionary(load,{supplement:load,lemmas:async w=>(await lexical.lookup(w)).lemmas,partsOfSpeech:async(w,r)=>lemmaPartsOfSpeech(await lexical.lookup(w),w,r)});
it.each([['interesting','It is interesting.','adj','有趣'],['interested','She is interested.','adj','感兴趣'],['realized','I realized that it mattered.','verb','意识到'],['learned','A learned teacher.','adj','博学'],['learning','We are learning English.','verb','学习'],['advance','We advance.','verb','推进'],['English','I learn English.','noun','英语']])('organizes real local %s data with valid Chinese and source-backed POS',async(word,sentence,pos,gloss)=>{
 const result=await dictionary.lookup(word,sentence),details=await lexical.lookup(word,result.lemmas),view=buildWordPresentation(result,details,sentence);expect(view.groups.some(g=>g.pos===pos&&g.senses.some(s=>s.gloss.includes(gloss)))).toBe(true);expect(view.groups.flatMap(g=>g.senses).every(s=>s.sourceId&&s.reliability)).toBe(true);if(word==='interested')expect(view.groups[0].pos).toBe('adj');if(word==='interesting')expect(view.inflections.every(f=>f.root==='interest')).toBe(true);if(word==='English')expect(view.groups.find(g=>g.pos==='noun').senses.slice(0,3).some(s=>s.gloss.includes('英语'))).toBe(true);if(word==='learned')expect(view.groups.map(g=>g.pos)).toContain('verb');if(word==='advance')expect(view.groups.map(g=>g.pos)).toEqual(expect.arrayContaining(['noun','verb','adj']));
});
it('saves the same source-verified verb meaning shown for learning instead of losing it to the direct noun',async()=>{
 const {dictionaryMeaning}=await import('../src/dictionary');const result=await dictionary.lookup('learning','We are learning English.'),details=await lexical.lookup('learning',result.lemmas);expect(dictionaryMeaning(result,details,'We are learning English.')).toContain('动词：学习');
});
