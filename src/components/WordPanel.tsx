import {
  useEffect,
  useRef,
  useState,
  type PointerEvent,
  type KeyboardEvent,
} from "react";
import {
  STATUS_LABELS,
  normalizeWord,
  type Mastery,
  type WordCard,
} from "../domain";
import type { Selection } from "./Reader";
import { Icon } from "./Icon";
interface Props {
  selection: Selection | null;
  existing?: WordCard;
  busy: boolean;
  onSave: (word: WordCard) => Promise<boolean>;
  onClose: () => void;
}
export function WordPanel({
  selection,
  existing,
  busy,
  onSave,
  onClose,
}: Props) {
  const [collapsed, setCollapsed] = useState(() => window.innerWidth <= 1050);
  const [lemma, setLemma] = useState("");
  const [meaning, setMeaning] = useState("");
  const [status, setStatus] = useState<Mastery>("new");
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
    setLemma(existing?.lemma ?? normalizeWord(selection?.word ?? ""));
    setMeaning(existing?.meaning ?? "");
    setStatus(existing?.status ?? "new");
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
  async function save() {
    if (!selection || !lemma.trim()) return;
    const now = Date.now();
    const word: WordCard = {
      id: normalizeWord(selection.word),
      original: selection.word,
      lemma: lemma.trim(),
      meaning: meaning.trim(),
      sentence: selection.sentence,
      sourceTitle: selection.sourceTitle,
      status,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
      reviews: existing?.reviews ?? 0,
      dueAt:
        status === "mastered"
          ? null
          : existing?.status === status
            ? existing.dueAt
            : now,
    };
    await onSave(word);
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
      {!collapsed &&
        (selection ? (
          <form
            className="word-form"
            onSubmit={(e) => {
              e.preventDefault();
              void save();
            }}
          >
            <div className="word-topline">
              <span>WORD DISCOVERY</span>
              <span className={"status-pill " + status}>
                {STATUS_LABELS[status]}
              </span>
            </div>
            <h2>{selection.word}</h2>
            <p className="word-subtitle">留住这个词，也留住它的语境。</p>
            <label className="field-label" htmlFor="lemma">
              词形 / 原形 <span>可手动修正</span>
            </label>
            <input
              id="lemma"
              required
              value={lemma}
              onChange={(e) => setLemma(e.target.value)}
              maxLength={100}
            />
            <label className="field-label" htmlFor="meaning">
              中文释义 <span>手动填写</span>
            </label>
            <textarea
              id="meaning"
              rows={3}
              value={meaning}
              onChange={(e) => setMeaning(e.target.value)}
              maxLength={2000}
              placeholder="写下你理解的词义…"
            />
            <p className="dictionary-note">
              <Icon name="info" size={13} />{" "}
              未接入词典或自动翻译，释义由你填写。
            </p>
            <div className="source-quote">
              <span>来源句子</span>
              <blockquote>{selection.sentence}</blockquote>
              <small>— {selection.sourceTitle}</small>
            </div>
            <label className="field-label" htmlFor="mastery">
              掌握状态
            </label>
            <select
              id="mastery"
              value={status}
              onChange={(e) => setStatus(e.target.value as Mastery)}
            >
              {Object.entries(STATUS_LABELS).map(([s, label]) => (
                <option key={s} value={s}>
                  {label}
                </option>
              ))}
            </select>
            <button
              className="button primary full"
              type="submit"
              disabled={busy}
            >
              <Icon name={existing ? "check" : "plus"} size={18} />
              {existing ? "保存词卡修改" : "收藏到我的词库"}
            </button>
          </form>
        ) : (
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
        ))}
      {!collapsed && (
        <footer className="panel-footer">
          <Icon name="lock" size={12} /> 私人学习空间 · 仅本机存储
        </footer>
      )}
    </aside>
  );
}
