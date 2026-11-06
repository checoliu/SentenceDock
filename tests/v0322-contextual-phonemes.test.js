import {expect,it} from 'vitest';
import samples from '../docs/v0322/cases.json';
import {contextualPhonemes,allowsContextualPhonemes} from '../src/speech/contextual-phonemes';

it.each(samples)('$id binds only the evidence for that spelling and reading', sample=>{
  for (const accent of ['us','gb']) {
    const phones=contextualPhonemes(sample.word,sample.reading,accent);
    if (sample.reading.status==='uncertain') {
      expect(phones).toBeUndefined();
      continue;
    }
    expect(phones).toBeTruthy();
    expect(allowsContextualPhonemes(sample.word,phones,accent)).toBe(true);
    const changed=structuredClone(sample.reading);
    const record=changed[accent]??changed.unscoped;
    record.sourceRecord='different-source-record';
    expect(contextualPhonemes(sample.word,changed,accent)).toBeUndefined();
    expect(contextualPhonemes('another-word',sample.reading,accent)).toBeUndefined();
  }
});
it('keeps regionless source IPA unscoped while reusing its phones with either existing voice',()=>{
  const sample=samples.find(s=>s.id==='lead-guide');
  expect(sample.reading.us).toBeUndefined();
  expect(sample.reading.gb).toBeUndefined();
  expect(contextualPhonemes('lead',sample.reading,'us')).toBe('lˈiːd');
  expect(contextualPhonemes('lead',sample.reading,'gb')).toBe('lˈiːd');
});
it('does not accept the same token sequence with an unrelated spelling or mismatched voice region',()=>{
  expect(allowsContextualPhonemes('read','lˈɛd','us')).toBe(false);
  expect(allowsContextualPhonemes('record','ɹˈɛkɚd','gb')).toBe(false);
});
