import { useState } from "react";
import {
  MAX_TEXT,
  normalizeWord,
  splitSentences,
  tokenize,
  type LearningDocument,
  type WordCard,
} from "../domain";
import { Icon } from "./Icon";
export interface Selection {
  word: string;
  sentence: string;
  sourceTitle: string;
}
interface Props {
  documents: LearningDocument[];
  current: LearningDocument | null;
  words: WordCard[];
  busy: boolean;
  onSave: (title: string, text: string, id?: string) => Promise<boolean>;
  onSelect: (selection: Selection) => void;
  onDocument: (doc: LearningDocument) => void;
  selected?: string;
}
const example =
  "A little progress, every day.\n\nLearning a language is a journey of small discoveries. A familiar word can open the door to an unfamiliar world. You do not need to understand everything at once.\n\nCollect the sentences that speak to you. Give new words a little attention, and return to them tomorrow. Small steps can take you a long way.";
export function Reader({
  documents,
  current,
  words,
  busy,
  onSave,
  onSelect,
  onDocument,
  selected,
}: Props) {
  const [editing, setEditing] = useState(!current);
  const [editingId, setEditingId] = useState<string | undefined>(current?.id);
  const [title, setTitle] = useState(current?.title ?? "");
  const [text, setText] = useState(current?.text ?? "");
  const [error, setError] = useState("");
  const sentences = splitSentences(current?.text ?? "");
  const saved = new Set(words.map((w) => w.id));
  function edit(fresh = false) {
    setEditingId(fresh ? undefined : current?.id);
    setTitle(fresh ? "" : (current?.title ?? ""));
    setText(fresh ? "" : (current?.text ?? ""));
    setEditing(true);
    setError("");
  }
  async function start() {
    if (!text.trim() || !/[a-zA-Z]/.test(text)) {
      setError("请输入包含英文单词的文本，再开始阅读。");
      return;
    }
    if (await onSave(title.trim() || "未命名阅读", text.trim(), editingId))
      setEditing(false);
  }
  return (
    <div className="reader-layout">
      <section className="reader-main">
        <div className="section-eyebrow">
          <span className="tiny-line" /> YOUR DAILY DISCOVERY
        </div>
        <div className="page-heading">
          <div>
            <h1>
              把遇见的英语，
              <br />
              <em>变成自己的。</em>
            </h1>
            <p>从一句开始，让每次阅读都有收获。</p>
          </div>
          <span className="heading-mark" aria-hidden="true">
            Aa<span>✳</span>
          </span>
        </div>
        <div className="reading-toolbar">
          <div className="tab-active">
            <Icon name="book" size={17} /> 文本阅读
          </div>
          <span className="subtle">TEXT STUDIO</span>
          <button className="text-button" onClick={() => edit(true)}>
            <Icon name="plus" size={16} />
            新建材料
          </button>
        </div>
        {editing ? (
          <div className="editor-card">
            <div className="card-title">
              <span className="step">01</span>
              <div>
                <h2>今天，想读点什么？</h2>
                <p>粘贴你有权使用的英语内容，把它变成学习材料。</p>
              </div>
            </div>
            <label className="field-label" htmlFor="source-title">
              材料标题 <span>选填</span>
            </label>
            <input
              id="source-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={200}
              placeholder="例如：今天读到的一篇好文章"
            />
            <label className="field-label" htmlFor="source-text">
              英语文本
            </label>
            <textarea
              id="source-text"
              className="source-input"
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                setError("");
              }}
              maxLength={MAX_TEXT}
              placeholder={
                "Paste your English text here…\n\n一段文章、几句笔记，或你喜欢的一句话。"
              }
            />
            <div className="input-meta">
              <span>
                <Icon name="lock" size={13} /> 内容仅保存在当前浏览器
              </span>
              <span>{text.length.toLocaleString()} / 100,000</span>
            </div>
            {error && (
              <p className="inline-error" role="alert">
                {error}
              </p>
            )}
            <div className="editor-actions">
              <button
                className="text-button"
                onClick={() => {
                  setTitle("Small steps, a wider world");
                  setText(example);
                  setError("");
                }}
              >
                试读一段原创文本 <Icon name="arrow" size={15} />
              </button>
              <div>
                {current && (
                  <button
                    className="button secondary"
                    onClick={() => setEditing(false)}
                  >
                    取消
                  </button>
                )}
                <button
                  className="button primary"
                  disabled={busy}
                  onClick={() => void start()}
                >
                  开始阅读 <Icon name="arrow" size={18} />
                </button>
              </div>
            </div>
          </div>
        ) : (
          current && (
            <article className="article-card">
              <div className="article-meta">
                <span>
                  <i className="green-dot" /> 正在阅读 · {sentences.length} 句
                </span>
                <button className="text-button" onClick={() => edit()}>
                  <Icon name="edit" size={15} />
                  编辑文本
                </button>
              </div>
              <h2>{current.title}</h2>
              <p className="reading-hint">
                点击任意英文单词，收进你的学习词库。
              </p>
              <div className="sentences">
                {sentences.map((sentence, index) => (
                  <div className="sentence-row" key={index}>
                    <span className="sentence-number">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <p>
                      {tokenize(sentence).map((token, i) =>
                        token.word ? (
                          <button
                            className={[
                              "word-token",
                              saved.has(normalizeWord(token.text))
                                ? "saved"
                                : "",
                              selected === normalizeWord(token.text)
                                ? "selected"
                                : "",
                            ].join(" ")}
                            key={i}
                            onClick={() =>
                              onSelect({
                                word: token.text,
                                sentence,
                                sourceTitle: current.title,
                              })
                            }
                            aria-label={"学习单词 " + token.text}
                          >
                            {token.text}
                          </button>
                        ) : (
                          <span key={i}>{token.text}</span>
                        ),
                      )}
                    </p>
                  </div>
                ))}
              </div>
              <div className="article-end">
                <span /> ONE SENTENCE AT A TIME <span />
              </div>
            </article>
          )
        )}
        {documents.length > 0 && (
          <div className="saved-materials">
            <label htmlFor="material-select">我的阅读材料</label>
            <select
              id="material-select"
              value={current?.id ?? ""}
              onChange={(e) => {
                const d = documents.find((d) => d.id === e.target.value);
                if (d) {
                  onDocument(d);
                  setEditing(false);
                }
              }}
            >
              {!current && <option value="">选择材料</option>}
              {documents.map((d) => (
                <option value={d.id} key={d.id}>
                  {d.title}
                </option>
              ))}
            </select>
            <span>{documents.length} 篇 · 本地保存</span>
          </div>
        )}
        <div className="reading-footer">
          <span className="footer-symbol">“</span>
          <p>
            不必一次记住所有。
            <br />
            <strong>每拾起一句，世界就清晰一点。</strong>
          </p>
          <span className="footer-leaf">
            <Icon name="leaf" size={36} />
          </span>
        </div>
      </section>
      <aside className="reader-note">
        <div className="note-caption">你的随身学习角</div>
        <p>
          让好奇心，
          <br />
          多停留一会儿。
        </p>
        <div className="note-line" />
        <small>
          读到陌生的单词？
          <br />
          点一下，就从这里开始。
        </small>
      </aside>
    </div>
  );
}
