// @vitest-environment jsdom
import{afterEach,expect,it,vi}from'vitest';
import{act,cleanup,fireEvent,render,screen,waitFor}from'@testing-library/react';
import{WordPanel}from'../src/components/WordPanel';
import{MiniWordCard}from'../src/components/MiniWordCard';
import{WordEditor}from'../src/components/WordEditor';
vi.mock('../src/dictionary',async importOriginal=>({...await importOriginal<typeof import('../src/dictionary')>(),lookupWord:async()=>({query:'familiar',entries:[{word:'familiar',pos:'adj',phonetics:[],senses:[{gloss:'熟悉的',tags:[],topics:[]}]}],lemmas:[],expansions:[],contextMatched:false,contextNote:''})}));
vi.mock('../src/word-details',async importOriginal=>({...await importOriginal<typeof import('../src/word-details')>(),lookupWordDetails:async()=>({query:'familiar',entries:[],lemmas:[]})}));
const selection={word:'familiar',sentence:'A familiar word opens a door.',sourceTitle:'Reading'};
const lookup=async()=>({query:'familiar',entries:[{word:'familiar',pos:'adj',phonetics:[],senses:[{gloss:'熟悉的',tags:[],topics:[]}]},{word:'familiar',pos:'noun',phonetics:[],senses:[{gloss:'使魔',tags:[],topics:[]}]}],lemmas:[],expansions:[],contextMatched:false,contextNote:''});
const detailsLookup=async()=>({query:'familiar',entries:[],lemmas:[]});
const props={selection,lookup,detailsLookup,busy:false,onSave:vi.fn(async()=>true)};
afterEach(cleanup);
it('keeps title, shared IPA band, core Chinese and current sentence in reading-preview order',async()=>{
 const {container}=render(<MiniWordCard {...props} variant="reading" onReturn={vi.fn()}/>);await screen.findByText('熟悉的');
 const card=container.querySelector('.reading-mini-scroll')!;
 expect(card.querySelector('.accent-pair')).toBeTruthy();
 expect(card.querySelector('.mini-current-example')?.textContent).toBe(selection.sentence);
 expect([...card.children].findIndex(n=>n.classList.contains('accent-pronunciation'))).toBeLessThan([...card.children].findIndex(n=>n.classList.contains('mini-meaning-body')));
 expect(screen.queryByText('使魔')).toBeNull();
});
it('places the visible sentence before default-open common meanings and keeps voice preparation out of the card flow',async()=>{
 const {container}=render(<WordEditor {...props}/>);await screen.findByText('熟悉的');
 const example=container.querySelector('.primary-example')!;
 const other=container.querySelector('.common-meanings')!;
 expect(other).toBeTruthy();expect(other.textContent).toContain('使魔');expect((other as HTMLDetailsElement).open).toBe(true);
 expect(example.compareDocumentPosition(other)&Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
 expect((container.querySelector('.word-audio-preparation') as HTMLDialogElement)?.open).toBe(false);
 expect(container.querySelector('.core-meanings')?.textContent).not.toContain('使魔');
});

it('blocks the new header expansion during an in-flight mini collection',async()=>{
 let finish!:(ok:boolean)=>void;
 const save=vi.fn(()=>new Promise<boolean>(resolve=>{finish=resolve;}));
 render(<WordPanel selection={selection} previewFirst busy={false} onSave={save} onClose={vi.fn()}/>);
 await screen.findByRole('button',{name:'收藏单词'});
 await waitFor(()=>expect((screen.getByRole('button',{name:'收藏单词'}) as HTMLButtonElement).disabled).toBe(false));
 fireEvent.click(screen.getByRole('button',{name:'收藏单词'}));
 const expand=screen.getByRole('button',{name:'展开单词学习面板'}) as HTMLButtonElement;
 await waitFor(()=>expect(expand.disabled).toBe(true));fireEvent.click(expand);expect(document.querySelector('.full-word-card')).toBeNull();
 await act(async()=>finish(true));await waitFor(()=>expect(expand.disabled).toBe(false));fireEvent.click(expand);expect(document.querySelector('.full-word-card')).toBeTruthy();
});
