// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
import {AILab} from '../src/ai-lab';
import {LocalAISettings} from '../src/components/LocalAISettings';
import {LOCAL_AI_KEY,saveLocalAIEnabled} from '../src/ai/preferences';

let fetcher:ReturnType<typeof vi.fn>;
beforeEach(()=>{
 localStorage.removeItem(LOCAL_AI_KEY);
 fetcher=vi.fn(async(url:string)=>{
  if(url.endsWith('/api/version'))return Response.json({version:'test'});
  if(url.endsWith('/api/tags'))return Response.json({models:[{name:'qwen3:4b-instruct',digest:'abc'}]});
  if(url.endsWith('/api/show'))return Response.json({capabilities:['completion']});
  throw Error('Unexpected network request: '+url);
 });
 vi.stubGlobal('fetch',fetcher);
 vi.spyOn(HTMLMediaElement.prototype,'pause').mockImplementation(()=>{});
 vi.spyOn(HTMLMediaElement.prototype,'load').mockImplementation(()=>{});
});
afterEach(()=>{cleanup();localStorage.removeItem(LOCAL_AI_KEY);vi.restoreAllMocks();vi.unstubAllGlobals();});
const consent=()=>screen.getByRole('checkbox',{name:/允许本页/}) as HTMLInputElement;
const detect=()=>screen.getByRole('button',{name:'检测 Ollama 和模型'}) as HTMLButtonElement;

it('opens every lab with no consent or network even when an older page persisted enabled=true',()=>{
 localStorage.setItem(LOCAL_AI_KEY,'true');
 render(<AILab/>);
 expect(consent().checked).toBe(false);
 expect(detect().disabled).toBe(true);
 fireEvent.click(detect());
 expect(fetcher).not.toHaveBeenCalled();
 expect((screen.getByRole('button',{name:'请求本地词义建议'}) as HTMLButtonElement).disabled).toBe(true);
});
it('allows metadata detection only after consent and an explicit detection click, then closes without network',async()=>{
 render(<AILab/>);
 fireEvent.click(detect());
 expect(fetcher).not.toHaveBeenCalled();
 fireEvent.click(consent());
 expect(fetcher).not.toHaveBeenCalled();
 fireEvent.click(detect());
 await screen.findByText('本地模型可用 · Ollama test');
 expect(fetcher).toHaveBeenCalledTimes(3);
 fetcher.mockClear();
 fireEvent.click(screen.getByRole('button',{name:'关闭本地 AI'}));
 expect(consent().checked).toBe(false);
 expect(screen.getByText('尚未检测')).toBeTruthy();
 fireEvent.click(detect());
 expect(fetcher).not.toHaveBeenCalled();
});
it('ignores another page enabling AI but accepts repeated cross-page close signals',()=>{
 render(<AILab/>);
 localStorage.setItem(LOCAL_AI_KEY,'true');
 fireEvent(window,new StorageEvent('storage',{key:LOCAL_AI_KEY,newValue:'true'}));
 expect(consent().checked).toBe(false);
 for(let i=0;i<2;i++){
  fireEvent.click(consent());
  localStorage.setItem(LOCAL_AI_KEY,'false');
  fireEvent(window,new StorageEvent('storage',{key:LOCAL_AI_KEY,newValue:'false'}));
  expect(consent().checked).toBe(false);
 }
 expect(fetcher).not.toHaveBeenCalled();
});
it('requires fresh consent after returning from bfcache',()=>{
 render(<AILab/>);
 fireEvent.click(consent());
 fireEvent(window,new PageTransitionEvent('pagehide',{persisted:true}));
 fireEvent(window,new PageTransitionEvent('pageshow',{persisted:true}));
 expect(consent().checked).toBe(false);
 expect(detect().disabled).toBe(true);
 expect(fetcher).not.toHaveBeenCalled();
});
it('cancels explicit metadata detection on close and never follows it with another request',async()=>{
 let release!:(value:Response)=>void;
 fetcher.mockImplementation((url:string)=>url.endsWith('/api/version')?new Promise<Response>(resolve=>{release=resolve;}):Promise.resolve(Response.json({models:[{name:'qwen3:4b-instruct',digest:'abc'}]})));
 render(<AILab/>);
 fireEvent.click(consent());fireEvent.click(detect());
 expect(fetcher).toHaveBeenCalledTimes(2);
 const signals=fetcher.mock.calls.map(([,init])=>(init as RequestInit).signal);
 fireEvent.click(screen.getByRole('button',{name:'关闭本地 AI'}));
 expect(signals.every(signal=>signal?.aborted)).toBe(true);
 release(Response.json({version:'test'}));
 await waitFor(()=>expect(screen.getByText('尚未检测')).toBeTruthy());
 await new Promise(resolve=>setTimeout(resolve,0));
 expect(fetcher).toHaveBeenCalledTimes(2);
 expect(screen.queryByText('本地模型可用 · Ollama test')).toBeNull();
});
it('does not persist page consent and records only a disabled legacy state',()=>{
 saveLocalAIEnabled(true);
 expect(localStorage.getItem(LOCAL_AI_KEY)).not.toBe('true');
 saveLocalAIEnabled(false);
 expect(localStorage.getItem(LOCAL_AI_KEY)).toBe('false');
});
it('normal settings expose no AI connection and never restore legacy consent',()=>{
 localStorage.setItem(LOCAL_AI_KEY,'true');render(<LocalAISettings/>);
 expect(screen.getByText('本地AI默认关闭；原有功能全部可用。')).toBeTruthy();
 expect(fetcher).not.toHaveBeenCalled();
 fireEvent.click(screen.getByRole('button',{name:'关闭本地 AI'}));
 expect(localStorage.getItem(LOCAL_AI_KEY)).toBe('false');
 expect(fetcher).not.toHaveBeenCalled();
});
