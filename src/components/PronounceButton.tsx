import { useEffect } from "react";
import {
  playSpeech,
  setSpeechPreferences,
  stopSpeech,
  useSpeech,
  useAudioReady,
} from "../speech/player";
import {useLongSpeechWait} from "../speech/use-wait";
import { Icon } from "./Icon";
export function PronounceButton({
  word,
  compact = false,
  label,
  controls = true,
}: {
  word: string;
  compact?: boolean;
  label?: string;
  controls?: boolean;
}) {
  const state = useSpeech();
  const ready=useAudioReady(word);
  const active = state.activeText === word;
  const waiting=active&&state.phase==="generating";
  const longWait=useLongSpeechWait(waiting);
  useEffect(() => () => stopSpeech(), [word]);
  return (
    <div className="pronunciation">
      {controls && (
        <div className="speech-card-controls">
          <label>
            <span className="sr-only">{compact ? "句子口音" : "发音口音"}</span>
            <select
              aria-label={compact ? "句子口音" : "发音口音"}
              value={state.preferences.accent}
              onChange={(e) =>
                setSpeechPreferences({ accent: e.target.value as "us" | "gb" })
              }
            >
              <option value="us">美音</option>
              <option value="gb">英音</option>
            </select>
          </label>
          <label>
            <span className="sr-only">{compact ? "句子语速" : "发音语速"}</span>
            <select
              aria-label={compact ? "句子语速" : "发音语速"}
              value={state.preferences.speed}
              onChange={(e) =>
                setSpeechPreferences({
                  speed: e.target.value as "normal" | "slow",
                })
              }
            >
              <option value="normal">正常</option>
              <option value="slow">慢速</option>
            </select>
          </label>
        </div>
      )}
      <div className="speech-actions">
        <button
          type="button"
          className="text-button"
          aria-busy={waiting}
          disabled={state.phase === "downloading"}
          onClick={() => void playSpeech(word)}
          aria-label={"播放 " + word + " 的本地英语发音"}
        >
          <Icon name="volume" size={17} />
          {waiting&&<span className="speech-spinner" aria-hidden="true"/>}
          {label ? label : compact
              ? "朗读原句"
              : active && state.phase === "playing"
                ? "重新播放"
                : "自然发音"}
        </button>
        {active && state.phase !== "idle" && (
          <button type="button" className="text-button" onClick={stopSpeech}>
            停止
          </button>
        )}
      </div>
      {ready&&<small className="audio-ready">音频就绪</small>}
      {longWait&&<small role="status">正在本机准备，尚未播放。</small>}
      {active && state.diagnostic && (
        <span className="speech-engine-badge">
          {state.diagnostic.engine === "kokoro"
            ? "Kokoro"
            : state.diagnostic.engine === "system"
              ? "系统语音"
              : "未播放"}{" "}
          ·{" "}
          {state.diagnostic.engine === "unavailable"
            ? ""
            : /^en[-_]gb$/i.test(state.diagnostic.language)
              ? "英音"
              : /^en[-_]us$/i.test(state.diagnostic.language)
                ? "美音"
                : state.diagnostic.language}
        </span>
      )}
      {active && state.message && (
        <p className="speech-notice" role="status">
          {state.message}
        </p>
      )}
    </div>
  );
}
