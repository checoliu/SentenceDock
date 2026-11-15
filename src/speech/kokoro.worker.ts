/// <reference types="vite/client" />
import {SPEECH_ASSET_CACHE,speechRuntimePaths} from './runtime-assets';
import { KokoroTTS, TextSplitterStream } from "kokoro-js";
import { env } from "@huggingface/transformers";
import { allowsContextualPhonemes } from "./contextual-phonemes";
import {speechThreadCount} from "./runtime";
import { MODEL_CACHE, MODEL_ROOT } from "./model";
import { splitSpeechText, VOICES, type VoiceId } from "./preferences";

// Inference is cache-only. Learning text never enters any network request.
env.allowRemoteModels = false;
env.allowLocalModels = true;
env.localModelPath = "/speech/models/";
env.useBrowserCache = false;
env.useCustomCache = true;
env.customCache = {
  match: async (key: string) => (await caches.open(MODEL_CACHE)).match(key),
  put: async () => {},
};
env.backends.onnx.wasm!.wasmPaths = speechRuntimePaths(import.meta.env.DEV);
const threads=speechThreadCount(globalThis.crossOriginIsolated,navigator.hardwareConcurrency);
env.backends.onnx.wasm!.numThreads = threads;
env.backends.onnx.wasm!.proxy = false;
const nativeFetch = globalThis.fetch.bind(globalThis);
globalThis.fetch = async (input, init) => {
  const url = new URL(
    input instanceof Request ? input.url : String(input),
    location.origin,
  );
  const voice = url.pathname.match(/\/voices\/([a-z_]+)\.bin$/)?.[1];
  if (
    url.hostname === "huggingface.co" &&
    voice &&
    VOICES.some((v) => v.id === voice)
  )
    return (await (await caches.open(SPEECH_ASSET_CACHE)).match(`/speech/voices/${voice}.bin`))??nativeFetch(`/speech/voices/${voice}.bin`, { credentials: "omit" });
  if (url.origin !== location.origin) throw new Error("语音推理禁止联网。");
  if (url.pathname.startsWith(MODEL_ROOT))
    return (
      (await (await caches.open(MODEL_CACHE)).match(url)) ??
      new Response(null, { status: 404 })
    );
  return (await (await caches.open(SPEECH_ASSET_CACHE)).match(url))??nativeFetch(input, init);
};
let model: Promise<KokoroTTS> | undefined;
let timing:{tokenizeMs:number;inferenceMs:number;styleMs:number;inferenceStartedAt?:number;inferenceFinishedAt?:number}={tokenizeMs:0,inferenceMs:0,styleMs:0};
function instrument(tts:KokoroTTS){
 tts.tokenizer=new Proxy(tts.tokenizer,{apply(target,receiver,args){const at=performance.now();try{return Reflect.apply(target,receiver,args);}finally{timing.tokenizeMs+=performance.now()-at;}}});
 tts.model=new Proxy(tts.model,{async apply(target,receiver,args){
  const at=performance.now();
  timing.inferenceStartedAt??=performance.timeOrigin+at;
  try{return await Reflect.apply(target,receiver,args);}
  finally{
   const finished=performance.now();
   timing.inferenceMs+=finished-at;
   timing.inferenceFinishedAt=performance.timeOrigin+finished;
  }
 }});
 const generate=tts.generate_from_ids.bind(tts);
 tts.generate_from_ids=async (...args)=>{const at=performance.now(),inference=timing.inferenceMs;try{return await generate(...args);}finally{timing.styleMs+=performance.now()-at-(timing.inferenceMs-inference);}};
 return tts;
}
self.onmessage = async (
  event: MessageEvent<{
    id: number;
    text: string;
    voice: VoiceId;
    speed: number;
    phonemes?: string;
    action?:"warm";
  }>,
) => {
  const { id, text, voice, speed, phonemes } = event.data;
  try {
    if (!VOICES.some((v) => v.id === voice)) throw new Error("未知声线。");
    if (phonemes !== undefined && !allowsContextualPhonemes(text, phonemes, voice.startsWith("a") ? "us" : "gb")) {
      throw new Error("本地模型没有通过这条词典读音的绑定校验。");
    }
    const start = performance.now();
    const cold = !model;
    model ??= KokoroTTS.from_pretrained("kokoro", {
      dtype: "q8",
      device: "wasm",
    }).then(instrument).catch((e) => {
      model = undefined;
      throw e;
    });
    const tts = await model;
    const loaded = performance.now();
    if(event.data.action==="warm"){self.postMessage({id,audio:new Float32Array(0),sampleRate:24000,loadMs:loaded-start,generateMs:0,cold,segments:0});return;}
    timing={tokenizeMs:0,inferenceMs:0,styleMs:0};
    const samples: Float32Array<ArrayBufferLike>[] = [];
    let firstChunkMs=0;
    if (phonemes !== undefined) {
      // The model tokenizer can silently discard unsupported symbols. Verify
      // that every approved character reached the actual ONNX input tensor.
      const expected = tts.tokenizer.model.convert_tokens_to_ids([...phonemes]);
      const {input_ids} = tts.tokenizer(phonemes, {truncation:false});
      const actual = Array.from(input_ids.data as BigInt64Array, Number);
      if (expected.some(value => !Number.isInteger(value) || value === 0) ||
          actual.length !== expected.length + 2 || actual[0] !== 0 || actual.at(-1) !== 0 ||
          expected.some((value, index) => actual[index + 1] !== value)) {
        throw new Error("词典音素与本地模型 tokenizer 不兼容。");
      }
      const result = await tts.generate_from_ids(input_ids, {voice,speed});
      firstChunkMs = performance.now() - loaded;
      samples.push(result.audio);
    } else for (const chunk of splitSpeechText(text)) {
      const stream = new TextSplitterStream();
      stream.push(chunk);
      stream.close(); // kokoro-js 1.2.1 string streams do not close themselves.
      for await (const result of tts.stream(stream, { voice, speed })) {
        const ids = tts.tokenizer(result.phonemes, {
          truncation: false,
        }).input_ids;
        if (Number(ids.dims.at(-1)) > 512)
          throw new Error("该句音素过长，已停止以避免裁切；请选择较短句子。");
        if(!samples.length)firstChunkMs=performance.now()-loaded;
        samples.push(result.audio.audio);
      }
    }
    const pcmAt=performance.now();
    const length = samples.reduce((n, a) => n + a.length, 0);
    const audio = new Float32Array(length);
    let offset = 0;
    for (const a of samples) {
      audio.set(a, offset);
      offset += a.length;
    }
    if (!audio.length || audio.some((x) => !Number.isFinite(x)))
      throw new Error("未生成有效声音。");
    self.postMessage(
      {
        id,
        audio,
        sampleRate: 24000,
        loadMs: loaded - start,
        generateMs: performance.now() - loaded,
        workerTimings:{threads:env.backends.onnx.wasm!.numThreads,...timing,pcmMs:performance.now()-pcmAt,preprocessMs:Math.max(0,pcmAt-loaded-timing.tokenizeMs-timing.inferenceMs-timing.styleMs)},
        cold,
        firstChunkMs,
        segments: samples.length,
      },
      { transfer: [audio.buffer] },
    );
  } catch (error) {
    self.postMessage({
      id,
      error:
        error instanceof Error
          ? error.message
          : "AI 语音生成失败，请尝试较短英文或系统语音。",
    });
  }
};
