// @vitest-environment jsdom
import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {act,cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
import {ExtendedLearning} from '../src/components/WordKnowledge';
import {MiniWordCard} from '../src/components/MiniWordCard';
import {WordPanel} from '../src/components/WordPanel';
import {DEFAULT_SPEECH} from '../src/speech/preferences';
import type {WordCard} from '../src/domain';
import type {WordDetails} from '../src/word-details';
const mocks=vi.hoisted(()=>({lookup:vi.fn(),details:vi.fn(),play:vi.fn()}));
vi.mock('../src/dictionary',async original=>({...await original<object>(),lookupWord:mocks.lookup}));
vi.mock('../src/word-details',async original=>({...await original<object>(),lookupWordDetails:mocks.details}));
vi.mock('../src/speech/player',()=>({useSpeech:()=>({preferences:DEFAULT_SPEECH,phase:'idle',activeText:'',message:'',cached:false}),useAudioReady:()=>false,refreshModelCache:vi.fn(async()=>false),enableKokoro:vi.fn(),cancelModelDownload:vi.fn(),stopSpeech:vi.fn(),speechRevision:()=>0,playSpeech:mocks.play,prepareSpeech:vi.fn(),warmSpeechModel:vi.fn(),setSpeechPreferences:vi.fn()}));
const selection={word:'preserve',sentence:'We preserve our notes.',sourceTitle:'Reading'};
const dictionary={query:'preserve',entries:[{word:'preserve',pos:'verb',phonetics:[],senses:[{gloss:'保存；保护',tags:[],topics:[]}]}],lemmas:[],expansions:[],contextMatched:false,contextNote:''};
const details:WordDetails={query:'preserve',lemmas:[],entries:[{word:'preserve',pos:'verb',source:'ewn',pronunciations:[],related:[],forms:[],phrases:[{word:'shooting preserve',definition:'A place for controlled hunting.',source:'ewn'}],senses:[{id:'fixture',definition:'Keep something safe.',tags:[],examples:[],synonyms:['keep'],antonyms:[],derived:['preservation'],frames:['Somebody ----s something']}]}]};
beforeEach(()=>{vi.spyOn(window,'scrollBy').mockImplementation(()=>{});mocks.lookup.mockResolvedValue(dictionary);mocks.details.mockResolvedValue(details);});
afterEach(()=>{cleanup();vi.clearAllMocks();vi.restoreAllMocks();});
it('offers only real connection tabs and switches their content with keyboard controls',()=>{
 render(<ExtendedLearning details={details} inline showProvenance={false}/>);
 const phrases=screen.getByRole('tab',{name:'词组搭配'}),derived=screen.getByRole('tab',{name:'派生词'});
 expect(phrases.getAttribute('aria-selected')).toBe('true');expect(screen.getByText('shooting preserve')).toBeTruthy();expect(screen.queryByRole('tab',{name:'词根'})).toBeNull();
 phrases.focus();fireEvent.keyDown(phrases,{key:'ArrowRight'});expect(document.activeElement).toBe(derived);expect(derived.getAttribute('aria-selected')).toBe('true');expect(screen.getByText('preservation')).toBeTruthy();expect(screen.queryByText('shooting preserve')).toBeNull();expect(screen.getByText('近义词与反义词')).toBeTruthy();expect(screen.getByText('语法与常见用法')).toBeTruthy();
});
it('does not convert etymology links into invented roots or empty tabs',()=>{
 const data={...details,entries:[{...details.entries[0],phrases:[],related:['real'],senses:[]}]};render(<ExtendedLearning details={data} inline showProvenance={false}/>);
 expect(screen.queryByRole('tablist')).toBeNull();expect(screen.getByText('词源关联')).toBeTruthy();expect(screen.getByText('real')).toBeTruthy();expect(screen.queryByText(/前缀|词根释义/)).toBeNull();
});
it('keeps no empty connection region when no usable details exist',()=>{
 const {container}=render(<ExtendedLearning details={{query:'missing',entries:[],lemmas:[]}} inline/>);expect(container.childElementCount).toBe(0);
});
it('uses the existing dictionary card for a concise reading preview without duplicating the source sentence',async()=>{
 render(<MiniWordCard selection={selection} variant="reading" busy={false} onSave={vi.fn()} onReturn={vi.fn()}/>);
 await screen.findByText('保存；保护');expect(screen.getByRole('heading',{name:'preserve'})).toBeTruthy();expect(screen.queryByText(selection.sentence)).toBeNull();expect(screen.queryByLabelText('美音与英音')).toBeNull();expect(screen.getByRole('button',{name:'展开完整词卡'})).toBeTruthy();expect(mocks.lookup).toHaveBeenCalledWith('preserve',selection.sentence);
});
it('deduplicates rapid quick-collect clicks and preserves the exact word/source',async()=>{
 let resolve!:(ok:boolean)=>void;const save=vi.fn((_card:WordCard)=>new Promise<boolean>(r=>{resolve=r;}));render(<MiniWordCard selection={selection} variant="reading" busy={false} onSave={save} onReturn={vi.fn()}/>);await screen.findByText('保存；保护');const button=screen.getByRole('button',{name:'收藏单词'});fireEvent.click(button);fireEvent.click(button);expect(save).toHaveBeenCalledTimes(1);expect(save.mock.calls[0][0]).toMatchObject({original:'preserve',sentence:selection.sentence,sourceTitle:selection.sourceTitle});await act(async()=>resolve(true));
});
it('keeps quick-save failure accessible and permits retry without an unhandled rejection',async()=>{
 const save=vi.fn().mockRejectedValueOnce(new Error('quota')).mockResolvedValue(true);render(<MiniWordCard selection={selection} variant="reading" busy={false} onSave={save} onReturn={vi.fn()}/>);await screen.findByText('保存；保护');fireEvent.click(screen.getByRole('button',{name:'收藏单词'}));await screen.findByRole('alert');fireEvent.click(screen.getByRole('button',{name:'收藏单词'}));await waitFor(()=>expect(save).toHaveBeenCalledTimes(2));
});
it('starts reader selection in preview and expands the same panel with keyboard focus preserved',async()=>{
 render(<WordPanel selection={selection} previewFirst busy={false} onSave={vi.fn()} onClose={vi.fn()}/>);await screen.findByText('保存；保护');expect(document.querySelector('.full-word-card')).toBeNull();const panel=screen.getByLabelText('单词学习面板');fireEvent.click(screen.getByRole('button',{name:'展开完整词卡'}),{detail:0});await waitFor(()=>expect(document.querySelector('.full-word-card')).toBeTruthy());expect(screen.getByLabelText('单词学习面板')).toBe(panel);expect(document.activeElement).toBe(panel);expect(screen.queryByRole('button',{name:/选用/})).toBeNull();
});
it('does not show meaningless switching controls when only one category is available',()=>{
 const data={...details,entries:[{...details.entries[0],phrases:[]}]};render(<ExtendedLearning details={data} inline/>);expect(screen.queryByRole('tablist')).toBeNull();expect(screen.getByRole('heading',{name:'派生词'})).toBeTruthy();expect(screen.getByText('preservation')).toBeTruthy();
});
it('cannot attach an older save result to a newer source title',async()=>{
 let resolve!:(ok:boolean)=>void;const save=vi.fn((_card:WordCard)=>new Promise<boolean>(r=>{resolve=r;}));const view=render(<MiniWordCard selection={selection} busy={false} onSave={save} onReturn={vi.fn()}/>);await screen.findByText('保存；保护');fireEvent.click(screen.getByRole('button',{name:'收藏单词'}));view.rerender(<MiniWordCard selection={{...selection,sourceTitle:'New source'}} busy={false} onSave={save} onReturn={vi.fn()}/>);await screen.findByText('保存；保护');await act(async()=>resolve(true));expect(screen.queryByText('已收藏；主页面词库已同步')).toBeNull();expect((screen.getByRole('button',{name:'收藏单词'}) as HTMLButtonElement).disabled).toBe(false);
});
it('lets Escape close a mouse-opened preview while focus is still on the source word',()=>{
 const close=vi.fn();const content=(selected:typeof selection|null)=><><button>阅读原词</button><WordPanel selection={selected} previewFirst busy={false} onSave={vi.fn()} onClose={close}/></>;
 const view=render(content(null));const trigger=screen.getByRole('button',{name:'阅读原词'});trigger.focus();vi.spyOn(trigger,'matches').mockReturnValue(false);view.rerender(content(selection));fireEvent.keyDown(trigger,{key:'Escape'});expect(close).toHaveBeenCalledOnce();expect(document.activeElement).toBe(trigger);
});
it('cannot enter an editable full card while its own quick-save is still pending',async()=>{
 let resolve!:(ok:boolean)=>void;const expand=vi.fn(),save=vi.fn((_card:WordCard)=>new Promise<boolean>(r=>{resolve=r;}));render(<MiniWordCard selection={selection} variant="reading" busy={false} onSave={save} onReturn={expand}/>);await screen.findByText('保存；保护');fireEvent.click(screen.getByRole('button',{name:'收藏单词'}));const button=screen.getByRole('button',{name:'展开完整词卡'}) as HTMLButtonElement;expect(button.disabled).toBe(true);fireEvent.click(button);expect(expand).not.toHaveBeenCalled();await act(async()=>resolve(true));expect(button.disabled).toBe(false);fireEvent.click(button);expect(expand).toHaveBeenCalledOnce();
});
it('shows a truthful missing-Chinese state instead of borrowing English or inventing a translation',async()=>{
 mocks.lookup.mockResolvedValue({...dictionary,query:'contemplative',entries:[]});render(<MiniWordCard selection={{...selection,word:'contemplative'}} variant="reading" busy={false} onSave={vi.fn()} onReturn={vi.fn()}/>);await screen.findByText('未收录可靠中文释义，可展开后补充。');expect(screen.queryByText('保存；保护')).toBeNull();expect(screen.getByRole('button',{name:'展开完整词卡'})).toBeTruthy();
});
