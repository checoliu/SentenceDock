import { createWorker, PSM } from "tesseract.js";
// Owned host worker: terminating it also disposes its nested Tesseract worker,
// including while createWorker is still loading WASM/language data.
const scope = self as unknown as {
  postMessage(message: unknown): void;
  onmessage: ((event: MessageEvent) => void) | null;
  location: Location;
};
let engine: Awaited<ReturnType<typeof createWorker>> | null = null;
scope.onmessage = async (event) => {
  const { id, action, image } = event.data;
  try {
    if (action === "init") {
      engine = await createWorker("eng", 1, {
        workerPath: new URL("/ocr/worker.min.js", scope.location.origin).href,
        corePath: new URL("/ocr/core/", scope.location.origin).href,
        langPath: new URL("/ocr/", scope.location.origin).href,
        workerBlobURL: false,
        cacheMethod: "none",
        gzip: true,
        errorHandler: () => {},
      });
      await engine.setParameters({
        tessedit_pageseg_mode: PSM.SINGLE_BLOCK,
        preserve_interword_spaces: "1",
      });
      scope.postMessage({ id, ready: true });
    } else if ((action === "recognize"||action==="locate") && engine) {
      await engine.setParameters({tessedit_pageseg_mode:action==="locate"?PSM.AUTO:PSM.SINGLE_BLOCK});
      const { data } = await engine.recognize(new Uint8Array(image),{}, {text:true,blocks:action==="locate"});
      const bitmap=action==="locate"?await createImageBitmap(new Blob([image],{type:'image/png'})):null;
      const lines=bitmap?(data.blocks??[]).flatMap(block=>block.paragraphs.flatMap(paragraph=>paragraph.lines.map(line=>({text:line.text,confidence:line.confidence,x:line.bbox.x0/bitmap.width*100,y:line.bbox.y0/bitmap.height*100,width:(line.bbox.x1-line.bbox.x0)/bitmap.width*100,height:(line.bbox.y1-line.bbox.y0)/bitmap.height*100})))):undefined;
      bitmap?.close();scope.postMessage({ id, text: data.text, confidence: data.confidence,lines });
    }
  } catch {
    scope.postMessage({
      id,
      error: "本地 OCR 识别失败，请检查本机资源或停止后重试。",
    });
  }
};
