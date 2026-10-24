export const SPEECH_KEY = "sentence-dock.speech.v1";
export const VOICES = [
  { id: "af_heart", name: "Heart", accent: "us", label: "美音 · 女声" },
  { id: "af_bella", name: "Bella", accent: "us", label: "美音 · 女声" },
  { id: "bf_emma", name: "Emma", accent: "gb", label: "英音 · 女声" },
  { id: "bf_lily", name: "Lily", accent: "gb", label: "英音 · 女声" },
  { id: "bf_alice", name: "Alice", accent: "gb", label: "英音 · 女声" },
  { id: "bm_fable", name: "Fable", accent: "gb", label: "英音 · 男声" },
  { id: "am_michael", name: "Michael", accent: "us", label: "美音 · 男声" },
] as const;
export type VoiceId = (typeof VOICES)[number]["id"];
export type SpeechPreferences = {
  engine: "kokoro" | "system";
  voice: VoiceId;
  usVoice: VoiceId;
  gbVoice: VoiceId;
  accent: "us" | "gb";
  speed: "normal" | "slow";
  systemVoice: string;
  consent: boolean;
  cacheMB: number;
  preload: boolean;
  trimSilence: boolean;
};
export const DEFAULT_SPEECH: SpeechPreferences = {
  engine: "kokoro",
  voice: "af_heart",
  usVoice: "af_heart",
  gbVoice: "bf_emma",
  accent: "us",
  speed: "normal",
  systemVoice: "",
  consent: false,
  cacheMB: 64,
  preload: true,
  trimSilence:true,
};
export function parseSpeechPreferences(raw: string | null): SpeechPreferences {
  try {
    const v = JSON.parse(raw || "null");
    if (!v || typeof v !== "object") return { ...DEFAULT_SPEECH };
    const accent = v.accent === "gb" ? "gb" : "us";
    const usVoice =
      VOICES.find((x) => x.id === v.usVoice && x.accent === "us")?.id ??
      VOICES.find((x) => x.id === v.voice && x.accent === "us")?.id ??
      "af_heart";
    const gbVoice =
      VOICES.find((x) => x.id === v.gbVoice && x.accent === "gb")?.id ??
      VOICES.find((x) => x.id === v.voice && x.accent === "gb")?.id ??
      "bf_emma";
    const voice = accent === "gb" ? gbVoice : usVoice;
    return {
      engine: v.engine === "system" ? "system" : "kokoro",
      voice,
      usVoice,
      gbVoice,
      accent,
      speed: v.speed === "slow" ? "slow" : "normal",
      systemVoice:
        typeof v.systemVoice === "string" ? v.systemVoice.slice(0, 300) : "",
      consent: v.consent === true,
      cacheMB: [0,16,64,128].includes(v.cacheMB) ? v.cacheMB : 64,
      preload: v.preload !== false,
      trimSilence:v.trimSilence!==false,
    };
  } catch {
    return { ...DEFAULT_SPEECH };
  }
}
// Preserve exact spelling, contractions and punctuation. Limit chunks before the model's token check.
export function splitSpeechText(text: string): string[] {
  if (!text.trim()) throw new Error("没有可朗读的英文。");
  if (text.length > 1200)
    throw new Error("句子超过 1200 个字符，请选择较短的句子朗读。");
  const parts: string[] = [];
  // A normal full sentence gets one inference. Only long input needs sentence/clause segmentation.
  if (text.length <= 360) return [text];
  for (const item of new Intl.Segmenter("en", {
    granularity: "sentence",
  }).segment(text)) {
    let rest = item.segment;
    while (rest.length > 360) {
      const head = rest.slice(0, 360);
      const boundaries = [
        ...head.matchAll(
          /[,;:—–]\s+|\s+(?=(?:and|but|because|while|although|which)\s)/gi,
        ),
      ];
      const boundary = boundaries.filter((m) => m.index! >= 60).at(-1);
      if (!boundary)
        throw new Error("长句缺少自然分段边界，请添加标点或选择较短句子。");
      const at = boundary.index! + boundary[0].length;
      parts.push(rest.slice(0, at));
      rest = rest.slice(at);
    }
    if (rest) parts.push(rest);
  }
  return parts;
}
export class LatestSpeechQueue {
  private tail: Promise<unknown> = Promise.resolve();
  private version = 0;
  cancel() {
    this.version++;
  }
  run<T>(job: () => Promise<T>): Promise<T | undefined> {
    const version = ++this.version;
    const result = this.tail
      .catch(() => {})
      .then(async () => {
        if (version !== this.version) return undefined;
        const value = await job();
        return version === this.version ? value : undefined;
      });
    this.tail = result;
    return result;
  }
}

export function voiceForAccent(
  prefs: SpeechPreferences,
  accent: "us" | "gb",
): VoiceId {
  return accent === "gb" ? prefs.gbVoice : prefs.usVoice;
}
