import{afterAll,expect,it,vi}from'vitest';import{readFile}from'node:fs/promises';
import{lookupWord}from'../src/dictionary';import{lookupWordDetails}from'../src/word-details';import{buildWordPresentation}from'../src/word-presentation';
const requests=[];vi.stubGlobal('fetch',async url=>{const path=String(url);requests.push(path);if(!/^\/(dictionary|word-details|lexicon-v0315)\/[a-z0-9_.-]+$/i.test(path))throw Error('Model/external requests forbidden');try{return new Response(await readFile(new URL('../public'+path,import.meta.url)));}catch{return new Response('',{status:404});}});afterAll(()=>vi.unstubAllGlobals());
it('offers authentic POS-separated candidates for the known uses without selecting a contextual answer',async()=>{
 for(const [word,sentence]of [['minute','A minute difference.'],['minute','A minute ago.'],['advance','An advance booking.'],['advance','An advance booking online.'],['lead','They lead a team.'],['lead','They lead a quiet life.'],['lead','A lead pipe.'],['learned','A learned professor.'],['learned','She learned the truth.'],['read','I read the book.']]){
  const r=await lookupWord(word,sentence),d=await lookupWordDetails(word),m=buildWordPresentation(r,d,sentence);
  expect(m.groups.length,word).toBeGreaterThan(0);expect(m.groups.every(g=>g.senses.every(s=>!!s.sourceId&&s.gloss))).toBe(true);
  if(word==='minute'){expect(m.groups.find(g=>g.pos==='adj').senses.some(s=>s.gloss==='微小的')).toBe(true);expect(m.groups.find(g=>g.pos==='noun').senses.some(s=>s.gloss.split('；').includes('分钟'))).toBe(true);}
  if(word==='advance')expect(m.groups.map(g=>g.pos)).toEqual(expect.arrayContaining(['adj','noun','verb']));
  if(word==='lead')expect(m.groups.find(g=>g.pos==='verb').senses.some(s=>s.gloss.includes('过活'))).toBe(true);
 }
 expect(requests.every(p=>p.startsWith('/dictionary/')||p.startsWith('/word-details/')||p.startsWith('/lexicon-v0315/'))).toBe(true);
});
it('retains distinct licensed read/lead pronunciation variants without inventing a contextual reading',async()=>{
 for(const word of ['read','lead']){const d=await lookupWordDetails(word);const ipa=d.entries.flatMap(e=>e.pronunciations);expect(new Set(ipa.map(p=>p.ipa.replace(/[\/\s]/g,''))).size,word).toBeGreaterThan(1);expect(ipa.some(p=>p.accent==='unknown')).toBe(true);}
});
it('keeps the new Chinese subset identical to the previously verified source snapshot, with no model text',async()=>{
 const {createHash}=await import('node:crypto');const bytes=await readFile(new URL('../public/context-lexicon/v0352.json',import.meta.url));const original=JSON.parse(bytes),subset=JSON.parse(await readFile(new URL('../public/dictionary/reliable-zh-v0353.json',import.meta.url)));
 expect(subset.parentSha256).toBe(createHash('sha256').update(bytes).digest('hex'));expect(subset.sources).toEqual(original.sources);
 expect(subset.entries).toEqual(original.entries.filter(e=>e.gloss_zh).map(e=>({word:e.word,pos:e.pos,sourceId:e.sourceId,gloss:e.gloss_zh,...(e.definition_en?{sourceSense:e.definition_en}:{})})));expect(subset.entries).toHaveLength(14);
});
it('keeps the original dictionary usable if the optional Chinese supplement is unavailable',async()=>{
 vi.resetModules();vi.stubGlobal('fetch',async url=>{const path=String(url);if(path==='/dictionary/reliable-zh-v0353.json')return new Response('',{status:503});if(!/^\/(dictionary|word-details|lexicon-v0315)\/[a-z0-9_.-]+$/i.test(path))throw Error('Model/external forbidden');try{return new Response(await readFile(new URL('../public'+path,import.meta.url)));}catch{return new Response('',{status:404});}});
 const {lookupWord:lookup}=await import('../src/dictionary');const r=await lookup('advance','An advance booking online.');expect(r.entries.some(e=>e.pos==='adj'&&e.senses.some(s=>s.gloss.includes('提前')))).toBe(true);
});
