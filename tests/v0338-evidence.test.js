import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {expect,it} from 'vitest';
import {buildWordPresentation} from '../src/word-presentation';
const data=JSON.parse(gunzipSync(readFileSync('tests/fixtures/v0338-evidence.json.gz')));
const view=(word,sentence,raw=data[word].raw,detail=data[word].detail)=>buildWordPresentation(raw,detail,sentence,'保留手动筆記');
it('uses the attested that-clause definition to prioritize the current learn candidate without certifying the special teach alternative away',()=>{
 const p=view('learn','Only after the meeting did Mara learn that the village fair had moved indoors.');
 expect(p.precision.core[0].concepts[0].text).toBe('得知');
 expect(p.contextMatch?.evidence?.kind).toBe('attested-that-frame');
 expect(p.contextMatch?.senseMatched).toBe(false);
});
it('applies the same source-frame relation to a different real verb with a unique applicable definition',()=>{
 const p=view('hear','I hear that she is ready.');
 expect(p.precision.core[0].concepts[0].text).toBe('得知');
 expect(p.contextMatch?.senseMatched).toBe(true);
 expect(p.contextMatch?.evidence?.kind).toBe('attested-that-frame');
});
it.each(['I learn that poem by heart.','We hear that she is ready is our heading.','Hear that she is ready is the title.','I hear that she is','I hear that bird.'])('does not confuse a demonstrative, title or incomplete complement with evidence: %s',sentence=>{
 const p=view(sentence.toLowerCase().includes('learn')?'learn':'hear',sentence);
 expect(p.contextMatch?.evidence?.kind).not.toBe('attested-that-frame');
 expect(p.contextMatch?.senseMatched).not.toBe(true);
});
it('does not choose from only the translated subset when other applicable source-frame definitions are unmapped',()=>{
 const p=view('notice','I notice that she is ready.');
 expect(p.contextMatch?.senseMatched).not.toBe(true);
 expect(p.contextMatch?.evidence?.kind).not.toBe('attested-that-frame');
});
it.each(['source','definition','synset'])('rejects missing source proof rather than matching by Chinese text: %s',change=>{
 const raw=structuredClone(data.hear.raw);
 for(const e of raw.entries)for(const s of e.senses){
  if(change==='source')e.sourceUrl='https://unverified.example/dict';
  if(change==='definition')s.sourceSense='a changed unrelated English definition';
  if(change==='synset'){delete s.sourceSynset;delete s.semanticGroup;}
 }
 expect(view('hear','I hear that she is ready.',raw).contextMatch?.senseMatched).not.toBe(true);
});
it('recognizes a verified participle before a determiner object in an extended perfect clause without selecting a unique sense',()=>{
 const p=view('closed','When the bell rang, the porter had already closed both shutters.');
 expect(p.precision.core[0].pos).toBe('verb');
 expect(p.contextMatch?.senseMatched).toBe(false);
});
it('uses a verified past form and direct object slot without replacing the original clicked word',()=>{
 const p=view('led','The apprentice, who carried the lamp, led us past the flooded stairs.');
 expect(p.query).toBe('led');expect(p.precision.core[0].pos).toBe('verb');
 expect(p.precision.core[0].concepts[0].text).toContain('带领');
 expect(p.contextMatch?.senseMatched).toBe(false);
});
it('does not treat a participial adjective or acronym as an automatic verb',()=>{
 for(const [w,s]of [['closed','The closed shutters kept out the sun.'],['led','The LED was broken.']])expect(view(w,s).contextMatch?.pos).not.toBe('verb');
});
it('carries an attested past spelling into an existing exact-source verb binding while leaving surface IPA unbound',()=>{
 const p=view('led','She led the visitors to the gallery.');
 expect(p.contextMatch?.senseMatched).toBe(true);
 expect(p.precision.core[0].concepts[0].text).toContain('带领');
 expect(p.contextMatch?.reading?.us).toBeUndefined();
 expect(p.contextMatch?.reading?.gb).toBeUndefined();
});
it('keeps raw source identities, unresolved associations, neutral order and manual notes intact',()=>{
 for(const w of ['learn','hear','led','closed']){
  const before=JSON.stringify(data[w]);const a=view(w,''),b=view(w,w==='closed'?'She had already closed the door.':w==='led'?'She led the visitors to the gallery.':'I '+w+' that she is ready.');
  expect(b.sourceRecords).toEqual(a.sourceRecords);expect(b.semanticAssociations).toEqual(a.semanticAssociations);expect(b.manual).toBe('保留手动筆記');expect(JSON.stringify(data[w])).toBe(before);
 }
});
it.each(['The token hear that the editor had marked was misspelled.','The word learn that he is ready appears on the page.','I hear that she is ready; the words were on a sign.','I hear that she is ready. I hear it again.'])('retains candidates for a mentioned word or repeated target: %s',sentence=>{
 const p=view(sentence.includes('learn')?'learn':'hear',sentence);
 expect(p.contextMatch?.senseMatched).not.toBe(true);
 expect(p.contextMatch?.evidence?.kind).not.toBe('attested-that-frame');
});
it('retains all conflicting active that-frame meanings rather than selecting a translated favorite',()=>{
 const p=view('hold','We hold that she is right.');
 expect(p.contextMatch?.senseMatched).not.toBe(true);
 expect(p.contextMatch?.evidence?.kind).not.toBe('attested-that-frame');
});
it.each(['Did she underline hear that the editor had marked?','May the word hear that he is ready be written here?','I hear that she is a.','I hear that she has the.','The phrase ‘I hear that she is ready’ was copied onto the board.',"The phrase 'I hear that she is ready' was copied.",'The phrase `I hear that she is ready` was copied.'])('does not certify a mentioned token, quoted clause or truncated complement: %s',sentence=>{
 const p=view('hear',sentence);expect(p.contextMatch?.senseMatched).not.toBe(true);expect(p.contextMatch?.evidence?.kind).not.toBe('attested-that-frame');
});
it('does not infer an inflected predicate inside a quoted nominal label',()=>{
 expect(view('led','The label ‘led us into the room’ was printed.').contextMatch?.pos).not.toBe('verb');
});
it.each(['I hear that she is ready is its name.','I hear that she is ready becomes its name.'])('does not bypass the naming guard through a source frame: %s',sentence=>{
 expect(view('hear',sentence).contextMatch?.senseMatched).not.toBe(true);
});
it('retains a conflicting special source synset instead of certifying the active same-definition record',()=>{
 const raw=structuredClone(data.hear.raw),entry=raw.entries.find(e=>e.senses.some(s=>s.sourceSense==='get to know or become aware of, usually accidentally'&&s.sourceSynset));
 const sense=entry.senses.find(s=>s.sourceSense==='get to know or become aware of, usually accidentally'&&s.sourceSynset);
 raw.entries.push({...entry,senses:[{...sense,sourceSynset:'00829107-v',semanticGroup:'pwn3:00829107-v',tags:['dialectal']}]});
 expect(view('hear','I hear that she is ready.',raw).contextMatch?.senseMatched).not.toBe(true);
});
it.each(["The phrase ('I hear that she is ready') was copied onto the board.",'I hear that she is ready and.','I hear that she had moved because.'])('does not promote a parenthesized quote or dangling conjunction: %s',sentence=>{
 const p=view('hear',sentence);expect(p.contextMatch?.senseMatched).not.toBe(true);expect(p.contextMatch?.evidence?.kind).not.toBe('attested-that-frame');
});
it.each(['I hear that she is ready is false.','I hear that she had moved indoors before the inspection.'])('does not turn a complex or unparsed complement into unique certainty: %s',sentence=>{
 expect(view('hear',sentence).contextMatch?.senseMatched).not.toBe(true);
});
it('is independent of source and lexical-sense loading order for the new frame projection',()=>{
 for(const w of ['learn','hear']){
  const sentence='I '+w+' that she is ready.',raw=structuredClone(data[w].raw),detail=structuredClone(data[w].detail);
  raw.entries.reverse();detail.entries.reverse();for(const e of detail.entries)e.senses.reverse();
  const a=view(w,sentence),b=view(w,sentence,raw,detail);
  expect(b.precision).toEqual(a.precision);expect(b.contextMatch).toEqual(a.contextMatch);
 }
});
