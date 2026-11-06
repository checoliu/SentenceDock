import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { buildWordPresentation } from '../src/word-presentation';
const data = JSON.parse(gunzipSync(readFileSync(new URL('./fixtures/v03181/source-results.json.gz', import.meta.url))).toString());
const model = (word, sentence = '') => buildWordPresentation(structuredClone(data[word].result), structuredClone(data[word].details), sentence, '手写繁體笔记');
const core = (p) => p.precision.core;
it('prioritizes the existing grasp sense only with an explicit in-hand argument', () => { const p = model('hold', 'I hold the book in my hand.'); expect(core(p)[0].label).toBe('vt.'); expect(core(p)[0].concepts[0].text).toBe('抓，拿，持'); expect(core(p).flatMap(g => g.concepts.map(c => c.text))).toContain('使保持某状态；保持；维持'); });
it('prioritizes fruit preserve with licensed compound evidence, keeping all noun meanings', () => { const p = model('preserve', 'A fruit preserve is on the table.'); const n = core(p).find(g => g.pos === 'noun'); expect(n.concepts[0].text).toBe('果酱'); expect(n.concepts.map(c => c.text)).toEqual(expect.arrayContaining(['私人渔猎场（或保留地）', '（某人或群体活动、工作等的）专门领域', '果酱', '腌菜；泡菜'])); });
it.each(['', 'I hold the book.', 'I hold a meeting.', 'I hold the book near his hand.', 'I hold it in my handbag.', 'I hold it in my hand and hold a meeting.'])('does not infer a universal hold first sense: %s', sentence => { expect(core(model('hold', sentence))[0].concepts[0].text).toBe('使保持某状态；保持；维持'); });
it('leaves neutral preserve ordering unchanged rather than assuming a commonest noun sense', () => { const p = model('preserve'); expect(core(p)[0].concepts[0].text).toBe('保持；维持'); expect(core(p).find(g => g.pos === 'noun').concepts[0].text).toBe('私人渔猎场（或保留地）'); });
it.each(['The preserve belongs to them.', 'Fruit grows near the preserve.', 'The fruit may preserve its color.', 'A fruit preserve and another preserve.'])('requires an immediate unambiguous compound, not a nearby fruit token: %s', sentence => { const p = model('preserve', sentence); expect(core(p).find(g => g.pos === 'noun').concepts[0].text).toBe('私人渔猎场（或保留地）'); });
it('does not change original source identities, associations, manual text or independent sense membership', () => { for (const [word, sentence] of [['hold', 'I hold the book in my hand.'], ['preserve', 'A fruit preserve is on the table.']]) {
    const a = model(word), b = model(word, sentence);
    expect(b.sourceRecords).toEqual(a.sourceRecords);
    expect(b.semanticAssociations).toEqual(a.semanticAssociations);
    expect(b.manual).toBe('手写繁體笔记');
    const members = (p) => [...p.precision.core, ...p.precision.common, ...p.precision.special].flatMap(g => g.concepts.flatMap(c => c.senses.map(s => s.sourceIdentity))).concat(p.precision.review.flatMap(c => c.senses.map(s => s.sourceIdentity))).sort();
    expect(members(b)).toEqual(members(a));
} });
it('retains a null-record rule only for the matching word and English definition', async () => { const { correctedSourceSense } = await import('../src/sense-corrections'); const rows = JSON.parse(readFileSync(new URL('../src/sense-corrections.json', import.meta.url), 'utf8')).rows; const r = rows.find((r) => r.sourceRecordId === null), s = { gloss: r.originalMeaning, tags: r.usageTags, topics: r.topics, sourceId: r.sourceId, sourcePos: r.partOfSpeech, sourceSense: r.sourceDefinition, reliability: 'current' }; expect(correctedSourceSense('another-word', s).sourceCorrection).toBeUndefined(); expect(correctedSourceSense(r.word, { ...s, sourceSense: 'different definition' }).sourceCorrection).toBeUndefined(); expect(correctedSourceSense(r.word, s).gloss).toBe(r.correctedMeaning); });
it('preserves the existing source-supported hold true candidate', () => { expect(core(model('hold', 'The rule may hold true.'))[0].concepts[0].text).toBe('合适；适当；适用'); });
it('refuses local promotion when the licensed English evidence is missing or changed', () => { for (const word of ['hold', 'preserve']) {
    const d = structuredClone(data[word].details);
    for (const e of d.entries)
        for (const s of e.senses)
            s.definition = 'unreviewed definition';
    const sentence = word === 'hold' ? 'I hold the book in my hand.' : 'A fruit preserve is on the table.';
    const p = buildWordPresentation(data[word].result, d, sentence);
    expect(core(p).find(g => g.pos === (word === 'hold' ? 'verb' : 'noun')).concepts[0].text).toBe(word === 'hold' ? '使保持某状态；保持；维持' : '私人渔猎场（或保留地）');
} });
it('does not rank a changed Chinese source tuple even if its normalized text looks the same', () => { const r = structuredClone(data.hold.result); for (const e of r.entries)
    for (const s of e.senses)
        if (s.gloss === '抓，拿，持')
            s.gloss = ' 抓，拿，持 '; const p = buildWordPresentation(r, data.hold.details, 'I hold the book in my hand.'); expect(core(p)[0].label).toBe('v.'); });

const previous=JSON.parse(readFileSync(new URL('../docs/v0316/after-samples.json',import.meta.url),'utf8'));
it('keeps lead and make neutral basic verbs from the official baseline',()=>{for(const[word,want]of[['lead','带领；引导；引路'],['make','作；做']]){const p=buildWordPresentation((data[word]?.result??previous.find(r=>r.word===word).result),null,'');expect(p.precision.core.find(g=>g.pos==='verb').concepts[0].text).toBe(want);}});
it('keeps independently identified run and learn semantic facets',()=>{for(const[word,ids]of[['run',['01926311-v','02443849-v','01526290-v','02563327-v','02066939-v']],['learn',['00597915-v','00598954-v','00604576-v']]]){const p=buildWordPresentation(previous.find(r=>r.word===word).result,null,'');const actual=p.sourceRecords.map(s=>s.sourceSynset);for(const id of ids)expect(actual).toContain(id);}});
it('keeps English five core meanings and separate American person and language meanings',()=>{const e=buildWordPresentation(previous.find(r=>r.word==='English').result,null,'');expect(e.precision.core.flatMap(g=>g.concepts.map(c=>c.text))).toEqual(['英语','英格兰人','英格兰的','英格兰人的','英语的']);const a=buildWordPresentation(previous.find(r=>r.word==='American').result,null,'');expect(a.precision.core.find(g=>g.pos==='noun').concepts.map(c=>c.text)).toEqual(['美国人','美国英语；美式英语']);});
it('preserves the neutral bank and record baseline without certifying frequency order',()=>{for(const[word,first,required]of[['bank','岸；河边',['银行','岸；河边']],['record','最高纪录',['记录','最高纪录']]]){const p=buildWordPresentation(previous.find(r=>r.word===word).result,null,'');const nouns=p.precision.core.find(g=>g.pos==='noun').concepts;expect(nouns[0].text).toBe(first);for(const text of required)expect(nouns.some(c=>c.text.includes(text))).toBe(true);}});

it.each(['I hold power in my hand.','I hold the future in my hands.'])('does not promote physical grasp for an unreviewed abstract object: %s',sentence=>{expect(core(model('hold',sentence))[0].label).not.toBe('vt.');});
it.each(['Will fruit preserve its color?','Does fruit preserve well?','These fruit preserve their freshness.'])('does not mistake fruit subjects for noun compounds: %s',sentence=>{expect(core(model('preserve',sentence))[0].pos).toBe('verb');});
it.each(['I hold the pen in my hand.','We hold a bowl in our right hands.'])('supports independently sourced physical example nouns: %s',sentence=>{expect(core(model('hold',sentence))[0].concepts[0].text).toBe('抓，拿，持');});

it.each(['I hold the book in my hand luggage.','I hold the book in my hand-me-down bag.'])('requires hand to end the reviewed construction: %s',sentence=>{expect(core(model('hold',sentence))[0].label).not.toBe('vt.');});

it('uses the attested physical grasp for a cup in hand with a bounded temporal clause',()=>{
  const p=model('hold','Hold the cup in your hand until I return.');
  expect(p.precision.core[0].concepts[0].text).toBe('抓，拿，持');
  expect(p.contextMatch).toMatchObject({pos:'verb',senseMatched:true});
  expect(p.contextMatch.reading).toBeUndefined();
  expect(p.sourceRecords).toEqual(model('hold').sourceRecords);
});
it('does not treat a noun mention as the verb even when a physical phrase follows',()=>{
  const p=model('hold','The password is hold the book in your hand.');
  expect(p.precision.core[0].concepts[0].text).not.toBe('抓，拿，持');
  expect(p.contextMatch?.senseMatched).not.toBe(true);
});
it('does not certify a reviewed grasp inside a metalinguistic colon boundary',()=>{
  const p=model('hold','The password is: hold the book in your hand.');
  expect(p.contextMatch?.senseMatched).not.toBe(true);
  expect(core(p)[0].label).not.toBe('vt.');
});
it('does not certify jam from a fruit preserve phrase with no disambiguating complement',()=>{
  const p=model('preserve','The fruit preserve is a protected area of native orchards.');
  expect(p.contextMatch?.senseMatched).not.toBe(true);
});
it('does not match a proper-name compound by its final token',()=>{
  const p=model('hold','Hold the World Cup in your hands until you can host it.');
  expect(p.contextMatch?.senseMatched).not.toBe(true);
  expect(core(p)[0].label).not.toBe('vt.');
});
