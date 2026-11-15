import {downloadSpeechAssets} from './runtime-assets';
import { useEffect,useState,useSyncExternalStore } from "react";
import {PreparationBudget} from "./preparation-budget";
import {speechPlaybackOffset} from "./onset";
import { SpeechAudioCache } from "./audio-cache";
import { PersistentAudioCache, speechAudioKey } from "./persistent-audio";
import { speakLocalWord } from "../speech";
import { MODEL_REVISION, downloadModel, modelCached } from "./model";
import {
  DEFAULT_SPEECH,
  LatestSpeechQueue,
  parseSpeechPreferences,
  SPEECH_KEY,
  splitSpeechText,
  VOICES,
  voiceForAccent,
  type SpeechPreferences,
  type VoiceId,
} from "./preferences";

type Phase = "idle" | "downloading" | "generating" | "playing";
export type WorkerTimings = { threads?:number; preprocessMs:number; tokenizeMs:number; inferenceMs:number; styleMs:number; pcmMs:number; inferenceStartedAt?:number; inferenceFinishedAt?:number };
type Metrics = {
  workerTimings?:WorkerTimings;
  pipeline?:{clickAt:number;lookupMs:number;queueMs:number;workerRoundTripMs:number;nativeBufferMs:number;diskWriteMs:number;handoffAt:number};
  loadMs: number;
  generateMs: number;
  duration: number;
  cold: boolean;
  cacheHit?: boolean;
  cacheTier?: "memory" | "disk" | "none";
  clickToAudioMs?: number;
  resumeMs?: number;
  bufferMs?: number;
  estimatedSignalMs?: number;
  firstSignalMs?: number;
  outputLatencyMs?: number;
  skippedLeadMs?: number;
  firstChunkMs?: number;
};
export type SpeechDiagnostic = {
  engine: "kokoro" | "system" | "unavailable";
  voice: string;
  language: string;
  phonemizer: string;
  speed: number;
  cacheHit: boolean;
  fallback: boolean;
  reason: string;
  loadMs: number;
  generateMs: number;
  segments: number;
  cacheTier?: "memory" | "disk" | "none";
  clickToAudioMs?: number;
};
type State = {
  preferences: SpeechPreferences;
  phase: Phase;
  message: string;
  cached: boolean;
  progress: number;
  metrics: Metrics | null;
  activeText: string;
  activeVoice?: VoiceId;
  activePhonemes?: string;
  diagnostic: SpeechDiagnostic | null;
  readyRevision?:number;
  modelPreparing?:boolean;
  modelError?:string;
  assetStatus?:"downloading"|"ready"|"error"|"offline";
};
function readPreferences() {
  try {
    return parseSpeechPreferences(localStorage.getItem(SPEECH_KEY));
  } catch {
    return { ...DEFAULT_SPEECH };
  }
}
let state: State = {
  preferences: readPreferences(),
  phase: "idle",
  message: "",
  cached: false,
  progress: 0,
  metrics: null,
  activeText: "",
  diagnostic: null,
};
const listeners = new Set<() => void>();
const subscribe = (f: () => void) => {
  listeners.add(f);
  return () => {
    listeners.delete(f);
  };
};
function patch(update: Partial<State>) {
  state = { ...state, ...update };
  listeners.forEach((f) => f());
}
export function useSpeech() {
  return useSyncExternalStore(subscribe, () => state);
}
let consentRevision=0;
export function setSpeechPreferences(update: Partial<SpeechPreferences>) {
  if(update.engine!==undefined||update.consent!==undefined)consentRevision++;
  if(update.consent===false||update.engine==="system")cancelModelDownload();
  stopSpeech();
  // Explicitly relinquishing optional preparation also releases its resident
  // ONNX runtime. Keep downloaded files and all playable audio caches intact.
  if(update.preload===false||update.consent===false||update.engine==='system')releaseWorker();
  const raw = { ...state.preferences, ...update };
  if (update.voice) {
    const picked = VOICES.find((v) => v.id === update.voice);
    if (picked) {
      raw.accent = picked.accent;
      raw[picked.accent === "us" ? "usVoice" : "gbVoice"] = picked.id;
    }
  } else if (update.accent) raw.voice = voiceForAccent(raw, update.accent);
  if (update.accent && !update.systemVoice) raw.systemVoice = "";
  const preferences = parseSpeechPreferences(JSON.stringify(raw));
  patch({ preferences, message: "" });
  if (update.cacheMB !== undefined) {
    cacheEpoch++;
    void persistentCache.setLimit(preferences.cacheMB * 1024 * 1024).catch(() => {});
  }
  try {
    localStorage.setItem(SPEECH_KEY, JSON.stringify(preferences));
  } catch {
    patch({ message: "声音偏好无法保存，当前页面仍可使用。" });
  }
}
export async function refreshModelCache() {
  try { const cached=await modelCached();patch({cached});return cached; }
  catch {patch({cached:false});return false;}
}
let download: AbortController | undefined;
let backgroundDownload=false;let backgroundPaused=false;
let downloadTask:Promise<boolean|undefined>|undefined;
export function enableKokoro(options:{background?:boolean}={}) {
 if(downloadTask)return downloadTask;
 const task=performKokoroDownload(options);
 if(download){downloadTask=task;const done=()=>{if(downloadTask===task)downloadTask=undefined;};void task.then(done,done);}
 return task;
}
async function performKokoroDownload(options:{background?:boolean}={}) {
  if (download) return;
  if(options.background&&backgroundPaused)return;
  if(!options.background)backgroundPaused=false;
  // Background permission never selects an engine or grants speech consent.
  const background=Boolean(options.background);
  if(background&&(!state.preferences.consent||state.preferences.engine!=="kokoro"))return;
  if(!background)stopSpeech();
  const consentAtStart=consentRevision;
  const controller=new AbortController();download=controller;backgroundDownload=background;
  patch({assetStatus:"downloading",modelPreparing:true,modelError:"",progress:0,...(!background?{phase:"downloading" as const,message:""}:{})});
  try {
    await downloadModel(true,p=>patch({progress:Math.min(p,99)}),controller.signal);
    if(controller.signal.aborted)throw new DOMException("Cancelled","AbortError");
    // Completing an older model job must not stop a newer word's playback.
    if(!background&&consentRevision===consentAtStart){
      const preferences=parseSpeechPreferences(JSON.stringify({...state.preferences,consent:true,engine:"kokoro"}));
      patch({preferences});
      try{localStorage.setItem(SPEECH_KEY,JSON.stringify(preferences));}catch{patch({modelError:"声音偏好暂未保存。"});}
    }
    patch({cached:true});
    await downloadSpeechAssets(controller.signal);
    patch({assetStatus:"ready",progress:100});return true;
  } catch(e) {
    const message=controller.signal.aborted?"已暂停下载，完整缓存文件会保留。":e instanceof Error?e.message:"模型下载失败，请重试。";
    if(controller.signal.aborted)await refreshModelCache();
    patch({assetStatus:typeof navigator!=="undefined"&&navigator.onLine===false?"offline":"error",modelError:message,...(!background?{message}: {})});
    return controller.signal.aborted?undefined:false;
  } finally {
    download=undefined;backgroundDownload=false;
    patch({modelPreparing:false,...(state.phase==="downloading"?{phase:"idle" as const}:{})});
  }
}
export function cancelModelDownload() {
  backgroundPaused=true;
  download?.abort();
}
let context: AudioContext | undefined;
let source: AudioBufferSourceNode | undefined;
let gain: GainNode | undefined;
let generation = 0;
const queue = new LatestSpeechQueue();
let worker: Worker | undefined;
let requestId = 0;
type AudioResult = Metrics & {
  audio: Float32Array<ArrayBuffer>;
  sampleRate: number;
  segments?: number;
};
const audioCache = new SpeechAudioCache<AudioResult>();
const persistentCache = new PersistentAudioCache({maxBytes:state.preferences.cacheMB * 1024 * 1024});
const bufferCache=new SpeechAudioCache<{audio:Float32Array<ArrayBuffer>;buffer:AudioBuffer}>(16,8*1024*1024);
let modelReady=false,warming:Promise<unknown>|undefined;
const backgroundBudget=new PreparationBudget();
const inFlight = new Map<string, Promise<AudioResult>>();
const writes=new Set<Promise<void>>();
let cacheEpoch = 0;
const memoryKey = (text:string, voice:VoiceId, speed:number, phonemes?:string) =>
  JSON.stringify([MODEL_REVISION, "q8-wasm", text, voice, voice.startsWith("a") ? "us" : "gb", speed,
    ...(phonemes === undefined ? [] : ["kokoro-phonemes-v1", phonemes])]);
async function diskKey(text:string,voice:VoiceId,speed:number,phonemes?:string){
  if(!state.preferences.cacheMB || typeof indexedDB === "undefined" || !crypto.subtle) return "";
  return speechAudioKey({text,voice,speed,accent:voice.startsWith("a")?"us":"gb",phonemes}).catch(()=>"");
}
async function cachedAudio(key:string,hash:string):Promise<AudioResult|undefined>{
  const epoch=cacheEpoch;
  const memory=audioCache.get(key);
  if(memory){const at=performance.now();if(prepareBuffer(key,memory))patch({readyRevision:(state.readyRevision??0)+1});return {...memory,pipeline:{...memory.pipeline!,workerRoundTripMs:0,diskWriteMs:0,nativeBufferMs:performance.now()-at},loadMs:0,generateMs:0,firstChunkMs:undefined,workerTimings:undefined,cold:false,cacheHit:true,cacheTier:"memory"};}
  if(hash){
    const disk=await persistentCache.get(hash).catch(()=>undefined);
    if(disk&&epoch===cacheEpoch){const value:AudioResult={...disk,loadMs:0,generateMs:0,cold:false,duration:disk.audio.length/disk.sampleRate,cacheHit:true,cacheTier:"disk",pipeline:{clickAt:0,lookupMs:0,queueMs:0,handoffAt:0,workerRoundTripMs:0,nativeBufferMs:0,diskWriteMs:0}};audioCache.set(key,value);const at=performance.now();prepareBuffer(key,value);value.pipeline!.nativeBufferMs=performance.now()-at;patch({readyRevision:(state.readyRevision??0)+1});return value;}
  }
}
function synthesize(text:string,voice:VoiceId,speed:number,key:string,hash:string,phonemes?:string):Promise<AudioResult>{
  const existing=inFlight.get(key);if(existing)return existing;
  const epoch=cacheEpoch;
  const job=generate(text,voice,speed,undefined,phonemes).then(value=>{
    const bufferAt=performance.now();
    if(epoch===cacheEpoch){
      audioCache.set(key,value);prepareBuffer(key,value);patch({readyRevision:(state.readyRevision??0)+1});
      value.pipeline={...value.pipeline!,nativeBufferMs:performance.now()-bufferAt,diskWriteMs:0};
      // Optional persistence never holds the playable result or inference queue.
      // At most two writes retain PCM; IDB transactions preserve clear/disable ordering.
      if(hash&&state.preferences.cacheMB&&writes.size<2){
        const write=persistentCache.put(hash,value).catch(()=>{}).finally(()=>writes.delete(write));writes.add(write);
      }
    }
    return value;
  }).finally(()=>inFlight.delete(key));
  inFlight.set(key,job);return job;
}
export async function speechCacheStats(){await Promise.all([...writes]);return {memory:audioCache.stats(),nativeBuffers:bufferCache.stats(),disk:await persistentCache.stats().catch(()=>null),preparation:{...speechPreparationStats(),backgroundMs:backgroundBudget.spent()}};}
export async function clearSpeechAudioCache(){
  stopSpeech();cacheEpoch++;audioCache.clear();bufferCache.clear();patch({readyRevision:(state.readyRevision??0)+1});await Promise.all([...writes]);await persistentCache.clear();
}
function prepareBuffer(key:string,value:AudioResult){
 if(bufferCache.peek(key)||typeof AudioBuffer==='undefined')return false;
 try{const buffer=new AudioBuffer({length:value.audio.length,sampleRate:value.sampleRate,numberOfChannels:1});buffer.copyToChannel(value.audio,0);bufferCache.set(key,{audio:value.audio,buffer});return !!bufferCache.peek(key);}catch{/* Keep PCM for retry, but never claim native readiness. */return false;}
}
export function speechReadiness(text:string,override?:VoiceId,phonemes?:string){
  const p=state.preferences;
  const key=memoryKey(text,override??voiceForAccent(p,p.accent),p.speed==='slow'?.8:1,phonemes);
  return p.consent&&p.engine==='kokoro'&&!!audioCache.peek(key)&&!!bufferCache.peek(key);
}
export function useAudioReady(text:string,voice?:VoiceId,phonemes?:string){
  const current=useSpeech();
  const [,tick]=useState(0);
  useEffect(()=>{if(!current.preferences.consent)return;const id=setInterval(()=>tick(v=>v+1),2000);return()=>clearInterval(id);},[current.preferences.consent]);
  return speechReadiness(text,voice,phonemes);
}
export async function warmSpeechModel(){
 const p=state.preferences;if(!p.consent||!p.preload||p.engine!=='kokoro'||state.phase!=='idle'||modelReady||captureLoad.active||document.visibilityState==='hidden')return;
 if(warming)return warming;
 const token=generation;
 warming=(async()=>{if(!(await modelCached())||token!==generation||state.phase!=="idle"||captureLoad.active)return;await queue.run(async()=>{if(token!==generation||state.phase!=="idle"||modelReady||captureLoad.active)return;await generate('',voiceForAccent(p,p.accent),1,'warm');});})().catch(()=>{}).finally(()=>{warming=undefined;});return warming;
}
const captureLoad={active:false,ms:0};
export function setSpeechCaptureLoad(active:boolean,ms=0){captureLoad.active=active;captureLoad.ms=ms;}
export interface PreparationOptions {sentence?:string;bothAccents?:boolean;signal?:AbortSignal;sentenceAccents?:boolean;adjacentSentences?:string[];priority?:number;sentenceFirst?:boolean}
let preparationRevision=0;
let activePreparation:{priority:number;obsolete:()=>boolean}|undefined;
const preparation={requested:0,hits:0,generated:0,discarded:0};
export function speechPreparationStats(){return {...preparation};}
export async function prepareSpeech(texts:string[],options:PreparationOptions={}){
  const isHidden=()=>document.visibilityState==="hidden";
  const priority=options.priority??0;
  if(activePreparation&&!activePreparation.obsolete()&&activePreparation.priority>priority)return;
  const prefs=state.preferences,token=generation;
  let revision=preparationRevision;
  const obsolete=()=>options.signal?.aborted||token!==generation||revision!==preparationRevision||isHidden()||state.phase!=="idle";
  if(!prefs.preload||!prefs.consent||prefs.engine!=="kokoro"||obsolete())return;
  const nav=navigator as Navigator & {deviceMemory?:number;connection?:{saveData?:boolean}};
  if(nav.connection?.saveData||(nav.deviceMemory!==undefined&&nav.deviceMemory<4)||(nav.hardwareConcurrency&&nav.hardwareConcurrency<4))return;
  if(captureLoad.active&&captureLoad.ms>1000)return;
  revision=++preparationRevision;
  const started=performance.now();
  const plan={priority,obsolete:()=>obsolete()||performance.now()-started>30000};activePreparation=plan;
  try{if((!modelReady&&!(await modelCached()))||obsolete())return; // Cache-only; no download or autoplay.
  const words=[...new Set(texts.filter(t=>t.trim()&&t.length<=80))].slice(0,2);
  const jobs:{text:string;voice:VoiceId}[]=[];
  if(words[0]){
    jobs.push({text:words[0],voice:voiceForAccent(prefs,prefs.accent)});
    if(options.bothAccents)jobs.push({text:words[0],voice:voiceForAccent(prefs,prefs.accent==='us'?'gb':'us')});
  }
  if(options.sentence?.trim()&&options.sentence.length<=360)jobs.push({text:options.sentence,voice:voiceForAccent(prefs,prefs.accent)});
  if(options.sentenceAccents&&options.sentence?.trim()&&options.sentence.length<=360)jobs.push({text:options.sentence,voice:voiceForAccent(prefs,prefs.accent==='us'?'gb':'us')});
  for(const text of (options.adjacentSentences??[]).slice(0,1))if(text.trim()&&text.length<=360)jobs.push({text,voice:voiceForAccent(prefs,prefs.accent)});
  if(words[1]){jobs.push({text:words[1],voice:voiceForAccent(prefs,prefs.accent)});if(options.sentenceAccents)jobs.push({text:words[1],voice:voiceForAccent(prefs,prefs.accent==='us'?'gb':'us')});}
  if(options.sentenceFirst&&options.sentence){
    const sentenceJobs=jobs.filter(job=>job.text===options.sentence),others=jobs.filter(job=>job.text!==options.sentence);jobs.splice(0,jobs.length,...sentenceJobs,...others);
  }
  for(const {text,voice} of jobs.slice(0,6)){
    if(obsolete()||performance.now()-started>30000){preparation.discarded++;return;}
    const speed=prefs.speed==="slow"?.8:1,key=memoryKey(text,voice,speed),hash=await diskKey(text,voice,speed);
    preparation.requested++;
    if(await cachedAudio(key,hash)){preparation.hits++;continue;}
    if(obsolete())return;
    await queue.run(async()=>{
      if(obsolete())return;
      if(await cachedAudio(key,hash)){preparation.hits++;return;}
      if(obsolete()||!backgroundBudget.canRun(performance.now(),captureLoad.active?6000:12000)){preparation.discarded++;return;}
      const started=performance.now();await synthesize(text,voice,speed,key,hash);backgroundBudget.record(performance.now()-started);preparation.generated++;
      }).catch(()=>{});
    // Cooling down must not occupy the foreground queue.
    if(!obsolete())await new Promise(resolve=>setTimeout(resolve,captureLoad.active?400:100));
  }}finally{if(activePreparation===plan)activePreparation=undefined;}
}

let pending:
  | {
      id: number;
      resolve: (r: AudioResult) => void;
      reject: (e: Error) => void;
      timer: ReturnType<typeof setTimeout>;
    }
  | undefined;
function releaseWorker() {
  worker?.terminate();
  worker = undefined;
  modelReady=false;
  if (pending) {
    clearTimeout(pending.timer);
    pending.reject(new Error("AI 语音任务中止，请重试或使用系统语音。"));
    pending = undefined;
  }
}
function generate(
  text: string,
  voice: VoiceId,
  speed: number,
  action?:"warm",
  phonemes?:string,
): Promise<AudioResult> {
  if (!worker) {
    worker = new Worker(new URL("./kokoro.worker.ts", import.meta.url), {
      type: "module",
    });
    worker.onmessage = (e) => {
      if (!pending || e.data.id !== pending.id) return;
      const current = pending;
      pending = undefined;
      clearTimeout(current.timer);
      if (e.data.error) current.reject(new Error(e.data.error));
      else {modelReady=true;current.resolve(e.data);}
    };
    const owner=worker;
    worker.onerror = () => {if(worker===owner)releaseWorker();};
  }
  return new Promise((resolve, reject) => {
    const id = ++requestId,started=performance.now();
    pending = { id, resolve:value=>resolve({...value,pipeline:{...value.pipeline!,workerRoundTripMs:performance.now()-started}}), reject, timer: setTimeout(releaseWorker, 90000) };
    worker!.postMessage({ id, text, voice, speed, ...(action ? {action} : {}), ...(phonemes === undefined ? {} : {phonemes}) });
  });
}
// Read-only request identity for UI lifecycle cleanup; model/cache policy unchanged.
export function speechRevision(){return generation;}
export function stopSpeech() {
  generation++;
  queue.cancel();
  if (source) {
    source.onended = null;
    try {
      source.stop();
    } catch {
      /* Already ended. */
    }
    source.disconnect();
    source = undefined;
  }
  gain?.disconnect();
  gain = undefined;
  if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
  patch({ phase: download && !backgroundDownload ? "downloading" : "idle", activeText: "", activePhonemes: undefined });
}
function systemPlay(
  text: string,
  token: number,
  notice = "",
  override?: VoiceId,
) {
  const accent = override
    ? VOICES.find((v) => v.id === override)!.accent
    : undefined;
  if (
    accent &&
    (typeof speechSynthesis === "undefined" ||
      !speechSynthesis
        .getVoices()
        .some(
          (v) =>
            v.localService &&
            v.lang.toLowerCase().replace("_", "-").startsWith(`en-${accent}`),
        ))
  )
    throw new Error("未检测到对应口音的本地声音，请启用 Kokoro。");
  const finish = () => {
    if (generation === token) patch({ phase: "idle", activeText: text });
  };
  let systemFailed = false;
  const utterance = speakLocalWord(
    text,
    finish,
    (m) => {
      systemFailed = true;
      if (generation === token)
        patch({
          phase: "idle",
          message: m,
          activeText: text,
          diagnostic: {
            engine: "unavailable",
            voice: state.diagnostic?.voice ?? "—",
            language: state.diagnostic?.language ?? "—",
            phonemizer: "浏览器系统",
            speed: state.preferences.speed === "slow" ? 0.8 : 1,
            cacheHit: false,
            fallback: Boolean(notice),
            reason: m,
            loadMs: 0,
            generateMs: 0,
            segments: 0,
          },
        });
    },
    override
      ? { ...state.preferences, accent, systemVoice: "" }
      : state.preferences,
  );
  if (systemFailed) return;
  const chosenNotice =
    notice ||
    "当前使用系统本地语音（由设置选择）；如需 AI 朗读，请选择 Kokoro。";
  patch({
    phase: "playing",
    message: chosenNotice,
    activeText: text,
    diagnostic: {
      engine: "system",
      voice:
        utterance.voice?.voiceURI || utterance.voice?.name || "本地英语声音",
      language: utterance.lang,
      phonemizer: "浏览器系统",
      speed: utterance.rate,
      cacheHit: false,
      fallback: Boolean(notice),
      reason: notice || "用户选择系统语音",
      loadMs: 0,
      generateMs: 0,
      segments: 1,
    },
  });
}
// Explicit interaction only: wake an authorized output without starting any source.
export async function wakeSpeechOutput(){
 if(!state.preferences.consent||state.preferences.engine!=="kokoro"||typeof AudioContext==='undefined'||context?.state==='running')return;
 context??=new AudioContext({latencyHint:"interactive"});await context.resume();
}
export async function playSpeech(text: string, override?: VoiceId, options:{prepareOnly?:boolean; phonemes?:string}={}) {
  const {phonemes}=options;
  const clickStarted=performance.now();
  stopSpeech();
  const token = generation;
  patch({
    message: "",
    phase:"generating",activeText:text,activePhonemes:phonemes,
    metrics: null,
    activeVoice:
      override ?? voiceForAccent(state.preferences, state.preferences.accent),
    diagnostic: null,
  });
  try {
    splitSpeechText(text);
  } catch (e) {
    patch({
      phase:"idle",message: e instanceof Error ? e.message : "无法朗读该内容。",
      activeText: text,
    });
    return;
  }
  try {
    const prefs = state.preferences;
    if (phonemes !== undefined && prefs.engine !== "kokoro") {
      patch({phase:"idle",message:"语境发音未播放。系统声音无法按指定音素合成。"});
      return;
    }
    if (prefs.engine === "system" && !override) {
      if(options.prepareOnly){patch({phase:"idle",activeText:text,message:"系统语音不支持音频预生成；请选择 Kokoro 或直接播放系统语音。"});return;}
      patch({ activeText: text });
      systemPlay(text, token);
      return;
    }
    const voice = override ?? voiceForAccent(prefs, prefs.accent);
    const speed = prefs.speed === "slow" ? 0.8 : 1;
    const lookupAt=performance.now();
    const cacheKey=memoryKey(text,voice,speed,phonemes);
    // Memory hits bypass both model checks and the obsolete inference queue.
    let audio = prefs.consent ? await cachedAudio(cacheKey, "") : undefined;
    const hash = audio ? "" : await diskKey(text,voice,speed,phonemes);
    if(!audio&&prefs.consent&&hash)audio=await cachedAudio(cacheKey,hash);
    const hasModel = audio || modelReady ? true : await modelCached();
    if (!prefs.consent || !hasModel) {
      if (generation !== token) return;
      patch({ cached: hasModel, activeText: text });
      if (phonemes !== undefined) {
        const reason = !prefs.consent ? "尚未确认启用 Kokoro。" : "Kokoro 模型缓存不完整或未下载。";
        patch({ phase: "idle", message: reason + " 语境发音未播放。" });
        return;
      }
      if(options.prepareOnly){patch({phase:"idle",message:!prefs.consent?"请先在数据与设置启用本地 AI 发音。":"本地模型尚未完整缓存，请在数据与设置下载。"});return;}
      systemPlay(text,token,(!prefs.consent ? "尚未确认启用 Kokoro。" : "Kokoro 模型缓存不完整或未下载。")+"当前使用系统本地声音；请到「数据与设置」检查。",override);
      return;
    }
    if (generation !== token) return;
    const lookupMs=performance.now()-lookupAt;
    let queueMs=0;
    context ??= new AudioContext({latencyHint:"interactive"});
    const resumeStarted=performance.now();
    await context.resume();
    const resumeMs=performance.now()-resumeStarted;
    if(context.state&&context.state!=="running")throw new Error("浏览器尚未允许音频输出，请再次点击播放。");
    if (generation !== token) return;
    patch({ phase: "generating", activeText: text, cached: true });
    if(!audio){
      const queuedAt=performance.now();
      const existing=inFlight.get(cacheKey);
      audio=existing ? await existing : await queue.run(async()=>{
        queueMs=performance.now()-queuedAt;
        const cached=await cachedAudio(cacheKey,hash);
        if(generation!==token)return undefined;
        return cached ?? synthesize(text,voice,speed,cacheKey,hash,phonemes);
      });
    }
    if (!audio || generation !== token) return;
    if(options.prepareOnly){prepareBuffer(cacheKey,audio);patch({phase:"idle",activeText:text,message:bufferCache.peek(cacheKey)?"":"发音缓冲暂时无法准备，请释放一些页面内存后重试。"});return;}
    const bufferStarted=performance.now();
    let buffer=bufferCache.get(cacheKey)?.buffer;
    if(!buffer){buffer=context.createBuffer(1,audio.audio.length,audio.sampleRate);buffer.copyToChannel(audio.audio,0);bufferCache.set(cacheKey,{audio:audio.audio,buffer});}
    source = context.createBufferSource();
    source.buffer = buffer;
    gain = context.createGain();
    gain.gain.value = 0.7;
    source.connect(gain);
    gain.connect(context.destination);
    const current = source;
    source.onended = () => {
      current.disconnect();
      if (generation === token) {
        source = undefined;
        gain?.disconnect();
        gain = undefined;
        patch({ phase: "idle", activeText: "" });
      }
    };
    const bufferMs=performance.now()-bufferStarted;
    const firstSignal=audio.audio.findIndex(value=>Math.abs(value)>0.003);
    const scheduledMs=performance.now()-clickStarted;
    const playbackOffset=prefs.trimSilence?speechPlaybackOffset(audio.audio,audio.sampleRate):0;
    const estimatedSignalMs=firstSignal<0?undefined:scheduledMs+Math.max(0,firstSignal/audio.sampleRate-playbackOffset)*1000+((context.baseLatency||0)+(context.outputLatency||0))*1000;
    source.start(0,playbackOffset);
    patch({
      phase: "playing",
      diagnostic: {
        engine: "kokoro",
        voice,
        language: voice.startsWith("a") ? "en-us" : "en-gb",
        phonemizer: phonemes !== undefined ? "词典音素" : voice.startsWith("a") ? "en-us" : "en",
        speed,
        cacheHit: Boolean(audio.cacheHit),
        fallback: false,
        reason: "",
        loadMs: audio.loadMs,
        generateMs: audio.generateMs,
        segments: audio.segments ?? 1,
        cacheTier: audio.cacheTier ?? "none",
        clickToAudioMs: performance.now()-clickStarted,
      },
      metrics: {
        loadMs: audio.loadMs,
        workerTimings:audio.workerTimings,
        pipeline:{...audio.pipeline!,clickAt:clickStarted,lookupMs,queueMs,handoffAt:performance.now()},
        generateMs: audio.generateMs,
        duration: buffer.duration-playbackOffset,
        resumeMs, bufferMs, estimatedSignalMs, firstSignalMs:firstSignal<0?undefined:Math.max(0,firstSignal/audio.sampleRate-playbackOffset)*1000,skippedLeadMs:playbackOffset*1000,outputLatencyMs:((context.baseLatency||0)+(context.outputLatency||0))*1000,firstChunkMs:audio.firstChunkMs,
        cold: audio.cold,
        cacheHit: audio.cacheHit,
        cacheTier: audio.cacheTier ?? "none",
        clickToAudioMs: performance.now()-clickStarted,
      },
    });
  } catch (e) {
    if (generation !== token) return;
    const detail = e instanceof Error ? e.message : "AI 语音不可用。";
    if (phonemes !== undefined) {
      patch({phase:"idle",message:detail+" 语境发音未播放。"});
      return;
    }
    if(options.prepareOnly){patch({phase:"idle",activeText:text,message:detail+" 未播放，请重试或在设置选择本地系统语音。"});return;}
    try {
      systemPlay(text, token, detail + " 已切换系统本地声音。", override);
    } catch {
      patch({
        phase: "idle",
        activeText: text,
        message: detail + " 本地系统英语声音也不可用，请在设置中检查。",
        diagnostic: {
          engine: "unavailable",
          voice: "—",
          language: "—",
          phonemizer: "—",
          speed: state.preferences.speed === "slow" ? 0.8 : 1,
          cacheHit: false,
          fallback: true,
          reason: detail + "；系统备用不可用，未播放。",
          loadMs: 0,
          generateMs: 0,
          segments: 0,
        },
      });
    }
  }
}
if (typeof window !== "undefined")
  window.addEventListener("pagehide", () => {
    cancelModelDownload();
    stopSpeech();
    releaseWorker();
    audioCache.clear();bufferCache.clear();
    persistentCache.close();
    void context?.close().catch(() => {});
    context = undefined;
  });
