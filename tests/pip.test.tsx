// @vitest-environment jsdom
import {afterEach,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,waitFor,within} from '@testing-library/react';
import {PictureInPictureSession} from '../src/pip';
import {CaptureStudio} from '../src/components/CaptureStudio';
import {FloatingLearning} from '../src/components/FloatingLearning';
const frames:HTMLIFrameElement[]=[];
afterEach(()=>{cleanup();vi.restoreAllMocks();frames.splice(0).forEach(frame=>frame.remove());});
function fakeWindow(){const frame=document.createElement('iframe');document.body.append(frame);frames.push(frame);const child=frame.contentWindow!;Object.defineProperties(child,{innerWidth:{value:360,configurable:true},innerHeight:{value:300,configurable:true},outerWidth:{value:360,configurable:true},outerHeight:{value:334,configurable:true}});vi.spyOn(child,'close').mockImplementation(()=>child.dispatchEvent(new Event('pagehide')));vi.spyOn(child,'focus').mockImplementation(()=>{});vi.spyOn(child,'resizeTo').mockImplementation(()=>{});Object.defineProperty(child,'events',{value:child});return child as Window & {events:EventTarget};}
it('reports unsupported API and denial without replacing the inline panel',async()=>{
 const session=new PictureInPictureSession(window,()=>{});await expect(session.open()).rejects.toThrow(/不支持/);
 const denied=new PictureInPictureSession(window,()=>{},{requestWindow:async()=>{throw new DOMException('denied','NotAllowedError');}});
 await expect(denied.open()).rejects.toThrow(/允许|拒绝|点击/);session.dispose();denied.dispose();
});
it('calls requestWindow in the user gesture, closes late results and cleans up parent lifecycle',async()=>{
 const pip=fakeWindow();let resolve!:(w:Window)=>void;const requestWindow=vi.fn(()=>new Promise<Window>(r=>{resolve=r;}));const change=vi.fn();
 const session=new PictureInPictureSession(window,change,{requestWindow});const opening=session.open();expect(requestWindow).toHaveBeenCalledTimes(1);
 session.close();resolve(pip);await expect(opening).rejects.toThrow(/关闭/);expect(pip.close).toHaveBeenCalledTimes(1);
 const active=new PictureInPictureSession(window,change,{requestWindow:async()=>pip});await active.open();window.dispatchEvent(new Event('pagehide'));expect(pip.close).toHaveBeenCalledTimes(2);active.dispose();session.dispose();
});
it('shares subtitle state, selection and freeze/resume through a portal and survives child close',async()=>{
 const pip=fakeWindow();const select=vi.fn(),freeze=vi.fn(),resume=vi.fn();
 const props={state:{phase:'frozen' as const,text:'I love English.',error:'',notice:'',accepted:1},subtitle:{text:'I love English.',frozen:true,sourceTitle:'Source'},selection:null,words:[],busy:false,onSelect:select,onSave:vi.fn(async()=>true),onFreeze:freeze,onResume:resume,api:{requestWindow:async()=>pip}};
 const view=render(<FloatingLearning {...props}/>);fireEvent.click(screen.getByRole('button',{name:'开启独立悬浮窗'}));
 await waitFor(()=>expect(pip.document.body.textContent).toContain('I'));fireEvent.click(within(pip.document.body).getByRole('button',{name:'展开独立悬浮窗'}));
 fireEvent.click(within(pip.document.body).getByRole('button',{name:'学习字幕单词 love'}));expect(select).toHaveBeenCalledWith({word:'love',sentence:'I love English.',sourceTitle:'Source'});
 fireEvent.click(within(pip.document.body).getByRole('button',{name:'恢复识别'}));expect(resume).toHaveBeenCalledTimes(1);
 view.rerender(<FloatingLearning {...props} state={{...props.state,phase:'live',text:'We learn.'}} subtitle={{...props.subtitle,text:'We learn.',frozen:false}}/>);
 expect(pip.document.body.textContent).toContain('We');fireEvent.click(within(pip.document.body).getByRole('button',{name:'冻结字幕'}));expect(freeze).toHaveBeenCalledTimes(1);
 pip.events.dispatchEvent(new Event('pagehide'));await waitFor(()=>expect(screen.getByRole('button',{name:'开启独立悬浮窗'})).toBeTruthy());expect(resume).toHaveBeenCalledTimes(1);
 view.unmount();
});

it('opening and closing PiP never requests a second stream or OCR worker',async()=>{
 const pip=fakeWindow();const stop=vi.fn(),terminate=vi.fn(async()=>{}),request=vi.fn(async()=>({getTracks:()=>[track],getVideoTracks:()=>[track]}) as unknown as MediaStream),createOcr=vi.fn(async()=>({recognize:async()=>({text:'We love learning.',confidence:95}),terminate}));
 const track={stop,addEventListener:vi.fn(),removeEventListener:vi.fn()};
 const deps={request,attach:async()=>{},detach:vi.fn(),createOcr,frame:()=>({image:{} as HTMLCanvasElement,black:false}),isSelf:()=>false};
 const api={requestWindow:async()=>pip};const onSubtitle=vi.fn();
 const view=render(<CaptureStudio onSubtitle={onSubtitle} createDependencies={()=>deps} renderFloating={props=><FloatingLearning {...props} api={api} selection={null} words={[]} busy={false} onSelect={vi.fn()} onSave={vi.fn(async()=>true)}/>}/>);
 fireEvent.click(screen.getByRole('button',{name:'开始共享画面'}));await screen.findByRole('button',{name:'冻结当前字幕'});
 fireEvent.click(screen.getByRole('button',{name:'开启独立悬浮窗'}));await waitFor(()=>expect(pip.document.querySelector('[aria-label="实时识别"]')).toBeTruthy());fireEvent.click(within(pip.document.body).getByRole('button',{name:'展开独立悬浮窗'}));
 fireEvent.click(within(pip.document.body).getByRole('button',{name:'冻结字幕'}));await waitFor(()=>expect(screen.getByRole('button',{name:'恢复实时识别'})).toBeTruthy());
 pip.events.dispatchEvent(new Event('pagehide'));await waitFor(()=>expect(screen.getByRole('button',{name:'开启独立悬浮窗'})).toBeTruthy());
 expect(request).toHaveBeenCalledTimes(1);expect(createOcr).toHaveBeenCalledTimes(1);expect(stop).not.toHaveBeenCalled();
 view.unmount();expect(stop).toHaveBeenCalledTimes(1);expect(terminate).toHaveBeenCalledTimes(1);
});

it('copies CSS into the owned child document and keeps close events local',async()=>{
 const style=document.createElement('style');style.textContent='.pip-root { color: rgb(1,2,3); }';document.head.append(style);
 const pip=fakeWindow(),changed=vi.fn();const session=new PictureInPictureSession(window,changed,{requestWindow:async()=>pip});
 await session.open();expect(pip.document.head.textContent).toContain('.pip-root');expect(pip.document.body.className).toBe('pip-document');
 pip.events.dispatchEvent(new Event('pagehide'));expect(changed).toHaveBeenLastCalledWith(null);expect(pip.close).not.toHaveBeenCalled();session.dispose();style.remove();
});
it('keeps an older selected history item in the compact window selector',async()=>{
 const pip=fakeWindow(),rows=Array.from({length:7},(_,i)=>({id:'h'+i,text:'Sentence '+i+'.',original:'Sentence '+i+'.',source:'Test',confidence:95,capturedAt:i,lastSeen:i,needsReview:false,edited:false}));
 const historyActions={rows,selectedId:'h6',onPick:vi.fn(),onSave:vi.fn(async()=>true),onEdit:vi.fn(),onDelete:vi.fn(),onClear:vi.fn(),onSelect:vi.fn()};
 render(<FloatingLearning state={{phase:'frozen',text:'Sentence 6.',error:'',notice:'',accepted:7}} subtitle={{text:'Sentence 6.',frozen:true,sourceTitle:'Test'}} selection={null} words={[]} busy={false} onSelect={vi.fn()} onSave={vi.fn(async()=>true)} onFreeze={vi.fn()} onResume={vi.fn()} api={{requestWindow:async()=>pip}} historyActions={historyActions}/>);
 fireEvent.click(screen.getByRole('button',{name:'开启独立悬浮窗'}));await waitFor(()=>expect(pip.document.body.textContent).toContain('Sentence 6.'));fireEvent.click(within(pip.document.body).getByRole('button',{name:'展开独立悬浮窗'}));
 expect((within(pip.document.body).getByLabelText('悬浮窗最近句子') as HTMLSelectElement).value).toBe('h6');
});
it('does not close an active independent window when parent supplies an equivalent new API object',async()=>{
 const pip=fakeWindow();const props={state:{phase:'frozen' as const,text:'A complete sentence.',error:'',notice:'',accepted:1},subtitle:{text:'A complete sentence.',frozen:true,sourceTitle:'Test'},selection:null,words:[],busy:false,onSelect:vi.fn(),onSave:vi.fn(async()=>true),onFreeze:vi.fn(),onResume:vi.fn()};
 const view=render(<FloatingLearning {...props} api={{requestWindow:async()=>pip}}/>);fireEvent.click(screen.getByRole('button',{name:'开启独立悬浮窗'}));await waitFor(()=>expect(pip.document.body.textContent).toContain('complete'));fireEvent.click(within(pip.document.body).getByRole('button',{name:'展开独立悬浮窗'}));
 view.rerender(<FloatingLearning {...props} api={{requestWindow:async()=>pip}}/>);expect(pip.close).not.toHaveBeenCalled();expect(pip.document.body.textContent).toContain('complete');
});
it('collects the current structured row with its original fragment provenance',async()=>{
 const pip=fakeWindow(),row={id:'joined',text:'We meet again.',original:'We meet | again.',source:'Test',confidence:95,capturedAt:1,lastSeen:2,needsReview:false,edited:false,fragments:[{id:'f',raw:'again.',text:'again.',firstSeen:1,lastSeen:2,confidence:95}]};
 const save=vi.fn(async()=>true),historyActions={rows:[row],selectedId:null,onPick:vi.fn(),onSave:save,onEdit:vi.fn(),onDelete:vi.fn(),onClear:vi.fn(),onSelect:vi.fn()};
 render(<FloatingLearning state={{phase:'frozen',text:row.text,error:'',notice:'',accepted:1}} subtitle={{text:row.text,frozen:true,sourceTitle:'Test'}} selection={null} words={[]} busy={false} onSelect={vi.fn()} onSave={vi.fn(async()=>true)} onFreeze={vi.fn()} onResume={vi.fn()} api={{requestWindow:async()=>pip}} historyActions={historyActions}/>);
 fireEvent.click(screen.getByRole('button',{name:'开启独立悬浮窗'}));await waitFor(()=>expect(pip.document.body.textContent).toContain('again'));fireEvent.click(within(pip.document.body).getByRole('button',{name:'展开独立悬浮窗'}));
 fireEvent.click(within(pip.document.body).getByRole('button',{name:'收藏当前句子'}));expect(save).toHaveBeenCalledWith(row);
});
it('returns the mini-card to the actual main reader editor instead of only closing the child',async()=>{
 vi.spyOn(window,'focus').mockImplementation(()=>{});const pip=fakeWindow(),returnToMain=vi.fn();render(<FloatingLearning state={{phase:'frozen',text:'We love English.',error:'',notice:'',accepted:1}} subtitle={{text:'We love English.',frozen:true,sourceTitle:'Test'}} selection={{word:'love',sentence:'We love English.',sourceTitle:'Test'}} words={[]} busy={false} onSelect={vi.fn()} onSave={vi.fn(async()=>true)} onFreeze={vi.fn()} onResume={vi.fn()} onReturnToMain={returnToMain} api={{requestWindow:async()=>pip}}/>);
 fireEvent.click(screen.getByRole('button',{name:'开启独立悬浮窗'}));await waitFor(()=>expect(pip.document.body.textContent).toContain('在主页面编辑'));fireEvent.click(within(pip.document.body).getByRole('button',{name:'展开独立悬浮窗'}));fireEvent.click(within(pip.document.body).getByRole('button',{name:'在主页面编辑'}));expect(returnToMain).toHaveBeenCalledOnce();expect(pip.close).toHaveBeenCalledOnce();
});

it('requests compact native dimensions and resizes the same child instead of reopening',async()=>{
 const pip=fakeWindow(),resize=vi.spyOn(pip,'resizeTo').mockImplementation(()=>{}),requestWindow=vi.fn(async()=>pip);const session=new PictureInPictureSession(window,()=>{},{requestWindow});await session.open();expect(requestWindow).toHaveBeenCalledWith({width:240,height:52});expect(session.resize(true)?.requested).toEqual({width:320,height:220});session.resize(false);expect(resize.mock.calls).toEqual([[320,254],[240,86]]);expect(requestWindow).toHaveBeenCalledOnce();session.dispose();
});
it('cleans every child and retains only the owner listener over thirty repeated native sessions',async()=>{
 const change=vi.fn(),children:Window[]=[];const session=new PictureInPictureSession(window,change,{requestWindow:async()=>{const child=fakeWindow();children.push(child);return child;}});for(let i=0;i<30;i++){await session.open();session.close();}expect(children.every(child=>vi.mocked(child.close).mock.calls.length===1)).toBe(true);expect(session.status().open).toBe(false);session.dispose();expect(children.every(child=>vi.mocked(child.close).mock.calls.length===1)).toBe(true);
});
