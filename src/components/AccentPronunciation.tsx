import { useEffect } from "react";
import {
  accentIPA,
  lexicalPOS,
  DETAIL_SOURCES,
  type WordDetails,
} from "../word-details";
import { voiceForAccent, VOICES } from "../speech/preferences";
import {
  playSpeech,
  stopSpeech,
  setSpeechPreferences,
  useSpeech,
  useAudioReady,
} from "../speech/player";
import {useLongSpeechWait} from "../speech/use-wait";
import { Icon } from "./Icon";
export function AccentPronunciation({
  word,
  details,
  loading = false,
  error = false,
}: {
  word: string;
  details: WordDetails | null;
  loading?: boolean;
  error?: boolean;
}) {
  const state = useSpeech();
  const readyUS=useAudioReady(word,voiceForAccent(state.preferences,"us")),readyGB=useAudioReady(word,voiceForAccent(state.preferences,"gb"));
  const active = state.activeText === word;
  const longWait=useLongSpeechWait(active&&state.phase==="generating");
  useEffect(() => () => stopSpeech(), [word]);
  const byPOS = new Map<string, Set<string>>();
  for (const reading of accentIPA(details, word, "us")) {
    const group = byPOS.get(reading.pos) ?? new Set<string>();
    group.add(reading.ipa.replace(/[\/\[\]]/g, "").trim());
    byPOS.set(reading.pos, group);
  }
  const unscoped = (details?.entries ?? [])
    .filter((e) => e.word.toLowerCase() === word.toLowerCase())
    .flatMap((e) => e.pronunciations.filter((p) => p.accent === "unknown"));
  const showUnscoped =
    unscoped.length > 0 &&
    (!accentIPA(details, word, "us").length ||
      !accentIPA(details, word, "gb").length);
  const groups = [...byPOS.values()];
  const heteronym = groups.some((a) =>
    groups.some((b) => a.size !== b.size || [...a].some((p) => !b.has(p))),
  );
  return (
    <section className="accent-pronunciation" aria-label="美音与英音">
      <div className="accent-pair">
        {(["us", "gb"] as const).map((accent) => {
          const label = accent === "us" ? "美音" : "英音";
          const voice = voiceForAccent(state.preferences, accent);
          const readings = accentIPA(details, word, accent);
          const current = active && state.activeVoice === voice;
          return (
            <button
              className="accent-play"
              type="button"
              key={accent}
              aria-label={`播放 ${word} 的${label}`}
              title={(accent==="us"?readyUS:readyGB)?"音频就绪，可直接播放":"尚未就绪，点击后优先准备"}
              aria-busy={current && state.phase === "generating"}
              disabled={state.phase === "downloading"}
              onClick={() => void playSpeech(word, voice)}
            >
              <strong>
                <Icon name="volume" size={17} />
                {label}
              </strong>
              {readings.length ? (
                readings
                  .filter(
                    (p, i, all) => all.findIndex((v) => v.pos === p.pos) === i,
                  )
                  .slice(0, 4)
                  .map((p, i) => (
                    <span className="ipa-reading" key={i}>
                      <b>{lexicalPOS(p.pos).split(" ")[0]}</b> {p.ipa}

                    </span>
                  ))
              ) : (
                <span className="ipa-missing">
                  {loading
                    ? "正在读取音标…"
                    : error
                      ? "音标加载失败"
                      : showUnscoped
                        ? "未标注此地区"
                        : "暂无音标"}
                </span>
              )}
              {(accent==="us"?readyUS:readyGB)&&<span className="audio-ready">就绪</span>}
              {current && state.phase === "generating" && (
                <span className="speech-spinner" aria-label="正在准备发音"/>
              )}
            </button>
          );
        })}
      </div>
      {showUnscoped && (
        <div className="unscoped-ipa">
          <span>词典未标地区（不据此区分英美）</span>
          {[...new Map(unscoped.map((p) => [p.ipa, p])).values()]
            .slice(0, 4)
            .map((p) => (
              <span key={p.ipa}>
                {p.ipa}
                <small className="ipa-source">
                  {DETAIL_SOURCES[p.source as keyof typeof DETAIL_SOURCES]
                    ?.name ?? "词典"}
                </small>
              </span>
            ))}
        </div>
      )}
      {longWait&&<small role="status">正在本机准备，尚未播放。</small>}
      <div className="accent-tools">
        <label>
          语速
          <select
            aria-label="单词发音语速"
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
        {active && state.phase !== "idle" && (
          <button type="button" className="text-button" onClick={stopSpeech}>
            停止发音
          </button>
        )}
        {active && state.phase === "playing" && (
          <span role="status">
            {state.metrics
              ? (VOICES.find((v) => v.id === state.activeVoice)?.name ??
                "Kokoro")
              : "系统本地声音"}
            {state.metrics?.cacheHit ? state.metrics.cacheTier === "disk" ? " · 本地缓存" : " · 内存缓存" : ""}
          </span>
        )}
      </div>
      {heteronym && (
        <p className="knowledge-note">
          该词存在异读，音标按词性列出；合成语音未按词性校准，可朗读原句核对。
        </p>
      )}
      {active && state.message && (
        <p className="speech-notice" role="status">
          {state.message}
        </p>
      )}
    </section>
  );
}
