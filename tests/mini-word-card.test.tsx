// @vitest-environment jsdom
import {afterEach,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
import {MiniWordCard} from '../src/components/MiniWordCard';
afterEach(cleanup);
const selection={word:'realized',sentence:'I realized that it was true.',sourceTitle:'Video A'};
const lookup=async()=>({query:'realized',entries:[{word:'realize',pos:'verb',phonetics:[],senses:[{gloss:'意识到',tags:[],topics:[]}]}],lemmas:['realize'],expansions:[],contextMatched:false,contextNote:''});
const detailsLookup=async()=>({query:'realized',entries:[],lemmas:['realize']});
it('collects exact clicked form, sourced Chinese, lemma and its own sentence, then reflects shared saved state',async()=>{
 const onSave=vi.fn(async(_word:import('../src/domain').WordCard)=>true);const props={selection,busy:false,onSave,onReturn:vi.fn(),lookup,detailsLookup};
 const view=render(<MiniWordCard {...props}/>);await screen.findByText('意识到');fireEvent.click(screen.getByRole('button',{name:'收藏单词'}));
 await waitFor(()=>expect(onSave).toHaveBeenCalledTimes(1));const word=onSave.mock.calls[0][0];
 expect(word).toMatchObject({original:'realized',lemma:'realize',meaning:'动词：意识到',sentence:selection.sentence,sourceTitle:'Video A',status:'new'});
 view.rerender(<MiniWordCard {...props} existing={{...word,meaning:'我的原笔记',updatedAt:word.updatedAt+1}}/>);
 expect(screen.getByText('我的原笔记')).toBeTruthy();expect((screen.getByRole('button',{name:'已收藏'}) as HTMLButtonElement).disabled).toBe(true);
});
it('shows missing/error truthfully and permits return for manual input without rewriting existing notes',async()=>{
 const returnToMain=vi.fn();render(<MiniWordCard selection={selection} busy={false} onSave={vi.fn()} onReturn={returnToMain} lookup={async()=>{throw Error('offline');}} detailsLookup={detailsLookup}/>);
 await screen.findByRole('alert');fireEvent.click(screen.getByRole('button',{name:'在主页面编辑'}));expect(returnToMain).toHaveBeenCalledOnce();
});
it('keeps multi-source evidence without the repetitive scope label',async()=>{
 const onSave=vi.fn(async(_word:import('../src/domain').WordCard)=>true),r:import('../src/dictionary').DictionaryResult=await lookup();r.entries=[{...r.entries[0],sourceUrl:'https://zh.wiktionary.org/a'},{...r.entries[0],sourceUrl:'https://en.wiktionary.org/b',senses:[{gloss:'实现',tags:[],topics:[]}]}];
 render(<MiniWordCard selection={selection} busy={false} onSave={onSave} onReturn={()=>{}} lookup={async()=>r} detailsLookup={detailsLookup}/>);await screen.findByText(/意识到/);expect(screen.queryByText(/当前句义尚未确定/)).toBeNull();fireEvent.click(screen.getByRole('button',{name:'收藏单词'}));await waitFor(()=>expect(onSave).toHaveBeenCalledOnce());expect(onSave.mock.calls[0][0].dictionarySource).toContain('https://en.wiktionary.org/b');expect(onSave.mock.calls[0][0].dictionarySource).toContain('https://zh.wiktionary.org/a');
});
