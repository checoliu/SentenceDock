import {afterEach,expect,it,vi} from 'vitest';import {CaptureSession,type CaptureDependencies} from '../src/capture';import {SubtitleLocator} from '../src/crop-geometry';
afterEach(()=>vi.useRealTimers());
it('can locate a stable subtitle above the old 45 percent cutoff',()=>{const l=new SubtitleLocator(),line={text:'She went to the hospital.',confidence:96,x:32,y:30,width:36,height:2};l.update([line]);expect(l.update([line])?.y).toBeLessThan(30);expect(l.status().locked).toBe(true);});
function fixture(){let changed=()=>{},frame=0;const cancel=vi.fn(),worker={recognize:vi.fn(async(_c:unknown,locate?:boolean)=>({text:'A reliable new subtitle.',confidence:96,lines:locate?[]:undefined})),terminate:vi.fn(async()=>{})};const deps:CaptureDependencies={request:async()=>({getTracks:()=>[],getVideoTracks:()=>[]}) as unknown as MediaStream,attach:async()=>{},detach:()=>{},createOcr:async()=>worker,frame:()=>({image:{width:10,height:10} as HTMLCanvasElement,black:false,signature:String(frame)}),isSelf:()=>false,watchFrames:(_getRegion,notify)=>{changed=notify;return cancel;}};return{worker,cancel,session:new CaptureSession(deps,()=>{}),changed:()=>{frame++;changed();}};}
it('uses actual changed-frame notifications before the two-second fallback without overlapping OCR',async()=>{vi.useFakeTimers();const f=fixture();await f.session.start();await vi.advanceTimersByTimeAsync(1100);const count=f.worker.recognize.mock.calls.length;f.changed();await vi.advanceTimersByTimeAsync(0);expect(f.worker.recognize.mock.calls.length).toBeGreaterThan(count);await f.session.stop();expect(f.cancel).toHaveBeenCalledOnce();});
it('does not wake recognition when frozen or restart it after sharing stops',async()=>{vi.useFakeTimers();const f=fixture();await f.session.start();await vi.advanceTimersByTimeAsync(0);f.session.freeze();const count=f.worker.recognize.mock.calls.length;f.changed();await vi.advanceTimersByTimeAsync(3000);expect(f.worker.recognize).toHaveBeenCalledTimes(count);await f.session.stop();f.changed();await vi.advanceTimersByTimeAsync(3000);expect(f.worker.recognize).toHaveBeenCalledTimes(count);});
it('prefers high-contrast subtitle pixels over lower page text without matching a sentence string',()=>{const l=new SubtitleLocator(),ui={text:'A different page instruction.',confidence:94,x:20,y:68,width:60,height:3,visualScore:120},caption={text:'Another original line.',confidence:93,x:25,y:30,width:50,height:3,visualScore:240};l.update([ui,caption]);expect(l.update([ui,caption])?.y).toBeLessThan(35);});
it('defers a changed frame inside the 500ms budget instead of losing the wakeup',async()=>{vi.useFakeTimers();const f=fixture();await f.session.start();await vi.advanceTimersByTimeAsync(0);const n=f.worker.recognize.mock.calls.length;await vi.advanceTimersByTimeAsync(100);f.changed();await vi.advanceTimersByTimeAsync(450);expect(f.worker.recognize.mock.calls.length).toBeGreaterThan(n);await f.session.stop();});
it('keeps an upper caption lock when lower page instructions reappear on rescans',async()=>{
 vi.useFakeTimers();let n=0;const track={text:'Read these notes below.',confidence:94,x:20,y:64,width:60,height:3,visualScore:100},upper={text:'A visible subtitle above.',confidence:96,x:25,y:30,width:50,height:3,visualScore:240};const engine={recognize:vi.fn(async(image:HTMLCanvasElement,locate?:boolean)=>{const r=(image as any).region;return {text:'A visible subtitle above.',confidence:96,lines:locate?[track,upper].filter(l=>l.y>=r.y&&l.y+l.height<=r.y+r.height).map(l=>({...l,x:(l.x-r.x)/r.width*100,y:(l.y-r.y)/r.height*100,width:l.width/r.width*100,height:l.height/r.height*100})):undefined};}),terminate:async()=>{}};const deps:CaptureDependencies={request:async()=>({getTracks:()=>[],getVideoTracks:()=>[]}) as unknown as MediaStream,attach:async()=>{},detach:()=>{},createOcr:async()=>engine,isSelf:()=>false,frame:r=>({image:{width:100,height:50,region:r} as any,black:false,signature:String(n++)})};const session=new CaptureSession(deps,()=>{});session.setAutoLocate(true);await session.start();await vi.advanceTimersByTimeAsync(9000);expect(session.state.region!.y+session.state.region!.height).toBeLessThan(40);await session.stop();
});

it('keeps localization and recognition on one frame across an asynchronous replacement-worker scan',async()=>{
 vi.useFakeTimers();
 let frame='short',started=0,clipped=false;
 const release=vi.fn();
 const short={text:'A short subtitle.',confidence:96,x:38,y:82,width:24,height:3};
 const long={text:'A longer subtitle occupies much more width.',confidence:96,x:15,y:82,width:70,height:3};
 const sample=(value:string,region:Parameters<CaptureDependencies['frame']>[0])=>({
  image:{width:100,height:50,value,region} as unknown as HTMLCanvasElement,black:false,
 });
 const engine=(replacement:boolean)=>({
  async recognize(canvas:HTMLCanvasElement,locate?:boolean){
   const {value,region}=canvas as unknown as {value:string;region:{x:number;y:number;width:number;height:number}};
   const line=value==='short'?short:long;
   if(locate){
    if(replacement)frame='long';
    return {text:line.text,confidence:96,lines:line.y<region.y||line.y>=region.y+region.height?[]:[{
     ...line,x:(line.x-region.x)*100/region.width,y:(line.y-region.y)*100/region.height,
     width:line.width*100/region.width,height:line.height*100/region.height,
    }]};
   }
   if(region.x>line.x||region.x+region.width<line.x+line.width){
    clipped=true;return {text:'Long subtitle occupies',confidence:96};
   }
   return {text:line.text,confidence:96};
  },
  terminate:async()=>{},
 });
 const deps={
  request:async()=>({getTracks:()=>[],getVideoTracks:()=>[]}) as unknown as MediaStream,
  attach:async()=>{},detach:()=>{},createOcr:async()=>engine(started++>0),isSelf:()=>false,
  frame:(region:Parameters<CaptureDependencies['frame']>[0])=>sample(frame,region),
  snapshot:async()=>{const captured=frame;return {frame:(region:Parameters<CaptureDependencies['frame']>[0])=>sample(captured,region),release};},
 };
 const session=new CaptureSession(deps,()=>{});
 session.setAutoLocate(true);
 await session.start();await vi.advanceTimersByTimeAsync(2200);
 expect(session.state.text).toBe(short.text);
 await session.retryOcr();await vi.advanceTimersByTimeAsync(4500);
 expect(clipped).toBe(false);
 expect(session.state.text).toBe(long.text);
 await session.stop();
 expect(release).toHaveBeenCalled();
});

it('releases a snapshot completed after stopping without running OCR on it',async()=>{
 vi.useFakeTimers();
 const release=vi.fn(),frame=vi.fn();
 let ready!:(value:{frame:typeof frame;release:typeof release})=>void;
 const snapshot=vi.fn(()=>new Promise<{frame:typeof frame;release:typeof release}>(resolve=>{ready=resolve;}));
 const worker={recognize:vi.fn(),terminate:vi.fn(async()=>{})};
 const deps:CaptureDependencies={
  request:async()=>({getTracks:()=>[],getVideoTracks:()=>[]}) as unknown as MediaStream,
  attach:async()=>{},detach:()=>{},createOcr:async()=>worker,isSelf:()=>false,frame,snapshot,
 };
 const session=new CaptureSession(deps,()=>{});
 session.setAutoLocate(true);
 await session.start();await vi.advanceTimersByTimeAsync(0);
 expect(snapshot).toHaveBeenCalledOnce();
 await session.stop();
 ready({frame,release});
 await vi.advanceTimersByTimeAsync(0);
 expect(release).toHaveBeenCalledOnce();
 expect(frame).not.toHaveBeenCalled();
 expect(worker.recognize).not.toHaveBeenCalled();
 expect(session.state.phase).toBe('idle');
});
