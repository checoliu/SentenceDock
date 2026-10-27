import type {TextLine} from './crop-geometry';
import type {OcrEngine} from './capture';
import {OcrFailure,type OcrErrorCode} from './ocr-errors';

export async function createLocalOcr(signal:AbortSignal,onStage?:(stage:string)=>void):Promise<OcrEngine> {
  if(signal.aborted)throw new OcrFailure('stopped','OCR 已停止。');
  let host:Worker;
  try{host=new Worker(new URL('./ocr-host.ts',import.meta.url),{type:'module'});}
  catch{throw new OcrFailure('worker','OCR Worker 无法启动，请检查浏览器对本地 Worker 的支持后重试。');}
  const page=typeof document==='undefined'?undefined:document;
  let sequence=0,closed=false,reason=new OcrFailure('stopped','OCR 已停止。');
  type Result={text:string;confidence:number;lines?:TextLine[];timing?:{encodeMs:number;inferenceMs:number;transferMs?:number}};
  const jobs=new Map<number,{resolve:(data:Result)=>void;reject:(e:Error)=>void;remaining:number;initializing:boolean;since:number;timer:ReturnType<typeof setTimeout>|null;deadline:ReturnType<typeof setTimeout>}>();
  function dispose(error=reason){
    if(closed)return;closed=true;reason=error;host.terminate();
    signal.removeEventListener('abort',abort);page?.removeEventListener('visibilitychange',visibility);
    for(const job of jobs.values()){if(job.timer!==null)clearTimeout(job.timer);clearTimeout(job.deadline);job.reject(error);}jobs.clear();
  }
  const abort=()=>dispose(new OcrFailure('stopped','OCR 已停止。'));
  function arm(job:typeof jobs extends Map<number,infer J>?J:never){
    if(page?.hidden)return;job.since=performance.now();job.timer=setTimeout(()=>dispose(new OcrFailure('timeout',job.initializing?'OCR 初始化前台等待已达 45 秒，请重试识别。':'OCR 响应超时，请重试识别。')),job.remaining);
  }
  function visibility(){for(const job of jobs.values()){
    if(job.timer!==null){clearTimeout(job.timer);job.timer=null;job.remaining=Math.max(0,job.remaining-(performance.now()-job.since));}
    if(!page?.hidden)arm(job);
  }}
  signal.addEventListener('abort',abort,{once:true});page?.addEventListener('visibilitychange',visibility);
  function request(action:string,image?:ArrayBuffer,width?:number,height?:number,raw=false):Promise<Result>{
    if(closed)return Promise.reject(reason);
    const id=++sequence;
    return new Promise((resolve,reject)=>{
      const job={resolve,reject,remaining:action==='init'?45000:20000,initializing:action==='init',since:0,timer:null as ReturnType<typeof setTimeout>|null,deadline:setTimeout(()=>dispose(new OcrFailure('timeout','OCR 后台任务超过 3 分钟未完成，请返回页面后重试识别。')),180000)};
      jobs.set(id,job);arm(job);
      try{host.postMessage({id,action,image,width,height,raw},image?[image]:[]);}catch{dispose(new OcrFailure('worker','OCR Worker 无法接收任务，请重试识别。'));}
    });
  }
  host.onmessage=({data})=>{
    if(data.progress){if(jobs.has(data.id))onStage?.(data.progress);return;}
    if(data.fatal){dispose(new OcrFailure('worker','OCR Worker 已失效，请重试识别。'));return;}
    const job=jobs.get(data.id);if(!job)return;
    if(job.timer!==null)clearTimeout(job.timer);clearTimeout(job.deadline);jobs.delete(data.id);
    if(data.error){const code:OcrErrorCode=data.code==='resource'?'resource':'worker';const failure=new OcrFailure(code,code==='resource'?'本地 OCR 资源加载失败，请检查 Worker、WASM 与英文模型后重试识别。':'OCR Worker 识别失败，请重试识别。');job.reject(failure);dispose(failure);}else job.resolve(data);
  };
  host.onerror=()=>dispose(new OcrFailure('worker','OCR Worker 启动失败或意外停止，请重试识别。'));
  try{await request('init');}catch(error){dispose();throw error;}
  return {
    available:()=>!closed,
    async recognize(canvas,locate=false){
      if(closed)throw reason;
      const at=performance.now();let buffer:ArrayBuffer,raw=false;
      // Move PNG encoding off the visible page. toBlob callbacks can wait for
      // browser rendering/idle time, even when Tesseract itself takes only ms.
      if(typeof OffscreenCanvas!=='undefined'&&typeof canvas.getContext==='function'){
        const ctx=canvas.getContext('2d');if(!ctx)throw new OcrFailure('image','无法读取共享画面。');
        const pixels=ctx.getImageData(0,0,canvas.width,canvas.height);buffer=pixels.data.buffer as ArrayBuffer;raw=true;
      }else{
        const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new OcrFailure('image','无法读取共享画面。')),'image/png'));
        buffer=await blob.arrayBuffer();
      }
      const transferMs=performance.now()-at;
      const result=await request(locate?'locate':'recognize',buffer,canvas.width,canvas.height,raw);
      if(result.timing)result.timing.transferMs=transferMs;
      return result;
    },
    async terminate(){dispose();},
  };
}
