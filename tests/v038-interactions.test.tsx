// @vitest-environment jsdom
import {afterEach,expect,it,vi} from 'vitest';
import {useEffect,useState} from 'react';
import {exitSurface} from '../src/ui/surface-motion';
import {cleanup,fireEvent,render,screen,act} from '@testing-library/react';
import {WordPanel} from '../src/components/WordPanel';
import {LearningDock} from '../src/components/LearningDock';
const lifecycle=vi.hoisted(()=>({dispose:vi.fn()}));
vi.mock('../src/components/WordEditor',()=>({WordEditor:function Editor(){useEffect(()=>()=>lifecycle.dispose(),[]);return <div>学习资料</div>;}}));
vi.mock('../src/components/PronounceButton',()=>({PronounceButton:()=> <button>朗读</button>}));
const subtitle={text:'A complete learning sentence.',frozen:true,sourceTitle:'Original'};
const selection={word:'learning',sentence:subtitle.text,sourceTitle:subtitle.sourceTitle};
const originalAnimate=Object.getOwnPropertyDescriptor(Element.prototype,'animate');
afterEach(()=>{window.dispatchEvent(new Event('pagehide'));cleanup();vi.restoreAllMocks();vi.clearAllMocks();vi.useRealTimers();vi.unstubAllGlobals();if(originalAnimate)Object.defineProperty(Element.prototype,'animate',originalAnimate);else delete (Element.prototype as Partial<Element>).animate;});
it('allows closing the mini card during entry rather than locking input for an animation',()=>{
 vi.useFakeTimers();render(<LearningDock subtitle={subtitle} onFull={vi.fn()}/>);fireEvent.click(screen.getByRole('button',{name:'展开迷你学习卡'}),{detail:1});fireEvent.click(screen.getByRole('button',{name:'收起迷你学习卡'}),{detail:1});act(()=>vi.advanceTimersByTime(200));expect(screen.queryByRole('dialog',{name:'迷你学习卡'})).toBeNull();
});
it('lets a keyboard open act immediately, with focus inside and no inert entry stage',()=>{
 vi.useFakeTimers();render(<LearningDock subtitle={subtitle} onFull={vi.fn()}/>);const ball=screen.getByRole('button',{name:'展开迷你学习卡'});ball.focus();fireEvent.click(ball,{detail:0});const dialog=screen.getByRole('dialog',{name:'迷你学习卡'});expect(dialog.querySelector('[inert]')).toBeNull();expect(document.activeElement).toBe(screen.getByRole('button',{name:'收起迷你学习卡'}));
});
it('can reverse a closing mini card immediately and keeps only one accessible card',()=>{
 vi.useFakeTimers();render(<LearningDock subtitle={subtitle} onFull={vi.fn()}/>);fireEvent.click(screen.getByRole('button',{name:'展开迷你学习卡'}),{detail:1});act(()=>vi.advanceTimersByTime(200));fireEvent.click(screen.getByRole('button',{name:'收起迷你学习卡'}),{detail:1});const ball=screen.getByRole('button',{name:'展开迷你学习卡'});fireEvent.click(ball,{detail:1});act(()=>vi.advanceTimersByTime(300));expect(screen.getAllByRole('dialog')).toHaveLength(1);expect(screen.getByRole('button',{name:'展开完整学习'})).toBeTruthy();
});
it('Escape closes the full card immediately without extending its React or audio lifecycle',()=>{
 const close=vi.fn();render(<WordPanel selection={selection} busy={false} onSave={vi.fn(async()=>true)} onClose={close}/>);fireEvent.keyDown(screen.getByRole('complementary',{name:'单词学习面板'}),{key:'Escape'});expect(close).toHaveBeenCalledOnce();
});
it('keeps the outer card stable and does not restart its entry when switching words quickly',()=>{
 const animate=vi.fn(()=>({cancel:vi.fn(),finished:new Promise<void>(()=>{}),addEventListener:vi.fn()}));vi.stubGlobal('innerWidth',1440);vi.stubGlobal('matchMedia',vi.fn(()=>({matches:false,addEventListener:vi.fn(),removeEventListener:vi.fn()})));Object.defineProperty(Element.prototype,'animate',{configurable:true,value:animate});
 const opener=document.createElement('button');document.body.append(opener);opener.focus();vi.spyOn(opener,'matches').mockReturnValue(false);
 const props={busy:false,onSave:vi.fn(async()=>true),onClose:vi.fn()};const view=render(<WordPanel {...props} selection={selection}/>);const panel=screen.getByRole('complementary',{name:'单词学习面板'});expect(animate).toHaveBeenCalledOnce();view.rerender(<WordPanel {...props} selection={{...selection,word:'English'}}/>);expect(screen.getByRole('complementary',{name:'单词学习面板'})).toBe(panel);expect(animate).toHaveBeenCalledOnce();opener.remove();delete (Element.prototype as Partial<Element>).animate;
});

it('does not close the full editor when Escape cancels a Chinese IME composition',()=>{
 const close=vi.fn();render(<WordPanel selection={selection} busy={false} onSave={vi.fn(async()=>true)} onClose={close}/>);const panel=screen.getByRole('complementary',{name:'单词学习面板'});fireEvent.keyDown(panel,{key:'Escape',isComposing:true});expect(close).not.toHaveBeenCalled();fireEvent.keyDown(panel,{key:'Escape',keyCode:229});expect(close).not.toHaveBeenCalled();
});
it('preserves scroll position and current field values in an inert exit image',()=>{
 const animate=vi.fn(()=>({cancel:vi.fn(),finished:new Promise<void>(()=>{})}));Object.defineProperty(Element.prototype,'animate',{configurable:true,value:animate});vi.stubGlobal('matchMedia',()=>({matches:false}));
 const panel=document.createElement('aside');panel.innerHTML='<div class="word-card-scroll"><textarea id="draft"></textarea><select><option value="normal">正常</option><option value="slow">慢速</option></select></div>';document.body.append(panel);const scroll=panel.firstElementChild as HTMLElement,field=panel.querySelector('textarea')!;scroll.scrollTop=170;field.value='我的现有笔记';field.scrollTop=12;panel.querySelector('select')!.value='slow';exitSurface(panel);const image=document.querySelector<HTMLElement>('.surface-exit')!;expect(image.getAttribute('aria-hidden')).toBe('true');expect(image.inert).toBe(true);expect(image.querySelector<HTMLElement>('.word-card-scroll')!.scrollTop).toBe(170);expect(image.querySelector('textarea')!.value).toBe('我的现有笔记');expect(image.querySelector('textarea')!.scrollTop).toBe(12);expect(image.querySelector('select')!.value).toBe('slow');expect(image.querySelector('[id]')).toBeNull();panel.remove();
});
it('runs actual React cleanup immediately while the exit image is still fading',()=>{
 Object.defineProperty(Element.prototype,'animate',{configurable:true,value:vi.fn(()=>({cancel:vi.fn(),finished:new Promise<void>(()=>{})}))});vi.stubGlobal('matchMedia',()=>({matches:false}));
 function Harness(){const[open,setOpen]=useState(true);return <div className="app-shell">{open&&<WordPanel selection={selection} busy={false} onSave={vi.fn(async()=>true)} onClose={()=>setOpen(false)}/>}</div>;}
 render(<Harness/>);fireEvent.click(screen.getByRole('button',{name:'关闭单词卡片'}),{detail:1});expect(screen.queryByRole('complementary',{name:'单词学习面板'})).toBeNull();expect(lifecycle.dispose).toHaveBeenCalledOnce();expect(document.querySelector('.surface-exit')).toBeTruthy();
});
