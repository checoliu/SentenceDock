// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import {afterEach,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
import App from '../src/App';
const {stop}=vi.hoisted(()=>({stop:vi.fn()}));
vi.mock('../src/capture-browser',()=>({configureCaptureIdentity:()=>{},browserCapture:()=>({request:async()=>({getTracks:()=>[{stop,addEventListener:vi.fn(),removeEventListener:vi.fn()}],getVideoTracks:()=>[]}),attach:async()=>{},detach:vi.fn(),isSelf:()=>false,frame:()=>({image:{},black:false}),createOcr:async()=>({recognize:async()=>({text:'Learning is interesting.',confidence:98,lines:[]}),terminate:async()=>{}})})}));
afterEach(()=>{cleanup();vi.restoreAllMocks();stop.mockClear();});
it('moves excerpts into reader without stopping the shared capture or adding a second controller',async()=>{
 vi.spyOn(window,'scrollTo').mockImplementation(()=>{});render(<App/>);await waitFor(()=>expect(screen.queryByText('正在打开你的本地学习空间…')).toBeNull());
 expect(screen.getByRole('tab',{name:'文章阅读'})).toBeTruthy();fireEvent.click(screen.getByRole('button',{name:'字幕学习'}));
 expect(screen.queryByRole('heading',{name:'D+ 字幕学习'})).toBeNull();expect(screen.queryByLabelText('单词学习面板')).toBeNull();
 fireEvent.click(screen.getByRole('button',{name:'开始共享画面'}));await screen.findByRole('button',{name:'冻结当前字幕'});
 fireEvent.click(screen.getByRole('button',{name:'阅读空间'}));fireEvent.click(screen.getByRole('tab',{name:'字幕摘录'}));expect(screen.getByLabelText('识别历史')).toBeTruthy();expect(stop).not.toHaveBeenCalled();
 fireEvent.click(screen.getByRole('button',{name:'字幕学习'}));expect(screen.getByRole('button',{name:'停止共享'})).toBeTruthy();
});
