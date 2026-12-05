import {describe, expect, it} from 'vitest';
import {boundedSyntax} from '../src/contextual-syntax';
import {contextPhrasePreference} from '../src/context-phrase-preference';
import {buildWordPresentation} from '../src/word-presentation';
import {miniMeaningPreference} from '../src/mini-meanings';
import type {DictionaryResult} from '../src/dictionary';

describe('Accuracy First Round 3',()=>{
 it('uses finite do support for an attested base predicate after an explicit subject',()=>{
  expect(boundedSyntax('bear','This apple tree is 100 years old, it does not ',' apples anymore.',[])?.pos).toBe('verb');
  expect(boundedSyntax('screen','The nurses did ',' the donor before the operation.',[])?.pos).toBe('verb');
  expect(boundedSyntax('bear','What does ',' the label say?',[])?.evidence.slot).not.toBe('finite-do-support');
  expect(boundedSyntax('bear','She does not call the word "','".',[])).toBeUndefined();
 });
});

it('keeps information retrieval separate from physical direction and proper-name mentions',()=>{
 expect(contextPhrasePreference('look','Look up the correct spelling in a dictionary.',[])?.senses[0].sourceRecord).toBe('oewn-look_up__2.32.00..');
 expect(contextPhrasePreference('look','They look up the chimney each morning.',[])).toBeUndefined();
 expect(contextPhrasePreference('Look','The heading is “Look Up the Date”.',[])).toBeUndefined();
});

it('requires attested inflections and distinguishes cessation, surrender and unrelated senses',()=>{
 expect(contextPhrasePreference('gave','He gave up gambling last year.',[])?.senses[0]).toBeUndefined();
 expect(contextPhrasePreference('gave','He gave up gambling last year.',[{root:'give',pos:'verb',tags:['past']}])?.senses[0].sourceRecord).toBe('simple:give up:verb:1');
 expect(contextPhrasePreference('give','I will give up my place if you need it.',[])?.senses[0].gloss).toContain('让出');
 expect(contextPhrasePreference('give','I will give my sister a call.',[])).toBeUndefined();
 expect(contextPhrasePreference('charge','Ali was in charge of the accounts.',[])?.pos).toBe('noun');
 expect(contextPhrasePreference('charge','They will charge for delivery.',[])).toBeUndefined();
});


it('projects a phrase to both cards without replacing source facts or confirming a unique sense',()=>{
 const raw:DictionaryResult={
  query:'look',lemmas:[],expansions:[],contextMatched:false,contextNote:'',
  entries:['verb','noun'].map(pos=>({word:'look',pos,phonetics:[],senses:[{gloss:pos==='verb'?'看':'目光',tags:[],topics:[]}]})),
 };
 const sentence='Look up the correct spelling in a dictionary.';
 const baseline=buildWordPresentation(raw,null,'','用户手写释义');
 const result=buildWordPresentation(raw,null,sentence,'用户手写释义');
 const mini=miniMeaningPreference(result,sentence).groups[0].concepts[0];
 expect(mini.text).toBe('查阅；查找');
 expect(result.precision.core[0].concepts[0]).toBe(mini);
 expect(result.manual).toBe(baseline.manual);
 expect(result.sourceRecords.map(source=>source.identity)).toEqual(expect.arrayContaining(baseline.sourceRecords.map(source=>source.identity)));
 expect(result.sourceRecords.filter(source=>source.sourceRecord==='oewn-look_up__2.32.00..').map(source=>source.word)).toEqual(['look up']);
 expect(result.contextSelection?.status).toBe('candidate');
 expect(result.contextSelection?.selectedSourceIdentities).toEqual([]);
 expect(result.precision.core.some(group=>group.pos==='noun')).toBe(true);
 expect(baseline.precision.core.flatMap(group=>group.concepts).some(concept=>concept.text.includes('查阅'))).toBe(false);
});
