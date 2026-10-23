import { useState } from "react";
import {
  STATUS_LABELS,
  searchWords,
  type Mastery,
  type WordCard,
} from "../domain";
import { Icon } from "./Icon";
import { WordButton } from "./WordButton";
export function Library({
  words,
  busy,
  onOpen,
  onDelete,
  onRead,
}: {
  words: WordCard[];
  busy: boolean;
  onOpen: (w: WordCard) => void;
  onDelete: (id: string) => Promise<void>;
  onRead: () => void;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Mastery | "all">("all");
  const [deleting, setDeleting] = useState<string | null>(null);
  const results = searchWords(words, query)
    .filter((w) => filter === "all" || w.status === filter)
    .sort((a, b) => b.createdAt - a.createdAt);
  return (
    <section className="wide-view">
      <div className="view-title">
        <div>
          <h1>我的词库</h1>
        </div>
        <span className="count-label">{words.length} 个收藏</span>
      </div>
      <div className="collection-controls">
        <div className="search-field">
          <Icon name="search" />
          <input
            aria-label="搜索词库"
            placeholder="搜索单词、释义或来源句子…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <select
          aria-label="筛选掌握状态"
          value={filter}
          onChange={(e) => setFilter(e.target.value as typeof filter)}
        >
          <option value="all">全部状态</option>
          {Object.entries(STATUS_LABELS).map(([s, label]) => (
            <option key={s} value={s}>
              {label}
            </option>
          ))}
        </select>
      </div>
      {results.length === 0 ? (
        <div className="large-empty">
          <Icon name={words.length ? "search" : "layers"} size={40} />
          <h2>{words.length ? "没有找到匹配的单词" : "词库为空"}</h2>
          <p>
            {words.length
              ? "试试其他关键词或切换筛选条件。"
              : "阅读时点击单词即可收藏。"}
          </p>
          {!words.length && (
            <button className="button primary" onClick={onRead}>
              去阅读 <Icon name="arrow" size={17} />
            </button>
          )}
        </div>
      ) : (
        <div className="word-grid">
          {results.map((w) => (
            <article className="collection-card" key={w.id}>
              <div className="collection-card-top">
                <span className={"status-pill " + w.status}>
                  {STATUS_LABELS[w.status]}
                </span>
                <button
                  className="icon-button"
                  aria-label={"删除 " + w.original}
                  onClick={() => setDeleting(w.id)}
                >
                  <Icon name="trash" size={17} />
                </button>
              </div>
              <WordButton
                word={w.original}
                sentence={w.sentence}
                saved={w}
                className="collection-word"
                onClick={() => onOpen(w)}
              >
                {w.original}
              </WordButton>
              <p className="lemma">{w.lemma}</p>
              <p className={"meaning " + (!w.meaning ? "muted" : "")}>
                {w.meaning || "还没有释义，点击单词补充"}
              </p>
              <blockquote>{w.sentence}</blockquote>
              <div className="collection-card-bottom">
                <span>{w.sourceTitle}</span>
                <button className="text-button" onClick={() => onOpen(w)}>
                  编辑词卡 <Icon name="arrow" size={14} />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
      {deleting && (
        <div className="modal-backdrop">
          <section
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-title"
          >
            <h2 id="delete-title">删除这张词卡？</h2>
            <p>词卡与复习记录将从当前浏览器移除，阅读材料不受影响。</p>
            <div className="modal-actions">
              <button
                autoFocus
                className="button secondary"
                onClick={() => setDeleting(null)}
              >
                取消
              </button>
              <button
                className="button danger"
                disabled={busy}
                onClick={() =>
                  void onDelete(deleting).then(() => setDeleting(null))
                }
              >
                确认删除
              </button>
            </div>
          </section>
        </div>
      )}
    </section>
  );
}
