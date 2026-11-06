import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFile, writeFile} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import {createServer} from 'vite';
import {queries} from './lib/v0316-query.mjs';

const baseline = 'd2757ecbc475966518832693171d7774048339fe';
const phase = process.env.SD_PHASE ?? 'after';
if (phase === 'before') {
  assert.equal(execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(), baseline);
  execFileSync('git',['diff','--quiet','HEAD','--','src','public']);
}
const cases = JSON.parse(await readFile('docs/v0321/cases.json'));
const server = await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'});
try {
  const {dict, details} = await queries(server);
  const {buildWordPresentation} = await server.ssrLoadModule('/src/word-presentation.ts');
  const {accentIPA, dictionaryPronunciations} = await server.ssrLoadModule('/src/word-details.ts');
  const {regionalAccentLabel, hasContextualReadings, pronunciationEvidence} = await server.ssrLoadModule('/src/ipa.ts');
  const fixture = {};
  const results = [];
  for (const sample of cases) {
    const {id, word, sentence, expectedPOS, meaningIncludes, ipa, kind} = sample;
    const raw = await dict.lookup(word,sentence);
    const detail = await details.lookup(word,raw.lemmas);
    const model = buildWordPresentation(raw,detail,sentence,'手写繁體');
    const neutral = buildWordPresentation(await dict.lookup(word),detail,'','手写繁體');
    const groups = model.precision.core.length ? model.precision.core : model.precision.common;
    const first = groups[0];
    const firstText = first?.concepts[0]?.text;
    const readings = dictionaryPronunciations(detail,word);
    const context = model.contextMatch;
    const shown = {};
    for (const region of ['us','gb']) {
      if (context?.reading) {
        shown[region] = context.reading[region]?.ipa ?? null;
        continue;
      }
      const candidates = accentIPA(detail,word,region);
      const general = candidates.filter(p => !regionalAccentLabel(p));
      const preferred = general.length ? general : candidates;
      const unknown = preferred.filter(p => p.pos === 'unknown');
      const fallback = new Set(unknown.map(p => p.ipa)).size === 1 ? unknown[0] : undefined;
      const pos = model.candidatePos;
      shown[region] = (pos ? preferred.find(p => p.pos === pos) ?? fallback ?? candidates.find(p => p.pos === pos) : preferred[0])?.ipa ?? null;
    }
    shown.unscoped = context?.reading?.unscoped?.ipa ?? null;
    const warn = context?.reading
      ? context.reading.status === 'uncertain'
      : readings.some(p => pronunciationEvidence(p).status === 'C') || hasContextualReadings(readings, model.candidatePos);
    const semanticsOK = (!expectedPOS || first?.pos === expectedPOS) && (!meaningIncludes || firstText?.includes(meaningIncludes));
    const phonesOK = Object.entries(ipa).every(([region,phones]) => phones.includes(shown[region]));
    let outcome;
    if (kind === 'gap') {
      outcome = semanticsOK && phonesOK && shown.gb === null ? 'missing-evidence' : 'incorrect';
    } else if (kind === 'uncertain') {
      outcome = context?.senseMatched || context?.reading?.status === 'matched'
        ? 'incorrect'
        : warn || !context ? 'reasonable-abstention' : 'incorrect';
    } else {
      outcome = semanticsOK && phonesOK ? 'correct' : 'incorrect';
    }
    assert.equal(model.manual,'手写繁體');
    assert.deepEqual(model.sourceRecords,neutral.sourceRecords,id+' source facts');
    assert.deepEqual(model.semanticAssociations,neutral.semanticAssociations,id+' semantic associations');
    assert.ok(Object.values(context?.reading ?? {}).filter(p => p && typeof p === 'object').every(p => readings.some(original => JSON.stringify(original) === JSON.stringify(p))), id+' exact original reading');
    fixture[id]={raw,detail,neutral:neutral.precision};
    results.push({id,word,sentence,kind,pos:first?.pos??null,meaning:firstText??null,shown,warn,senseMatched:!!context?.senseMatched,outcome});
  }
  const totals = Object.fromEntries(['correct','reasonable-abstention','incorrect','missing-evidence'].map(k => [k,results.filter(r=>r.outcome===k).length]));
  const report = {baseline,phase,total:cases.length,required:cases.filter(s=>s.kind==='required').length,uncertainty:cases.filter(s=>s.kind==='uncertain').length,totals,results};
  await writeFile('docs/v0321/'+phase+'-context.json',JSON.stringify(report,null,2)+'\n');
  if (phase === 'before') {
    await writeFile('tests/fixtures/v0321-context.json.gz',gzipSync(JSON.stringify(fixture)));
  } else {
    const before = JSON.parse(await readFile('docs/v0321/before-context.json'));
    assert.ok(totals.correct > before.totals.correct, 'Contextual results must improve');
    assert.ok(totals.incorrect < before.totals.incorrect, 'Wrong matches must decrease');
    for (const row of before.results.filter(r=>r.outcome==='correct')) {
      assert.equal(results.find(r=>r.id===row.id).outcome,'correct',row.id+' regression');
    }
  }
  console.log(totals, results.filter(r=>r.outcome==='incorrect').map(r=>r.id));
} finally {
  await server.close();
}
