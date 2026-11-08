// @vitest-environment jsdom
import {beforeEach,afterEach,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
import {LocalSpeechPreparation} from '../src/components/LocalSpeechPreparation';
import {DEFAULT_SPEECH} from '../src/speech/preferences';
import {PREPARATION_PERMISSION_KEY} from '../src/speech/automatic-preparation';
const player=vi.hoisted(()=>({useSpeech:vi.fn(),useAudioReady:vi.fn(),refreshModelCache:vi.fn(async()=>false),enableKokoro:vi.fn(async()=>{}),cancelModelDownload:vi.fn(),setSpeechPreferences:vi.fn(),stopSpeech:vi.fn()}));
vi.mock('../src/speech/player',()=>player);
let state:Record<string,unknown>;
beforeEach(()=>{localStorage.clear();vi.clearAllMocks();Object.defineProperty(navigator,'onLine',{configurable:true,value:true});state={preferences:{...DEFAULT_SPEECH},phase:'idle',cached:false,progress:0};player.useSpeech.mockImplementation(()=>state);player.useAudioReady.mockReturnValue(false);});
afterEach(cleanup);
it('opening a fresh word cannot download, but explicit inline permission can',async()=>{
 render(<LocalSpeechPreparation word="word"/>);await screen.findByText(/92.4 MB/);expect(player.enableKokoro).not.toHaveBeenCalled();fireEvent.click(screen.getByRole('button',{name:'允许下载并自动准备'}));expect(player.setSpeechPreferences).toHaveBeenCalledWith({preload:true});expect(player.enableKokoro).toHaveBeenCalledOnce();expect(localStorage.getItem(PREPARATION_PERMISSION_KEY)).toBe('allow');
});
it('persists a refusal and does not retry when another word opens',async()=>{
 const view=render(<LocalSpeechPreparation word="one"/>);fireEvent.click(screen.getByRole('button',{name:'暂不启用'}));view.rerender(<LocalSpeechPreparation word="two"/>);await waitFor(()=>expect(player.refreshModelCache).toHaveBeenCalled());expect(localStorage.getItem(PREPARATION_PERMISSION_KEY)).toBe('deny');expect(player.enableKokoro).not.toHaveBeenCalled();expect(screen.getByRole('button',{name:'启用本地发音'})).toBeTruthy();
});
it('only prepares a missing model automatically after separate download and engine consent',async()=>{
 localStorage.setItem(PREPARATION_PERMISSION_KEY,'allow');state.preferences={...DEFAULT_SPEECH,consent:true,preload:true};render(<LocalSpeechPreparation word="word"/>);await waitFor(()=>expect(player.enableKokoro).toHaveBeenCalledWith({background:true}));
});
it('does not switch a chosen system engine or claim ready from model cache alone',async()=>{
 localStorage.setItem(PREPARATION_PERMISSION_KEY,'allow');state.preferences={...DEFAULT_SPEECH,consent:true,engine:'system'};const view=render(<LocalSpeechPreparation word="word"/>);await waitFor(()=>expect(player.refreshModelCache).toHaveBeenCalled());expect(player.enableKokoro).not.toHaveBeenCalled();state.preferences={...DEFAULT_SPEECH,consent:true};state.cached=true;view.rerender(<LocalSpeechPreparation word="word"/>);expect(screen.queryByText('本地发音已就绪')).toBeNull();player.useAudioReady.mockReturnValue(true);view.rerender(<LocalSpeechPreparation word="word"/>);expect(screen.getByText('本地发音已就绪')).toBeTruthy();
});
it('uses real progress, allows pause and keeps failures latched until an explicit retry',async()=>{
 state.modelPreparing=true;state.progress=37;const view=render(<LocalSpeechPreparation word="word"/>);expect(screen.getByRole('progressbar').getAttribute('value')).toBe('37');fireEvent.click(screen.getByRole('button',{name:'暂停'}));expect(player.cancelModelDownload).toHaveBeenCalledOnce();expect(localStorage.getItem(PREPARATION_PERMISSION_KEY)).toBe('deny');state.modelPreparing=false;state.modelError='校验失败';view.rerender(<LocalSpeechPreparation word="word"/>);expect(player.enableKokoro).not.toHaveBeenCalled();fireEvent.click(screen.getByRole('button',{name:'重试'}));expect(player.enableKokoro).toHaveBeenCalledOnce();
});
it('cannot download while offline and cannot autoplay while preparing',async()=>{
 Object.defineProperty(navigator,'onLine',{configurable:true,value:false});render(<LocalSpeechPreparation word="word"/>);expect(screen.queryByRole('button',{name:'允许下载并自动准备'})).toBeNull();expect(screen.getByText(/当前离线/)).toBeTruthy();expect(player.enableKokoro).not.toHaveBeenCalled();
});
it('respects disabled idle preparation even with earlier automatic-download permission',async()=>{
 localStorage.setItem(PREPARATION_PERMISSION_KEY,'allow');state.preferences={...DEFAULT_SPEECH,consent:true,preload:false};render(<LocalSpeechPreparation word="word"/>);await waitFor(()=>expect(player.refreshModelCache).toHaveBeenCalled());expect(player.enableKokoro).not.toHaveBeenCalled();
});
it('keeps download facts visible before consent and puts cache limits behind a disclosure',async()=>{
 render(<LocalSpeechPreparation word="word"/>);
 const summary=await screen.findByText(/92\.4 MB/);
 expect(summary.textContent).toMatch(/28 MB/);expect(summary.textContent).toMatch(/Hugging Face/);expect(summary.textContent).toMatch(/联网/);expect(summary.textContent).toMatch(/文字不上传/);
 const disclosure=screen.getByText('离线与缓存说明').closest('details')!;expect(disclosure.open).toBe(false);
 fireEvent.click(screen.getByText('离线与缓存说明'));expect(disclosure.open).toBe(true);expect(screen.getByText(/清理缓存后可能需要重新下载/)).toBeTruthy();
 expect(player.enableKokoro).not.toHaveBeenCalled();expect(screen.getByRole('button',{name:'允许下载并自动准备'})).toBeTruthy();expect(screen.getByRole('button',{name:'暂不启用'})).toBeTruthy();
});

it('reports the contextual cache instead of an already prepared standalone word',async()=>{
 const {default:samples}=await import('../docs/v0322/cases.json');
 const reading=samples.find(sample=>sample.id==='read-perfect')?.reading as Parameters<typeof LocalSpeechPreparation>[0]['contextReading'];
 state.preferences={...DEFAULT_SPEECH,consent:true,preload:false};
 state.cached=true;
 player.useAudioReady.mockImplementation((_word,_voice,phonemes)=>phonemes===undefined);
 const view=render(<LocalSpeechPreparation word="read" contextReading={reading}/>);
 expect(screen.queryByText('本地发音已就绪')).toBeNull();
 expect(screen.getByText('点击喇叭生成或播放语境发音')).toBeTruthy();
 player.useAudioReady.mockImplementation((_word,_voice,phonemes)=>phonemes==='ɹˈɛd');
 view.rerender(<LocalSpeechPreparation word="read" contextReading={reading}/>);
 expect(screen.getByText('本地发音已就绪')).toBeTruthy();
});
