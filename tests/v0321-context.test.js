import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {expect,it} from 'vitest';
import cases from '../docs/v0321/cases.json';
import {buildWordPresentation} from '../src/word-presentation';

const fixture = JSON.parse(gunzipSync(readFileSync('tests/fixtures/v0321-context.json.gz')).toString());
const supported = cases.filter(c => c.kind === 'required' || c.kind === 'gap');

it.each(supported)('$id prefers the evidenced contextual result', sample => {
  const {raw,detail} = fixture[sample.id];
  const view = buildWordPresentation(raw,detail,sample.sentence,'手写繁體');
  const first = view.precision.core[0] ?? view.precision.common[0];
  expect(first?.pos).toBe(sample.expectedPOS);
  if (sample.meaningIncludes) expect(first?.concepts[0]?.text).toContain(sample.meaningIncludes);
  if (Object.keys(sample.ipa).length) {
    expect(view.contextMatch?.reading?.status).toBe('matched');
    for (const [region,variants] of Object.entries(sample.ipa)) {
      expect(variants).toContain(view.contextMatch?.reading?.[region]?.ipa);
    }
  }
  if (sample.kind==='gap') expect(view.contextMatch?.reading?.gb).toBeUndefined();
  expect(view.manual).toBe('手写繁體');
});

it.each(['lead-pos-alone','read-ambiguous','read-repeated','wind-unspecified','lead-hyphen'])('%s keeps heteronym candidates open without claiming a reading', id => {
  const sample = cases.find(c=>c.id===id);
  const {raw,detail} = fixture[id];
  const view = buildWordPresentation(raw,detail,sample.sentence);
  expect(view.contextMatch?.reading?.status).toBe('uncertain');
  expect(view.contextMatch?.reading?.us).toBeUndefined();
  expect(view.contextMatch?.reading?.gb).toBeUndefined();
});

it('preserves every displayed source fact when bringing a secondary sense into the core', () => {
  const sample = cases.find(c=>c.id==='wind-clock');
  const {raw,detail,neutral} = fixture[sample.id];
  const view = buildWordPresentation(raw,detail,sample.sentence);
  const identities = precision =>
    [...precision.core,...precision.common,...precision.special]
      .flatMap(g=>g.concepts.flatMap(c=>c.senses.map(s=>s.sourceIdentity))).sort();
  expect(identities(view.precision)).toEqual(identities(neutral));
  expect(buildWordPresentation(raw,detail,'').precision).toEqual(neutral);
});

it('keeps the Chinese evidence when an exact pronunciation binding is missing, without using another sense’s IPA', () => {
  const sample = cases.find(c=>c.id==='lead-guide');
  const {raw,detail} = structuredClone(fixture[sample.id]);
  detail.pronunciations = detail.pronunciations.filter(p=>p.sourceRecord!=='a7020ed5b62c00eafde1');
  const view = buildWordPresentation(raw,detail,sample.sentence);
  expect(view.precision.core[0].concepts[0].text).toContain('带领');
  expect(view.contextMatch?.reading).toEqual({status:'uncertain'});
});

it('handles a new sentence in the same documented grammar frame', () => {
  const {raw,detail} = fixture['record-verb'];
  const view = buildWordPresentation(raw,detail,'You should not record the lecture.');
  expect(view.contextMatch?.reading?.gb?.ipa).toBe('/ɹɪˈkɔːd/');
  expect(view.contextMatch?.senseMatched).toBe(false);
});

it('does not use a nearby modal noun or another clause as evidence for the clicked verb', () => {
  const {raw,detail} = fixture['record-verb'];
  for (const sentence of ['The will record is incomplete.', 'I will wait. Record?']) {
    expect(buildWordPresentation(raw,detail,sentence).contextMatch?.reading?.status).toBe('uncertain');
  }
});

it('does not turn a historical source tag into a grammatical participle', () => {
  const {raw,detail} = fixture['present-verb'];
  const view = buildWordPresentation(raw,detail,'We have already present the results.');
  expect(view.contextMatch?.reading).toEqual({status:'uncertain'});
});
