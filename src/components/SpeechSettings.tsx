/// <reference types="vite/client" />
import {DisclosureSummary} from './DisclosureSummary';
import { useEffect, useState } from "react";
import {
  cancelModelDownload,
  clearSpeechAudioCache,
  speechCacheStats,
  enableKokoro,
  playSpeech,
  refreshModelCache,
  setSpeechPreferences,
  stopSpeech,
  useSpeech,
} from "../speech/player";
import { VOICES } from "../speech/preferences";
export const AUDITION_TEXTS = [
  "beautiful",
  "realize",
  "comfortable",
  "vocabulary",
  "schedule",
  "let's",
  "understood",
  "I realized that learning English could be interesting.",
  "We must preserve these historical documents for future generations.",
  "For all our scientific advances, we still have a lot to learn.",
  "love",
  "preserve",
  "realized",
  "record",
  "water",
  "better",
];
export function SpeechSettings() {
  const state = useSpeech();
  const prefs = state.preferences;
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [consent, setConsent] = useState(false);
  const [cacheInfo,setCacheInfo]=useState("");
  async function refreshAudioCache(){const value=await speechCacheStats();setCacheInfo(`内存 ${(value.memory.bytes/1048576).toFixed(1)} MB · 本地 ${value.disk?(value.disk.bytes/1048576).toFixed(1)+" MB / "+value.disk.entries+" 条":"不可用"}${value.preparation?" · 预准备 "+value.preparation.generated+" 条 / 命中 "+value.preparation.hits+" / 检查 "+value.preparation.requested:""}`);}
  useEffect(()=>{void refreshAudioCache();},[]);
  const [text, setText] = useState(AUDITION_TEXTS[7]);
  useEffect(() => {
    void refreshModelCache();
    if (typeof speechSynthesis === "undefined") return;
    const refresh = () =>
      setVoices(
        speechSynthesis
          .getVoices()
          .filter((v) => v.localService && /^en(?:[-_]|$)/i.test(v.lang)),
      );
    refresh();
    speechSynthesis.addEventListener("voiceschanged", refresh);
    return () => speechSynthesis.removeEventListener("voiceschanged", refresh);
  }, []);
  return (
    <article id="speech-settings" tabIndex={-1} className="data-card speech-settings" aria-label="声音设置">
      <div className="speech-heading">
        <h2>自然英语发音</h2>
        <span className="status-pill">
          {state.assetStatus==="ready"?"朗读文件已就绪":state.assetStatus==="downloading"?"后台下载中":state.assetStatus==="offline"?"离线不可下载":state.assetStatus==="error"?"下载暂停或失败":state.cached?"模型已缓存":"模型未下载"}
        </span>
      </div>
      <div className="speech-controls">
        <label>
          语音引擎
          <select
            aria-label="语音引擎"
            value={prefs.engine}
            onChange={(e) =>
              setSpeechPreferences({
                engine: e.target.value as typeof prefs.engine,
              })
            }
          >
            <option value="kokoro">Kokoro · 本地 AI</option>
            <option value="system">浏览器 · 本地系统语音</option>
          </select>
        </label>
        <label>
          默认口音
          <select
            aria-label="默认口音"
            value={prefs.accent}
            onChange={(e) =>
              setSpeechPreferences({
                accent: e.target.value as typeof prefs.accent,
              })
            }
          >
            <option value="us">美音</option>
            <option value="gb">英音</option>
          </select>
        </label>
        <label>
          默认语速
          <select
            aria-label="默认语速"
            value={prefs.speed}
            onChange={(e) =>
              setSpeechPreferences({
                speed: e.target.value as typeof prefs.speed,
              })
            }
          >
            <option value="normal">正常</option>
            <option value="slow">慢速</option>
          </select>
        </label>
      </div>
      <p>
        声音和音素转换均在本机运行。系统备用只使用 Chrome
        实际列出的本地英语声音。
      </p>
      {(!state.cached || !prefs.consent) && (
        <div className="speech-download">
          <p>
            首次需联网从 Hugging Face 下载 Kokoro-82M-v1.0-ONNX q8 模型，约 92.4
            MB；另有约 28 MB
            本地运行文件。文字、原句和学习记录不会上传。缓存保留后可离线生成；浏览器清理缓存后需要重新下载。
          </p>
          <label className="check-label">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
            />
            我了解下载大小、来源及本地缓存限制
          </label>
          {(state.modelPreparing || state.phase === "downloading") ? (
            <>
              <p role="status">下载并校验模型 {state.progress}%</p>
              <button
                type="button"
                className="text-button"
                onClick={cancelModelDownload}
              >
                取消下载
              </button>
            </>
          ) : (
            <button
              type="button"
              className="button secondary"
              disabled={!consent&&!prefs.consent}
              onClick={() => void enableKokoro()}
            >
              {state.cached ? "启用已缓存的 Kokoro" : "下载并启用 Kokoro"}
            </button>
          )}
        </div>
      )}
      {prefs.consent&&state.cached&&state.assetStatus&&state.assetStatus!=='ready'&&<div className="speech-download">
        {state.modelPreparing?<><p role="status">正在准备朗读文件 {state.progress}%</p><button type="button" className="text-button" onClick={cancelModelDownload}>取消下载</button></>:<button type="button" className="text-button" onClick={()=>void enableKokoro()}>重新准备朗读文件</button>}
      </div>}
      {state.modelError&&<p role="alert" className="speech-notice">{state.modelError}</p>}
      <details className="speech-cache-settings">
        <DisclosureSummary>发音缓存与空闲准备</DisclosureSummary>
        <p>音频仅保存在本机独立缓存，不进入学习备份；关闭后清除持久音频。缓存可被浏览器回收。</p>
        <label>本地音频上限 <select aria-label="本地音频上限" value={prefs.cacheMB} onChange={event=>{setSpeechPreferences({cacheMB:Number(event.target.value)});}}>
          <option value={0}>关闭</option><option value={16}>16 MB</option><option value={64}>64 MB</option><option value={128}>128 MB</option>
        </select></label>
        <label className="check-label"><input type="checkbox" checked={prefs.preload} onChange={event=>setSpeechPreferences({preload:event.target.checked})}/>空闲准备选中词双口音、当前句子及一个邻词（不播放、不下载）</label>
        <small>可选功能，会提前占用模型内存；关闭可释放语音模型，已缓存音频保留。</small>
        <label className="check-label"><input type="checkbox" checked={prefs.trimSilence} onChange={event=>setSpeechPreferences({trimSilence:event.target.checked})}/>跳过开头近静音（最多250ms，保留起音保护段，可关闭对比）</label>
        <p role="status">{cacheInfo}</p>
        <button type="button" className="text-button" onClick={()=>void refreshAudioCache()}>查看缓存占用</button>
        <button type="button" className="text-button" onClick={()=>void clearSpeechAudioCache().then(refreshAudioCache).catch(()=>setCacheInfo("音频缓存清理失败，学习记录未受影响。"))}>清理发音缓存</button>
      </details>
      <div className="speech-controls" aria-label="双口音默认声线">
        <label>
          美音偏好
          <select
            aria-label="美音偏好"
            value={prefs.usVoice}
            onChange={(e) =>
              setSpeechPreferences({
                usVoice: e.target.value as typeof prefs.voice,
                ...(prefs.accent === "us"
                  ? { voice: e.target.value as typeof prefs.voice }
                  : {}),
              })
            }
          >
            {VOICES.filter((v) => v.accent === "us").map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          英音偏好
          <select
            aria-label="英音偏好"
            value={prefs.gbVoice}
            onChange={(e) =>
              setSpeechPreferences({
                gbVoice: e.target.value as typeof prefs.voice,
                ...(prefs.accent === "gb"
                  ? { voice: e.target.value as typeof prefs.voice }
                  : {}),
              })
            }
          >
            {VOICES.filter((v) => v.accent === "gb").map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="voice-options" aria-label="Kokoro 声线">
        {VOICES.map((v) => (
          <div className="voice-option" key={v.id}>
            <label>
              <input
                type="radio"
                name="kokoro-voice"
                checked={prefs.voice === v.id}
                onChange={() =>
                  setSpeechPreferences({
                    voice: v.id,
                    accent: v.accent,
                    engine: "kokoro",
                  })
                }
              />
              <span>
                <strong>{v.name}</strong>
                <small>
                  {v.label} · {v.id}
                </small>
              </span>
            </label>
            <button
              type="button"
              className="text-button"
              disabled={!state.cached || (state.modelPreparing || state.phase === "downloading")}
              aria-label={`试听 ${v.name}`}
              onClick={() => void playSpeech(text, v.id)}
            >
              试听
            </button>
          </div>
        ))}
      </div>
      <label className="field-label" htmlFor="system-voice">
        系统备用声音
      </label>
      <select
        id="system-voice"
        value={prefs.systemVoice}
        onChange={(e) =>
          setSpeechPreferences({
            systemVoice: e.target.value,
            accent: voices
              .find((v) => v.voiceURI === e.target.value)
              ?.lang.toLowerCase()
              .startsWith("en-gb")
              ? "gb"
              : "us",
          })
        }
      >
        <option value="">按口音自动选择本地声音</option>
        {voices.map((v) => (
          <option key={v.voiceURI} value={v.voiceURI}>
            {v.name} · {v.lang}
          </option>
        ))}
      </select>
      {!voices.length && (
        <p>
          Chrome
          尚未提供本地英语声音。安装系统声音后，仍需确认它出现在此列表中。
        </p>
      )}
      <label className="field-label" htmlFor="speech-audition">
        试听内容
      </label>
      <select
        id="speech-audition"
        value={text}
        onChange={(e) => {
          stopSpeech();
          setText(e.target.value);
        }}
      >
        {AUDITION_TEXTS.map((t) => (
          <option key={t}>{t}</option>
        ))}
      </select>
      <div className="speech-actions">
        <button
          type="button"
          className="button secondary"
          onClick={() => void playSpeech(text)}
          disabled={(state.modelPreparing || state.phase === "downloading")}
        >
          播放所选内容
        </button>
        <button type="button" className="text-button" onClick={stopSpeech}>
          停止
        </button>
      </div>
      {state.phase === "generating" && (
        <p role="status">正在本机生成语音，首次加载稍慢…</p>
      )}
      {state.phase === "playing" && <p role="status">正在播放</p>}
      {state.metrics && (
        <p className="speech-metrics">
          {VOICES.find((v) => v.id === state.activeVoice)?.name} ·{" "}
          {state.metrics.cacheHit
            ? state.metrics.cacheTier === "disk" ? "本地缓存" : "内存缓存"
            : state.metrics.cold
              ? "首次加载"
              : "复用模型"}{" "}
          {(state.metrics.loadMs / 1000).toFixed(2)} 秒 · 生成{" "}
          {(state.metrics.generateMs / 1000).toFixed(2)} 秒 · 音频{" "}
          {state.metrics.duration.toFixed(2)} 秒 · 点击至调度 {Math.round(state.metrics.clickToAudioMs ?? 0)} ms
          {state.metrics.estimatedSignalMs!==undefined&&<> · 预计首个有效信号 {Math.round(state.metrics.estimatedSignalMs)} ms（非人耳测量；音频前段 {Math.round(state.metrics.firstSignalMs??0)} ms / 浏览器输出估计 {Math.round(state.metrics.outputLatencyMs??0)} ms / 跳过近静音 {Math.round(state.metrics.skippedLeadMs??0)} ms）</>}
        </p>
      )}
      {state.message && state.message!==state.modelError && (
        <p role="status" className="speech-notice">
          {state.message}
        </p>
      )}
      {import.meta.env.DEV && state.diagnostic && (
        <details className="speech-diagnostics">
          <DisclosureSummary>上次播放诊断（开发环境）</DisclosureSummary>
          <dl>
            <dt>实际引擎</dt>
            <dd>{state.diagnostic.engine}</dd>
            <dt>实际 voice ID</dt>
            <dd>{state.diagnostic.voice}</dd>
            <dt>口音 / 音素配置</dt>
            <dd>
              {state.diagnostic.language} / {state.diagnostic.phonemizer}
            </dd>
            <dt>语速</dt>
            <dd>{state.diagnostic.speed}</dd>
            <dt>缓存</dt>
            <dd>{state.diagnostic.cacheHit ? "命中" : "未命中"}</dd>
            <dt>降级</dt>
            <dd>
              {state.diagnostic.fallback ? "是" : "否"}{" "}
              {state.diagnostic.reason}
            </dd>
            <dt>加载 / 生成</dt>
            <dd>
              {(state.diagnostic.loadMs / 1000).toFixed(2)}s /{" "}
              {(state.diagnostic.generateMs / 1000).toFixed(2)}s
            </dd>
            <dt>生成片段</dt>
            <dd>{state.diagnostic.segments}</dd>
          </dl>
        </details>
      )}
      <p className="speech-note">
        同形异音词建议播放原句以提供上下文；模型不能保证每次读音正确。请亲自试听选择声线，音色与
        Google 翻译不同。
      </p>
    </article>
  );
}
