// @vitest-environment jsdom
import React from 'react';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {afterEach,expect,it} from 'vitest';
import {cleanup,render,screen} from '@testing-library/react';
import {buildWordPresentation} from '../src/word-presentation';
import {WordEditor} from '../src/components/WordEditor';
import {MiniWordCard} from '../src/components/MiniWordCard';
const old=JSON.parse(gunzipSync(readFileSync('tests/fixtures/v0337-1-context.json.gz')));
const verified=JSON.parse(gunzipSync(readFileSync('tests/fixtures/v0321-context.json.gz')));
afterEach(cleanup);
it('does not label a POS/IPA match as a confirmed Chinese sense',()=>{
 const f=old['03'],view=buildWordPresentation(f.raw,f.detail,f.sentence,'手动释义不变');
 expect(view.contextMatch.reading.status).toBe('matched');
 expect(view.contextMatch.senseMatched).toBe(false);
 expect(view.meaningContextNote).toBe('词典常见义 · 当前句义尚未确定');
 expect(view.manual).toBe('手动释义不变');
});
it('labels only the existing source-bound semantic match as confirmed',()=>{
 const f=verified['lead-metal'],view=buildWordPresentation(f.raw,f.detail,'The counterweight is made of lead.');
 expect(view.contextMatch.senseMatched).toBe(true);
 expect(view.meaningContextNote).toBe('首项已匹配本句');
});
it('does not issue a contextual caution for a standalone dictionary lookup',()=>{
 const f=old['03'];for(const sentence of ['', 'record'])expect(buildWordPresentation(f.raw,f.detail,sentence).meaningContextNote).toBe('');
});
it('omits repetitive scope text in the full card without hiding legal senses',async()=>{
 const f=old['05'];render(<WordEditor selection={{word:'lead',sentence:f.sentence,sourceTitle:'test'}} busy={false} onSave={async()=>true} lookup={async()=>f.raw} detailsLookup={async()=>f.detail}/>);
 await screen.findAllByText(/领先/);
 expect(screen.queryByText('词典常见义 · 当前句义尚未确定')).toBeNull();
 expect(screen.queryByText('首项已匹配本句')).toBeNull();
 expect(screen.getAllByText('领先').length).toBeGreaterThan(0);
 expect(screen.getAllByText('铅').length).toBeGreaterThan(0);
});
it.each([{variant:'reading'},{compact:true,allowReturn:false},{variant:'floating'}])('omits repetitive scope text in mini/PiP variants: %j',async variant=>{
 const f=old['05'];render(<MiniWordCard {...variant} selection={{word:'lead',sentence:f.sentence,sourceTitle:'test'}} busy={false} onSave={async()=>true} onReturn={()=>{}} lookup={async()=>f.raw} detailsLookup={async()=>f.detail}/>);
 await screen.findAllByText(/领先/);
 expect(screen.queryByText('词典常见义 · 当前句义尚未确定')).toBeNull();
 expect(screen.queryByText('首项已匹配本句')).toBeNull();
});
it('keeps saved manual notes ahead of automatic candidates without a false contextual claim',async()=>{
 const f=old['05'];render(<MiniWordCard compact allowReturn={false} selection={{word:'lead',sentence:f.sentence,sourceTitle:'test'}} existing={{meaning:'我确认的原始笔记',meaningOrigin:'manual'}} busy={false} onSave={async()=>true} onReturn={()=>{}} lookup={async()=>f.raw} detailsLookup={async()=>f.detail}/>);
 expect(await screen.findByText('我确认的原始笔记')).toBeTruthy();
 expect(screen.queryByText('首项已匹配本句')).toBeNull();
});
it('does not attach a dictionary scope label to a manual-only full card with no dictionary candidates',async()=>{
 const f=old['05'],selection={word:'lead',sentence:f.sentence,sourceTitle:'test'};
 const existing={id:'lead',original:'lead',lemma:'lead',meaning:'完整卡的原始手动笔记',meaningOrigin:'manual',sentence:f.sentence,sourceTitle:'test',status:'new',createdAt:1,updatedAt:1,dueAt:1,reviews:0};
 render(<WordEditor selection={selection} existing={existing} busy={false} onSave={async()=>true} lookup={async()=>({...f.raw,entries:[],lemmas:[],expansions:[]})} detailsLookup={async()=>({query:'lead',entries:[],lemmas:[]})}/>);
 expect((await screen.findAllByText('完整卡的原始手动笔记')).length).toBeGreaterThan(0);
 expect(screen.queryByText('词典常见义 · 当前句义尚未确定')).toBeNull();
});
it('continues to disclose unconfirmed meaning when a source sentence exceeds the inference length budget',()=>{
 const f=old['05'],sentence=f.sentence+' '+('Further information was unavailable. '.repeat(100));
 const view=buildWordPresentation(f.raw,f.detail,sentence);
 expect(view.contextMatch?.senseMatched).not.toBe(true);
 expect(view.meaningContextNote).toBe('词典常见义 · 当前句义尚未确定');
});
