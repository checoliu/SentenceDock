export const SPEECH_KEY = "sentence-dock.speech.v1";
export const VOICES = [
  { id: "af_heart", name: "Heart", accent: "us", label: "美音 · 女声" },
  { id: "af_bella", name: "Bella", accent: "us", label: "美音 · 女声" },
  { id: "bf_emma", name: "Emma", accent: "gb", label: "英音 · 女声" },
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
    const gbVoice = "bf_emma";
    const voice =
      VOICES.find((x) => x.id === v.voice && x.accent === accent)?.id ??
      (accent === "gb" ? gbVoice : usVoice);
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
  let rest = text;
  while (rest.length > 160) {
    const head = rest.slice(0, 160);
    const at = Math.max(
      head.lastIndexOf(". "),
      head.lastIndexOf("! "),
      head.lastIndexOf("? "),
    );
    const split = at >= 40 ? at + 2 : Math.max(head.lastIndexOf(" ") + 1, 1);
    if (split === 1) throw new Error("单个词过长，无法可靠朗读。");
    parts.push(rest.slice(0, split));
    rest = rest.slice(split);
  }
  if (rest) parts.push(rest);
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
