import {it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {buildWordPresentation,suggestedLemma} from '../src/word-presentation';
const fixtures=JSON.parse(gunzipSync(readFileSync('tests/fixtures/v0341-context.json.gz')));
const project=(id,sentence=fixtures[id].sentence)=>{const f=fixtures[id];return buildWordPresentation(f.raw,f.detail,sentence,'人工释义原樣');};
const first=p=>p.precision.core[0]?.concepts[0];
const members=p=>['core','common','special'].flatMap(t=>p.precision[t].flatMap(g=>g.concepts.flatMap(c=>c.senses.map(s=>s.sourceIdentity)))).concat(p.precision.review.flatMap(c=>c.senses.map(s=>s.sourceIdentity))).sort();
it.each([['I005','noun'],['I006','noun'],['I022','noun'],['I035','verb'],['I043','verb'],['I046','adj'],['I053','verb'],['I054','verb'],['I055','verb'],['I056','verb'],['I065','noun'],['I075','noun']])('prioritizes the source-attested POS using bounded grammar for %s, not IPA availability', (id,pos)=>{
 const f=fixtures[id],p=project(id),neutral=buildWordPresentation(f.raw,f.detail,'','人工释义原樣');
 expect(p.contextMatch?.pos).toBe(pos);expect(p.precision.core[0].pos).toBe(pos);
 expect(p.contextMatch?.senseMatched).toBe(false);expect(p.meaningContextNote).toContain('尚未确定');
 expect(p.sourceRecords).toEqual(neutral.sourceRecords);expect(p.semanticAssociations).toEqual(neutral.semanticAssociations);expect(members(p)).toEqual(members(neutral));expect(p.manual).toBe('人工释义原樣');
 // Grammatical preference must not manufacture a pronunciation-family match.
 expect(p.contextMatch?.reading?.status).not.toBe('matched');
});
it('uses the actual phrase/PWN/English-definition identity chain, not keyword or Chinese similarity',()=>{
 const p=project('I019');expect(first(p).senses.some(s=>s.sourceSynset==='06490173-n')).toBe(true);
 expect(p.contextMatch?.senseMatched).toBe(true);expect(p.contextMatch?.evidence?.kind).toBe('attested-noun-phrase');
 const n=project('I019','The record was on the table.');expect(n.contextMatch?.evidence?.kind).not.toBe('attested-noun-phrase');
});
it.each([
 ['I054','The label “wind it” was pasted on the cover.'],
 ['I054','The words wind it were copied onto the board.'],
 ['I054','Wind the cable is an instruction written on the board.'],
 ['I035','The LED lit up.'],
 ['I055',"Grandfather’s wound was painful."],
 ['I005','Run...'],
 ['I065','Train...'],
 ['I019','The phrase criminal record is the heading.'],
 ['I019','The criminal record store sells jazz albums.'],
])('does not create new certainty from fragments, names, compounds or mentions: %s %s',(id,sentence)=>{
 const p=project(id,sentence);expect(p.contextMatch?.senseMatched).not.toBe(true);
 expect(p.contextMatch?.evidence?.kind).not.toBe('bounded-syntax');
 expect(p.contextMatch?.evidence?.kind).not.toBe('attested-noun-phrase');
});
it('preserves uncertain fine senses after a grammatical fix rather than calling every verb meaning correct',()=>{
 const p=project('I056');expect(p.precision.core[0].pos).toBe('verb');expect(p.contextMatch?.senseMatched).toBe(false);
 const all=['core','common','special'].flatMap(t=>p.precision[t].flatMap(g=>g.concepts));
 expect(all.some(c=>c.senses.some(s=>s.sourceSynset==='01522052-v'))).toBe(true);
});
it('does not relabel a current canonical homograph as a different inflection lemma after POS-only preference',()=>{
 const f=fixtures.I055,p=buildWordPresentation(f.raw,f.detail,'A hunter wound the attackers.');
 expect(p.precision.core[0].pos).toBe('verb');
 expect(suggestedLemma(p)).toBeUndefined();
});

it.each(['A criminal, record in hand, approached the turntable.','I named my album criminal record.'])('does not certify a phrase across punctuation or naming: %s',sentence=>{
 const p=project('I019',sentence);expect(p.contextMatch?.evidence?.kind).not.toBe('attested-noun-phrase');expect(p.contextMatch?.senseMatched).not.toBe(true);
});
it('does not promote a finite homograph as a noun compound',async()=>{
 const {boundedSyntax}=await import('../src/contextual-syntax');
 for(const [word,prefix,suffix] of [['set','The sun ',' in the west.'],['rose','The family ',' in protest.'],['spoke','The teacher ',' for the class.'],['left','The man ',' in a hurry.']]){
  expect(boundedSyntax(word,prefix,suffix,[])?.pos).not.toBe('noun');
 }
});

it.each(['The criminal record stores sell jazz albums.','The criminal record labels sell jazz albums.','The criminal record covers were torn.'])('does not turn an ambiguous plural noun continuation into a finite phrase boundary: %s',sentence=>{
 expect(project('I019',sentence).contextMatch?.evidence?.kind).not.toBe('attested-noun-phrase');
});
it('retains candidates for a bare prepositional fragment',()=>{expect(project('I054','Wind across the platform.').contextMatch?.evidence?.kind).not.toBe('bounded-syntax');});
