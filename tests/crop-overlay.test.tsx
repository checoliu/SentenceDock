// @vitest-environment jsdom
import {afterEach,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen} from '@testing-library/react';
import {createRef} from 'react';
import {CropOverlay} from '../src/components/CropOverlay';
afterEach(()=>{cleanup();vi.unstubAllGlobals();});
function setup(){
 const parent=document.createElement('div'),video=document.createElement('video');parent.append(video);document.body.append(parent);
 Object.defineProperties(parent,{clientWidth:{value:400},clientHeight:{value:400}});Object.defineProperties(video,{videoWidth:{value:1920},videoHeight:{value:1080}});
 const ref=createRef<HTMLVideoElement>();ref.current=video;const onChange=vi.fn();render(<CropOverlay video={ref} region={{x:10,y:70,width:80,height:20}} onChange={onChange}/>);return {onChange,parent};
}
it('positions the hit surface inside letterboxes and provides keyboard move/resize',()=>{
 const {onChange,parent}=setup();const layer=screen.getByRole('group',{name:'黄色字幕识别框'}).parentElement!;
 expect(layer.style.top).toBe('87.5px');expect(layer.style.height).toBe('225px');
 fireEvent.keyDown(screen.getByRole('button',{name:'移动字幕识别框'}),{key:'ArrowRight'});expect(onChange).toHaveBeenLastCalledWith({x:11,y:70,width:80,height:20});
 fireEvent.keyDown(screen.getByRole('button',{name:'调整字幕框 se'}),{key:'ArrowDown'});expect(onChange).toHaveBeenLastCalledWith({x:10,y:70,width:80,height:21});parent.remove();
});
it('pointer movement and corner resizing use video content pixels rather than outer bounds',()=>{
 vi.stubGlobal('PointerEvent',MouseEvent);const {onChange,parent}=setup();const layer=screen.getByRole('group',{name:'黄色字幕识别框'}).parentElement!;
 fireEvent.pointerDown(screen.getByRole('button',{name:'移动字幕识别框'}),{clientX:100,clientY:250,pointerId:1});fireEvent.pointerMove(layer,{clientX:140,clientY:272.5,pointerId:1});expect(onChange).toHaveBeenLastCalledWith({x:20,y:80,width:80,height:20});fireEvent.pointerUp(layer);
 fireEvent.pointerDown(screen.getByRole('button',{name:'调整字幕框 nw'}),{clientX:40,clientY:245,pointerId:2});fireEvent.pointerMove(layer,{clientX:0,clientY:222.5,pointerId:2});expect(onChange).toHaveBeenLastCalledWith({x:0,y:60,width:90,height:30});parent.remove();
});
