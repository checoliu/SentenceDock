export function selectLocalEnglishVoice(
  voices: SpeechSynthesisVoice[],
): SpeechSynthesisVoice | undefined {
  const local = voices.filter(
    (voice) => voice.localService && /^en(?:[-_]|$)/i.test(voice.lang),
  );
  return local.find((voice) => voice.lang === "en-US") ?? local[0];
}
export function speakLocalWord(
  word: string,
  onEnd: () => void,
  onError: (message: string) => void,
): SpeechSynthesisUtterance {
  if (
    typeof speechSynthesis === "undefined" ||
    typeof SpeechSynthesisUtterance === "undefined"
  )
    throw new Error(
      "此浏览器不支持语音合成，请使用支持 SpeechSynthesis 的 Mac Chrome。",
    );
  const voice = selectLocalEnglishVoice(speechSynthesis.getVoices());
  if (!voice)
    throw new Error(
      "未检测到本地英语语音，请在 macOS 系统设置中安装英语声音后重试；不会改用联网语音。",
    );
  const utterance = new SpeechSynthesisUtterance(word);
  utterance.voice = voice;
  utterance.lang = voice.lang;
  utterance.rate = 0.9;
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
