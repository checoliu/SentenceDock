// @vitest-environment jsdom
import './dialog-test-support';
import {StrictMode,useState,Profiler} from 'react';
import {afterEach,describe,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
import {Library} from '../src/components/Library';
import {WordPanel} from '../src/components/WordPanel';
import type {WordCard} from '../src/domain';
vi.mock('../src/components/WordEditor',()=>({WordEditor:()=> <div>词卡内容</div>}));
vi.mock('../src/components/LearningDock',()=>({LearningDock:({onFull}:{onFull:()=>void})=><button onClick={onFull}>展开完整学习</button>}));
vi.mock('../src/components/WordButton',()=>({WordButton:({children,onClick}:{children:React.ReactNode;onClick:()=>void})=><button onClick={onClick}>{children}</button>}));
const word:WordCard={id:'useful',original:'useful',lemma:'useful',meaning:'有用的',sentence:'Learning English can be useful.',sourceTitle:'Reading',status:'new',createdAt:1,updatedAt:1,dueAt:1,reviews:0};
const originalScroll=Object.getOwnPropertyDescriptor(Element.prototype,'scrollIntoView');
afterEach(()=>{cleanup();vi.restoreAllMocks();vi.unstubAllGlobals();if(originalScroll)Object.defineProperty(Element.prototype,'scrollIntoView',originalScroll);else delete (Element.prototype as Partial<Element>).scrollIntoView;});
describe('native deletion confirmation',()=>{
 function show(onDelete=vi.fn(async(_id:string)=>{})){return render(<StrictMode><Library words={[word]} busy={false} onDelete={onDelete} onOpen={vi.fn()} onRead={vi.fn()}/></StrictMode>);}
 it('opens one modal, describes the impact and focuses the safe cancel action',()=>{
  show();fireEvent.click(screen.getByRole('button',{name:'删除 useful'}));const dialog=screen.getByRole('dialog',{name:'删除这张词卡？'}) as HTMLDialogElement;
  expect(dialog.tagName).toBe('DIALOG');expect(dialog.open).toBe(true);expect(screen.getAllByRole('dialog')).toHaveLength(1);
  expect(dialog.getAttribute('aria-describedby')).toBe('delete-description');expect(document.activeElement).toBe(screen.getByRole('button',{name:'取消'}));
 });
 it('wraps keyboard focus at both modal boundaries, including a disabled confirm action',()=>{
  const view=show();fireEvent.click(screen.getByRole('button',{name:'删除 useful'}));const cancel=screen.getByRole('button',{name:'取消'}),confirm=screen.getByRole('button',{name:'确认删除'});
  cancel.focus();fireEvent.keyDown(cancel,{key:'Tab',shiftKey:true});expect(document.activeElement).toBe(confirm);
  fireEvent.keyDown(confirm,{key:'Tab'});expect(document.activeElement).toBe(cancel);
  view.rerender(<Library words={[word]} busy={true} onDelete={vi.fn(async()=>{})} onOpen={vi.fn()} onRead={vi.fn()}/>);
  fireEvent.click(screen.getByRole('button',{name:'删除 useful'}));const only=screen.getByRole('button',{name:'取消'});only.focus();fireEvent.keyDown(only,{key:'Tab'});expect(document.activeElement).toBe(only);
 });
 it('handles native Escape cancellation without deleting, and restores the trigger',()=>{
  const remove=vi.fn(async(_id:string)=>{});show(remove);const trigger=screen.getByRole('button',{name:'删除 useful'});trigger.focus();fireEvent.click(trigger);
  fireEvent(screen.getByRole('dialog'),new Event('cancel',{bubbles:false,cancelable:true}));
  expect(screen.queryByRole('dialog')).toBeNull();expect(remove).not.toHaveBeenCalled();expect(document.activeElement).toBe(trigger);
 });
 it('restores the original trigger after explicit cancellation and can reopen',()=>{
  show();const trigger=screen.getByRole('button',{name:'删除 useful'});
  for(let i=0;i<2;i++){fireEvent.click(trigger);fireEvent.click(screen.getByRole('button',{name:'取消'}));expect(document.activeElement).toBe(trigger);expect(screen.queryByRole('dialog')).toBeNull();}
 });
 it('keeps the delete callback once, and focuses search if the trigger was removed',async()=>{
  const remove=vi.fn(async(_id:string)=>{});
  function Harness(){const[words,setWords]=useState([word]);return <Library words={words} busy={false} onOpen={vi.fn()} onRead={vi.fn()} onDelete={async id=>{await remove(id);setWords([]);}}/>;}
  render(<Harness/>);fireEvent.click(screen.getByRole('button',{name:'删除 useful'}));fireEvent.click(screen.getByRole('button',{name:'确认删除'}));
  await waitFor(()=>expect(screen.queryByRole('dialog')).toBeNull());expect(remove).toHaveBeenCalledExactlyOnceWith('useful');expect(document.activeElement).toBe(screen.getByRole('textbox',{name:'搜索词库'}));
 });
});
it('restores deletion focus in the closing commit before passive effects',async()=>{
 let observed:Element|null=null;
 function Harness(){const[words,setWords]=useState([word]);return <Profiler id="delete-focus" onRender={()=>{if(!words.length&&!document.querySelector('dialog'))observed=document.activeElement;}}><Library words={words} busy={false} onOpen={vi.fn()} onRead={vi.fn()} onDelete={async()=>{setWords([]);}}/></Profiler>;}
 render(<Harness/>);fireEvent.click(screen.getByRole('button',{name:'删除 useful'}));fireEvent.click(screen.getByRole('button',{name:'确认删除'}));
 await waitFor(()=>expect(screen.queryByRole('dialog')).toBeNull());expect(observed).toBe(screen.getByRole('textbox',{name:'搜索词库'}));
});
describe('word card positioning and focus',()=>{
 const selection={word:'useful',sentence:word.sentence,sourceTitle:word.sourceTitle};
 function setup(reduce=false){
  let reduced=reduce;vi.stubGlobal('matchMedia',vi.fn(()=>({matches:reduced})));vi.stubGlobal('innerWidth',390);
  const scroll=vi.fn();Object.defineProperty(Element.prototype,'scrollIntoView',{configurable:true,writable:true,value:scroll});
  const props={busy:false,onSave:vi.fn(async()=>true),onClose:vi.fn()};
  const view=render(<><button>阅读原词</button><WordPanel {...props} selection={null}/></>);
  const trigger=screen.getByRole('button',{name:'阅读原词'});trigger.focus();const nativeMatches=trigger.matches.bind(trigger);let keyboard=false;vi.spyOn(trigger,'matches').mockImplementation(selector=>selector===':focus-visible'?keyboard:nativeMatches(selector));
  const open=(value=selection)=>view.rerender(<><button>阅读原词</button><WordPanel {...props} selection={value}/></>);
  return{...view,open,scroll,props,setKeyboard:(value:boolean)=>{keyboard=value;},setReduced:(value:boolean)=>{reduced=value;}};
 }
 it('uses instant positioning under reduced motion',()=>{const t=setup(true);t.open();expect(t.scroll).toHaveBeenLastCalledWith({block:'nearest',behavior:'instant'});});
 it('reads the current preference when the selection changes, including rapid switching',()=>{
  const t=setup();t.open();expect(t.scroll).toHaveBeenLastCalledWith({block:'nearest',behavior:'smooth'});t.setReduced(true);t.open({...selection,word:'English'});expect(t.scroll).toHaveBeenLastCalledWith({block:'nearest',behavior:'instant'});t.setReduced(false);t.open();expect(t.scroll).toHaveBeenLastCalledWith({block:'nearest',behavior:'smooth'});
 });
 it('moves keyboard focus without scrolling again and returns it on close',()=>{
  const t=setup(true),trigger=screen.getByRole('button',{name:'阅读原词'});trigger.focus();t.setKeyboard(true);t.open();const panel=screen.getByRole('complementary',{name:'单词学习面板'});expect(document.activeElement).toBe(panel);
  const focus=vi.spyOn(trigger,'focus');fireEvent.click(screen.getByRole('button',{name:'关闭单词卡片'}));expect(t.props.onClose).toHaveBeenCalledOnce();expect(focus).toHaveBeenCalledWith({preventScroll:true});expect(document.activeElement).toBe(trigger);
 });
 it('preserves pointer focus and returns it when collapsing',()=>{
  const t=setup(),trigger=screen.getByRole('button',{name:'阅读原词'});trigger.focus();t.setKeyboard(false);t.open();expect(document.activeElement).toBe(trigger);fireEvent.click(screen.getByRole('button',{name:'收起学习面板'}));expect(document.activeElement).toBe(trigger);expect(screen.queryByRole('complementary')).toBeNull();
 });
 it('hands keyboard focus from the unmounted mini-card trigger to the full panel',()=>{
  const t=setup(true);t.open();fireEvent.click(screen.getByRole('button',{name:'收起学习面板'}));const trigger=screen.getByRole('button',{name:'展开完整学习'});trigger.focus();vi.spyOn(trigger,'matches').mockReturnValue(true);fireEvent.click(trigger);expect(trigger.isConnected).toBe(false);expect(document.activeElement).toBe(screen.getByRole('complementary',{name:'单词学习面板'}));
 });
 it('keeps the clicked word as the scroll anchor when a visible toast reduces the available reading space',()=>{
  vi.stubGlobal('innerWidth',720);vi.stubGlobal('matchMedia',vi.fn(()=>({matches:true})));
  const scroll=vi.fn();Object.defineProperty(Element.prototype,'scrollIntoView',{configurable:true,writable:true,value:scroll});
  const props={busy:false,onSave:vi.fn(async()=>true),onClose:vi.fn()};
  const content=(value:typeof selection|null)=><div className="product-v038"><div className="toast">材料已保存</div><div className="sentence-row"><p><button>阅读原词</button></p></div><WordPanel {...props} selection={value}/></div>;
  const view=render(content(null)),trigger=screen.getByRole('button',{name:'阅读原词'}),sentence=view.container.querySelector('p')!,panel=view.container.querySelector('.word-panel')!,toast=view.container.querySelector('.toast')!;
  vi.spyOn(panel,'getBoundingClientRect').mockReturnValue(new DOMRect(220,300,484,300));vi.spyOn(sentence,'getBoundingClientRect').mockReturnValue(new DOMRect(268,40,416,210));vi.spyOn(toast,'getBoundingClientRect').mockReturnValue(new DOMRect(300,60,150,40));
  trigger.focus();vi.spyOn(trigger,'matches').mockReturnValue(false);view.rerender(content(selection));
  expect(scroll.mock.contexts.at(-1)).toBe(trigger);expect(scroll).toHaveBeenLastCalledWith({block:'nearest',behavior:'instant'});
 });
 it('does not scroll the desktop page when focusing a card',()=>{const t=setup();vi.stubGlobal('innerWidth',1440);t.open();expect(t.scroll).not.toHaveBeenCalled();});
});
it('does not push the selected word down to avoid a toast at the bottom of a short viewport',()=>{
 vi.stubGlobal('innerWidth',720);vi.stubGlobal('innerHeight',456);vi.stubGlobal('matchMedia',vi.fn(()=>({matches:true})));
 const scroll=vi.fn();Object.defineProperty(Element.prototype,'scrollIntoView',{configurable:true,writable:true,value:scroll});
 const props={busy:false,onSave:vi.fn(async()=>true),onClose:vi.fn()};
 const selection={word:'useful',sentence:word.sentence,sourceTitle:word.sourceTitle};
 const content=(selected:typeof selection|null)=><div className="product-v038"><div className="toast">保存成功</div><button>阅读原词</button><WordPanel {...props} selection={selected}/></div>;
 const view=render(content(null)),trigger=screen.getByRole('button',{name:'阅读原词'}),panel=view.container.querySelector('.word-panel')!,toast=view.container.querySelector('.toast')!;
 vi.spyOn(trigger,'getBoundingClientRect').mockReturnValue(new DOMRect(260,80,70,20));vi.spyOn(panel,'getBoundingClientRect').mockReturnValue(new DOMRect(220,200,340,250));vi.spyOn(toast,'getBoundingClientRect').mockReturnValue(new DOMRect(600,410,110,35));
 trigger.focus();vi.spyOn(trigger,'matches').mockReturnValue(false);view.rerender(content(selection));expect(scroll).not.toHaveBeenCalled();
});
