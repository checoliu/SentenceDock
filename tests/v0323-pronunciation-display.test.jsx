// @vitest-environment jsdom
import React from "react";
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {cleanup,render} from '@testing-library/react';
import {afterEach,expect,it} from 'vitest';
import {AccentPronunciation} from '../src/components/AccentPronunciation';
import {pronunciationFormLabel} from '../src/ipa';

afterEach(cleanup);
it.each([
  ['are','verb','/ɑɹ/','/ɑː/'],
  ['was','verb','/wʌz/','/wɒz/'],
  ['were','verb','/wɝ/','/wɜː/'],
  ['there','adv','/ðɛɚ/','/ðɛə(ɹ)/'],
  ['the','article','/ði/','/ðiː/'],
  ['you','pron','/ju/','/juː/'],
])('presents the explicitly marked citation form of %s and retains the weak source forms', (word,pos,us,gb)=>{
  const shard=JSON.parse(gunzipSync(readFileSync(`public/word-details/v0314-${word[0]}.json.gz`)).toString());
  const details={query:word,entries:[],lemmas:[],pronunciations:shard[word]};
  const original=JSON.stringify(details);
  const {container}=render(<AccentPronunciation word={word} details={details} preferredPOS={pos} card/>);
  expect([...container.querySelectorAll('.accent-play .ipa-reading')].map(node=>node.textContent)).toEqual([gb,us]);
  expect([...container.querySelectorAll('.accent-label')].every(node=>node.title.includes('强读'))).toBe(true);
  expect(container.querySelector('.ipa-details')?.textContent).toContain('强读');
  expect(container.querySelector('.ipa-details')?.textContent).toContain('弱读');
  expect(JSON.stringify(details)).toBe(original);
});

it('recognizes the grammatical environment without inventing any region label',()=>{
  expect(pronunciationFormLabel({pos:'article',tags:['US'],sourceNote:'weak form before consonants'})).toBe('弱读（辅音前）');
  expect(pronunciationFormLabel({pos:'verb',tags:['UK'],sourceNote:'non-rhotic; weak form'})).toBe('弱读');
  expect(pronunciationFormLabel({pos:'pron',tags:[],sourceNote:'not weak form'})).toBe('');
});
