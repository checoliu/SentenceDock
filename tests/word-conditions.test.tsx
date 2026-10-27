// @vitest-environment jsdom
import {afterEach,expect,it,vi} from 'vitest';
import {cleanup,render,screen,waitFor} from '@testing-library/react';
import {WordEditor} from '../src/components/WordEditor';
import type {DictionaryResult} from '../src/dictionary';
import type {WordDetails} from '../src/word-details';
afterEach(cleanup);
const lookup=async():Promise<DictionaryResult>=>({query:'missing',entries:[],lemmas:[],expansions:[],contextMatched:false,contextNote:'上下文不足以确定'});
const detailsLookup=async():Promise<WordDetails>=>({query:'missing',entries:[],lemmas:[]});
it('renders no empty learning headings, wrappers or details, but always provides edit and attribution',async()=>{
 render(<WordEditor selection={{word:'missing',sentence:' ',sourceTitle:''}} lookup={lookup} detailsLookup={detailsLookup} busy={false} onSave={vi.fn()}/>);await screen.findByText(/未收录可靠中文释义/);
 for(const label of ['中文释义','来源句子','例句与语境','词典例句','原形与拓展','语境线索','英文释义'])expect(screen.queryByRole('heading',{name:label})).toBeNull();
 expect(document.querySelector('.supplementary')).toBeNull();expect(screen.getByText('添加中文释义')).toBeTruthy();expect(screen.getByText('查看资料与来源')).toBeTruthy();expect(screen.queryByText('词典出处与版权')).toBeNull();expect(screen.queryByText('暂无可靠中文翻译')).toBeNull();
});
it('renders valid Chinese and a source sentence without fake translation, hiding invalid detail content',async()=>{
 render(<WordEditor selection={{word:'realized',sentence:'I realized that it mattered.',sourceTitle:'My reading'}} busy={false} onSave={vi.fn()} lookup={async()=>({...await lookup(),query:'realized',entries:[{word:'realize',pos:'verb',phonetics:[],senses:[{gloss:'意识到',tags:[],topics:[]}]}]})} detailsLookup={detailsLookup}/>);await screen.findByRole('heading',{name:'中文释义'});expect(screen.getByText('例句').closest('details')?.open).toBe(true);expect(screen.queryByText('暂无可靠中文翻译')).toBeNull();await waitFor(()=>expect(screen.queryByText('例句与语境')).toBeNull());
});
