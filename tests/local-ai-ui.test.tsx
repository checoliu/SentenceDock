// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
const calls=vi.hoisted(()=>({word:vi.fn(async()=>({status:'ok',message:'本地AI建议',value:{word:'learned',lemma:'learned',pos:'adj',form:'base',meaning_zh:'博学的',explanation_zh:'修饰teacher',uncertain:false}})),ocr:vi.fn(async()=>({status:'ok',message:'仅建议',value:{decision:'suggest',suggestion:'I realized the truth.',reason_zh:'字形混淆'}})),enable:vi.fn(),dispose:vi.fn()}));
vi.mock('../src/ai/client',()=>({LocalAIClient:class{word=calls.word;context=calls.word;ocr=calls.ocr;enable=calls.enable;dispose=calls.dispose;detect=async()=>({available:false,message:'Ollama未运行'});setActivity(){}stats(){return{enabled:false};}}}));
import {AILab} from '../src/ai-lab';
import {LocalAISettings} from '../src/components/LocalAISettings';
beforeEach(()=>{localStorage.removeItem('sentence-dock.local-ai.enabled');vi.spyOn(HTMLMediaElement.prototype,'pause').mockImplementation(()=>{});vi.spyOn(HTMLMediaElement.prototype,'load').mockImplementation(()=>{});});
afterEach(()=>{cleanup();localStorage.removeItem('sentence-dock.local-ai.enabled');vi.clearAllMocks();});
it('keeps AI opt-in, labels generated suggestions separately and clears them when disabled',async()=>{
 render(<AILab/>);expect((screen.getByRole('button',{name:'请求本地词义建议'}) as HTMLButtonElement).disabled).toBe(true);expect(calls.word).not.toHaveBeenCalled();fireEvent.click(screen.getByRole('checkbox',{name:/允许本页/}));fireEvent.click(screen.getByRole('button',{name:'请求本地词义建议'}));await screen.findByText('博学的');expect(screen.getByText(/AI 生成 · Qwen · 待核对/)).toBeTruthy();fireEvent.click(screen.getByRole('button',{name:'关闭本地 AI'}));await waitFor(()=>expect(screen.queryByText('博学的')).toBeNull());expect(calls.enable).toHaveBeenLastCalledWith(false);
});
it('shows OCR suggestions without modifying the source input and reports missing service',async()=>{
 render(<AILab/>);const source=screen.getByLabelText('原始字幕片段') as HTMLTextAreaElement;const original=source.value;fireEvent.click(screen.getByRole('checkbox',{name:/允许本页/}));fireEvent.click(screen.getByRole('button',{name:'检查疑难句'}));await screen.findByText('I realized the truth.');expect(source.value).toBe(original);fireEvent.click(screen.getByRole('button',{name:'检测 Ollama 和模型'}));await screen.findByText('Ollama未运行');
});
it('normal settings expose an isolated lab link and an off switch, never auto inference',()=>{
 render(<LocalAISettings/>);expect(screen.getByRole('link',{name:'打开本地 AI 验收页'}).getAttribute('href')).toBe('/ai-lab.html');expect(calls.word).not.toHaveBeenCalled();fireEvent.click(screen.getByRole('button',{name:'关闭本地 AI'}));expect(localStorage.getItem('sentence-dock.local-ai.enabled')).toBe('false');
});
it('closes on pagehide and requires renewed opt-in on a bfcache pageshow',()=>{
 render(<AILab/>);fireEvent.click(screen.getByRole('checkbox',{name:/允许本页/}));calls.dispose.mockClear();fireEvent(window,new PageTransitionEvent('pagehide',{persisted:true}));expect(calls.enable).toHaveBeenLastCalledWith(false);expect(calls.dispose).not.toHaveBeenCalled();fireEvent(window,new PageTransitionEvent('pageshow',{persisted:true}));expect(calls.enable).toHaveBeenLastCalledWith(false);expect((screen.getByRole('checkbox',{name:/允许本页/}) as HTMLInputElement).checked).toBe(false);
});
it('does not attach a late AI result to a newly edited source sentence',async()=>{
 let resolve!:(value:Awaited<ReturnType<typeof calls.word>>)=>void;calls.word.mockImplementationOnce(()=>new Promise(r=>{resolve=r;}));render(<AILab/>);fireEvent.click(screen.getByRole('checkbox',{name:/允许本页/}));fireEvent.click(screen.getByRole('button',{name:'请求本地词义建议'}));fireEvent.change(screen.getByLabelText('原始句子'),{target:{value:'A different sentence.'}});resolve({status:'ok',message:'old context',value:{word:'learned',lemma:'learned',pos:'adj',form:'base',meaning_zh:'博学的',explanation_zh:'old',uncertain:false}});await waitFor(()=>expect((screen.getByRole('button',{name:'请求本地词义建议'}) as HTMLButtonElement).disabled).toBe(false));expect(screen.queryByLabelText('AI词义建议')).toBeNull();
});
