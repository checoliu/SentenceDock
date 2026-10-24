import { useSyncExternalStore } from "react";
import { SpeechAudioCache } from "./audio-cache";
import { speakLocalWord } from "../speech";
import { downloadModel, modelCached } from "./model";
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
type Metrics = {
  loadMs: number;
  generateMs: number;
  duration: number;
  cold: boolean;
  cacheHit?: boolean;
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
  diagnostic: SpeechDiagnostic | null;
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
export function setSpeechPreferences(update: Partial<SpeechPreferences>) {
  stopSpeech();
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
  try {
    localStorage.setItem(SPEECH_KEY, JSON.stringify(preferences));
  } catch {
    patch({ message: "声音偏好无法保存，当前页面仍可使用。" });
  }
}
export async function refreshModelCache() {
  try {
    patch({ cached: await modelCached() });
  } catch {
    patch({ cached: false });
  }
}
let download: AbortController | undefined;
export async function enableKokoro() {
  if (download) return;
  stopSpeech();
  download = new AbortController();
  patch({ phase: "downloading", message: "", progress: 0 });
  try {
    await downloadModel(true, (p) => patch({ progress: p }), download.signal);
    setSpeechPreferences({ consent: true, engine: "kokoro" });
    patch({
      cached: true,
      message: "模型已校验并缓存。点击试听后才会加载和发音。",
    });
  } catch (e) {
    patch({
      message: download.signal.aborted
        ? "已取消下载；完整缓存片段会保留，下次可继续。"
        : e instanceof Error
          ? e.message
          : "模型下载失败，可使用系统语音。",
    });
  } finally {
    download = undefined;
    patch({ phase: "idle" });
  }
}
export function cancelModelDownload() {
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
      else current.resolve(e.data);
    };
    worker.onerror = () => releaseWorker();
  }
  return new Promise((resolve, reject) => {
    const id = ++requestId;
    pending = { id, resolve, reject, timer: setTimeout(releaseWorker, 90000) };
    worker!.postMessage({ id, text, voice, speed });
  });
}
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
  patch({ phase: download ? "downloading" : "idle", activeText: "" });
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
export async function playSpeech(text: string, override?: VoiceId) {
  stopSpeech();
  const token = generation;
  patch({
    message: "",
    metrics: null,
    activeVoice:
      override ?? voiceForAccent(state.preferences, state.preferences.accent),
    diagnostic: null,
  });
  try {
    splitSpeechText(text);
  } catch (e) {
    patch({
      message: e instanceof Error ? e.message : "无法朗读该内容。",
      activeText: text,
    });
    return;
  }
  try {
    const prefs = state.preferences;
    if (prefs.engine === "system" && !override) {
      patch({ activeText: text });
      systemPlay(text, token);
      return;
    }
    const hasModel = await modelCached();
    if (!prefs.consent || !hasModel) {
      if (generation !== token) return;
      patch({ cached: hasModel, activeText: text });
      systemPlay(
        text,
        token,
        (!prefs.consent
          ? "尚未确认启用 Kokoro。"
          : "Kokoro 模型缓存不完整或未下载。") +
          "当前使用系统本地声音；请到「数据与设置」检查。",
        override,
      );
      return;
    }
    if (generation !== token) return;
    // Open the audio context in the user gesture; no sound is emitted before generation finishes.
    context ??= new AudioContext();
    await context.resume();
    if (generation !== token) return;
    patch({ phase: "generating", activeText: text, cached: true });
    const voice = override ?? voiceForAccent(prefs, prefs.accent);
    const speed = prefs.speed === "slow" ? 0.8 : 1;
    const cacheKey = JSON.stringify([text, voice, speed]);
    const audio = await queue.run(async () => {
      const cached = audioCache.get(cacheKey);
      if (cached)
        return {
          ...cached,
          loadMs: 0,
          generateMs: 0,
          cold: false,
          cacheHit: true,
        };
      const generated = await generate(text, voice, speed);
      audioCache.set(cacheKey, generated);
      return generated;
    });
    if (!audio || generation !== token) return;
    const buffer = context.createBuffer(
      1,
      audio.audio.length,
      audio.sampleRate,
    );
    buffer.copyToChannel(audio.audio, 0);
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
    source.start();
    patch({
      phase: "playing",
      diagnostic: {
        engine: "kokoro",
        voice,
        language: voice.startsWith("a") ? "en-us" : "en-gb",
        phonemizer: voice.startsWith("a") ? "en-us" : "en",
        speed,
        cacheHit: Boolean(audio.cacheHit),
        fallback: false,
        reason: "",
        loadMs: audio.loadMs,
        generateMs: audio.generateMs,
        segments: audio.segments ?? 1,
      },
      metrics: {
        loadMs: audio.loadMs,
        generateMs: audio.generateMs,
        duration: buffer.duration,
        cold: audio.cold,
        cacheHit: audio.cacheHit,
      },
    });
  } catch (e) {
    if (generation !== token) return;
    const detail = e instanceof Error ? e.message : "AI 语音不可用。";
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
    stopSpeech();
    releaseWorker();
    audioCache.clear();
    void context?.close().catch(() => {});
    context = undefined;
  });
