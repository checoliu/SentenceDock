// @vitest-environment jsdom
import{afterEach,expect,it,vi}from'vitest';
import{useState}from'react';
import{cleanup,fireEvent,render,screen,waitFor,within}from'@testing-library/react';
import{PictureInPictureSession}from'../src/pip';import{FloatingLearning}from'../src/components/FloatingLearning';
const frames:HTMLIFrameElement[]=[];afterEach(()=>{cleanup();frames.splice(0).forEach(f=>f.remove());vi.restoreAllMocks();});
function child(){const f=document.createElement('iframe');document.body.append(f);frames.push(f);const w=f.contentWindow!;Object.defineProperties(w,{innerWidth:{value:360,configurable:true},innerHeight:{value:300,configurable:true},outerWidth:{value:360,configurable:true},outerHeight:{value:334,configurable:true}});vi.spyOn(w,'close').mockImplementation(()=>w.dispatchEvent(new Event('pagehide')));vi.spyOn(w,'focus').mockImplementation(()=>{});vi.spyOn(w,'resizeTo').mockImplementation(()=>{});return w;}
const props={state:{phase:'frozen' as const,text:'We love English.',error:'',notice:'',accepted:1},subtitle:{text:'We love English.',frozen:true,sourceTitle:'Test'},selection:null,words:[],busy:false,onSelect:vi.fn(),onSave:vi.fn(async()=>true),onFreeze:vi.fn(),onResume:vi.fn()};
it('replaces a closed child and ignores its delayed pagehide without clearing the new session',async()=>{const old=child(),next=child(),changed=vi.fn(),requestWindow=vi.fn().mockResolvedValueOnce(old).mockResolvedValueOnce(next),s=new PictureInPictureSession(window,changed,{requestWindow});await s.open();Object.defineProperty(old,'closed',{value:true});await s.open();old.dispatchEvent(new Event('pagehide'));expect(requestWindow).toHaveBeenCalledTimes(2);expect(s.status().open).toBe(true);expect(changed).toHaveBeenLastCalledWith(next);s.dispose();});
it('close invalidates a pending request and its finalizer cannot erase a newer pending request',async()=>{let a!:(w:Window)=>void,b!:(w:Window)=>void;const requestWindow=vi.fn().mockImplementationOnce(()=>new Promise<Window>(r=>a=r)).mockImplementationOnce(()=>new Promise<Window>(r=>b=r)),s=new PictureInPictureSession(window,()=>{},{requestWindow});const first=s.open();s.close();const second=s.open();const old=child(),next=child();a(old);await expect(first).rejects.toThrow(/关闭/);expect(s.status().pending).toBe(true);b(next);await second;expect(requestWindow).toHaveBeenCalledTimes(2);expect(old.close).toHaveBeenCalledOnce();expect(s.status().open).toBe(true);s.dispose();});
it('does not issue unactivated resize retries and carries same-origin branding into the child',async()=>{const w=child(),icon=document.createElement('link');icon.rel='icon';icon.href='/favicon.ico';document.head.append(icon);const s=new PictureInPictureSession(window,()=>{},{requestWindow:async()=>w});await s.open();await new Promise(r=>setTimeout(r,160));expect(w.resizeTo).not.toHaveBeenCalled();expect(w.document.querySelector('link[rel=icon]')?.getAttribute('href')).toContain('favicon.ico');expect(w.document.querySelector('base')).toBeNull();s.resize(true);expect(w.resizeTo).toHaveBeenCalledOnce();s.dispose();icon.remove();});
it('focuses a local control on open and restores the triggering button without scrolling',async()=>{const w=child();render(<FloatingLearning {...props} api={{requestWindow:async()=>w}}/>);const trigger=screen.getByRole('button',{name:'开启独立悬浮窗'});trigger.focus();fireEvent.click(trigger);await waitFor(()=>expect(w.document.body.contains(w.document.activeElement)&&w.document.activeElement!==w.document.body).toBe(true));w.dispatchEvent(new Event('pagehide'));await waitFor(()=>expect(document.activeElement).toBe(trigger));});
it('Escape closes the word first, then the window; composition Escape leaves it open',async()=>{const w=child(),closeWord=vi.fn();const view=render(<FloatingLearning {...props} onCloseWord={closeWord} selection={{word:'love',sentence:props.subtitle.text,sourceTitle:'Test'}} api={{requestWindow:async()=>w}}/>);fireEvent.click(screen.getByRole('button',{name:'开启独立悬浮窗'}));await waitFor(()=>expect(w.document.querySelector('.pip-root')).toBeTruthy());fireEvent.keyDown(w.document.body,{key:'Escape',isComposing:true});expect(w.close).not.toHaveBeenCalled();fireEvent.keyDown(w.document.body,{key:'Escape'});expect(closeWord).toHaveBeenCalledOnce();expect(w.close).not.toHaveBeenCalled();view.rerender(<FloatingLearning {...props} onCloseWord={closeWord} api={{requestWindow:async()=>w}}/>);fireEvent.keyDown(w.document.body,{key:'Escape'});expect(w.close).toHaveBeenCalledOnce();});
it('collects once while saving, preserves provenance and announces success or failure',async()=>{const w=child();let finish!:(ok:boolean)=>void;const save=vi.fn(()=>new Promise<boolean>(r=>finish=r)),row={id:'r',text:props.subtitle.text,original:'We love | English.',source:'Test',capturedAt:1,lastSeen:2,confidence:95,needsReview:false,edited:false,quality:'complete' as const};const historyActions={rows:[row],selectedId:null,onPick:vi.fn(),onSave:save,onEdit:vi.fn(),onDelete:vi.fn(),onClear:vi.fn(),onSelect:vi.fn()};render(<FloatingLearning {...props} api={{requestWindow:async()=>w}} historyActions={historyActions}/>);fireEvent.click(screen.getByRole('button',{name:'开启独立悬浮窗'}));const q=within(w.document.body);await waitFor(()=>expect(q.getByText('完整句')).toBeTruthy());const collect=q.getByRole('button',{name:'收藏当前句子'});fireEvent.click(collect);fireEvent.click(collect);expect(save).toHaveBeenCalledExactlyOnceWith(row);finish(true);await waitFor(()=>expect(q.getByRole('status').textContent).toContain('句子已收藏'));});
it('disposal closes only the owned document and rejects a late pending child',async()=>{let resolve!:(w:Window)=>void;const changed=vi.fn(),s=new PictureInPictureSession(window,changed,{requestWindow:()=>new Promise<Window>(r=>resolve=r)});const task=s.open();s.dispose();const w=child();resolve(w);await expect(task).rejects.toThrow(/关闭/);expect(w.close).toHaveBeenCalledOnce();expect(changed).not.toHaveBeenCalled();await expect(s.open()).rejects.toThrow(/关闭/);});

it('a closed child whose replacement fails clears the old UI instead of keeping a stale portal',async()=>{const old=child(),changed=vi.fn(),s=new PictureInPictureSession(window,changed,{requestWindow:vi.fn().mockResolvedValueOnce(old).mockRejectedValueOnce(new Error('replacement denied'))});await s.open();Object.defineProperty(old,'closed',{value:true});await expect(s.open()).rejects.toThrow('replacement denied');expect(changed).toHaveBeenLastCalledWith(null);expect(s.status().open).toBe(false);s.dispose();});
it('closing the mini word card from its button returns focus to the clicked subtitle word',async()=>{const w=child(),closeWord=vi.fn();render(<FloatingLearning {...props} selection={{word:'love',sentence:props.subtitle.text,sourceTitle:'Test'}} onCloseWord={closeWord} api={{requestWindow:async()=>w}}/>);fireEvent.click(screen.getByRole('button',{name:'开启独立悬浮窗'}));const q=within(w.document.body);await waitFor(()=>expect(q.getByRole('button',{name:'关闭悬浮窗词卡'})).toBeTruthy());fireEvent.click(q.getByRole('button',{name:'关闭悬浮窗词卡'}));expect(closeWord).toHaveBeenCalledOnce();expect(w.document.activeElement).toBe(q.getByRole('button',{name:'学习字幕单词 love'}));});

it('shows a paused capture as paused instead of claiming live recognition',async()=>{const w=child();render(<FloatingLearning {...props} state={{...props.state,phase:'live',ocrStatus:'paused'}} api={{requestWindow:async()=>w}}/>);fireEvent.click(screen.getByRole('button',{name:'开启独立悬浮窗'}));await waitFor(()=>expect(w.document.querySelector('[aria-label="共享已暂停"]')).toBeTruthy());expect(w.document.querySelector('[aria-label="实时识别"]')).toBeNull();});

it('sizes the requested content area instead of shrinking it by the native window frame',async()=>{const w=child();Object.defineProperties(w,{innerWidth:{value:300},outerWidth:{value:320},innerHeight:{value:200},outerHeight:{value:230}});const s=new PictureInPictureSession(window,()=>{},{requestWindow:async()=>w});await s.open();expect(s.resize(true)?.requested).toEqual({width:428,height:292});expect(w.resizeTo).toHaveBeenLastCalledWith(448,322);s.dispose();});

it('preserves the native outer aspect ratio under Chrome area constraints without unactivated retries',async()=>{const w=child();let width=300,height=200,outerWidth=320,outerHeight=230;Object.defineProperties(w,{innerWidth:{get:()=>width},innerHeight:{get:()=>height},outerWidth:{get:()=>outerWidth},outerHeight:{get:()=>outerHeight}});vi.mocked(w.resizeTo).mockImplementation((x,y)=>{const scale=Math.min(1,Math.sqrt(320*230/(x*y)));outerWidth=Math.round(x*scale);outerHeight=Math.round(y*scale);width=outerWidth-20;height=outerHeight-30;});const s=new PictureInPictureSession(window,()=>{},{requestWindow:async()=>w});await s.open();s.resize(true);expect(w.resizeTo).toHaveBeenCalledOnce();expect(w.innerWidth).toBeGreaterThanOrEqual(299);expect(w.innerHeight).toBeGreaterThanOrEqual(199);s.dispose();});

it('handles Escape as soon as the portal becomes interactive, before a later passive-effect turn',async()=>{
 const w=child(),closeWord=vi.fn();
 let resolve!:(value:Window)=>void;
 const observed=new Promise<void>(done=>{
  const observer=new MutationObserver(()=>{
   if(!w.document.querySelector('.pip-root'))return;
   observer.disconnect();
   w.document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));
   done();
  });
  observer.observe(w.document.body,{childList:true,subtree:true});
 });
 render(<FloatingLearning {...props} onCloseWord={closeWord} selection={{word:'love',sentence:props.subtitle.text,sourceTitle:'Test'}} api={{requestWindow:()=>new Promise<Window>(r=>resolve=r)}}/>);
 fireEvent.click(screen.getByRole('button',{name:'开启独立悬浮窗'}));resolve(w);await observed;
 expect(closeWord).toHaveBeenCalledOnce();expect(w.close).not.toHaveBeenCalled();
});

it('repeated PiP sessions keep Escape ownership, restore focus, and detach document listeners',async()=>{
 for(let i=0;i<20;i++){
  const w=child(),remove=vi.spyOn(w.document,'removeEventListener');
  function Harness(){const [selection,setSelection]=useState({word:'love',sentence:props.subtitle.text,sourceTitle:'Test'} as typeof props.selection|{word:string;sentence:string;sourceTitle:string});return <FloatingLearning {...props} selection={selection} onCloseWord={()=>setSelection(null)} api={{requestWindow:async()=>w}}/>;}
  const view=render(<Harness/>),trigger=screen.getByRole('button',{name:'开启独立悬浮窗'});trigger.focus();fireEvent.click(trigger);
  await waitFor(()=>expect(w.document.querySelector('[data-pip-close]')).toBeTruthy());
  fireEvent.keyDown(w.document.body,{key:'Escape',isComposing:true});expect(w.close).not.toHaveBeenCalled();
  fireEvent.keyDown(w.document.body,{key:'Escape'});expect(w.close).not.toHaveBeenCalled();
  expect(w.document.activeElement?.textContent).toBe('love');
  fireEvent.keyDown(w.document.body,{key:'Escape'});expect(w.close).toHaveBeenCalledOnce();
  await waitFor(()=>expect(document.activeElement).toBe(trigger));
  expect(remove.mock.calls.some(([event])=>event==='keydown')).toBe(true);
  view.unmount();w.frameElement?.remove();
 }
});
