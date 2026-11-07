import {filterOcrLines} from './ocr-lines';
import {createWorker,PSM} from 'tesseract.js';
// Owned host; terminating it also releases its nested Tesseract worker.
const scope=self as unknown as {postMessage(message:unknown):void;onmessage:((event:MessageEvent)=>void)|null;location:Location};
let engine:Awaited<ReturnType<typeof createWorker>>|null=null;
scope.onmessage=async(event)=>{
  const {id,action,image,width,height,raw}=event.data;
  try{
    if(action==='init'){
      const initAt=performance.now(),stages:Record<string,{startMs:number;endMs:number}>={};
      let fail!:(reason:Error)=>void;
      const failed=new Promise<never>((_,reject)=>{fail=reject;});
      // Tesseract rejects loadLanguage/initialize jobs but its initializer swallows
      // that chain's catch. Explicitly propagate the error instead of hanging 45s.
      engine=await Promise.race([createWorker('eng',1,{
        workerPath:new URL('/ocr/worker.min.js',scope.location.origin).href,
        corePath:new URL('/ocr/core/',scope.location.origin).href,
        langPath:new URL('/ocr/',scope.location.origin).href,
        workerBlobURL:false,cacheMethod:'none',gzip:true,
        logger:message=>{if(!engine&&['loading tesseract core','initializing tesseract','loading language traineddata','initializing api'].includes(message.status)){const now=performance.now()-initAt;stages[message.status]??={startMs:now,endMs:now};stages[message.status].endMs=now;if(message.progress===0)scope.postMessage({id,progress:message.status});}},
        errorHandler:()=>{if(!engine)fail(new Error('resource'));else scope.postMessage({fatal:true});},
      }),failed]);
      (engine as unknown as {worker:Worker}).worker.addEventListener('error',()=>scope.postMessage({fatal:true}));
      await engine.setParameters({tessedit_pageseg_mode:PSM.SINGLE_BLOCK,preserve_interword_spaces:'1'});
      scope.postMessage({id,ready:true,timing:{initMs:performance.now()-initAt,stages}});
    }else if((action==='recognize'||action==='locate')&&engine){
      const encodeAt=performance.now();let encoded=image;
      if(raw){
        const canvas=new OffscreenCanvas(width,height),ctx=canvas.getContext('2d');if(!ctx)throw Error('image');
        ctx.putImageData(new ImageData(new Uint8ClampedArray(image),width,height),0,0);
        encoded=await (await canvas.convertToBlob({type:'image/png'})).arrayBuffer();canvas.width=0;canvas.height=0;
      }
      const encodeMs=performance.now()-encodeAt,inferenceAt=performance.now();
      await engine.setParameters({tessedit_pageseg_mode:action==='locate'?PSM.AUTO:PSM.SINGLE_BLOCK});
      const {data}=await engine.recognize(new Uint8Array(encoded),{},{text:true,blocks:true});
      const rawLines=(data.blocks??[]).flatMap(block=>block.paragraphs.flatMap(paragraph=>paragraph.lines));
      const filtered=filterOcrLines(data.text,data.confidence,rawLines);
      const lines=action==='locate'?rawLines.map(line=>({text:line.text,confidence:line.confidence,x:line.bbox.x0/width*100,y:line.bbox.y0/height*100,width:(line.bbox.x1-line.bbox.x0)/width*100,height:(line.bbox.y1-line.bbox.y0)/height*100})):undefined;
      scope.postMessage({id,text:filtered.text,confidence:filtered.confidence,rawText:filtered.rawText,excludedLines:filtered.excludedLines,lines,timing:{encodeMs,inferenceMs:performance.now()-inferenceAt}});
    }
  }catch{scope.postMessage({id,code:action==='init'?'resource':'worker',error:'本地 OCR 任务失败。'});}
};
