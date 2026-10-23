import { useEffect } from "react";
import {
  playSpeech,
  setSpeechPreferences,
  stopSpeech,
  useSpeech,
} from "../speech/player";
import { Icon } from "./Icon";
export function PronounceButton({
  word,
  compact = false,
}: {
  word: string;
  compact?: boolean;
}) {
  const state = useSpeech();
  const active = state.activeText === word;
  useEffect(() => () => stopSpeech(), [word]);
  return (
    <div className="pronunciation">
      {!compact && (
        <div className="speech-card-controls">
          <label>
            <span className="sr-only">发音口音</span>
            <select
              aria-label="发音口音"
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
            <span className="sr-only">发音语速</span>
            <select
              aria-label="发音语速"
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
          disabled={state.phase === "downloading"}
          onClick={() => void playSpeech(word)}
          aria-label={"播放 " + word + " 的本地英语发音"}
        >
          <Icon name="volume" size={17} />
          {active && state.phase === "generating"
            ? "生成中…"
            : compact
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
      {active && state.message && (
        <p className="speech-notice" role="status">
          {state.message}
        </p>
      )}
    </div>
  );
}
