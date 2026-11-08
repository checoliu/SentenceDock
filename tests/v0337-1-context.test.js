import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {expect,it} from 'vitest';
import {buildWordPresentation} from '../src/word-presentation';
import {contextualPhonemes} from '../src/speech/contextual-phonemes';
const fixtures=JSON.parse(gunzipSync(readFileSync('tests/fixtures/v0337-1-context.json.gz')));
const project=(id,sentence)=>{const f=fixtures[id];return buildWordPresentation(f.raw,f.detail,sentence??f.sentence,'原始手寫笔记');};
it('uses an explicit polite imperative to prioritize the attested verb without inventing a unique sense',()=>{
 const view=project('03');
 expect(view.precision.core[0].pos).toBe('verb');
 expect(view.precision.core[0].concepts[0].text).toBe('记录');
 expect(view.contextMatch?.senseMatched).toBe(false);
 expect(view.contextMatch?.reading?.gb?.ipa).toBe('/ɹɪˈkɔːd/');
});
it('recognizes the noun slot after an existential determiner instead of showing a verb first',()=>{
 const view=project('13');
 expect(view.precision.core[0].pos).toBe('noun');
 expect(view.precision.core[0].concepts[0].text).toBe('作用；功能；机能');
 expect(view.contextMatch?.senseMatched).toBe(false);
});
it.each([
 ['03','Please record whether it is the title of the film.'],
 ['03',"Do not record the interview."],
 ['13','There was no use for that device.'],
])('generalizes the grammatical slot while retaining all source evidence: %s',(id,sentence)=>{
 const current=project(id,sentence),neutral=project(id,'');
 expect(current.precision.core[0].pos).toBe(id==='13'?'noun':'verb');
 expect(current.sourceRecords).toEqual(neutral.sourceRecords);
 expect(current.semanticAssociations).toEqual(neutral.semanticAssociations);
 expect(current.manual).toBe('原始手寫笔记');
 const ids=v=>['core','common','special','review'].flatMap(layer=>layer==='review'?v.precision.review.map(c=>c.id):v.precision[layer].flatMap(g=>g.concepts.map(c=>c.id))).sort();
 expect(ids(current)).toEqual(ids(neutral));
});
it.each([
 ['03','Please record is the name of the workshop.'],
 ['03','Please record the scene: the opening words of the play.'],
 ['03','Please record the scene; the opening words of the play.'],
 ['13','There is no use in waiting: the opening words of the play.'],
 ['03','Please record the results is our title.'],
 ['03','Please record the results was my heading.'],
 ['03','Please record the results became the title of the workshop.'],
 ['13','There is no use in waiting is our title.'],
 ['03','The sign says: Please record is the title.'],
 ['03','Please Record the Number was the heading.'],
 ['03','Please record the record.'],
 ['13','There is no use in waiting is the name of a song.'],
 ['13','use'],
])('does not turn titles, repetitions or missing context into a confirmed reading: %s',(id,sentence)=>{
 const view=project(id,sentence);
 expect(view.contextMatch?.senseMatched).not.toBe(true);
 expect(view.contextMatch?.reading?.status).not.toBe('matched');
 expect(contextualPhonemes(view.query,view.contextMatch?.reading,'gb')).toBeUndefined();
});
it('does not mistake POS evidence for a resolved noun meaning',()=>{
 const view=project('10');
 expect(view.contextMatch?.senseMatched).toBe(false);
 expect(view.precision.core[0].concepts.map(c=>c.text)).toContain('礼物');
});
it('quarantines the exact team-results mistranslation without removing its raw source or valid record senses',()=>{
 const view=project('03',''),id='910d8fc3bf054f7a36f5db134f0624619711e5b414ebf7de45a3c0e04e98232c:record:noun:1';
 const raw=view.sourceRecords.find(s=>s.sourceRecord===id);
 expect(raw.sourceSense).toBe('the number of wins versus losses and ties a team has had');
 expect(raw.gloss).toBe('最高纪录');
 expect(view.precision.review.some(c=>c.senses.some(s=>s.sourceRecord===id))).toBe(true);
 expect(view.precision.core.some(g=>g.concepts.some(c=>c.senses.some(s=>s.sourceRecord===id)))).toBe(false);
 const visible=[...view.precision.core,...view.precision.common,...view.precision.special];
 expect(visible.some(g=>g.concepts.some(c=>c.text==='最高纪录'&&c.senses.some(s=>s.sourceSynset==='00063014-n'||s.semanticGroup==='pwn3:00063014-n')))).toBe(true);
});
it.each(['changed-record','changed-definition','changed-chinese'])('does not quarantine a drifted or independent record source: %s',change=>{
 const fixture=fixtures['03'],raw=structuredClone(fixture.raw);
 for(const entry of raw.entries)for(const sense of entry.senses)if(sense.sourceRecord?.endsWith(':record:noun:1')){
  if(change==='changed-record')sense.sourceRecord+='-new';
  if(change==='changed-definition')sense.sourceSense='an extreme attainment';
  if(change==='changed-chinese')sense.gloss='胜负记录';
 }
 const view=buildWordPresentation(raw,fixture.detail,'');
 expect(view.evidenceGroups.flatMap(g=>g.senses).some(s=>s.sourceCorrection?.id==='v0337-1-record-team-results-quarantine')).toBe(false);
});
