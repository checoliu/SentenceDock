import {afterAll,expect,it,vi} from 'vitest';
import {readFile} from 'node:fs/promises';
import {lookupWord} from '../src/dictionary';
import {buildWordPresentation} from '../src/word-presentation';
vi.stubGlobal('fetch',async url=>{const p=String(url);if(!/^\/(?:dictionary|word-details|lexicon-v0315)\/[a-z0-9_.-]+$/i.test(p))throw Error('external/model forbidden');try{return new Response(await readFile(new URL('../public'+p,import.meta.url)));}catch{return new Response('',{status:404})}});
afterAll(()=>vi.unstubAllGlobals());
it('preserves actual source records and association identity under reversed load order for eleven target words',async()=>{
 for(const word of ['English','learn','run','call','preserve','bank','record','present','object','light','set']){
  const input=await lookupWord(word);const original=JSON.stringify(input);
  const a=buildWordPresentation(input,null,''),b=buildWordPresentation({...input,entries:[...input.entries].reverse().map(e=>({...e,senses:[...e.senses].reverse()}))},null,'');
  expect(a.sourceRecords.length,word).toBe(input.entries.reduce((n,e)=>n+e.senses.length,0));
  expect(a.sourceRecords,word).toEqual(b.sourceRecords);expect(a.semanticAssociations,word).toEqual(b.semanticAssociations);expect(JSON.stringify(input)).toBe(original);
 }
});
