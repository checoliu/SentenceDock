// @vitest-environment jsdom
import {afterEach,expect,it} from 'vitest';
import {cleanup,render,screen} from '@testing-library/react';
import {ContextExplanation} from '../src/components/ContextExplanation';
import type {AIResult} from '../src/ai/client';
import type {WordSuggestion} from '../src/ai/protocol';
afterEach(cleanup);
const c={id:'source-1',lemma:'bank',pos:'noun',glossZh:'河岸',definition:'land by a river',sources:[{id:'fixture',name:'Original test fixture',url:'https://example.test',license:'CC0'}],examples:[],frames:[]};
const result:AIResult<WordSuggestion>={status:'ok',message:'fixture',value:{word:'bank',lemma:'bank',pos:'noun',form:'base',meaning_zh:'河岸',explanation_zh:'',uncertain:false},context:{meaning:'河岸',explanation:'',translationSource:'dictionary',selected:[c],uncertain:false,quote:'the river bank',candidates:[c,{...c,id:'source-2',glossZh:'银行'}],omitted:0,reason:''}};
it('keeps all general Chinese meanings before the separate contextual selection and source disclosure',()=>{
 render(<ContextExplanation result={result}/>);const source=screen.getByLabelText('离线中文词义');expect(source.textContent).toContain('河岸');expect(source.textContent).toContain('银行');expect(source.compareDocumentPosition(screen.getByText('当前句中的意思'))&Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();expect(screen.getByText(/AI 从真实词典义项选取/)).toBeTruthy();expect(screen.queryByText('来源例句')).toBeNull();
});
it('labels English-sense translations as AI and keeps candidates visible after a failed request',()=>{
 const ai={...result,context:{...result.context!,translationSource:'ai-translation' as const}};const view=render(<ContextExplanation result={ai}/>);expect(screen.getByText(/AI 译文 · 基于英文词典义项/)).toBeTruthy();view.rerender(<ContextExplanation result={{status:'invalid',message:'offline',context:{...result.context!,uncertain:true,selected:[],reason:'service unavailable'}}}/>);expect(screen.getByRole('status').textContent).toContain('无法可靠确定');expect(screen.getByLabelText('离线中文词义').textContent).toContain('银行');
});
