// @vitest-environment jsdom
import {afterEach,expect,it,vi} from 'vitest';
import {act,cleanup,renderHook} from '@testing-library/react';
import {DEFAULT_SPEECH} from '../src/speech/preferences';
const mock=vi.hoisted(()=>({prepare:vi.fn(async(_texts:string[],_options:{signal:AbortSignal})=>{}),warm:vi.fn(async()=>{}),state:{preferences:{} as any,cached:false,modelPreparing:false}}));
vi.mock('../src/speech/player',()=>({prepareSpeech:mock.prepare,warmSpeechModel:mock.warm,useSpeech:()=>mock.state}));
import {useSpeechPreparation} from '../src/speech/use-preparation';
afterEach(()=>{cleanup();vi.useRealTimers();vi.clearAllMocks();});
function start(){vi.useFakeTimers();mock.state={preferences:{...DEFAULT_SPEECH,consent:true,preload:true},cached:false,modelPreparing:false};}
it('initializes an authorized cached model during idle before any material is opened without generating speech',async()=>{
 start();mock.state.cached=true;
 renderHook(()=>useSpeechPreparation([]));
 await act(async()=>{await vi.advanceTimersByTimeAsync(500);});
 expect(mock.warm).toHaveBeenCalledOnce();
 expect(mock.prepare).not.toHaveBeenCalled();
});
it('reacts to cache availability instead of waiting for the fifteen-second retry',async()=>{
 start();
 const view=renderHook(()=>useSpeechPreparation(['beautiful']));
 await act(async()=>{await vi.advanceTimersByTimeAsync(500);});
 const firstSignal=mock.prepare.mock.calls[0][1].signal;
 mock.state={...mock.state,cached:true};view.rerender();
 await act(async()=>{await vi.advanceTimersByTimeAsync(500);});
 expect(firstSignal.aborted).toBe(true);
 expect(mock.warm).toHaveBeenCalledTimes(2);
});
it('does not initialize before consent or when optional preparation is disabled',async()=>{
 start();mock.state.preferences={...DEFAULT_SPEECH,consent:false};
 const view=renderHook(()=>useSpeechPreparation([]));
 await act(async()=>{await vi.advanceTimersByTimeAsync(500);});
 expect(mock.warm).not.toHaveBeenCalled();
 mock.state.preferences={...DEFAULT_SPEECH,consent:true,preload:false};view.rerender();
 await act(async()=>{await vi.advanceTimersByTimeAsync(500);});
 expect(mock.warm).not.toHaveBeenCalled();
});
