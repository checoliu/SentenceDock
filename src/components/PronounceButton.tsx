import { useEffect, useRef, useState } from "react";
import { selectLocalEnglishVoice, speakLocalWord } from "../speech";
import { Icon } from "./Icon";
export function PronounceButton({ word }: { word: string }) {
  const [available, setAvailable] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState("");
  const generation = useRef(0);
  useEffect(() => {
    if (typeof speechSynthesis === "undefined") return;
    const refresh = () =>
      setAvailable(
        Boolean(selectLocalEnglishVoice(speechSynthesis.getVoices())),
      );
    refresh();
    speechSynthesis.addEventListener("voiceschanged", refresh);
    return () => {
      generation.current++;
      speechSynthesis.removeEventListener("voiceschanged", refresh);
      speechSynthesis.cancel();
    };
  }, [word]);
  function speak() {
    const token = ++generation.current;
    setError("");
    setPlaying(true);
    try {
      speakLocalWord(
        word,
        () => {
          if (generation.current === token) setPlaying(false);
        },
        (message) => {
          if (generation.current === token) {
            setPlaying(false);
            setError(message);
          }
        },
      );
    } catch (error) {
      setPlaying(false);
      setError(error instanceof Error ? error.message : "本地发音不可用。");
    }
  }
  return (
    <div className="pronunciation">
      <button
        type="button"
        className="text-button"
        onClick={speak}
        aria-label={"播放 " + word + " 的本地英语发音"}
      >
        <Icon name="volume" size={17} />
        {playing ? "重新播放" : "播放发音"}
      </button>
      <small>
        {available ? "使用本地英语语音" : "需安装本地英语语音；不使用联网声音"}
      </small>
      {error && (
        <p className="inline-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
