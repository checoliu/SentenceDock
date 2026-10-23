import {
  useEffect,
  useRef,
  useState,
  type PointerEvent,
  type KeyboardEvent,
} from "react";
import { normalizeWord, type WordCard } from "../domain";
import type { Selection } from "./Reader";
import { Icon } from "./Icon";
import { WordEditor } from "./WordEditor";
import { SubtitleSentence, type SubtitleSnapshot } from "./SubtitleSentence";
interface Props {
  selection: Selection | null;
  existing?: WordCard;
  busy: boolean;
  onSave: (word: WordCard) => Promise<boolean>;
  onClose: () => void;
  subtitle?: SubtitleSnapshot;
  onSubtitleSelect?: (selection: Selection) => void;
}
export function WordPanel({
  selection,
  existing,
  busy,
  onSave,
  onClose,
  subtitle,
  onSubtitleSelect,
}: Props) {
  const [collapsed, setCollapsed] = useState(
    () => !subtitle && window.innerWidth <= 1050,
  );
  const [position, setPosition] = useState<{ x: number; y: number } | null>(
    null,
  );
  const panel = useRef<HTMLElement>(null);
  const drag = useRef<{
    x: number;
    y: number;
    left: number;
    top: number;
  } | null>(null);
  useEffect(() => {
    if (selection) setCollapsed(false);
  }, [selection, existing]);
  function clamp(x: number, y: number) {
    const rect = panel.current?.getBoundingClientRect();
    return {
      x: Math.max(
        12,
        Math.min(x, window.innerWidth - (rect?.width ?? 340) - 12),
      ),
      y: Math.max(
        12,
        Math.min(
          y,
          window.innerHeight -
            Math.min(rect?.height ?? 450, window.innerHeight - 24) -
            12,
        ),
      ),
    };
  }
  useEffect(() => {
    function resize() {
      setPosition((pos) => (pos ? clamp(pos.x, pos.y) : null));
    }
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);
  useEffect(() => {
    setPosition((pos) => (pos ? clamp(pos.x, pos.y) : null));
  }, [collapsed, selection]);
  function begin(e: PointerEvent<HTMLButtonElement>) {
    const r = panel.current!.getBoundingClientRect();
    drag.current = { x: e.clientX, y: e.clientY, left: r.left, top: r.top };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e: PointerEvent<HTMLButtonElement>) {
    if (drag.current)
      setPosition(
        clamp(
          drag.current.left + e.clientX - drag.current.x,
          drag.current.top + e.clientY - drag.current.y,
        ),
      );
  }
  function keyboard(e: KeyboardEvent) {
    if (
      !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home"].includes(
        e.key,
      )
    )
      return;
    e.preventDefault();
    const r = panel.current!.getBoundingClientRect();
    if (e.key === "Home") {
      setPosition(null);
      return;
    }
    setPosition(
      clamp(
        r.left +
          (e.key === "ArrowRight" ? 20 : e.key === "ArrowLeft" ? -20 : 0),
        r.top + (e.key === "ArrowDown" ? 20 : e.key === "ArrowUp" ? -20 : 0),
      ),
    );
  }
  return (
    <aside
      ref={panel}
      className={"word-panel " + (collapsed ? "collapsed" : "")}
      style={
        position
          ? { left: position.x, top: position.y, right: "auto", bottom: "auto" }
          : undefined
      }
      aria-label="单词学习面板"
    >
      <header className="panel-header">
        <button
          className="icon-button drag-handle"
          aria-label="拖动学习面板，方向键移动，Home 复位"
          title="拖动或用方向键移动"
          onPointerDown={begin}
          onPointerMove={move}
          onPointerUp={() => {
            drag.current = null;
          }}
          onPointerCancel={() => {
            drag.current = null;
          }}
          onKeyDown={keyboard}
        >
          <Icon name="grip" size={16} />
        </button>
        <span>
          <i className="green-dot" /> 学习面板
        </span>
        <button
          className="icon-button"
          aria-label={collapsed ? "展开学习面板" : "收起学习面板"}
          onClick={() => setCollapsed(!collapsed)}
        >
          <Icon name={collapsed ? "plus" : "down"} size={17} />
        </button>
        {selection && (
          <button
            className="icon-button"
            aria-label="关闭单词卡片"
            onClick={onClose}
          >
            <Icon name="close" size={16} />
          </button>
        )}
      </header>
      {subtitle && (
        <div hidden={collapsed}>
          <SubtitleSentence subtitle={subtitle} onSelect={onSubtitleSelect} />
        </div>
      )}
      {selection ? (
        <div className="panel-editor" hidden={collapsed}>
          <WordEditor
            key={
              normalizeWord(selection.word) +
              "|" +
              selection.sentence +
              "|" +
              selection.sourceTitle +
              "|" +
              (existing?.updatedAt ?? 0)
            }
            selection={selection}
            existing={existing}
            busy={busy}
            onSave={onSave}
          />
        </div>
      ) : !collapsed && !subtitle ? (
        <div className="panel-empty">
          <div className="empty-book">
            <Icon name="book" size={34} />
            <span>+</span>
          </div>
          <h3>
            一个新单词，
            <br />
            一扇新的窗。
          </h3>
          <p>
            开始阅读后，点击英文单词
            <br />
            在这里记下释义、收藏和复习。
          </p>
          <div className="panel-steps">
            <span>
              <b>1</b>点击单词
            </span>
            <span>
              <b>2</b>记下理解
            </span>
            <span>
              <b>3</b>温故知新
            </span>
          </div>
        </div>
      ) : null}
      {!collapsed && (
        <footer className="panel-footer">
          <Icon name="lock" size={12} /> 私人学习空间 · 仅本机存储
        </footer>
      )}
    </aside>
  );
}
