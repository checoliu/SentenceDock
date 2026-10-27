// @vitest-environment jsdom
import {afterEach,expect,it,vi} from 'vitest';
import {createLocalOcr} from '../src/ocr';
class Host {
 static current:Host; onmessage:((e:{data:any})=>void)|null=null;onerror:(()=>void)|null=null;
 sent:any[]=[];terminate=vi.fn();constructor(){Host.current=this;}postMessage(data:any){this.sent.push(data);}reply(data:any){this.onmessage?.({data});}
}
afterEach(()=>{vi.unstubAllGlobals();vi.useRealTimers();});
it('preserves a model resource failure instead of waiting 45 seconds',async()=>{
 vi.stubGlobal('Worker',Host);const pending=createLocalOcr(new AbortController().signal);Host.current.reply({id:1,code:'resource',error:'英文模型加载失败，请检查本地资源。'});await expect(pending).rejects.toMatchObject({code:'resource'});expect(Host.current.terminate).toHaveBeenCalledOnce();
});
it('preserves user cancellation as AbortError',async()=>{
 vi.stubGlobal('Worker',Host);const abort=new AbortController(),pending=createLocalOcr(abort.signal);abort.abort();await expect(pending).rejects.toMatchObject({name:'AbortError'});
});
it('does not count hidden time against the 45 second foreground budget',async()=>{
 vi.useFakeTimers();vi.stubGlobal('Worker',Host);let hidden=false;vi.spyOn(document,'hidden','get').mockImplementation(()=>hidden);
 const pending=createLocalOcr(new AbortController().signal);await vi.advanceTimersByTimeAsync(30000);hidden=true;document.dispatchEvent(new Event('visibilitychange'));await vi.advanceTimersByTimeAsync(60000);expect(Host.current.terminate).not.toHaveBeenCalled();hidden=false;document.dispatchEvent(new Event('visibilitychange'));Host.current.reply({id:1,ready:true});await (await pending).terminate();vi.restoreAllMocks();
});
it('bounds a fully hidden stalled worker independently and reports why',async()=>{
 vi.useFakeTimers();vi.stubGlobal('Worker',Host);vi.spyOn(document,'hidden','get').mockReturnValue(true);const pending=createLocalOcr(new AbortController().signal);const assertion=expect(pending).rejects.toMatchObject({code:'timeout'});await vi.advanceTimersByTimeAsync(180000);await assertion;vi.restoreAllMocks();
});
it('marks a crashed initialized host unavailable and rejects future jobs immediately',async()=>{
 vi.stubGlobal('Worker',Host);const pending=createLocalOcr(new AbortController().signal);Host.current.reply({id:1,ready:true});const engine=await pending;Host.current.onerror?.();expect(engine.available?.()).toBe(false);await expect(engine.recognize({} as HTMLCanvasElement)).rejects.toMatchObject({code:'worker'});
});
it('transfers intact raw pixels and dimensions for worker-side PNG encoding',async()=>{
 vi.stubGlobal('Worker',Host);vi.stubGlobal('OffscreenCanvas',class {});const pending=createLocalOcr(new AbortController().signal);Host.current.reply({id:1,ready:true});const engine=await pending;const pixels=new Uint8ClampedArray([10,20,30,255,40,50,60,255]);const canvas={width:2,height:1,getContext:()=>({getImageData:()=>({data:pixels})})} as unknown as HTMLCanvasElement;const result=engine.recognize(canvas);expect(Host.current.sent.at(-1)).toMatchObject({action:'recognize',raw:true,width:2,height:1});expect(new Uint8ClampedArray(Host.current.sent.at(-1).image)).toEqual(pixels);Host.current.reply({id:2,text:'Intact.',confidence:96});expect((await result).text).toBe('Intact.');await engine.terminate();
});

it('resumes the remaining foreground budget without extending it',async()=>{vi.useFakeTimers();vi.stubGlobal('Worker',Host);let hidden=false;vi.spyOn(document,'hidden','get').mockImplementation(()=>hidden);const pending=createLocalOcr(new AbortController().signal);const assertion=expect(pending).rejects.toThrow(/45/);await vi.advanceTimersByTimeAsync(30000);hidden=true;document.dispatchEvent(new Event('visibilitychange'));await vi.advanceTimersByTimeAsync(60000);hidden=false;document.dispatchEvent(new Event('visibilitychange'));await vi.advanceTimersByTimeAsync(14999);expect(Host.current.terminate).not.toHaveBeenCalled();await vi.advanceTimersByTimeAsync(1);await assertion;vi.restoreAllMocks();});

it('categorizes synchronous Worker creation failure without a generic timeout message',async()=>{vi.stubGlobal('Worker',class {constructor(){throw new DOMException('local worker blocked','SecurityError');}});await expect(createLocalOcr(new AbortController().signal)).rejects.toMatchObject({code:'worker'});});
