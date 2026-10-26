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
  lookupWord,
  type DictionaryResult,
} from "../dictionary";
import type { Selection } from "./Reader";
import { PronounceButton } from "./PronounceButton";
import { Icon } from "./Icon";
import {
  lookupWordDetails,
  declaredLemmas,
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
import {type LearningSense,dictionaryCitation,buildWordPresentation,hasExtendedLearning,validLearningText,inflectionLabels} from '../word-presentation';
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
  hideSourceSentence: _hideSourceSentence=false,
}: Props) {
  const neighbors=tokenize(selection.sentence).filter(token=>token.word).map(token=>token.text);
  const at=neighbors.findIndex(word=>normalizeWord(word)===normalizeWord(selection.word));
  useSpeechPreparation([selection.word,...neighbors.slice(at+1,at+2)],selection.sentence,[],10);
  const [lemma, setLemma] = useState(
    existing?.lemma ?? normalizeWord(selection.word),
  );
  const [meaning, setMeaning] = useState(existing?.meaning ?? "");
  const [origin, setOrigin] = useState<"manual" | "dictionary">(
    existing?.meaningOrigin ?? "manual",
  );
  const [saving,setSaving]=useState(false),[saveFailure,setSaveFailure]=useState("");
  const [chosenSense,setChosenSense]=useState<string|null>(null);
  const [chosenPOS,setChosenPOS]=useState<string|undefined>();
  const [dictionarySource,setDictionarySource]=useState(existing?.dictionarySource??"https://zh.wiktionary.org/ (CC BY-SA 4.0; Kaikki 2026-10-01)");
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
        if(buildWordPresentation(usable,null,selection.sentence).missingChinese)recordMissingWord(selection.word);
        setResult(usable);
        setLoading(false);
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
  useEffect(()=>{if(result&&!manualMeaning.current){const automatic=dictionaryMeaning(result,details,selection.sentence);setMeaning(automatic);setOrigin(automatic?"dictionary":"manual");setDictionarySource(dictionaryCitation(result,details,selection.sentence));}},[result,details,selection.sentence]);
  function useSense(sense: LearningSense,label:string,pos:string) {
    const text=label+" "+sense.gloss;
    setChosenSense(text);
    setChosenPOS(pos);
    setDictionarySource(sense.sourceId+"; CC BY-SA 4.0");
    manualMeaning.current = true;
    setMeaning(text.slice(0, 2000));
    setOrigin("dictionary");
    if (differentSource) setAdoptSource(true);
  }
  async function save() {
    if (!lemma.trim() || saving || busy) return;
    // A fast save may precede passive autofill effects; derive the same sourced default here.
    const defaultMeaning=!manualMeaning.current&&result?dictionaryMeaning(result,details,selection.sentence):undefined;
    const savedOrigin=defaultMeaning?"dictionary":origin;
    const savedCitation=defaultMeaning&&result?dictionaryCitation(result,details,selection.sentence):dictionarySource;
    const now = Date.now();
    const card: WordCard = {
      id: normalizeWord(selection.word),
      original: selection.word,
      lemma: lemma.trim(),
      meaning: (defaultMeaning??meaning).trim(),
      meaningOrigin: savedOrigin,
      ...(savedOrigin === "dictionary" || existing?.dictionarySource
        ? {
            dictionarySource:savedCitation,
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
    setSaveFailure("");setSaving(true);
    try{if(!await onSave(card))setSaveFailure("暂未确认保存成功，请保留输入并重试。");}
    catch{setSaveFailure("保存出现问题，请保留输入并重试。");}
    finally{setSaving(false);}
  }
  const currentPhonetics = [
    ...new Set(
      result?.entries
        .filter((e) => normalizeWord(e.word) === normalizeWord(selection.word))
        .flatMap((e) => e.phonetics) ?? [],
    ),
  ];
  const model=buildWordPresentation(result,details,selection.sentence,existing?.meaningOrigin!=="dictionary"?existing?.meaning:undefined);
  const groups=model.groups,learningDetails=model.details;
  const translation=sourceTranslation(learningDetails,selection.sentence);
  const hasExamples=learningDetails?.entries.some(e=>e.senses.some(s=>s.examples.length));
  const hasEnglish=learningDetails?.entries.some(e=>e.senses.length);
  const rootWords=[...new Set([...(model.inflections.map(f=>f.root)),...(details?.lemmas??[]),...(lemma&&normalizeWord(lemma)!==normalizeWord(selection.word)?[lemma]:[])])].filter(w=>validLearningText(w)&&normalizeWord(w)!==normalizeWord(selection.word));
  const hasExtensions=hasExtendedLearning(learningDetails)||rootWords.length>0;
  return (
    <form
      className="word-form full-word-card"
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <div className="word-card-scroll">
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
        preferredPOS={chosenPOS}
        unconfirmed={!chosenPOS}
      />
      {loading&&<p role="status" className="lookup-state">正在读取本机词典…</p>}
      {error&&<div role="alert"><p>{error}</p><button type="button" className="text-button" onClick={()=>setAttempt(n=>n+1)}>重试词典</button></div>}
      {!loading&&!error&&model.missingChinese&&<p className="missing-meaning">未收录可靠中文释义，请手动填写。</p>}
      {(groups.length>0||model.manual.trim())&&<section className="knowledge-section chinese-definitions" aria-label="离线词典结果"><h3>中文释义</h3>

      {chosenSense&&<div className="saved-chinese" aria-label="本次选择的句义"><strong>当前句义（由我选择）</strong><p>{chosenSense}</p><small>保存词卡后保留此选择。</small></div>}
      {!chosenSense&&existing?.meaning&&existing.meaningOrigin==="dictionary"&&<div className="saved-chinese" aria-label="已保存的学习释义"><strong>此词卡已保存的释义</strong><p>{existing.meaning}</p></div>}
      {model.manual.trim()&&<div className="saved-chinese"><strong>我的释义</strong><p>{model.manual}</p></div>}
      {!chosenSense&&groups.reduce((n,g)=>n+g.senses.length,0)>1&&<p role="status" className="knowledge-note">多义词候选，不自动确定当前句义；可选用一项保存。</p>}
      {groups.map((group,i)=><article className="meaning-group" key={i}><span className="pos-badge" title={group.pos}>{group.label}</span><div className="meaning-content"><ol>{group.senses.slice(0,3).map((sense,j)=><li key={j}><span>{sense.gloss}</span><button type="button" className="text-button sense-use" aria-label={'填入释义：'+sense.gloss} aria-pressed={chosenSense===group.label+" "+sense.gloss} onClick={()=>useSense(sense,group.label,group.pos)}>选用</button></li>)}</ol>{group.senses.length>3&&<details><summary>其余 {group.senses.length-3} 条释义</summary><ol>{group.senses.slice(3).map((sense,j)=><li key={j}>{sense.gloss}<button type="button" className="text-button sense-use" aria-label={'填入释义：'+sense.gloss} aria-pressed={chosenSense===group.label+" "+sense.gloss} onClick={()=>useSense(sense,group.label,group.pos)}>选用</button></li>)}</ol></details>}</div></article>)}
      {inflectionLabels(model.inflections).length>0&&<p className="inflection-note">{inflectionLabels(model.inflections).map(f=>f.root+' 的'+f.label).join('；')}</p>}
      </section>}
      {(Boolean(existing?.meaning&&existing.meaningOrigin==="dictionary")||Boolean(result?.expansions.length)||currentPhonetics.length>0)&&<div className="word-secondary-data">
        {existing?.meaning&&existing.meaningOrigin==="dictionary"&&<details className="previous-auto-meaning"><summary>已保存的词典释义（不自动重判语境）</summary>{result&&dictionaryMeaning(result,details,selection.sentence)&&dictionaryMeaning(result,details,selection.sentence)!==existing.meaning&&<button type="button" className="text-button" onClick={()=>{manualMeaning.current=true;setMeaning(dictionaryMeaning(result,details,selection.sentence));setOrigin("dictionary");setDictionarySource(dictionaryCitation(result,details,selection.sentence));setChosenSense(null);setChosenPOS(undefined);}}>采用当前词形释义</button>}</details>}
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
      </div>}

      {detailsError && (
        <p role="status" className="knowledge-note">
          扩展资料暂时不可用，已有词库与手动编辑仍可使用。请确认本地服务正常后重新打开词卡。
        </p>
      )}
      {selection.sentence.trim()&&<section className="knowledge-section source-quote" aria-label="来源句子"><h3>来源句子</h3><blockquote>{selection.sentence}</blockquote>{translation&&<p lang="zh">{translation}</p>}{selection.sourceTitle&&<small>— {selection.sourceTitle}</small>}<PronounceButton word={selection.sentence} compact quietPreparation/></section>}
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
      {(hasExamples||hasEnglish||model.context)&&<details className="knowledge-section supplementary"><summary>例句与释义</summary>
      {model.context&&<ContextExplanation details={learningDetails} sentence={selection.sentence}/>}
      {hasExamples&&<DictionaryExamples details={learningDetails}/>}
      {hasEnglish&&<EnglishDefinitions details={learningDetails}/>}
      </details>}
      {hasExtensions&&<details className="knowledge-section supplementary"><summary>原形与拓展</summary>
      {rootWords.length>0&&<p className="word-lemma">词典原形候选：<strong>{rootWords.join(' / ')}</strong></p>}
      {hasExtendedLearning(learningDetails)&&<ExtendedLearning details={learningDetails} onPhrase={async phrase=>{
        const now=Date.now(),found=await lookup(phrase,selection.sentence).catch(()=>null);
        await onSave({id:normalizeWord(phrase),original:phrase,lemma:normalizeWord(phrase),meaning:found?dictionaryMeaning(found):"",meaningOrigin:"dictionary",dictionarySource:"Wiktionary contributors; CC BY-SA 4.0",sentence:selection.sentence,sourceTitle:selection.sourceTitle,status:"new",createdAt:now,updatedAt:now,dueAt:now,reviews:0});
      }}/>}</details>}
      <div className="word-card-actions">
      <details className="knowledge-section manual-notes"><summary>{groups.length||model.manual?"编辑释义与学习状态":"添加中文释义"}</summary>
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
            setChosenSense(null);setChosenPOS(undefined);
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
      </div>
      <DictionarySources word={selection.word} />
      </div>
      <footer className="word-card-footer" role="group" aria-label="词卡操作">
        {saveFailure&&<p role="alert" className="word-save-error">{saveFailure}</p>}
        <button className="button primary" disabled={busy||saving} aria-busy={saving} type="submit">
          <Icon name={existing ? "check" : "plus"} size={18} />
          {existing ? "保存词卡修改" : "收藏到我的词库"}
        </button>
      </footer>
    </form>
  );
}
