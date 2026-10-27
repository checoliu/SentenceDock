// @vitest-environment jsdom
import {afterEach,expect,it,vi} from 'vitest';
import {act,cleanup,fireEvent,render,screen} from '@testing-library/react';
import {DEFAULT_SPEECH} from '../src/speech/preferences';
vi.mock('../src/speech/player',()=>({useSpeech:()=>({preferences:{...DEFAULT_SPEECH,consent:true},phase:'idle'}),useAudioReady:()=>true,speechRevision:()=>0,playSpeech:vi.fn(),stopSpeech:vi.fn(),warmSpeechModel:vi.fn(),prepareSpeech:vi.fn(),wakeSpeechOutput:vi.fn()}));
import {SpeechLab} from '../src/speech-lab';
afterEach(()=>{cleanup();vi.useRealTimers();vi.unstubAllGlobals();});
it('keeps the timeout label snapshot after releasing a silent microphone without crashing React',async()=>{
 vi.useFakeTimers();const stop=vi.fn();Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{getUserMedia:async()=>({getTracks:()=>[{stop}]})}});
 vi.stubGlobal('AudioContext',class{state='running';resume=async()=>{};close=async()=>{};createMediaStreamSource(){return {connect:vi.fn()};}createAnalyser(){return {fftSize:1024,getFloatTimeDomainData:(data:Float32Array)=>data.fill(0)};}});
 render(<SpeechLab/>);await act(async()=>{fireEvent.click(screen.getByRole('button',{name:'开始8秒麦克风校准'}));});await act(async()=>{await vi.advanceTimersByTimeAsync(700);});fireEvent.click(screen.getByRole('button',{name:'测量美音'}));await act(async()=>{await vi.advanceTimersByTimeAsync(8100);});expect(screen.getByText(/未检测到可确认声音/)).toBeTruthy();expect(screen.getByRole('button',{name:'停止并释放麦克风'})).toBeTruthy();expect(stop).toHaveBeenCalled();
});
