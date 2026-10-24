import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  CaptureSession,
  DEFAULT_CROP,
  type CaptureDependencies,
  type CaptureState,
  type CropRegion,
} from "../capture";
import { browserCapture, configureCaptureIdentity } from "../capture-browser";
import { HelpTip } from "./Hint";
import type { SubtitleSnapshot } from "./SubtitleSentence";
interface Props {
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
  createDependencies = browserCapture,
  renderFloating,
}: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const session = useRef<CaptureSession | null>(null);
  const [state, setState] = useState(initial);
  const [region, setRegion] = useState<CropRegion>({ ...DEFAULT_CROP });
  const [surface, setSurface] = useState("");
  const [sourceTitle, setSourceTitle] = useState(
    "共享字幕 · " + new Date().toLocaleString("zh-CN"),
  );
  const [preview, setPreview] = useState(false);
  useEffect(() => {
    let active = true;
    configureCaptureIdentity();
    const deps: CaptureDependencies = createDependencies(
      video.current!,
      (kind) => {
        if (active) {
          setSurface(kind);
          setPreview(kind === "browser");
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
    window.addEventListener("pagehide", stop);
    return () => {
      active = false;
      window.removeEventListener("pagehide", stop);
      void controller.stop();
      session.current = null;
    };
  }, [createDependencies]);
  const frozen =
    state.phase === "frozen" || (state.phase === "idle" && Boolean(state.text));
  useEffect(() => {
    onSubtitle({
      text: state.text,
      frozen,
      sourceTitle: sourceTitle.trim() || "共享字幕",
    });
  }, [state.text, frozen, sourceTitle, onSubtitle]);
  function changeRegion(key: keyof CropRegion, value: string) {
    const next = { ...region, [key]: Number(value) };
    setRegion(next);
    session.current?.setRegion(next);
  }
  const active = state.phase !== "idle";
  return (
    <div className="capture-layout">
      <div className="view-title">
        <h1>
          字幕学习{" "}
          <HelpTip label="字幕学习说明">
            共享有权使用的画面，调整字幕区，冻结后修正并在学习面板点词。
          </HelpTip>
        </h1>
      </div>
      {renderFloating?.({state,subtitle:{text:state.text,frozen,sourceTitle:sourceTitle.trim()||"共享字幕"},onFreeze:()=>session.current?.freeze(),onResume:()=>session.current?.resume()})}
      <section className="capture-card">
        <div className="capture-title">
          <h2>共享英文字幕画面</h2>
          <span className="status-pill">
            {state.phase === "idle"
              ? "未共享"
              : state.phase === "starting"
                ? "准备中"
                : frozen
                  ? "已冻结"
                  : "实时识别"}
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
                void session.current?.start();
              }}
            >
              开始共享画面
            </button>
          ) : (
            <>
              {state.phase === "live" && (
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
            打开自制字幕测试页 ↗
          </a>
        </div>
        {state.error && (
          <p className="inline-error" role="alert">
            {state.error}
          </p>
        )}
        {state.notice && (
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
            <div
              className="crop-overlay"
              style={{
                left: region.x + "%",
                top: region.y + "%",
                width: Math.min(region.width, 100 - region.x) + "%",
                height: Math.min(region.height, 100 - region.y) + "%",
              }}
            >
              <span>字幕识别区域</span>
            </div>
          ) : active ? (
            <div className="preview-placeholder">
              <strong>画面预览已隐藏</strong>
              <p>
                窗口或屏幕共享请将 SentenceDock 移出识别区域，防止自身画面干扰。
              </p>
            </div>
          ) : null}
        </div>
        {surface === "browser" && active && (
          <button className="text-button" onClick={() => setPreview(!preview)}>
            {preview ? "隐藏画面预览" : "显示标签页预览"}
          </button>
        )}
        <fieldset className="crop-controls">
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
              setRegion({ ...DEFAULT_CROP });
              session.current?.setRegion({ ...DEFAULT_CROP });
            }}
          >
            重置为底部字幕区
          </button>
        </fieldset>
        <label className="field-label" htmlFor="capture-title">
          本次来源名称
        </label>
        <input
          id="capture-title"
          maxLength={200}
          value={sourceTitle}
          onChange={(e) => setSourceTitle(e.target.value)}
        />
        {state.phase === "frozen" ? (
          <>
            <label className="field-label" htmlFor="correct-subtitle">
              修正冻结字幕
            </label>
            <textarea
              id="correct-subtitle"
              rows={3}
              maxLength={600}
              value={state.text}
              onChange={(e) => session.current?.correct(e.target.value)}
            />
          </>
        ) : (
          <p className="capture-caption">
            {state.text || "尚无识别句子。共享后冻结，可手动填写或修正。"}
          </p>
        )}
        <p className="capture-help">
          已接收 {state.accepted} 条字幕 · 请核对识别结果
          <HelpTip label="字幕识别说明">
            只保留当前句；重复、空白与低置信度结果会忽略，不保存识别历史。
          </HelpTip>
        </p>
        <details>
          <summary>黑屏、权限和自身画面说明</summary>
          <p>
            黑屏可能来自受保护内容、窗口最小化或区域错误，不能据此判断
            DRM；不会尝试解除保护。Chrome
            不允许自动恢复共享权限。系统屏幕录制权限变化后可能需要重新启动
            Chrome。建议优先共享另一个标签页；窗口/屏幕模式始终隐藏预览，无法保证识别任意自身裁剪区域，请移动本页或缩小识别区。
          </p>
        </details>
        <div className="capture-guard" aria-hidden="true">
          SENTENCEDOCK_CAPTURE_GUARD
        </div>
      </section>
    </div>
  );
}
