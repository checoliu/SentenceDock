import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {expect,it} from 'vitest';
import {buildWordPresentation} from '../src/word-presentation';
import {sourceEvidence} from '../src/semantic-evidence';

const fixtures=JSON.parse(gunzipSync(readFileSync('tests/fixtures/v0324-semantics.json.gz')).toString());
const get=(word,sentence='')=>{
  const {raw,detail}=fixtures[word];
  const original=JSON.stringify({raw,detail});
  const model=buildWordPresentation(raw,detail,sentence,'原筆記、手写释义');
  expect(JSON.stringify({raw,detail})).toBe(original);
  const evidence=sourceEvidence(raw);
  expect(model.sourceRecords).toEqual(evidence.sourceRecords);
  expect(model.semanticAssociations).toEqual(evidence.semanticAssociations);
  expect(model.manual).toBe('原筆記、手写释义');
  return model;
};
const texts=(model,pos,tier='core')=>model.precision[tier].filter(g=>g.pos===pos).flatMap(g=>g.concepts.map(c=>c.text));

it('uses the exact present headword without restoring a negative or past paraphrase as its lemma',()=>{
  const card=get('can','We can finish the work today.');
  expect(card.inflections).toEqual([]);
  expect(card.details.lemmas).toEqual([]);
  expect(card.precision.core[0].pos).toBe('verb');
  expect(texts(card,'verb')[0]).toBe('能够');
  expect(texts(card,'verb').join()).not.toMatch(/不会|不能|不了/);
  expect(texts(card,'noun').join()).toContain('罐头');
  expect(card.sourceRecords.some(row=>row.word==='cannot')).toBe(true);
});

it.each([
  ['plant','noun',/植珠/,'植物'],
  ['face','noun',/工祖/,'脸；面'],
  ['train','verb',/制订/,'培养；培训；训练'],
  ['journey','noun',/旅游/,'旅程'],
  ['journey','verb',/旅游/,'旅行'],
  ['she','pron',/她, 他, 伊/,'她'],
])('corrects only the reviewed %s %s source display', (word,pos,invalid,expected)=>{
  const card=get(word);
  const displayed=['core','common','special'].flatMap(tier=>texts(card,pos,tier));
  expect(displayed).toContain(expected);
  expect(texts(card,pos)).toContain(word==='she'?'她。':expected);
  expect(displayed).not.toEqual(expect.arrayContaining([expect.stringMatching(invalid)]));
  expect(card.sourceRecords.some(row=>invalid.test(row.gloss))).toBe(true);
});
