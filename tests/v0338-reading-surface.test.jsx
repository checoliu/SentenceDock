// @vitest-environment jsdom
import React from 'react';
import {afterEach,expect,it} from 'vitest';
import {cleanup,render,screen} from '@testing-library/react';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {buildWordPresentation} from '../src/word-presentation';
import {AccentPronunciation} from '../src/components/AccentPronunciation';
const f=JSON.parse(gunzipSync(readFileSync('tests/fixtures/v0338-evidence.json.gz'))).held;
afterEach(cleanup);
it('keeps the reliable current-spelling US citation when a new POS frame only has extra regionless evidence',()=>{
 const p=buildWordPresentation(f.raw,f.detail,'He held the glass by its stem while the technician adjusted the lamp.');
 render(<AccentPronunciation word="held" details={f.detail} preferredPOS={p.candidatePos} contextReading={p.contextMatch?.reading} unconfirmed card/>);
 expect(screen.getByRole('button',{name:/held 的美音$/}).parentElement.textContent).toContain('/hɛld/');
 expect(screen.getByText('音标与异读来源').closest('details').textContent).toContain('/ˈhɛld/');
});
