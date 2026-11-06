// @vitest-environment jsdom
import {useState} from 'react';
import {afterEach,expect,it,vi} from 'vitest';
import {act,cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
import {WordPanel} from '../src/components/WordPanel';
import type {WordCard} from '../src/domain';

vi.mock('../src/dictionary',async importOriginal=>{
  const actual=await importOriginal<typeof import('../src/dictionary')>();
  return {...actual,lookupWord:async()=>({query:'read',entries:[{word:'read',pos:'verb',phonetics:[],
    senses:[{gloss:'阅读',tags:[],topics:[]}]}],lemmas:[],expansions:[],contextMatched:false,contextNote:''})};
});
vi.mock('../src/word-details',async importOriginal=>{
  const actual=await importOriginal<typeof import('../src/word-details')>();
  return {...actual,lookupWordDetails:async()=>({query:'read',entries:[],lemmas:[]})};
});
afterEach(cleanup);
const selection={word:'read',sentence:'We have already read the report.',sourceTitle:'Test'};
function Fixture({wait}:{wait:Promise<void>}){
  const [existing,setExisting]=useState<WordCard>();
  return <><button>另一个操作</button><WordPanel selection={selection} existing={existing} busy={false}
    onClose={()=>{}} onSave={async word=>{await wait;setExisting(word);return true;}}/></>;
}

it('retains keyboard focus on the new save button when the saved editor remounts',async()=>{
  render(<Fixture wait={Promise.resolve()}/>);
  await screen.findByText('阅读');
  const submit=screen.getByRole('button',{name:'收藏到词库'});
  submit.focus();
  expect(submit.matches(':focus-visible')).toBe(true);
  fireEvent.submit(submit.closest('form')!);
  const saved=await screen.findByRole('button',{name:'保存修改'});
  expect(saved).not.toBe(submit);
  await waitFor(()=>expect(document.activeElement).toBe(saved));
});

it('does not steal focus from a learner who has moved elsewhere during save',async()=>{
  let complete!:()=>void;
  const wait=new Promise<void>(resolve=>{complete=resolve;});
  render(<Fixture wait={wait}/>);
  await screen.findByText('阅读');
  const submit=screen.getByRole('button',{name:'收藏到词库'});
  submit.focus();
  fireEvent.submit(submit.closest('form')!);
  const elsewhere=screen.getByRole('button',{name:'另一个操作'});
  elsewhere.focus();
  await act(async()=>complete());
  await screen.findByRole('button',{name:'保存修改'});
  expect(document.activeElement).toBe(elsewhere);
});
