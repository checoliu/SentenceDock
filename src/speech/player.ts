import { useSyncExternalStore } from "react";
import { speakLocalWord } from "../speech";
import { downloadModel, modelCached } from "./model";
import {
  DEFAULT_SPEECH,
  LatestSpeechQueue,
  parseSpeechPreferences,
  SPEECH_KEY,
  splitSpeechText,
  VOICES,
  type SpeechPreferences,
  type VoiceId,
} from "./preferences";

type Phase = "idle" | "downloading" | "generating" | "playing";
type Metrics = {
  loadMs: number;
  generateMs: number;
  duration: number;
  cold: boolean;
};
type State = {
  preferences: SpeechPreferences;
  phase: Phase;
  message: string;
  cached: boolean;
  progress: number;
  metrics: Metrics | null;
  activeText: string;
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
  if (update.accent && !update.voice)
    raw.voice =
      update.accent === "gb"
        ? "bf_emma"
        : VOICES.find((v) => v.id === raw.voice)?.accent === "us"
          ? raw.voice
          : "af_heart";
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
};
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
function systemPlay(text: string, token: number, notice = "") {
  const finish = () => {
    if (generation === token)
      patch({ phase: "idle", activeText: notice ? text : "" });
  };
  speakLocalWord(
    text,
    finish,
    (m) => {
      if (generation === token)
        patch({ phase: "idle", message: m, activeText: text });
    },
    state.preferences,
  );
  patch({ phase: "playing", message: notice, activeText: text });
}
export async function playSpeech(text: string, override?: VoiceId) {
  stopSpeech();
  const token = generation;
  patch({ message: "", metrics: null });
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
    if (!prefs.consent || !(await modelCached())) {
      if (generation !== token) return;
      patch({ cached: false, activeText: text });
      systemPlay(
        text,
        token,
        "AI 模型尚未下载。当前使用系统本地声音；请到「数据与设置」启用 Kokoro。",
      );
      return;
    }
    if (generation !== token) return;
    // Open the audio context in the user gesture; no sound is emitted before generation finishes.
    context ??= new AudioContext();
    await context.resume();
    if (generation !== token) return;
    patch({ phase: "generating", activeText: text, cached: true });
    const audio = await queue.run(() =>
      generate(text, override ?? prefs.voice, prefs.speed === "slow" ? 0.8 : 1),
    );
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
      metrics: {
        loadMs: audio.loadMs,
        generateMs: audio.generateMs,
        duration: buffer.duration,
        cold: audio.cold,
      },
    });
  } catch (e) {
    if (generation !== token) return;
    const detail = e instanceof Error ? e.message : "AI 语音不可用。";
    try {
      systemPlay(text, token, detail + " 已切换系统本地声音。");
    } catch {
      patch({
        phase: "idle",
        activeText: text,
        message: detail + " 本地系统英语声音也不可用，请在设置中检查。",
      });
    }
  }
}
if (typeof window !== "undefined")
  window.addEventListener("pagehide", () => {
    stopSpeech();
    releaseWorker();
    void context?.close().catch(() => {});
    context = undefined;
  });
