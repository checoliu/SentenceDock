// @vitest-environment jsdom
import {afterEach,expect,it,vi} from 'vitest';
import {act,cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
import {WordEditor} from '../src/components/WordEditor';
import {DEFAULT_SPEECH} from '../src/speech/preferences';
import type {DictionaryResult} from '../src/dictionary';
vi.mock('../src/speech/player',()=>({refreshModelCache:vi.fn(async()=>false),enableKokoro:vi.fn(),cancelModelDownload:vi.fn(),useSpeech:()=>({preferences:DEFAULT_SPEECH,phase:'idle',activeText:'',message:''}),useAudioReady:()=>false,stopSpeech:vi.fn(),prepareSpeech:vi.fn(),warmSpeechModel:vi.fn()}));
afterEach(cleanup);
const selection={word:'hospital',sentence:'The hospital is nearby.',sourceTitle:'Original'};
const result:DictionaryResult={query:'hospital',entries:[{word:'hospital',pos:'noun',phonetics:[],senses:[{gloss:'医院',tags:[],topics:[]}]}],lemmas:[],expansions:[],contextMatched:false,contextNote:''};
const props={selection,busy:false,lookup:async()=>result,detailsLookup:async()=>({query:'hospital',entries:[],lemmas:[]})};
it('shows actual pending save state and prevents duplicate submission while awaiting the result',async()=>{
 let finish!:(ok:boolean)=>void;const save=vi.fn(()=>new Promise<boolean>(resolve=>{finish=resolve;}));render(<WordEditor {...props} onSave={save}/>);await screen.findByText('医院');const button=screen.getByRole('button',{name:'收藏到词库'}) as HTMLButtonElement;fireEvent.click(button);expect(button.disabled).toBe(true);expect(button.getAttribute('aria-busy')).toBe('true');fireEvent.submit(button.closest('form')!);expect(save).toHaveBeenCalledOnce();await act(async()=>finish(true));expect(button.disabled).toBe(false);
});
it('keeps edited meaning and exposes an unconfirmed save in the action area, allowing retry',async()=>{
 const save=vi.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true);render(<WordEditor {...props} onSave={save}/>);await screen.findByText('医院');fireEvent.change(screen.getByLabelText(/中文释义/),{target:{value:'我的手动释义'}});fireEvent.click(screen.getByRole('button',{name:'收藏到词库'}));await waitFor(()=>expect(screen.getByRole('group',{name:'词卡操作'}).querySelector('[role=alert]')).toBeTruthy());expect((screen.getByLabelText(/中文释义/) as HTMLTextAreaElement).value).toBe('我的手动释义');fireEvent.click(screen.getByRole('button',{name:'收藏到词库'}));await waitFor(()=>expect(save).toHaveBeenCalledTimes(2));expect(save.mock.calls[1][0].meaning).toBe('我的手动释义');
});
