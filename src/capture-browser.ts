import {normalizeOcrPolarity} from "./ocr-contrast";
import { cropPixels, type CaptureDependencies } from "./capture";
import { createLocalOcr } from "./ocr";
export const SELF_HANDLE = "sentence-dock-capture";
type CaptureTrack = MediaStreamTrack & {
  getCaptureHandle?: () => { handle?: string } | null;
};
export function configureCaptureIdentity() {
  const devices = navigator.mediaDevices as MediaDevices & {
    setCaptureHandleConfig?: (config: unknown) => void;
  };
  try {
    devices?.setCaptureHandleConfig?.({
      handle: SELF_HANDLE,
      exposeOrigin: false,
      permittedOrigins: [location.origin],
    });
  } catch {
    /* Unsupported; selfBrowserSurface and visual guard still apply. */
  }
}
export function browserCapture(
  video: HTMLVideoElement,
  surface: (kind: string) => void,
): CaptureDependencies {
  return {
    request() {
      if (!navigator.mediaDevices?.getDisplayMedia)
        throw new Error(
          "此浏览器不支持画面共享，请在 Mac Chrome 的 localhost 或 127.0.0.1 页面打开。",
        );
      return navigator.mediaDevices.getDisplayMedia({
        video: {
          width: { ideal: 1920 },
          height: { ideal: 1080 },
          frameRate: { ideal: 2, max: 5 },
        },
        audio: false,
        selfBrowserSurface: "exclude",
        surfaceSwitching: "exclude",
      } as DisplayMediaStreamOptions);
    },
    async attach(stream) {
      const kind =
        stream.getVideoTracks()[0]?.getSettings().displaySurface ?? "unknown";
      surface(kind);
      video.srcObject = stream;
      await video.play();
    },
    detach() {
      video.pause();
      video.srcObject = null;
      video.removeAttribute("src");
      video.load();
    },
    watchFrames(region,changed){
      if(!video.requestVideoFrameCallback)return ()=>{};
      const probe=document.createElement('canvas');probe.width=96;probe.height=32;
      const ctx=probe.getContext('2d',{willReadFrequently:true});let stopped=false,id=0,last='',at=-Infinity;
      const frame=(now:number)=>{
        if(stopped)return;
        if(ctx&&video.readyState>=2&&now-at>=200){
          at=now;
          try{const r=cropPixels(region(),video.videoWidth,video.videoHeight);ctx.drawImage(video,r.x,r.y,r.width,r.height,0,0,96,32);const signature=frameSignature(ctx.getImageData(0,0,96,32).data,96,32);if(last&&last!==signature)changed();last=signature;}catch{/* Full sampling reports the actual source error. */}
        }
        id=video.requestVideoFrameCallback(frame);
      };
      id=video.requestVideoFrameCallback(frame);
      // This thumbnail only wakes work sooner; the full-pixel 2s fallback remains,
      // so punctuation missed by the thumbnail is never permanently discarded.
      return()=>{stopped=true;video.cancelVideoFrameCallback(id);probe.width=0;probe.height=0;};
    },
    createOcr: createLocalOcr,
    isSelf(stream) {
      return stream
        .getVideoTracks()
        .some(
          (t) =>
            (t as CaptureTrack).getCaptureHandle?.()?.handle === SELF_HANDLE,
        );
    },
    frame: region=>readFrame(video,video.videoWidth,video.videoHeight,region),
    async snapshot(){
      if(!video.videoWidth||!video.videoHeight)throw new Error("共享画面尚未就绪。");
      if(typeof createImageBitmap==='function'){
        const bitmap=await createImageBitmap(video);
        return {frame:region=>readFrame(bitmap,bitmap.width,bitmap.height,region),release:()=>bitmap.close()};
      }
      const canvas=document.createElement('canvas');
      canvas.width=video.videoWidth;canvas.height=video.videoHeight;
      const ctx=canvas.getContext('2d');
      if(!ctx)throw new Error("无法读取画面区域。");
      ctx.drawImage(video,0,0);
      return {frame:region=>readFrame(canvas,canvas.width,canvas.height,region),release:()=>{canvas.width=0;canvas.height=0;}};
    },
  };
}

function readFrame(source:CanvasImageSource,width:number,height:number,region:Parameters<CaptureDependencies['frame']>[0]){
  const r = cropPixels(region, width, height);
  // Bound work and memory even on a large monitor; preserve subtitle aspect ratio.
  const scale = Math.min(2, 1600 / r.width, 600 / r.height);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(r.width * scale));
  canvas.height = Math.max(1, Math.round(r.height * scale));
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("无法读取画面区域。");
  ctx.drawImage(
    source,
    r.x,
    r.y,
    r.width,
    r.height,
    0,
    0,
    canvas.width,
    canvas.height,
  );
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const pixels=imageData.data;
  let lit = 0;
  for (let i = 0; i < pixels.length; i += 16)
    if (pixels[i] + pixels[i + 1] + pixels[i + 2] > 60) lit++;
  const black=lit / (pixels.length / 16) < 0.001;
  if(!black&&normalizeOcrPolarity(pixels))ctx.putImageData(imageData,0,0);
  return { image: canvas, black, pixels, signature:frameSignature(pixels,canvas.width,canvas.height) };
}

// Hash every RGB pixel: sparse sampling can miss a short word or punctuation change.
// This is a bounded visual change detector, not a cryptographic identity guarantee.
export function frameSignature(pixels:Uint8ClampedArray,width:number,height:number){
 let hash=2166136261,check=5381;
 for(let i=0;i<pixels.length;i+=4){const color=pixels[i]|pixels[i+1]<<8|pixels[i+2]<<16;hash=Math.imul(hash^color,16777619);check=Math.imul(check,33)^color;}
 return width+'x'+height+':'+(hash>>>0)+':'+(check>>>0);
}
