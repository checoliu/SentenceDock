// @vitest-environment jsdom
import React from 'react';
import {afterEach, expect, it} from 'vitest';
import {cleanup, render, screen} from '@testing-library/react';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createDictionary} from '../src/dictionary';
import {buildWordPresentation} from '../src/word-presentation';
import {accentIPA, dictionaryPronunciations} from '../src/word-details';
import {AccentPronunciation} from '../src/components/AccentPronunciation';
const rows=JSON.parse(gunzipSync(readFileSync('tests/fixtures/v0320-3.json.gz')));
const model=(w,result=rows[w].result)=>buildWordPresentation(result,rows[w].details,'','用户手動释义');
const texts=(p,tier)=>p.precision[tier].flatMap(g=>g.concepts.map(c=>c.text));
afterEach(cleanup);

it('keeps I as an ordinary pronoun and scopes the separate source-backed numerical adjective',()=>{
 const p=model('I');
 expect(p.precision.core.some(g=>g.pos==='pron'&&g.concepts.some(c=>c.text==='我'))).toBe(true);
 expect(texts(p,'core')).not.toContain('一');
 expect(p.precision.special.some(g=>g.pos==='adj'&&g.concepts.some(c=>c.text==='一'&&c.label.includes('数值')))).toBe(true);
 expect(p.sourceRecords.filter(r=>r.pos==='adj'&&r.gloss==='一')).toHaveLength(2);
});
it('scopes the two explicitly Hokkien we translations without deleting either inclusive/exclusive source',()=>{
 const p=model('we');
 expect(texts(p,'core')).not.toContain('阮');expect(texts(p,'core')).not.toContain('咱人');
 for(const word of ['阮','咱人']){
  const c=p.precision.special.flatMap(g=>g.concepts).find(c=>c.text===word);
  expect(c?.label).toBe('闽南语表达');
  expect(c?.senses.every(s=>s.tags.includes('Hokkien')&&s.sourceSense.includes(word==='阮'?'exclusive we':'inclusive we'))).toBe(true);
 }
 expect(texts(p,'core')).toContain('我们');
});
it('quarantines only the unconfirmed legacy noun he translation while retaining the explicit pronoun and other nominal sources',()=>{
 const p=model('he'),legacy=rows.he.sourceRecords.find(r=>r.pos==='noun'&&r.gloss.startsWith('他'));
 expect(p.precision.core.find(g=>g.pos==='noun')?.concepts.some(c=>c.text===legacy.gloss)??false).toBe(false);
 expect(p.precision.review.some(c=>c.text===legacy.gloss&&c.reason.includes('词性'))).toBe(true);
 expect(p.precision.core.some(g=>g.pos==='pron'&&g.concepts.some(c=>c.text===legacy.gloss))).toBe(true);
 expect(p.sourceRecords).toEqual(rows.he.sourceRecords);
 expect(p.sourceRecords.filter(r=>r.pos==='noun'&&r.gloss!==legacy.gloss)).not.toHaveLength(0);
});
it.each(['him','I','he','we','my','mine','its','them','this'])('%s preserves every original source identity, unresolved association, manual entry and all IPA',w=>{
 const raw=JSON.stringify(rows[w]),p=model(w);
 expect(p.sourceRecords).toEqual(rows[w].sourceRecords);
 expect(p.semanticAssociations).toEqual(rows[w].semanticAssociations);
 expect(p.manual).toBe('用户手動释义');
 expect(dictionaryPronunciations(rows[w].details,w)).toEqual(rows[w].readings);
 for(const a of ['us','gb'])expect(accentIPA(rows[w].details,w,a)).toEqual(rows[w][a]);
 expect(JSON.stringify(rows[w])).toBe(raw);
});
it.each(['my','mine','its','them','this'])('%s does not turn generic or mixed-region source notes into a confirmed UK default',w=>{
 expect(accentIPA(rows[w].details,w,'gb')).toEqual([]);
 render(<AccentPronunciation word={w} card details={rows[w].details}/>);
 expect(document.querySelectorAll('.accent-play')[0].textContent).toContain('暂无音标');
});
it('keeps him nominal weak-form evidence pending without warning that its ordinary pronoun has an unknown pronunciation',()=>{
 render(<AccentPronunciation word="him" card unconfirmed details={rows.him.details}/>);
 expect(screen.queryByText(/当前语境读音未确定/)).toBeNull();
 expect(screen.getByText('音标与异读来源').closest('details').textContent).toContain('弱读词性关联待核对');
});
it.each(['She','she','SHE','beside','besides','whom','English','American','hold','preserve','lead','make','record'])('%s retains the complete reviewed presentation and readings',w=>{
 if(w!=='record')expect(model(w).precision).toEqual(rows[w].precision);
 else {
  // This historical snapshot includes the now-confirmed team-results mistranslation
  // twice. Preserve all other projection/source assertions, not that wrong tier.
  const current=model(w),definition='the number of wins versus losses and ties a team has had';
  const quarantined=rows[w].sourceRecords.filter(s=>s.gloss==='最高纪录'&&s.sourceSense===definition&&(
   s.sourceId==='https://omwn.org/omw1.html'&&s.sourceSynset==='13596986-n'&&!s.sourceRecord||
   s.sourceId==='https://github.com/DanielGregorini/koreader-dicts/releases'&&s.sourceRecord==='910d8fc3bf054f7a36f5db134f0624619711e5b414ebf7de45a3c0e04e98232c:record:noun:1'));
  expect(quarantined).toHaveLength(2);
  const ids=new Set(quarantined.map(s=>s.identity));
  const members=p=>['core','common','special'].flatMap(t=>p[t].flatMap(g=>g.concepts)).concat(p.review).flatMap(c=>c.senses.map(s=>s.sourceIdentity)).sort();
  expect(members(current.precision)).toEqual(members(rows[w].precision));
  const legalID='noun|pwn3:00063014-n';
  const first=current.precision.core[0].concepts[0];
  expect(current.precision.core[0].pos).toBe('noun');
  expect(first).toMatchObject({text:'记录',definition:'information put into a lasting physical medium',tier:'core'});
  const previous=rows[w].precision.common.flatMap(g=>g.concepts).find(c=>c.id===first.id);
  expect(previous?.tier).toBe('common');
  expect(first.senses).toEqual(previous.senses);
  const stable=p=>['core','common','special'].flatMap(t=>p[t].flatMap(g=>g.concepts.filter(c=>c.id!==first.id&&c.id!==legalID&&!c.senses.some(s=>ids.has(s.sourceIdentity))).map(c=>({pos:g.pos,groupLabel:g.label,concept:c})))).concat(p.review.filter(c=>!c.senses.some(s=>ids.has(s.sourceIdentity))).map(c=>({concept:c}))).sort((a,b)=>a.concept.id.localeCompare(b.concept.id));
  expect(stable(current.precision)).toEqual(stable(rows[w].precision));
  const legal=p=>['core','common','special'].flatMap(t=>p[t].flatMap(g=>g.concepts)).find(c=>c.id===legalID);
  const {tier:oldTier,label:oldLabel,reason:oldReason,...oldLegal}=legal(rows[w].precision);
  const {tier:newTier,label:newLabel,reason:newReason,...newLegal}=legal(current.precision);
  expect(newLegal).toEqual(oldLegal);
  expect([oldTier,newTier]).toEqual(['common','core']);
  expect([oldLabel,newLabel]).toEqual(['其他来源，语境待核对','']);
  expect(oldReason).toBe(newReason+'；同译文独立来源义，收纳至展开层，不合并概念');
  expect(current.precision.review.flatMap(c=>c.senses).filter(s=>ids.has(s.sourceIdentity))).toHaveLength(2);
  expect(current.precision.core.flatMap(g=>g.senses).filter(s=>ids.has(s.sourceIdentity))).toEqual([]);
  expect(current.sourceRecords).toEqual(rows[w].sourceRecords);
  expect(current.semanticAssociations).toEqual(rows[w].semanticAssociations);
  expect(current.manual).toBe('用户手動释义');
  expect([...current.precision.core,...current.precision.common].some(g=>g.concepts.some(c=>c.text==='最高纪录'&&c.senses.some(s=>s.sourceSynset==='00063014-n'||s.semanticGroup==='pwn3:00063014-n')))).toBe(true);
 }
 expect(dictionaryPronunciations(rows[w].details,w)).toEqual(rows[w].readings);
});
it('classifies the reviewed records deterministically when dictionary source entries are reversed',()=>{
 const signature=p=>Object.fromEntries(['core','common','special'].map(t=>[t,p.precision[t].flatMap(g=>g.concepts.map(c=>[g.pos,c.text,c.label].join('|'))).sort()]));
 for(const w of ['I','he','we'])expect(signature(model(w,{...rows[w].result,entries:[...rows[w].result.entries].reverse()}))).toEqual(signature(model(w)));
});
it('does not apply the numerical review to a different source record or an edited English definition',()=>{
 const r=structuredClone(rows.I.result);
 for(const e of r.entries)for(const s of e.senses)if(s.gloss==='一') {s.sourceSense='a different documented sense';if(s.sourceRecord)s.sourceRecord+='-different';if(s.sourceSynset)s.sourceSynset='99999999-a';}
 const p=model('I',r);
 expect(p.precision.special.flatMap(g=>g.concepts).filter(c=>c.text==='一'&&c.label.includes('数值'))).toEqual([]);
});
it('does not quarantine an independently identified noun he just because its Chinese text matches',()=>{
 const r=structuredClone(rows.he.result);
 for(const e of r.entries)if(e.pos==='noun')for(const s of e.senses)if(s.gloss.startsWith('他'))s.sourceRecord='independent-nominal-record';
 expect(model('he',r).precision.review.filter(c=>c.reason.includes('遗留名词'))).toEqual([]);
});
it.each(['I','i','he','HE','we','We'])('%s capitalization does not replace the ordinary pronoun with a name or numeric use',async w=>{
 const d=createDictionary(async(n,key)=>n==='inflections.json'?{}:{[key]:rows[w].result.entries},{scoped:true});
 const r=await d.lookup(w),p=model(w,r);
 expect(p.precision.core[0].pos).toBe('pron');
 expect(p.manual).toBe('用户手動释义');
});

it('does not treat a corroborating pronoun record ID as authorization to quarantine a new nominal record',()=>{
 const r=structuredClone(rows.he.result);
 const pron=rows.he.sourceRecords.find(s=>s.pos==='pron'&&s.sourceRecord&&s.gloss.startsWith('他（'));
 expect(pron).toBeDefined();
 for(const e of r.entries)if(e.pos==='noun')for(const sense of e.senses)if(sense.gloss.startsWith('他'))sense.sourceRecord=pron.sourceRecord;
 expect(model('he',r).precision.review.filter(c=>c.reason.includes('遗留名词'))).toEqual([]);
});
