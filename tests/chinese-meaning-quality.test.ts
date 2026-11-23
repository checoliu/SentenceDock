import {describe,expect,it} from 'vitest';
import data from '../src/chinese-meaning-reviews.json';
import {reviewChineseMeaning,reviewedChineseEntries,scopeReviewedChineseMeanings} from '../src/chinese-meaning-review';
import type {DisplayConcept,DisplayGroup,MeaningPrecision} from '../src/meaning-policy';
import type {LearningSense} from '../src/word-presentation';
import type {WordDetails} from '../src/word-details';

const plant=data.reviews.find(r=>r.word==='plant'&&r.concept==='noun|pwn3:00017222-n')!;
const factory=data.reviews.find(r=>r.word==='plant'&&r.concept==='noun|pwn3:03956922-n')!;
function concept(row:typeof plant,text:string):DisplayConcept{
 return {id:row.concept,text,definition:row.definition,label:'',tier:'core',reason:'',order:0,
  senses:[{sourceIdentity:row.identity} as LearningSense]};
}
const group:DisplayGroup={word:'plant',pos:'noun',label:'n.',concepts:[concept(factory,'工厂'),concept(plant,'植物；植物群')],senses:[]};
const precision:MeaningPrecision={core:[group],common:[],special:[],review:[]};

describe('Chinese source review',()=>{
 it('uses a verified learner definition for a default while preserving independent senses',()=>{
  expect(reviewChineseMeaning(precision,'plant','',null)).toBeUndefined();
  const proof=plant.defaultEvidence!;
  const details={query:'plant',entries:[{...proof,senses:[proof]}]} as unknown as WordDetails;
  const result=reviewChineseMeaning(precision,'plant','',details);
  expect(result?.precision.core[0].concepts.map(c=>c.text)).toEqual(['植物','工厂']);
  expect(precision.core[0].concepts.map(c=>c.text)).toEqual(['工厂','植物；植物群']);
 });
 it('prefers a source-bound sense only for unambiguous local contexts',()=>{
  expect(reviewChineseMeaning(precision,'plant','Each plant in the greenhouse has roots.',null)?.precision.core[0].concepts[0].text).toBe('植物');
  for(const sentence of ['A plant was lost.','She said "the plant in the greenhouse looked healthy".','The plant in the greenhouse is next to another plant.']){
   expect(reviewChineseMeaning(precision,'plant',sentence,null)).toBeUndefined();
  }
  const drift={...group,concepts:[{...group.concepts[1],senses:[{sourceIdentity:'drift'} as LearningSense]}]};
  expect(reviewChineseMeaning({...precision,core:[drift]},'plant','Each plant in the greenhouse has roots.',null)).toBeUndefined();
 });
 it('keeps every supplement bound to a licensed original English sense',()=>{
  for(const s of data.supplements){
   const match=reviewedChineseEntries(s.word).find(e=>e.senses[0].sourceRecord===s.sourceRecord);
   expect(match).toMatchObject({pos:s.pos,phonetics:[],senses:[{sourceSense:s.definition,gloss:s.gloss}]});
   expect(match?.license).toBeTruthy();
  }
  expect(reviewedChineseEntries('not-a-reviewed-headword')).toEqual([]);
 });
});

it('keeps the negative root traceable on could without treating it as could or filtering standalone cannot',()=>{
 const direct={...concept(plant,'能'),senses:[{provenance:[{word:'could'}]} as LearningSense]};
 const unrelated={...concept(factory,'不能'),senses:[{provenance:[{word:'cannot'}]} as LearningSense]};
 const modal={...group,pos:'verb',concepts:[unrelated,direct]};
 const supplied={...precision,core:[modal]};
 const scoped=scopeReviewedChineseMeanings(supplied,'Could');
 expect(scoped.core[0].concepts).toEqual([direct]);
 expect(scoped.review[0].senses).toBe(unrelated.senses);
 expect(scopeReviewedChineseMeanings(supplied,'cannot')).toBe(supplied);
 expect(supplied.core[0].concepts).toEqual([unrelated,direct]);
});
