import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {expect,it} from 'vitest';
import {buildWordPresentation} from '../src/word-presentation';
import {contextualPhonemes} from '../src/speech/contextual-phonemes';

const fixture=JSON.parse(gunzipSync(readFileSync('tests/fixtures/v0321-context.json.gz')));
function present(id, sentence){
  const {raw,detail}=fixture[id];
  return buildWordPresentation(raw,detail,sentence,'保留手寫');
}

it.each([
  ['read-modal','We will Read is the title of the performance.'],
  ['record-verb','They Will Record is the name of a local group.'],
  ['lead-metal','The logo is made of Lead.'],
  ['present-gift','The chosen title is Birthday Present.'],
  ['wind-air','The Wind Is Blowing is the headline.'],
  ['bank-river','On this map the River Bank is a café.'],
])('leaves a capitalized token inside a clause as a candidate (%s)',(id,sentence)=>{
  const view=present(id,sentence);
  expect(view.contextMatch?.senseMatched).not.toBe(true);
  expect(view.contextMatch?.reading?.status).not.toBe('matched');
  expect(contextualPhonemes(view.query,view.contextMatch?.reading,'us')).toBeUndefined();
  expect(view.precision.core.length).toBeGreaterThan(0);
  expect(view.manual).toBe('保留手寫');
});

it.each([
  'Please wind the clock before bedtime.',
  'Do not wind the mechanical clock before noon.',
])('binds the existing wind-up meaning and IPA in an explicit instruction: %s',sentence=>{
  const view=present('wind-clock',sentence);
  expect(view.contextMatch).toMatchObject({pos:'verb',senseMatched:true,reading:{status:'matched',unscoped:{ipa:'/waɪnd/'}}});
  expect(view.precision.core[0].concepts[0].text).toContain('上发条');
  expect(contextualPhonemes(view.query,view.contextMatch?.reading,'gb')).toBe('wˈaɪnd');
});

it('does not use the clock sense for a cable or an incomplete instruction',()=>{
  for(const sentence of ['Please wind the clock cable around the stand.','Do not wind it.','Please Wind the Clock is the headline.']){
    expect(present('wind-clock',sentence).contextMatch?.reading?.status).toBe('uncertain');
  }
});

it.each([
  'The title is this: Please wind the clock before bedtime.',
  'Please wind the clock before bedtime: a short story.',
])('does not take a fragment separated by a colon as a standalone instruction: %s',sentence=>{
  expect(present('wind-clock',sentence).contextMatch?.reading?.status).toBe('uncertain');
});
