import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {gunzipSync, gzipSync} from 'node:zlib';
import {createServer} from 'vite';
import {queries} from './lib/v0316-query.mjs';

const baseline = 'd2757ecbc475966518832693171d7774048339fe';
const phase = process.env.SD_PHASE ?? 'after';
const out = '.test-tools/v0321';
const head = execFileSync('git', ['rev-parse', 'HEAD'], {encoding: 'utf8'}).trim();
if (phase === 'before') {
  assert.equal(head, baseline);
  execFileSync('git', ['diff', '--quiet', 'HEAD', '--', 'src', 'public']);
}
const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const fixed = JSON.parse(await readFile('docs/v0318/sample-words.json')).map(row => row.word);
const universe = gunzipSync(await readFile('docs/v0318/all-word-results.jsonl.gz')).toString().trim().split('\n').map(line => JSON.parse(line).word);
assert.equal(new Set(universe).size, 10888);
assert.equal(new Set(fixed).size, 500);
const guards = 'lead record present object read wind close live use run learn bank hold preserve beside she him She SHE whom English American of the led recorded reads reading winds closed ran learned preserves'.split(' ');
const words = [...new Set([...fixed, ...guards, ...universe])];
const server = await createServer({server:{middlewareMode:true, hmr:false}, appType:'custom'});
try {
  const {dict, details} = await queries(server);
  const {buildWordPresentation} = await server.ssrLoadModule('/src/word-presentation.ts');
  const {dictionaryPronunciations} = await server.ssrLoadModule('/src/word-details.ts');
  const rows = [];
  for (const word of words) {
    const raw = await dict.lookup(word);
    const detail = await details.lookup(word, raw.lemmas);
    const view = buildWordPresentation(raw, detail, '', '手写繁體');
    rows.push({
      word, raw:hash(raw), detail:hash(detail), precision:hash(view.precision),
      first:view.precision.core[0]?.concepts[0]?.text ?? null,
      sourceRecords:hash(view.sourceRecords), associations:hash(view.semanticAssociations),
      ipa:hash(dictionaryPronunciations(detail, word)), manual:hash(view.manual),
    });
    if (rows.length % 2000 === 0) console.log(phase, rows.length);
  }
  await mkdir(out,{recursive:true});
  const compressed = gzipSync(JSON.stringify(rows));
  await writeFile(out+'/'+phase+'-defaults.json.gz', compressed);
  const summary = {baseline, historicalFullList:universe.length, fixed:fixed.length, total:rows.length, snapshotSha256:createHash('sha256').update(compressed).digest('hex')};
  if (phase === 'after') {
    const before = JSON.parse(gunzipSync(await readFile(out+'/before-defaults.json.gz')));
    const changed = rows.flatMap((row,index) => Object.keys(row).filter(key => row[key] !== before[index]?.[key]).map(field => ({word:row.word, field})));
    assert.deepEqual(changed, []);
    await mkdir('docs/v0321', {recursive:true});
    await writeFile('docs/v0321/defaults.json', JSON.stringify({...summary,beforeSnapshotSha256:createHash('sha256').update(await readFile(out+'/before-defaults.json.gz')).digest('hex'),changed},null,2)+'\n');
  }
  console.log(summary);
} finally {
  await server.close();
}
