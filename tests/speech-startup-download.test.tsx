// @vitest-environment jsdom
import{afterEach,expect,it,vi}from'vitest';import{act,cleanup,render}from'@testing-library/react';
import{useStartupDownload}from'../src/speech/use-startup-download';
const state=vi.hoisted(()=>({preferences:{consent:true,engine:'kokoro'},enable:vi.fn()}));
vi.mock('../src/speech/player',()=>({useSpeech:()=>state,enableKokoro:state.enable}));
function Startup({ready=true}){useStartupDownload(ready);return null;}
afterEach(()=>{cleanup();vi.useRealTimers();state.enable.mockReset();state.preferences.consent=true;});
it('starts a nonblocking background preparation only after app initialization and consent',async()=>{state.enable.mockResolvedValue(true);const v=render(<Startup ready={false}/>);expect(state.enable).not.toHaveBeenCalled();await act(async()=>v.rerender(<Startup/>));expect(state.enable).toHaveBeenCalledWith({background:true});});
it('makes no model request without existing consent',()=>{state.preferences.consent=false;render(<Startup/>);expect(state.enable).not.toHaveBeenCalled();});
it('retries failed preparation at most three times',async()=>{vi.useFakeTimers();state.enable.mockResolvedValue(false);render(<Startup/>);await act(async()=>{await vi.runAllTimersAsync();});expect(state.enable).toHaveBeenCalledTimes(3);});
it('does not retry after a user cancellation or a successful cache hit',async()=>{vi.useFakeTimers();state.enable.mockResolvedValue(undefined);render(<Startup/>);await act(async()=>{await vi.runAllTimersAsync();});expect(state.enable).toHaveBeenCalledTimes(1);});
it('removes retries when the app unmounts',async()=>{vi.useFakeTimers();state.enable.mockResolvedValue(false);const v=render(<Startup/>);await act(async()=>{});v.unmount();await vi.runAllTimersAsync();expect(state.enable).toHaveBeenCalledTimes(1);});
