export function selectLocalEnglishVoice(
  voices: SpeechSynthesisVoice[],
  accent: "us" | "gb" = "us",
  voiceURI = "",
): SpeechSynthesisVoice | undefined {
  const local = voices.filter(
    (voice) => voice.localService && /^en(?:[-_]|$)/i.test(voice.lang),
  );
  const matching = local.filter((v) =>
    v.lang.toLowerCase().replace("_", "-").startsWith(`en-${accent}`),
  );
  const candidates = matching.length ? matching : local;
  const saved = local.find((v) => v.voiceURI === voiceURI);
  if (saved) return saved;
  // Prefer normal narration voices that Chrome actually exposes; never assume macOS installation.
  for (const name of accent === "gb"
    ? ["Daniel", "Serena", "Oliver"]
    : ["Samantha", "Alex", "Ava", "Tom", "Karen"]) {
    const voice = candidates.find((v) => v.name === name);
    if (voice) return voice;
  }
  const narration = candidates.filter(
    (v) =>
      !/^(Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Good News|Jester|Organ|Ralph|Superstar|Trinoids|Whisper|Wobble|Zarvox)$/i.test(
        v.name,
      ),
  );
  return narration.find((v) => v.default) ?? narration[0];
}
export function speakLocalWord(
  word: string,
  onEnd: () => void,
  onError: (message: string) => void,
  options: {
    accent?: "us" | "gb";
    systemVoice?: string;
    speed?: "normal" | "slow";
  } = {},
): SpeechSynthesisUtterance {
  if (
    typeof speechSynthesis === "undefined" ||
    typeof SpeechSynthesisUtterance === "undefined"
  )
    throw new Error(
      "此浏览器不支持语音合成，请使用支持 SpeechSynthesis 的 Mac Chrome。",
    );
  const voice = selectLocalEnglishVoice(
    speechSynthesis.getVoices(),
    options.accent,
    options.systemVoice,
  );
  if (!voice)
    throw new Error(
      "未检测到本地英语语音，请在 macOS 系统设置中安装英语声音后重试；不会改用联网语音。",
    );
  const utterance = new SpeechSynthesisUtterance(word);
  utterance.voice = voice;
  utterance.lang = voice.lang;
  utterance.rate = options.speed === "slow" ? 0.8 : 1;
  utterance.pitch = 1;
  utterance.volume = 0.7;
  utterance.onend = onEnd;
  utterance.onerror = (event) => {
    if (event.error !== "interrupted" && event.error !== "canceled")
      onError("本地发音失败，请检查系统语音或稍后重试。");
    else onEnd();
  };
  speechSynthesis.cancel();
  speechSynthesis.speak(utterance);
  return utterance;
}
