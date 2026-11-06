import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {expect,it} from 'vitest';
import {buildWordPresentation} from '../src/word-presentation';
import {sourceEvidence} from '../src/semantic-evidence';

const data=JSON.parse(gunzipSync(readFileSync('tests/fixtures/v0327-source-senses.json.gz')));
it.each([
  ['concern','noun','关心的事','涉及','something that interests you because it is important or affects you'],
  ['measure','verb','尺寸为','大小；尺寸','have certain dimensions'],
  ['date','noun','约会对象','护花使者','a participant in a date'],
  ['line','noun','一列；队列','战斗编队系列；排队','a formation of people or things one behind another'],
  ['note','noun','简短的私人信件','短信','a short personal letter'],
  ['support','noun','书面佐证','文档；文档','documentary validation'],
])('%s corrects a defined sense without deleting its source', (word,pos,expected,old,definition)=>{
  const {raw,detail}=data[word];
  const view=buildWordPresentation(raw,detail,'','原手寫');
  const original=sourceEvidence(raw);
  expect(view.sourceRecords).toEqual(original.sourceRecords);
  expect(view.semanticAssociations).toEqual(original.semanticAssociations);
  expect(view.manual).toBe('原手寫');
  const core=view.precision.core.filter(g=>g.pos===pos).flatMap(g=>g.concepts);
  const concept=core.find(c=>c.text===expected);
  expect(concept?.senses).toHaveLength(2);
  for(const sense of concept.senses){
    expect(sense.sourceCorrection).toMatchObject({sourceDefinition:definition,reviewMethod:'reviewed-english-definition'});
    expect(original.sourceRecords.some(s=>s.identity===sense.sourceIdentity&&s.sourceSense===definition)).toBe(true);
  }
  expect(core.some(c=>c.text===old)).toBe(false);
  const drift=structuredClone(raw);
  for(const entry of drift.entries)for(const sense of entry.senses)if(sense.sourceSense===definition)sense.sourceSense='changed English definition';
  expect(buildWordPresentation(drift,detail,'').precision.core.flatMap(g=>g.concepts).some(c=>c.text===expected)).toBe(false);
});

it.each(['cow','compilation'])('rejects a mismatched editorial %s link while preserving the other source',kind=>{
  const {raw,detail}=data.concern;
  const drift=structuredClone(raw);
  const cow=e=>e.sourceUrl==='https://omwn.org/omw1.html';
  const definition='something that interests you because it is important or affects you';
  for(const e of drift.entries)for(const s of e.senses)if(s.sourceSense===definition&&cow(e)===(kind==='cow')){
    if(kind==='cow')s.sourceSynset='99999999-n';
    else s.semanticGroup='pwn3:99999999-n';
  }
  const corrections=buildWordPresentation(drift,detail,'').evidenceGroups.flatMap(g=>g.senses)
    .map(s=>s.sourceCorrection?.id).filter(Boolean);
  expect(corrections).not.toContain('v0327-concern-'+kind);
  expect(corrections).toContain('v0327-concern-'+(kind==='cow'?'compilation':'cow'));
});
