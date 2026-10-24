import { useState, useEffect } from "react";
import {
  MAX_TEXT,
  normalizeWord,
  splitSentences,
  tokenize,
  type LearningDocument,
  type WordCard,
} from "../domain";
import {useSpeechPreparation} from "../speech/use-preparation";
import { Icon } from "./Icon";
import { WordButton } from "./WordButton";
import { HelpTip } from "./Hint";
export interface Selection {
  word: string;
  sentence: string;
  sourceTitle: string;
}
interface Props {
  embedded?:boolean;
  documents: LearningDocument[];
  current: LearningDocument | null;
  words: WordCard[];
  busy: boolean;
  onSave: (title: string, text: string, id?: string) => Promise<boolean>;
  onSelect: (selection: Selection) => void;
  onDocument: (doc: LearningDocument) => void;
  selected?: string;
  onCollectSentence?:(text:string,source:string)=>Promise<boolean>;
}
const example =
  "A little progress, every day.\n\nLearning a language is a journey of small discoveries. A familiar word can open the door to an unfamiliar world. You do not need to understand everything at once.\n\nCollect the sentences that speak to you. Give new words a little attention, and return to them tomorrow. Small steps can take you a long way.";
export function Reader({
  embedded=false,
  documents,
  current,
  words,
  busy,
  onSave,
  onSelect,
  onDocument,
  selected,
  onCollectSentence,
}: Props) {
  const [editing, setEditing] = useState(!current);
  const [editingId, setEditingId] = useState<string | undefined>(current?.id);
  const [title, setTitle] = useState(current?.title ?? "");
  const [text, setText] = useState(current?.text ?? "");
  const [error, setError] = useState("");
  const sentences = splitSentences(current?.text ?? "");
  const [focusedSentence,setFocusedSentence]=useState("");
  useEffect(()=>setFocusedSentence(""),[current?.id,current?.updatedAt]);
  const readingSentence=selected?undefined:focusedSentence||sentences[0];
  const readingAt=sentences.indexOf(readingSentence??"");
  useSpeechPreparation([],readingSentence,sentences.slice(readingAt+1,readingAt+2));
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
        <div className="view-title">
          <h1 className={embedded?"sr-only":undefined}>
            阅读空间{" "}
            <HelpTip label="点词学习说明">
              悬浮或聚焦单词查看简要释义；点击打开完整词卡。
            </HelpTip>
          </h1>
          <button className="text-button" onClick={() => edit(true)}>
            <Icon name="plus" size={16} />
            新建材料
          </button>
        </div>
        {editing ? (
          <div className="editor-card">
            <div className="card-title">
              <h2>输入英语文本</h2>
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
              placeholder={"粘贴你有权使用的英语文本…"}
            />
            <div className="input-meta">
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
              <div className="sentences">
                {sentences.map((sentence, index) => (
                  <div className="sentence-row" key={index}>
                    <span className="sentence-number">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <p onPointerEnter={()=>setFocusedSentence(sentence)} onFocusCapture={()=>setFocusedSentence(sentence)}>
                      {tokenize(sentence).map((token, i) =>
                        token.word ? (
                          <WordButton
                            word={token.text}
                            sentence={sentence}
                            saved={words.find(
                              (w) => w.id === normalizeWord(token.text),
                            )}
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
                          </WordButton>
                        ) : (
                          <span key={i}>{token.text}</span>
                        ),
                      )}
                    </p>
                    {onCollectSentence&&<button className="text-button excerpt-button" onClick={()=>void onCollectSentence(sentence,current.title)}>摘句</button>}
                  </div>
                ))}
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
            <span>{documents.length} 篇</span>
          </div>
        )}
      </section>
    </div>
  );
}
