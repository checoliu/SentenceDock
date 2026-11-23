import {describe,expect,it} from 'vitest';
import {createDictionary} from '../src/dictionary';
import supplement from '../src/high-frequency-chinese.json';
import {miniMeaningPreference} from '../src/mini-meanings';
import {sourceLicenseStatus} from '../src/sense-provenance';
import {buildWordPresentation} from '../src/word-presentation';

const dict=createDictionary(async()=>({}));

describe('licensed high-frequency Chinese supplements',()=>{
 it('adds one traceable translation per source sense without creating IPA or new lemma edges',async()=>{
  for(const [word,entries] of Object.entries(supplement)){
   const result=await dict.lookup(word);
   for(const entry of entries){
    expect(result.entries).toContainEqual({...entry,senses:entry.senses.map(s=>({...s,contextPreferred:false}))});
    expect(sourceLicenseStatus(entry.sourceUrl,entry.license)).toBe('licensed');
    expect(entry.phonetics).toEqual([]);
    for(const sense of entry.senses){
     expect(sense.sourceRecord).toBeTruthy();
     expect(sense.sourceSense).toBeTruthy();
     expect(sense.gloss).toMatch(/\p{Script=Han}/u);
     expect(sense.reviewStatus).toContain('not-independently-reviewed');
     expect(sense.sourceDerivation.references.every(r=>/^[a-f0-9]{64}$/.test(r.sha256))).toBe(true);
    }
   }
   expect(result.inflections).toBeUndefined();
  }
 },15000);

 it.each([
  ['nah','Nah, I think I will stay home.','intj','不'],
  ['stressful','It was a stressful week.','adj','压力'],
  ['texted','She texted me after lunch.','verb','发短信'],
  ['manning','They are manning the gate.','verb','值守'],
  ['donut','He bought a donut at the station.','noun','甜甜圈'],
  ['ranger','We spoke to a ranger at the trailhead.','noun','护林员'],
  ['recast','They recast the statue.','verb','重塑'],
 ])('projects %s through the same core data on both cards',async(word,sentence,pos,meaning)=>{
  const model=buildWordPresentation(await dict.lookup(word,sentence),null,sentence);
  const group=miniMeaningPreference(model,sentence).groups[0];
  expect(group.pos).toBe(pos);
  expect(group.concepts[0].text).toContain(meaning);
  expect([...model.precision.core,...model.precision.common,...model.precision.special]).toContain(group);
 });

 it('keeps distinct ranger meanings and source-local inflection evidence',async()=>{
  const ranger=buildWordPresentation(await dict.lookup('ranger'),null,'');
  expect(ranger.precision.core[0].concepts[0].text).toContain('护林员');
  expect(ranger.precision.special.flatMap(g=>g.concepts).some(c=>c.text.includes('突击队员'))).toBe(true);
  const grunting=await dict.lookup('grunting');
  const entry=grunting.entries.find(e=>e.word==='grunting')!;
  expect(entry.pos).toBe('verb');
  expect(entry.senses[0].sourceDerivation).toMatchObject({kind:'declared-inflection-editorial-translation',root:'grunt'});
  expect(entry.senses[0].sourceDerivation?.references[0].original).toContain('present');
 });
});
