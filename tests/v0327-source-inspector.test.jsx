// @vitest-environment jsdom
import React from 'react';
import {cleanup,render,screen,within} from '@testing-library/react';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {afterEach,expect,it} from 'vitest';
import {buildWordPresentation} from '../src/word-presentation';
import {SourcesSettings} from '../src/components/SourcesSettings';

afterEach(cleanup);
it('identifies the editorial wording separately from the original licensed source records',()=>{
  const {raw,detail}=JSON.parse(gunzipSync(readFileSync('tests/fixtures/v0327-source-senses.json.gz'))).date;
  const {precision}=buildWordPresentation(raw,detail,'');
  render(<SourcesSettings context={{selection:{word:'date',sentence:'',sourceTitle:'验收'},dictionaryReview:{result:raw,precision}}}/>);
  const section=screen.getByRole('region',{name:'项目校对译文',hidden:true});
  expect(within(section).getAllByText('约会对象')).toHaveLength(2);
  expect(within(section).getAllByText('a participant in a date')).toHaveLength(2);
  expect(within(section).getAllByText(/原译.*护花使者/)).toHaveLength(2);
});
