import {afterEach,expect,it,vi} from 'vitest';
const createWorker=vi.hoisted(()=>vi.fn());vi.mock('tesseract.js',()=>({createWorker,PSM:{SINGLE_BLOCK:6,AUTO:3}}));
afterEach(()=>{vi.unstubAllGlobals();vi.resetModules();createWorker.mockReset();});
it('forwards a rejected language loading callback even when Tesseract initialization never settles',async()=>{
 const scope={location:{origin:'http://127.0.0.1:4181'},postMessage:vi.fn(),onmessage:null as any};vi.stubGlobal('self',scope);
 createWorker.mockImplementation((_language,_mode,options)=>{queueMicrotask(()=>options.errorHandler('controlled language 503'));return new Promise(()=>{});});
 await import('../src/ocr-host');await scope.onmessage({data:{id:8,action:'init'}});expect(scope.postMessage).toHaveBeenCalledWith({id:8,code:'resource',error:expect.any(String)});
});
it('uses the same initialized Tesseract worker for successive recognition requests',async()=>{
 const scope={location:{origin:'http://127.0.0.1:4181'},postMessage:vi.fn(),onmessage:null as any};vi.stubGlobal('self',scope);const recognize=vi.fn(async()=>({data:{text:'A reliable subtitle.',confidence:96}}));createWorker.mockResolvedValue({worker:{addEventListener:vi.fn()},setParameters:vi.fn(),recognize});
 await import('../src/ocr-host');await scope.onmessage({data:{id:1,action:'init'}});for(const id of [2,3])await scope.onmessage({data:{id,action:'recognize',image:new ArrayBuffer(4),width:1,height:1}});expect(createWorker).toHaveBeenCalledOnce();expect(recognize).toHaveBeenCalledTimes(2);
});
