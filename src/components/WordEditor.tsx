import { useEffect, useRef, useState } from "react";
import {
  STATUS_LABELS,
  normalizeWord,
  type Mastery,
  type WordCard,
} from "../domain";
import {
  dictionaryMeaning,
  lookupWord,
  POS_LABELS,
  type DictionaryResult,
} from "../dictionary";
import type { Selection } from "./Reader";
import { PronounceButton } from "./PronounceButton";
import { Icon } from "./Icon";
import { HelpTip } from "./Hint";
interface Props {
  selection: Selection;
  existing?: WordCard;
  busy: boolean;
  onSave: (card: WordCard) => Promise<boolean>;
  lookup?: typeof lookupWord;
}
export function WordEditor({
  selection,
  existing,
  busy,
  onSave,
  lookup = lookupWord,
}: Props) {
  const [lemma, setLemma] = useState(
    existing?.lemma ?? normalizeWord(selection.word),
  );
  const [meaning, setMeaning] = useState(existing?.meaning ?? "");
  const [origin, setOrigin] = useState<"manual" | "dictionary">(
    existing?.meaningOrigin ?? "manual",
  );
  const [status, setStatus] = useState<Mastery>(existing?.status ?? "new");
  const [result, setResult] = useState<DictionaryResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [adoptSource, setAdoptSource] = useState(false);
  const manualMeaning = useRef(Boolean(existing));
  const manualLemma = useRef(Boolean(existing));
  const differentSource = Boolean(
    existing &&
      (existing.sentence !== selection.sentence ||
        existing.sourceTitle !== selection.sourceTitle),
  );
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    lookup(selection.word, selection.sentence)
      .then((value) => {
        if (!active) return;
        setResult(value);
        setLoading(false);
        if (!manualMeaning.current) {
          const automatic = dictionaryMeaning(value);
          setMeaning(automatic);
          setOrigin(automatic ? "dictionary" : "manual");
        }
        if (!manualLemma.current) {
          if (value.expansions.length === 1) setLemma(value.expansions[0]);
          else if (value.lemmas.length === 1) setLemma(value.lemmas[0]);
        }
      })
      .catch(() => {
        if (active) {
          setLoading(false);
          setError(
            "本地词典加载失败。请确认本地服务器正常运行后重试，手动编辑仍然可用。",
          );
        }
      });
    return () => {
      active = false;
    };
  }, [selection.word, selection.sentence, lookup, attempt]);
  function useSense(text: string) {
    manualMeaning.current = true;
    setMeaning(text.slice(0, 2000));
    setOrigin("dictionary");
    if (differentSource) setAdoptSource(true);
  }
  async function save() {
    if (!lemma.trim()) return;
    const now = Date.now();
    const card: WordCard = {
      id: normalizeWord(selection.word),
      original: selection.word,
      lemma: lemma.trim(),
      meaning: meaning.trim(),
      meaningOrigin: origin,
      ...(origin === "dictionary" || existing?.dictionarySource
        ? {
            dictionarySource:
              "https://zh.wiktionary.org/ (CC BY-SA 4.0; Kaikki 2026-10-01)",
          }
        : {}),
      sentence:
        differentSource && !adoptSource
          ? existing!.sentence
          : selection.sentence,
      sourceTitle:
        differentSource && !adoptSource
          ? existing!.sourceTitle
          : selection.sourceTitle,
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
    await onSave(card);
  }
  const currentPhonetics = [
    ...new Set(
      result?.entries
        .filter((e) => normalizeWord(e.word) === normalizeWord(selection.word))
        .flatMap((e) => e.phonetics) ?? [],
    ),
  ];
  return (
    <form
      className="word-form"
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <div className="word-topline">
        <span className={"status-pill " + status}>{STATUS_LABELS[status]}</span>
      </div>
      <h2>{selection.word}</h2>
      <PronounceButton word={selection.word} />
      <section className="dictionary-result" aria-label="离线词典结果">
        <div className="dictionary-heading">
          <strong>离线英汉词典</strong>
          <span>Wiktionary</span>
        </div>
        {loading ? (
          <p role="status">正在读取本机词典…</p>
        ) : error ? (
          <div role="alert">
            <p>{error}</p>
            <button
              type="button"
              className="text-button"
              onClick={() => setAttempt((n) => n + 1)}
            >
              重试词典
            </button>
          </div>
        ) : (
          <>
            {currentPhonetics.length > 0 ? (
              <p className="current-ipa">{currentPhonetics.join(" · ")}</p>
            ) : (
              <p className="dictionary-missing">
                当前词形音标未收录；下列音标按词头分别标注。
              </p>
            )}
            {result?.expansions.length ? (
              <p className="dictionary-lemmas">
                缩写展开：{result.expansions.join(" / ")}
                {result.expansions.length > 1 ? "（存在歧义）" : ""}
              </p>
            ) : null}
            {result?.lemmas.length ? (
              <p className="dictionary-lemmas">
                {result.lemmas.length > 1 ? "可能原形" : "原形"}：
                {result.lemmas.join(" / ")}
              </p>
            ) : null}
            {!result?.entries.length ? (
              <p className="dictionary-missing">
                未收录可靠中文释义，请手动填写。
              </p>
            ) : (
              <>
                <p className="context-note">{result.contextNote}</p>
                <div className="dictionary-entries">
                  {result.entries.map((entry, i) => (
                    <article
                      key={entry.word + entry.pos + i}
                      className="dictionary-entry"
                    >
                      <div>
                        <strong>{entry.word}</strong>
                        <span>{POS_LABELS[entry.pos] ?? entry.pos}</span>
                      </div>
                      {normalizeWord(entry.word) !==
                        normalizeWord(selection.word) && (
                        <small>
                          {entry.phonetics.length
                            ? entry.phonetics.join(" · ")
                            : "该词头音标未收录"}
                        </small>
                      )}
                      <ol>
                        {entry.senses.map((sense, index) => (
                          <li
                            key={index}
                            className={
                              sense.contextPreferred ? "context-preferred" : ""
                            }
                          >
                            <span>{sense.gloss}</span>
                            {sense.contextPreferred && <small>语境参考</small>}
                            <button
                              type="button"
                              className="text-button"
                              aria-label={"填入释义：" + sense.gloss}
                              onClick={() => useSense(sense.gloss)}
                            >
                              填入
                            </button>
                          </li>
                        ))}
                      </ol>
                    </article>
                  ))}
                </div>
              </>
            )}
          </>
        )}
        <p className="dictionary-credit">
          维基词典贡献者 · CC BY-SA 4.0 ·{" "}
          <a href="/dictionary/NOTICE.md" target="_blank" rel="noreferrer">
            本地许可与来源
          </a>
        </p>
      </section>
      <label className="field-label" htmlFor="lemma">
        词形 / 原形 <span>可手动修正</span>
      </label>
      <input
        id="lemma"
        required
        value={lemma}
        maxLength={100}
        onChange={(e) => {
          manualLemma.current = true;
          setLemma(e.target.value);
        }}
      />
      <label className="field-label" htmlFor="meaning">
        中文释义{" "}
        <span>
          {origin === "dictionary" ? "词典填入，可编辑" : "手动笔记优先"}
        </span>
      </label>
      <textarea
        id="meaning"
        rows={3}
        value={meaning}
        maxLength={2000}
        onChange={(e) => {
          manualMeaning.current = true;
          setOrigin("manual");
          setMeaning(e.target.value);
        }}
        placeholder="写下你理解的词义…"
      />
      <div className="field-help">
        <HelpTip label="手动释义说明">
          已有笔记和手动修改优先，自动查词不会覆盖。
        </HelpTip>
      </div>
      <div className="source-quote">
        <span>当前点击的来源句子</span>
        <blockquote>{selection.sentence}</blockquote>
        <small>— {selection.sourceTitle}</small>
        <PronounceButton word={selection.sentence} compact />
      </div>
      {differentSource && (
        <div className="saved-source">
          <p>收藏词卡目前关联：{existing!.sourceTitle}</p>
          <blockquote>{existing!.sentence}</blockquote>
          <label>
            <input
              type="checkbox"
              checked={adoptSource}
              onChange={(e) => setAdoptSource(e.target.checked)}
            />
            将收藏来源更新为当前句子
          </label>
          <small>不勾选时，保存释义会保留原来的来源关联。</small>
        </div>
      )}
      <label className="field-label" htmlFor="mastery">
        掌握状态
      </label>
      <select
        id="mastery"
        value={status}
        onChange={(e) => setStatus(e.target.value as Mastery)}
      >
        {Object.entries(STATUS_LABELS).map(([key, label]) => (
          <option key={key} value={key}>
            {label}
          </option>
        ))}
      </select>
      <button className="button primary full" disabled={busy} type="submit">
        <Icon name={existing ? "check" : "plus"} size={18} />
        {existing ? "保存词卡修改" : "收藏到我的词库"}
      </button>
    </form>
  );
}
