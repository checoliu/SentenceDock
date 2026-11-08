// @vitest-environment jsdom
import {afterEach,expect,it,vi} from 'vitest';
import {act,cleanup,renderHook} from '@testing-library/react';
import {DEFAULT_SPEECH} from '../src/speech/preferences';
const mock=vi.hoisted(()=>({prepare:vi.fn(),warm:vi.fn(async()=>{}),consent:true}));
vi.mock('../src/speech/player',()=>({prepareSpeech:mock.prepare,warmSpeechModel:mock.warm,useSpeech:()=>({preferences:{...DEFAULT_SPEECH,consent:mock.consent,preload:true}})}));
import {useSpeechPreparation} from '../src/speech/use-preparation';
afterEach(()=>{cleanup();vi.useRealTimers();vi.clearAllMocks();mock.consent=true;});
it('coalesces idle retries instead of invalidating its still-running plan',async()=>{
 vi.useFakeTimers();let finish!:()=>void;mock.prepare.mockImplementation(()=>new Promise<void>(r=>{finish=r;}));
 const view=renderHook(()=>useSpeechPreparation(['learning'],'Learning English is useful.'));
 await act(async()=>{await vi.advanceTimersByTimeAsync(46000);});expect(mock.prepare).toHaveBeenCalledTimes(1);finish();view.unmount();
});
it('does not warm or prepare before consent, and cancels an old viewport plan',async()=>{
 vi.useFakeTimers();mock.consent=false;mock.prepare.mockResolvedValue(undefined);
 const view=renderHook(({text})=>useSpeechPreparation([text],text),{initialProps:{text:'First sentence.'}});
 await act(async()=>{await vi.advanceTimersByTimeAsync(500);});expect(mock.warm).not.toHaveBeenCalled();expect(mock.prepare).not.toHaveBeenCalled();
 mock.consent=true;view.rerender({text:'Second sentence.'});await act(async()=>{await vi.advanceTimersByTimeAsync(500);});const signal=mock.prepare.mock.calls[0][1].signal as AbortSignal;
 view.rerender({text:'Third sentence.'});expect(signal.aborted).toBe(true);view.unmount();
});
