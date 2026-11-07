import type {OcrText} from './ocr-lines';
import {OcrFailure} from "./ocr-errors";
import {SubtitleLocator,isSubtitleLine,subtitleContrast,type TextLine} from "./crop-geometry";
export interface CropRegion {
  x: number;
  y: number;
  width: number;
  height: number;
}
export const DEFAULT_CROP: CropRegion = { x: 5, y: 70, width: 90, height: 25 };
const OCR_RECOVERY_HEALTH_MS = 10_000;
export interface OcrEngine {
  recognize(
    image: HTMLCanvasElement,
    locate?: boolean,
  ): Promise<OcrText & {lines?:TextLine[]}>;
  terminate(): Promise<unknown>;
  available?(): boolean;
}
type ReadFrame = (region: CropRegion) => { image: HTMLCanvasElement; black: boolean; signature?: string; pixels?: Uint8ClampedArray };
export interface CaptureDependencies {
  request(): Promise<MediaStream>;
  attach(stream: MediaStream): Promise<void>;
  detach(): void;
  createOcr(signal: AbortSignal,onStage?:(stage:string)=>void): Promise<OcrEngine>;
  frame: ReadFrame;
  snapshot?(): Promise<{ frame: ReadFrame; release(): void }>;
  isSelf(stream: MediaStream): boolean;
  watchFrames?(region:()=>CropRegion,changed:()=>void):()=>void;
}
export interface CaptureState {
  phase: "idle" | "starting" | "live" | "frozen";
  ocrStatus?: "initializing" | "ready" | "recognizing" | "paused" | "failed" | "recovering" | "stopped";
  text: string;
  source?:{kind:string;width:number;height:number};
  modelStage?:string;
  error: string;
  notice: string;
  accepted: number;
  region?:CropRegion;
  autoLocate?:boolean;
  ocrMs?:number;
  trackingNotice?:string;
  scriptWarning?:string;
  recognitionEvidence?:{raw:string;excludedLines:string[]};
  observation?:{raw:string;text:string;confidence:number;time:number;sequence:number};
}
export function cropPixels(region: CropRegion, width: number, height: number) {
  if (
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width < 1 ||
    height < 1
  )
    throw new Error("共享画面尚未就绪。");
  const clamp = (n: number, fallback: number, low: number, high: number) =>
    Math.max(low, Math.min(high, Number.isFinite(n) ? n : fallback));
  const x = Math.floor((clamp(region.x, 0, 0, 99) * width) / 100);
  const y = Math.floor((clamp(region.y, 0, 0, 99) * height) / 100);
  return {
    x,
    y,
    width: Math.max(
      1,
      Math.min(
        width - x,
        Math.round((clamp(region.width, 90, 1, 100) * width) / 100),
      ),
    ),
    height: Math.max(
      1,
      Math.min(
        height - y,
        Math.round((clamp(region.height, 25, 1, 100) * height) / 100),
      ),
    ),
  };
}
export function cleanSubtitle(raw: string, confidence: number): string | null {
  const text = raw
    .replace(/[\u0000-\u001f]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const shortInitial=/^[A-Z]{1,3}$/.test(text)&&confidence>=90;
  const letters = text.match(/[a-z]/gi) ?? [];
  const words = text.match(/[A-Za-z]+(?:['’-][A-Za-z]+)*/g) ?? [];
  if (
    !Number.isFinite(confidence) ||
    confidence < 55 ||
    text.length < 3 && !shortInitial ||
    text.length > 600 ||
    letters.length / text.length < 0.55 ||
    !words.some((w) => w.length >= 2) && !shortInitial ||
    /(.)\1{5}/i.test(text)
  )
    return null;
  // A visible self-capture marker is also useful for window/monitor shares, where Capture Handle is unavailable.
  if (/SENTENCEDOCK[_ -]CAPTURE[_ -]GUARD|SENTENCEDOCK[\s·-]+LOCAL[\s·-]+LEARNING/i.test(text)) return null;
  return text;
}
export function captureError(error: unknown): string {
  const name =
    error && typeof error === "object" && "name" in error
      ? String(error.name)
      : "";
  if (name === "NotAllowedError")
    return "未获得共享权限或你已取消。请重新点击开始共享；macOS 可在系统设置的屏幕录制权限中允许 Chrome。";
  if (name === "NotFoundError") return "未找到可共享的标签页、窗口或屏幕。";
  if (name === "NotReadableError")
    return "无法读取共享画面，请检查 macOS 屏幕录制权限或其他应用占用。";
  if (name === "InvalidStateError")
    return "请在当前活动页面直接点击开始共享，不要由后台自动发起。";
  return error instanceof Error
    ? error.message
    : "共享或识别失败，请停止后重试。";
}
export interface CaptureTiming {at:number;cropMs:number;locateMs:number;ocrMs:number;totalMs:number;reused:boolean;discarded:boolean}
export class CaptureSession {
  state: CaptureState = {
    phase: "idle",
    text: "",
    error: "",
    notice: "",
    accepted: 0,
  };
  private stream: MediaStream | null = null;
  private worker: OcrEngine | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private generation = 0;
  private revision = 0;
  private running = false;
  private abort: AbortController | null = null;
  private failures = 0;
  private region = { ...DEFAULT_CROP };
  private lastKey = "";
  private cached:{signature:string;region:string;at:number;result:OcrText}|null=null;
  private lastLocateAt=-Infinity;
  private timings:CaptureTiming[]=[];
  profile(){return this.timings.map(sample=>({...sample}));}
  private autoLocate=false;
  private locator=new SubtitleLocator();
  private locationSignature="";
  private observationSequence=0;
  private stopWatching:(()=>void)|null=null;
  private lastTickAt=-Infinity;
  private pendingFrame=false;
  private unwatch() {
    this.stopWatching?.();
    this.stopWatching = null;
  }
  private watch(){
    this.unwatch();const token=this.generation;
    this.stopWatching=this.deps.watchFrames?.(()=>this.region,()=>{
      if(token!==this.generation||this.state.phase!=='live'||this.muted||this.state.ocrStatus==='failed')return;this.pendingFrame=true;if(!this.running)this.schedule(Math.max(0,500-(Date.now()-this.lastTickAt)));
    })??null;
  }
  private recovering=false;
  private canAutoRecover = true;
  private healthySince: number | null = null;
  private async handleWorkerFailure(error: OcrFailure) {
    if (this.canAutoRecover) {
      this.canAutoRecover = false;
      await this.retryOcr();
      return;
    }
    const worker = this.worker;
    this.worker = null;
    this.clearTimer();
    this.unwatch();
    this.abort?.abort();
    this.cached = null;
    this.update({ocrStatus:'failed',error:captureError(error),notice:'自动恢复未成功，可重试识别或停止共享。'});
    await worker?.terminate();
  }
  private muted=false;
  private ended = () => {
    void this.stop().then(()=>{if(this.state.phase==='idle')this.update({notice:'共享已结束，请重新点击开始共享并授权。'});});
  };
  private mute = () => {this.muted=true;this.revision++;this.clearTimer();if(this.state.ocrStatus==='failed')return;this.update({ocrStatus:'paused',notice:'共享源暂时不可用，等待画面恢复；也可停止共享。'});};
  private unmute = () => {this.muted=false;if(this.state.phase==='live'&&this.state.ocrStatus!=='failed'&&this.worker){this.cached=null;this.update({ocrStatus:'ready',notice:'共享画面已恢复。'});if(!this.running)this.schedule(0);}};
  async checkEnvironment(){
    if(!this.stream)return;
    if(this.stream.getVideoTracks().some(t=>t.readyState==='ended')){this.ended();return;}
    if(this.state.phase==='live'&&!this.running&&!this.recovering){
      if(this.worker?.available?.()===false){
        await this.handleWorkerFailure(new OcrFailure('worker','OCR Worker 已失效，请重试识别。'));
      }
      else if(this.worker&&!this.muted)this.schedule(0);
    }
  }
  async retryOcr(){
    if(this.recovering||!this.stream||this.stream.getVideoTracks().some(t=>t.readyState==='ended'))return;
    this.recovering=true;const token=++this.generation;
    this.revision++;this.clearTimer();this.unwatch();this.abort?.abort();const old=this.worker;this.worker=null;
    this.healthySince = null;
    this.running=false;this.cached=null;this.lastLocateAt=-Infinity;this.locationSignature='';
    this.update({ocrStatus:'recovering',error:'',notice:'正在重建本地 OCR；共享画面保持连接。'});
    try{
      await old?.terminate();if(token!==this.generation)return;
      this.abort=new AbortController();const worker=await this.deps.createOcr(this.abort.signal,stage=>{if(token===this.generation)this.update({modelStage:stage});});
      if(token!==this.generation){await worker.terminate();return;}
      this.worker=worker;this.watch();this.failures=0;this.update({ocrStatus:this.state.phase==='frozen'||this.muted?'paused':'ready',error:'',notice:'OCR 已恢复。'});
    }catch(error){if(token===this.generation)this.update({ocrStatus:'failed',error:captureError(error),notice:'画面仍在共享，可重试识别或停止共享。'});}
    finally{if(token===this.generation){this.recovering=false;if(this.worker&&!this.muted)this.schedule(0);}}
  }
  constructor(
    private deps: CaptureDependencies,
    private notify: (state: CaptureState) => void,
  ) {}
  private update(patch: Partial<CaptureState>) {
    this.state = { ...this.state, ...patch };
    this.notify(this.state);
  }
  private clearTimer() {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
  }
  async start() {
    if (this.state.phase !== "idle") return;
    const token = ++this.generation;
    this.lastKey = "";
    this.cached=null;this.timings=[];this.lastLocateAt=-Infinity;this.locator=new SubtitleLocator();this.locationSignature="";
    this.failures = 0;this.canAutoRecover=true;this.healthySince=null;this.recovering=false;this.muted=false;
    this.update({
      phase: "starting",ocrStatus:"initializing",source:undefined,modelStage:undefined,
      text: "",scriptWarning:"",recognitionEvidence:undefined,
      error: "",
      notice: "请选择有权共享的英文字幕画面。",
      accepted: 0,observation:undefined,ocrMs:undefined,
    });
    try {
      // Must be called synchronously from the user's click, before any await.
      const stream = await this.deps.request();
      if (token !== this.generation) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      this.stream = stream;
      if (this.deps.isSelf(stream))
        throw new Error(
          "不能捕获 SentenceDock 自身网页，请选择另一个视频标签页。",
        );
      stream
        .getVideoTracks()
        .forEach((t) => {t.addEventListener("ended", this.ended);t.addEventListener("mute",this.mute);t.addEventListener("unmute",this.unmute);});
      await this.deps.attach(stream);
      if (token !== this.generation) return;
      const settings=stream.getVideoTracks()[0]?.getSettings?.();
      this.update({source:{kind:settings?.displaySurface??'unknown',width:settings?.width??0,height:settings?.height??0}});
      this.muted=stream.getVideoTracks().some(t=>t.muted);
      this.update({ notice: "正在初始化本地英文 OCR，首次可能需要数秒…" });
      this.abort = new AbortController();
      const worker = await this.deps.createOcr(this.abort.signal,stage=>{if(token===this.generation)this.update({modelStage:stage});});
      if (token !== this.generation) {
        await worker.terminate();
        return;
      }
      this.worker = worker;this.watch();
      this.update({
        phase: "live",ocrStatus:this.muted?"paused":"ready",
        notice: "约每 2 秒读取字幕；识别耗时较长时自动等待。",
      });
      this.schedule(0);
    } catch (error) {
      if (token !== this.generation) return;
      if(this.stream&&error instanceof OcrFailure&&error.code!=='stopped')this.update({phase:'live',ocrStatus:'failed',error:captureError(error),notice:'画面仍在共享，可重试识别或停止共享。'});
      else await this.stopWithError(captureError(error));
    }
  }
  setAutoLocate(enabled:boolean){this.revision++;this.cached=null;this.lastLocateAt=-Infinity;this.autoLocate=enabled;this.locator=new SubtitleLocator();this.locationSignature="";this.update({autoLocate:enabled,trackingNotice:enabled?"正在寻找字幕…":"手动区域已固定。"});if(!this.running)this.schedule(0);}
  setRegion(region: CropRegion) {
    this.autoLocate=false;this.cached=null;
    this.update({region:{...region},autoLocate:false,trackingNotice:"手动区域已固定。"});
    this.region = { ...region };
    this.revision++;
    this.cached=null;
    this.lastKey = "";
    if(!this.running)this.schedule(0);
  }
  freeze() {
    if (this.state.phase !== "live") return;
    this.revision++;
    this.clearTimer();
    this.update({
      phase: "frozen",ocrStatus:"paused",
      notice: "已冻结识别；共享仍在进行，可前往阅读空间校正和点词。",
    });
  }
  correct(text: string) {
    if (this.state.phase === "frozen")
      this.update({ text: text.slice(0, 600) });
  }
  resume() {
    if (this.state.phase !== "frozen") return;
    this.revision++;
    this.cached=null;
    this.lastKey = "";
    this.update({ phase: "live",ocrStatus:this.worker?(this.muted?"paused":"ready"):"failed", notice: "已恢复识别。" });
    if (!this.running) this.schedule(0);
  }
  private schedule(delay: number) {
    this.clearTimer();
    if (this.state.phase === "live"&&!this.muted&&this.state.ocrStatus!=="failed"&&!this.recovering)
      this.timer = setTimeout(() => {
        this.timer = null;
        void this.tick();
      }, delay);
  }
  private async tick() {
    if (this.running || this.state.phase !== "live" || !this.worker) return;
    const token = this.generation,
      revision = this.revision;
    this.running = true;this.update({ocrStatus:"recognizing"});
    const started = Date.now(),clock=performance.now();this.lastTickAt=started;this.pendingFrame=false;
    const timing:CaptureTiming={at:started,cropMs:0,locateMs:0,ocrMs:0,totalMs:0,reused:false,discarded:false};
    let confirmSoon=false;
    const current=()=>token===this.generation&&revision===this.revision&&this.state.phase==="live";
    let image: HTMLCanvasElement | undefined;
    let snapshot: Awaited<ReturnType<NonNullable<CaptureDependencies["snapshot"]>>> | undefined;
    const releaseSnapshot=()=>{snapshot?.release();snapshot=undefined;};
    try {
      if (this.worker.available?.() === false)
        throw new OcrFailure('worker', 'OCR Worker 已失效，请重试识别。');
      if (this.stream && this.deps.isSelf(this.stream))
        throw new Error("检测到自身网页，请停止并重新选择共享源。");
      const frameAt=Date.now();
      if(this.autoLocate&&this.deps.snapshot){
        // The video can advance while the Worker is finding the subtitle box.
        const snapshotStart=performance.now();
        snapshot=await this.deps.snapshot();
        timing.cropMs+=performance.now()-snapshotStart;
        if(!current())return;
      }
      const frameFrom=snapshot?.frame??this.deps.frame;
      if(this.autoLocate){
        // Probe outside the old ROI too: an unchanged first line can gain a second line.
        // The shared surface includes browser/page chrome and letterboxing, not
        // just a full-bleed video. Compare a second bounded band unless a
        // candidate matches the existing lock.
        const bands=[{x:0,y:40,width:100,height:55},{x:0,y:10,width:100,height:45}];
        let candidates:TextLine[]=[];
        for(const [index,search] of bands.entries()){
          const cropStart=performance.now(),scan=frameFrom(search);timing.cropMs+=performance.now()-cropStart;
          try{
            const unchanged=!!scan.signature&&scan.signature===this.locationSignature;
            if(index===0&&this.locator.status().locked&&unchanged&&started-this.lastLocateAt<6000)break;
            if(scan.black)continue;
            const locateStart=performance.now(),located=await this.worker.recognize(scan.image,true);timing.locateMs+=performance.now()-locateStart;
            if(!current())return;
            if(index===0){this.locationSignature=scan.signature??'';this.lastLocateAt=started;}
            candidates.push(...(located.lines??[]).map(line=>({...line,visualScore:scan.pixels?subtitleContrast(scan.pixels,scan.image.width,scan.image.height,line):undefined,x:search.x+line.x*search.width/100,y:search.y+line.y*search.height/100,width:line.width*search.width/100,height:line.height*search.height/100})));
            if(this.locator.status().locked&&candidates.some(line=>isSubtitleLine(line)&&line.y+line.height/2>=this.region.y&&line.y+line.height/2<=this.region.y+this.region.height))break;
          }finally{scan.image.width=0;scan.image.height=0;}
        }
        if(candidates.some(isSubtitleLine)){const region=this.locator.update(candidates)??this.locator.provisional();
          if(region){this.region=region;this.update({region,trackingNotice:this.locator.status().locked?'字幕区域已锁定；手动拖动可停止跟踪。':'发现字幕候选，正在确认；可手动调整。'});}
        }else if(started-this.lastLocateAt<500){this.locator.update([]);this.update({trackingNotice:'未找到可靠字幕；请核对预览或手动框选。'});}
      }
      const cropStart=performance.now(),sampledAt=snapshot?frameAt:Date.now();
      const frame = frameFrom(this.region);timing.cropMs+=performance.now()-cropStart;
      image = frame.image;
      releaseSnapshot();
      if (frame.black) {
        this.cached=null;this.locationSignature='';
        if(this.autoLocate){this.locator.update([]);this.update({trackingNotice:"当前画面不可见，未确认锁定；保留原区域。"});}
        this.update({
          notice:
            "识别区域为黑屏或无可见内容。请检查区域、最小化窗口或受保护视频；本应用不绕过 DRM。",
        });
        return;
      }
      const regionKey=JSON.stringify(this.region),cached=this.cached;
      let result:OcrText;
      if(frame.signature&&cached&&frame.signature===cached.signature&&regionKey===cached.region&&sampledAt-cached.at<4000){result=cached.result;timing.reused=true;}
      else{const ocrStart=performance.now();result=await this.worker.recognize(image);timing.ocrMs=performance.now()-ocrStart;
       if(current())this.cached=frame.signature?{signature:frame.signature,region:regionKey,at:sampledAt,result}:null;
      }
      if (
        token !== this.generation ||
        revision !== this.revision ||
        this.state.phase !== "live"
      )
        return;
      // Cached or stale results cannot show that a replacement Worker is healthy.
      if (!timing.reused && !this.canAutoRecover) {
        const now = performance.now();
        this.healthySince ??= now;
        if (now - this.healthySince >= OCR_RECOVERY_HEALTH_MS) this.canAutoRecover = true;
      }
      this.update({ocrMs:timing.locateMs+timing.ocrMs,recognitionEvidence:result.excludedLines?.length?{raw:(result.rawText??result.text).slice(0,600),excludedLines:result.excludedLines.map(line=>line.slice(0,600)).slice(0,12)}:undefined,scriptWarning:result.excludedLines?.length?"部分低置信文字已暂缓收录，请核对识别区域。":""});
      this.failures = 0;
      if (/SENTENCEDOCK[_ -]CAPTURE[_ -]GUARD|SENTENCEDOCK[\s·-]+LOCAL[\s·-]+LEARNING/i.test(result.rawText??result.text)) {
        await this.stopWithError("检测到自身网页递归画面，请改选视频标签页，或将 SentenceDock 移出共享区域。");
        return;
      }
      const text = cleanSubtitle(result.text, result.confidence);
      if (!text) {
        if(this.autoLocate){this.locator.update([]);this.lastLocateAt=-Infinity;this.update({trackingNotice:"字幕暂时不可读，正在重新寻找区域。"});}
        this.update({
          notice: "未识别到可靠英文字幕，请调整区域或冻结后手动填写。",
        });
        return;
      }
      this.update({observation:{raw:(result.rawText??result.text).slice(0,600),text,confidence:result.confidence,time:sampledAt,sequence:++this.observationSequence}});
      const key = text.toLowerCase().replace(/[^a-z0-9]/g, "");
      if (key !== this.lastKey) {
        confirmSoon=!!frame.signature&&timing.ocrMs<400;
        this.lastKey = key;
        this.update({
          text,
          accepted: this.state.accepted + 1,
          notice: "识别到字幕；冻结后可点击单词。",
        });
      } else this.update({ notice: "字幕未变化；冻结后可点击单词。" });
    } catch (error) {
      releaseSnapshot();
      if (token !== this.generation || revision !== this.revision) return;
      if(error instanceof OcrFailure&&error.code!=='image'&&error.code!=='stopped'){
        await this.handleWorkerFailure(error);
      }else if (++this.failures >= 3 || /自身/.test(captureError(error))) {
        await this.stopWithError("连续识别失败或检测到自身画面，已释放共享资源。请调整来源后重试。");
      } else
        this.update({ notice: "本次识别失败，将稍后重试。请检查字幕区域。" });
    } finally {
      // Canvas pixels are ephemeral and never serialized or persisted.
      if (image) {
        image.width = 0;
        image.height = 0;
      }
      releaseSnapshot();
      timing.totalMs=performance.now()-clock;timing.discarded=!current();
      if(token===this.generation){this.timings.push(timing);this.timings=this.timings.slice(-120);}
      if (token === this.generation) {this.running = false;if(this.state.ocrStatus==="recognizing")this.update({ocrStatus:this.muted?"paused":"ready"});}
      if (token === this.generation && this.state.phase === "live")
        this.schedule(Math.max(0, (this.pendingFrame||confirmSoon?500:this.autoLocate&&this.locator.status().candidate&&!this.locator.status().locked?1200:2000) - (Date.now() - started)));
    }
  }
  private async stopWithError(error:string){
    const stopped=this.generation+1;await this.stop();
    if(this.generation===stopped&&this.state.phase==='idle')this.update({error});
  }
  async stop() {
    ++this.generation;
    ++this.revision;
    this.clearTimer();
    this.unwatch();
    this.abort?.abort();
    this.abort = null;
    this.running = false;this.recovering=false;this.cached=null;
    this.stream
      ?.getVideoTracks()
      .forEach((t) => {t.removeEventListener("ended", this.ended);t.removeEventListener("mute",this.mute);t.removeEventListener("unmute",this.unmute);});
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    this.deps.detach();
    const worker = this.worker;
    this.worker = null;
    this.update({
      phase: "idle",ocrStatus:"stopped",
      notice: "已停止共享，画面资源已释放；当前字幕仅留在本次页面内存中。",
    });
    if (worker) {
      try {
        await worker.terminate();
      } catch {
        /* Already terminated by the browser. */
      }
    }
  }
}
