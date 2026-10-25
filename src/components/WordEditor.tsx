import { useEffect, useRef, useState } from "react";
import {useSpeechPreparation} from "../speech/use-preparation";
import {
  STATUS_LABELS,
  normalizeWord,
  tokenize,
  type Mastery,
  type WordCard,
} from "../domain";
import {
  dictionaryMeaning,
  primaryChineseEntries,
  lookupWord,
  type DictionaryResult,
} from "../dictionary";
import type { Selection } from "./Reader";
import { PronounceButton } from "./PronounceButton";
import { Icon } from "./Icon";
import {
  lookupWordDetails,
  declaredLemmas,
  groupChineseSenses,
  type WordDetails,
} from "../word-details";
import { AccentPronunciation } from "./AccentPronunciation";
import {
  EnglishDefinitions,
  ContextExplanation,
  DictionaryExamples,
  ExtendedLearning,
  DictionarySources,
  sourceTranslation,
} from "./WordKnowledge";
import {recordMissingWord} from "../missing-words";
import { HelpTip } from "./Hint";
interface Props {
  selection: Selection;
  existing?: WordCard;
  busy: boolean;
  onSave: (card: WordCard) => Promise<boolean>;
  lookup?: typeof lookupWord;
  detailsLookup?: typeof lookupWordDetails;
  hideSourceSentence?:boolean;
}
export function WordEditor({
  selection,
  existing,
  busy,
  onSave,
  lookup = lookupWord,
  detailsLookup = lookupWordDetails,
  hideSourceSentence=false,
}: Props) {
  const neighbors=tokenize(selection.sentence).filter(token=>token.word).map(token=>token.text);
  const at=neighbors.findIndex(word=>normalizeWord(word)===normalizeWord(selection.word));
  useSpeechPreparation([selection.word,...neighbors.slice(at+1,at+2)],selection.sentence);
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
  const [details, setDetails] = useState<WordDetails | null>(null);
  const [detailsError, setDetailsError] = useState(false);
  const rootsKey = JSON.stringify(result?.lemmas ?? []);
  useEffect(() => {
    let active = true;
    setDetailsError(false);
    detailsLookup(selection.word, JSON.parse(rootsKey))
      .then((value) => {
        if (active) {
          setDetails(value);
          if (!manualLemma.current) {
            const declared = declaredLemmas(
              value.entries.filter(
                (entry) =>
                  normalizeWord(entry.word) === normalizeWord(selection.word),
              ),
            );
            const candidates = [...new Set([...declared, ...value.lemmas].map(normalizeWord))];
            if (candidates.length === 1) setLemma(candidates[0]);
          }
        }
      })
      .catch(() => {
        if (active) setDetailsError(true);
      });
    return () => {
      active = false;
    };
  }, [selection.word, detailsLookup, rootsKey]);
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
        // Do not present visibly unexpanded source templates as reliable Chinese definitions.
        const usable = {
          ...value,
          entries: value.entries
            .map((entry) => ({
              ...entry,
              senses: entry.senses.filter(
                (sense) => !/Template:|模板:|\{\{|\}\}/i.test(sense.gloss),
              ),
            }))
            .filter((entry) => entry.senses.length),
        };
        if(!usable.entries.length)recordMissingWord(selection.word);
        setResult(usable);
        setLoading(false);
        if (!manualMeaning.current) {
          const automatic = dictionaryMeaning(usable);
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
  const groups = groupChineseSenses(result?primaryChineseEntries(result):[]);
  const rootGroups=groupChineseSenses(result?.entries.filter(e=>normalizeWord(e.word)!==normalizeWord(selection.word))??[]);
  const translation = sourceTranslation(details, selection.sentence);
  return (
    <form
      className="word-form full-word-card"
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <div className="word-topline">
        <span className="collection-state">
          {existing ? "已收藏" : "未收藏"}
        </span>
        <span className={"status-pill " + status}>{STATUS_LABELS[status]}</span>
      </div>
      <h2>{selection.word}</h2>
      <AccentPronunciation
        word={selection.word}
        details={details}
        loading={!details && !detailsError}
        error={detailsError}
      />
      <section
        className="knowledge-section chinese-definitions"
        aria-label="离线词典结果"
      >
        <h3>中文释义</h3>
        {existing?.meaning && existing.meaningOrigin!=="dictionary" && <div className="saved-chinese"><strong>我的释义</strong><p>{existing.meaning}</p></div>}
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
        ) : !groups.length ? (
          <p>未收录可靠中文释义，请手动填写。</p>
        ) : (
          groups.map((group, i) => {
            const render = (
              sense: (typeof group.senses)[number],
              j: number,
            ) => (
              <li key={j}>
                <span>{sense.gloss}</span>
                {sense.contextPreferred && <small>语境参考</small>}
                <button
                  type="button"
                  className="text-button sense-use"
                  aria-label={"填入释义：" + sense.gloss}
                  onClick={() => useSense(sense.gloss)}
                >
                  填入笔记
                </button>
              </li>
            );
            return (
              <article className="meaning-group" key={i}>
                <div>
                  <span className="pos-badge" title={group.label}>{group.label.replace(/[\u4e00-\u9fff].*$/, "").trim()||group.label}</span>
                  {normalizeWord(group.word) !==
                    normalizeWord(selection.word) && (
                    <strong>{group.word}</strong>
                  )}
                </div>
                <ol>{group.senses.slice(0, 3).map(render)}</ol>
                {group.senses.length > 3 && (
                  <details>
                    <summary>其余 {group.senses.length - 3} 条释义</summary>
                    <ol>{group.senses.slice(3).map(render)}</ol>
                  </details>
                )}
              </article>
            );
          })
        )}
        {existing?.meaning&&existing.meaningOrigin==="dictionary"&&<details className="previous-auto-meaning"><summary>之前保存的自动释义</summary><p>{existing.meaning}</p>{result&&dictionaryMeaning(result)&&dictionaryMeaning(result)!==existing.meaning&&<button type="button" className="text-button" onClick={()=>{manualMeaning.current=true;setMeaning(dictionaryMeaning(result));setOrigin("dictionary");}}>采用当前词形释义</button>}</details>}
        {result?.expansions.length ? (
          <p>
            缩写展开：{result.expansions.join(" / ")}
            {result.expansions.length > 1 ? "（存在歧义）" : ""}
          </p>
        ) : null}
        {currentPhonetics.length > 0 && (
          <details className="unscoped-ipa">
            <summary>未标注地域的原词库音标</summary>
            {currentPhonetics.map((p) => (
              <span key={p}>{p}</span>
            ))}
            <p>不据此判断美音或英音。</p>
          </details>
        )}
      </section>

      {detailsError && (
        <p role="status" className="knowledge-note">
          扩展资料暂时不可用，已有词库与手动编辑仍可使用。请确认本地服务正常后重新打开词卡。
        </p>
      )}
      {!hideSourceSentence&&<section className="knowledge-section source-quote" aria-label="来源句子">
        <h3>来源句子</h3>
        <blockquote>{selection.sentence}</blockquote>
        {translation ? (
          <p lang="zh">{translation}</p>
        ) : (
          <p className="knowledge-note">暂无可靠中文翻译</p>
        )}
        <small>— {selection.sourceTitle}</small>
        <PronounceButton word={selection.sentence} compact />
      </section>}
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
      <details className="knowledge-section supplementary"><summary>例句与语境</summary>
      <details className="knowledge-section"><summary>语境线索</summary><ContextExplanation details={details} sentence={selection.sentence} note={result?.contextMatched ? result.contextNote : undefined}/></details>
      <details className="knowledge-section"><summary>词典例句</summary><DictionaryExamples details={details} /></details>
      <details className="knowledge-section"><summary>英文释义</summary><EnglishDefinitions details={details} /></details>
      </details>
      <details className="knowledge-section supplementary"><summary>原形与拓展</summary>
      <details className="knowledge-section root-reference"><summary>原形与词义参考</summary>      {lemma && normalizeWord(lemma) !== normalizeWord(selection.word) && (
        <p className="word-lemma">
          原形 / 展开：<strong>{lemma}</strong>
        </p>
      )}
      {details?.lemmas.length &&
      normalizeWord(lemma) === normalizeWord(selection.word) ? (
        <p className="word-lemma">
          词典原形候选：<strong>{details.lemmas.join(" / ")}</strong>
        </p>
      ) : null}
{rootGroups.map((g,i)=><p key={i}>{g.word} · {g.label}：{g.senses.map(s=>s.gloss).join('；')}</p>)}</details>
      <ExtendedLearning details={details} onPhrase={async phrase=>{
        const now=Date.now();const result=await lookup(phrase,selection.sentence).catch(()=>null);
        const card:WordCard={id:normalizeWord(phrase),original:phrase,lemma:normalizeWord(phrase),meaning:result?dictionaryMeaning(result):"",meaningOrigin:"dictionary",dictionarySource:"Wiktionary contributors; CC BY-SA 4.0",sentence:selection.sentence,sourceTitle:selection.sourceTitle,status:"new",createdAt:now,updatedAt:now,dueAt:now,reviews:0};
        await onSave(card);
      }}/>
      </details>
      <details className="knowledge-section manual-notes"><summary>编辑释义与学习状态</summary>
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
      </details>
        <button className="button primary full" disabled={busy} type="submit">
          <Icon name={existing ? "check" : "plus"} size={18} />
          {existing ? "保存词卡修改" : "收藏到我的词库"}
        </button>
      <DictionarySources word={selection.word} />
    </form>
  );
}
