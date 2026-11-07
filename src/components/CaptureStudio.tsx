import{LearningActivity}from'./LearningActivity';
import {Icon} from './Icon';
import {DisclosureSummary} from './DisclosureSummary';
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  CaptureSession,
  DEFAULT_CROP,
  type CaptureDependencies,
  type CaptureState,
  type CropRegion,
} from "../capture";
import { browserCapture, configureCaptureIdentity } from "../capture-browser";
import type {SubtitleObservation} from "../sentence-history";
import {setSpeechCaptureLoad} from "../speech/player";
import {CropOverlay} from "./CropOverlay";
import {loadCropPreference,saveCropPreference} from "../crop-geometry";
import {captureStatus} from "../capture-status";
import { HelpTip } from "./Hint";
import type { SubtitleSnapshot } from "./SubtitleSentence";
interface Props {
  onFreeze?:()=>void;
  onReadExcerpts?:()=>void;
  onObservation?:(observation:SubtitleObservation)=>void;
  historyPanel?:ReactNode;
  onEnd?:()=>void;
  onSubtitle: (snapshot: SubtitleSnapshot) => void;
  createDependencies?: typeof browserCapture;
  renderFloating?: (props: {state:CaptureState;subtitle:SubtitleSnapshot;onFreeze:()=>void;onResume:()=>void})=>ReactNode;
}
const initial: CaptureState = {
  phase: "idle",
  text: "",
  error: "",
  notice: "",
  accepted: 0,
};
export function CaptureStudio({
  onSubtitle,
  onFreeze,
  onReadExcerpts,
  createDependencies = browserCapture,
  renderFloating,
  onObservation,
  historyPanel,
  onEnd,
}: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const session = useRef<CaptureSession | null>(null);
  const [state, setState] = useState(initial);
  const [region, setRegion] = useState<CropRegion>({ ...DEFAULT_CROP });
  const [surface, setSurface] = useState("");
  const [sourceTitle, setSourceTitle] = useState(
    "共享字幕 · " + new Date().toLocaleString("zh-CN"),
  );
  const manuallyConfigured=useRef(false);
  const [visible,setVisible]=useState(()=>!document.hidden);
  const [preview, setPreview] = useState(false);
  useEffect(() => {
    let active = true;
    configureCaptureIdentity();
    const deps: CaptureDependencies = createDependencies(
      video.current!,
      (kind) => {
        if (active) {
          setSurface(kind);
          setPreview(true);
        }
      },
    );
    const controller = new CaptureSession(deps, (value) => {
      if (active) setState(value);
    });
    session.current = controller;
    const stop = () => {
      void controller.stop();
    };
    const returned=()=>{setVisible(!document.hidden);if(!document.hidden)void controller.checkEnvironment();};
    document.addEventListener('visibilitychange',returned);
    window.addEventListener('pageshow',returned);
    window.addEventListener("pagehide", stop);
    return () => {
      active = false;
      window.removeEventListener("pagehide", stop);
      document.removeEventListener('visibilitychange',returned);
      window.removeEventListener('pageshow',returned);
      void controller.stop();
      session.current = null;
    };
  }, [createDependencies]);
  const ocrActive=state.phase==="live"&&state.ocrStatus!=="failed"&&state.ocrStatus!=="paused"&&state.ocrStatus!=="recovering";
  useEffect(()=>{setSpeechCaptureLoad(ocrActive,state.ocrMs??0);return()=>setSpeechCaptureLoad(false);},[ocrActive,state.ocrMs]);
  const previousPhase=useRef(state.phase);
  useEffect(()=>{if(previousPhase.current!=="idle"&&state.phase==="idle")onEnd?.();if(previousPhase.current!=="frozen"&&state.phase==="frozen")onFreeze?.();previousPhase.current=state.phase;},[state.phase,onEnd,onFreeze]);
  const observed=useRef(0);
  useEffect(()=>{const value=state.observation;if(value&&value.sequence!==observed.current){observed.current=value.sequence;onObservation?.({...value,source:sourceTitle.trim()||"共享字幕"});}},[state.observation,onObservation,sourceTitle]);
  const frozen =
    state.phase === "frozen" || (state.phase === "idle" && Boolean(state.text));
  useEffect(() => {
    onSubtitle({
      text: state.text,
      frozen,
      sourceTitle: sourceTitle.trim() || "共享字幕",
    });
  }, [state.text, frozen, sourceTitle, onSubtitle]);
  useEffect(()=>{if(state.region)setRegion(state.region);},[state.region]);
  function manualRegion(next:CropRegion){manuallyConfigured.current=true;setRegion(next);session.current?.setRegion(next);saveCropPreference(sourceTitle,next);}
  function changeRegion(key: keyof CropRegion, value: string) {
    const next = { ...region, [key]: Number(value) };
    next.width=Math.max(1,Math.min(next.width,100-next.x));next.height=Math.max(1,Math.min(next.height,100-next.y));
    manualRegion(next);
  }
  const active = state.phase !== "idle";
  return (
    <div className="capture-layout">
      <LearningActivity captureBusy={state.phase!=="idle"}/>
      <div className="view-title">
        <h1>
          字幕学习{" "}
          <HelpTip label="字幕学习说明">
            共享有权使用的画面并调整字幕区；句子在阅读空间校正、点词和收藏。
          </HelpTip>
        </h1>
      </div>
      {renderFloating?.({state,subtitle:{text:state.text,frozen,sourceTitle:sourceTitle.trim()||"共享字幕"},onFreeze:()=>session.current?.freeze(),onResume:()=>session.current?.resume()})}
      <section className="capture-card">
        <div className="capture-title">
          <h2>{active?"正在共享字幕画面":"选择英文字幕画面"}</h2>
          <span className="status-pill">
            {captureStatus(state,visible)}
          </span>
        </div>
        <p className="capture-help">
          仅共享有权使用的画面。本机识别，不保存或上传画面。
        </p>
        <div className="capture-actions">
          {!active ? (
            <button
              className="button primary"
              onClick={() => {
                setPreview(false);
                if(!manuallyConfigured.current)session.current?.setAutoLocate(true);
                void session.current?.start();
              }}
            >
              开始共享画面
            </button>
          ) : (
            <>
              {state.phase === "live" && state.ocrStatus!=="failed" && state.ocrStatus!=="recovering" && (
                <button
                  className="button primary"
                  onClick={() => session.current?.freeze()}
                >
                  冻结当前字幕
                </button>
              )}
              {state.phase === "frozen" && (
                <button
                  className="button primary"
                  onClick={() => session.current?.resume()}
                >
                  恢复实时识别
                </button>
              )}
              {state.ocrStatus==='failed'&&<button type="button" className="button primary" onClick={()=>void session.current?.retryOcr()}>重试本地识别</button>}
              <button
                className="button secondary"
                onClick={() => void session.current?.stop()}
              >
                停止共享
              </button>
            </>
          )}
          <HelpTip label="冻结与共享说明">
            冻结只暂停识别，不暂停源视频或停止共享。请使用停止共享结束捕获。
          </HelpTip>
          <a
            className="text-button"
            href="/ocr-test.html"
            target="_blank"
            rel="noreferrer"
          >
            打开自制字幕测试页 <Icon name="arrow" size={13}/>
          </a>
        </div>
        {active&&state.source&&<p className="capture-source-check">{state.source.kind==='browser'?'标签页':state.source.kind==='window'?'窗口':state.source.kind==='monitor'?'屏幕':'共享画面'}{state.source.width>0?` · ${state.source.width} × ${state.source.height}`:''} · 请核对预览中的字幕。浏览器不保证提供网页名称。</p>}
        {active&&(surface==="window"||surface==="monitor")&&<p className="capture-help">窗口或屏幕预览可能递归，请将本页移出识别区域，必要时隐藏预览。</p>}
        {state.error && (
          <p className="inline-error" role="alert">
            {state.error}
          </p>
        )}
        {state.notice && (state.phase!=="live"||/黑屏|无法|失败|未识别到|检测到|权限|尚未|过长/.test(state.notice)) && (
          <p className="capture-status" role="status">
            {state.notice}
          </p>
        )}
        <div
          className={
            "capture-preview " +
            (preview && active ? "show-preview" : "hide-preview") +
            (!active ? " inactive" : "")
          }
        >
          <video ref={video} muted playsInline aria-label="共享画面预览" />
          {preview && active ? (
            <CropOverlay video={video} region={region} onChange={manualRegion}/>
          ) : active ? (
            <div className="preview-placeholder">
              <strong>画面预览已隐藏</strong>
              <p>
                窗口或屏幕共享请将 SentenceDock 移出识别区域，防止自身画面干扰。
              </p>
            </div>
          ) : null}
        </div>
        {active && (
          <button className="text-button" onClick={() => setPreview(!preview)}>
            {preview ? "隐藏画面预览" : "显示画面预览"}
          </button>
        )}
        <div className="capture-actions">
          <button type="button" className="button secondary" disabled={!active} onClick={()=>session.current?.setAutoLocate(!state.autoLocate)}>{state.autoLocate?'关闭自动定位':'自动寻找字幕'}</button>
          <button type="button" className="text-button" onClick={()=>manualRegion({...DEFAULT_CROP})}>重置区域</button>
        </div>
        {state.trackingNotice&&!/暂时不可读|当前画面不可见/.test(state.trackingNotice)&&<p className="capture-tracking" role="status">{state.trackingNotice}</p>}
        {state.scriptWarning&&<p role="status">{state.scriptWarning}</p>}
        <details className="crop-advanced"><DisclosureSummary>精确调整区域</DisclosureSummary><fieldset className="crop-controls">
          <legend>调整字幕区域 · 相对共享画面的百分比</legend>
          {(
            [
              ["x", "左侧", 0, 99],
              ["y", "顶部", 0, 99],
              ["width", "宽度", 1, 100],
              ["height", "高度", 1, 100],
            ] as const
          ).map(([key, label, min, max]) => (
            <label key={key}>
              {label} {region[key]}%
              <input
                type="range"
                aria-label={"字幕区域" + label}
                min={min}
                max={max}
                value={region[key]}
                onChange={(e) => changeRegion(key, e.target.value)}
              />
            </label>
          ))}
          <button
            type="button"
            className="text-button"
            onClick={() => {
              manualRegion({...DEFAULT_CROP});
            }}
          >
            重置为底部字幕区
          </button>
        </fieldset></details>
        <details className="capture-details"><DisclosureSummary>来源与识别详情</DisclosureSummary>
        {state.recognitionEvidence&&<div><p>暂缓收录的识别原文</p><pre style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{state.recognitionEvidence.raw}</pre></div>}
        <label className="field-label" htmlFor="capture-title">
          本次来源名称
        </label>
        <input
          id="capture-title"
          maxLength={200}
          value={sourceTitle}
          onChange={(e) => setSourceTitle(e.target.value)}
          onBlur={()=>{const saved=loadCropPreference(sourceTitle);if(saved)manualRegion(saved);}}
        />
        <details><DisclosureSummary>当前识别原文</DisclosureSummary><p className="capture-caption">{state.text || "尚无识别片段。"}</p></details>
        <details>
          <DisclosureSummary>黑屏、权限和自身画面说明</DisclosureSummary>
          <p>
            黑屏可能来自受保护内容、窗口最小化或区域错误，不能据此判断
            DRM；不会尝试解除保护。Chrome
            不允许自动恢复共享权限。系统屏幕录制权限变化后可能需要重新启动
            Chrome。建议优先共享另一个标签页；窗口/屏幕模式可手动隐藏预览；无法保证识别任意自身裁剪区域，请移动本页或缩小识别区。
          </p>
        </details>
        </details>
        <div className="capture-guard" aria-hidden="true">
          SentenceDock Local Learning
        </div>
      </section>
      {onReadExcerpts&&<button type="button" className="button secondary excerpt-link" onClick={onReadExcerpts}>前往阅读空间 · 字幕摘录</button>}
      {historyPanel}
    </div>
  );
}
