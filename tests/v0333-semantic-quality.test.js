import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {expect,it} from 'vitest';
import {buildWordPresentation} from '../src/word-presentation';
import {contextualPhonemes} from '../src/speech/contextual-phonemes';

const fixture=JSON.parse(gunzipSync(readFileSync('tests/fixtures/v0321-context.json.gz')));
const project=(key,sentence='')=>{
  const {raw,detail}=fixture[key];
  return buildWordPresentation(raw,detail,sentence,'手寫保留');
};

it.each([
  ['read-modal','We will read is the title of the handout.'],
  ['record-verb','We must record the scene is the name of the episode.'],
  ['wind-air','The wind Is Blowing was the heading of that page.'],
  ['bank-river','The River bank is a café near the station.'],
  ['bank-river','The river bank is the title of the story.'],
])('keeps actual naming uses as candidates (%s)',(key,sentence)=>{
  const view=project(key,sentence);
  expect(view.contextMatch?.senseMatched).not.toBe(true);
  expect(view.contextMatch?.reading?.status).not.toBe('matched');
  expect(contextualPhonemes(view.query,view.contextMatch?.reading,'gb')).toBeUndefined();
  expect(view.manual).toBe('手寫保留');
});

it('still binds the reading of a main verb outside an embedded naming clause',()=>{
  const view=project('record-verb','We will record whether it is the title of the film.');
  expect(view.contextMatch?.reading?.gb?.ipa).toBe('/ɹɪˈkɔːd/');
});

it('projects a continuous operating period for the exact run noun definition',()=>{
  const view=project('run-manager');
  const texts=['core','common','special'].flatMap(tier=>view.precision[tier])
    .filter(g=>g.pos==='noun').flatMap(g=>g.concepts.map(x=>x.text));
  expect(texts).toContain('连续运行期');
  expect(texts).not.toContain('经营时期');
  expect(view.sourceRecords.filter(r=>r.gloss==='经营时期')).toHaveLength(2);
  expect(view.precision.core[0].concepts[0].text).toMatch(/跑/);
  expect(view.manual).toBe('手寫保留');
});

it.each([
 'We will read the book whose title is the name of its hero.',
 'We will read the book she says is the title character’s story.',
 'We will read the letter it turns out is the title of the first chapter.',
])('does not suppress the main verb because a relative clause refers to a title: %s',sentence=>{
 const view=project('read-modal',sentence);
 expect(view.contextMatch?.reading?.gb?.ipa).toBe('/ɹiːd/');
});

it.each([
 ['read-modal','We Will read the instructions.','/ɹiːd/'],
 ['record-verb','They Might record this section after lunch.','/ɹɪˈkɔːd/'],
])('keeps OCR-cased auxiliary verbs distinct from a capitalized name: %s',(key,sentence,ipa)=>{
 expect(project(key,sentence).contextMatch?.reading?.gb?.ipa).toBe(ipa);
});

it.each(['which','Which'])('does not mistake a one-word embedded question for a title label: %s',word=>{
 expect(project('record-verb','We will record '+word+' is the title.').contextMatch?.reading?.gb?.ipa).toBe('/ɹɪˈkɔːd/');
});
