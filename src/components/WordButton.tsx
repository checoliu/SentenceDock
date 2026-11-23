import { useEffect, useState, type ButtonHTMLAttributes } from "react";
import { lookupWord, type DictionaryResult } from "../dictionary";
import {buildWordPresentation,formatLearningPOS} from "../word-presentation";
import {lookupWordDetails,type WordDetails} from "../word-details";
import { Hint } from "./Hint";
interface PreviewProps {
  word: string;
  sentence: string;
  saved?: { meaning: string; lemma: string };
  lookup?: typeof lookupWord;
  detailsLookup?: typeof lookupWordDetails;
}
function brief(text: string) {
  const compact = text.replace(/\s+/g, " ").trim();
  return compact.length > 80 ? compact.slice(0, 79) + "…" : compact;
}
function WordPreview({
  word,
  sentence,
  saved,
  lookup = lookupWord,
  detailsLookup = lookupWordDetails,
}: PreviewProps) {
  const [result, setResult] = useState<DictionaryResult | null>(null),
    [error, setError] = useState(false),[details,setDetails]=useState<WordDetails|null>(null);
  useEffect(() => {
    let active = true;
    lookup(word, sentence)
      .then((value) => {
        if (active) setResult(value);
      })
      .catch(() => {
        if (active) setError(true);
      });
    detailsLookup(word).then(value=>{if(active)setDetails(value);}).catch(()=>{});
    return () => {
      active = false;
    };
  }, [word, sentence, lookup, detailsLookup]);
  const presentation=result?buildWordPresentation(result,details,sentence):null;
  const previewGroups=presentation?(presentation.precision.core.length?presentation.precision.core:presentation.precision.common.length?presentation.precision.common:presentation.precision.special):[];
  const definitions =
    previewGroups.flatMap((group) =>
      group.concepts.map(
        (s) => `${formatLearningPOS(group.pos,s.senses[0]?.tags,group.label)} ${s.label?'〔'+s.label+'〕':''}${s.text}`,
      ),
    ) ?? [];
  const lemma =
    saved?.lemma ||
    (result?.expansions.length
      ? result.expansions.join(" / ")
      : result?.lemmas.join(" / ") || (result?.entries.length ? word : ""));
  return (
    <div className="word-preview">
      <strong>{word}</strong>
      {saved ? (
        <p>{brief(saved.meaning) || "未填写释义"}</p>
      ) : result ? (
        <p>
          {definitions.length ? brief(definitions[0]) : presentation?.groups.length?"暂无已核实的常用释义":"未收录可靠中文释义"}
        </p>
      ) : (
        <p>{error ? "本地词典暂不可用" : "正在查词…"}</p>
      )}
      {saved && result?.entries.length ? (
        <small>
          {[...new Set(result.entries.map((e) => formatLearningPOS(e.pos)))]
            .slice(0, 2)
            .join(" / ")}
        </small>
      ) : null}
      {lemma && <small>原形：{brief(lemma)}</small>}
    </div>
  );
}
export function WordButton({
  word,
  sentence,
  saved,
  lookup,
  detailsLookup,
  children,
  ...props
}: PreviewProps & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <Hint
      enabled={!props.disabled}
      className="word-hint-anchor"
      content={
        <WordPreview
          key={word + "|" + sentence}
          word={word}
          sentence={sentence}
          saved={saved}
          lookup={lookup}
          detailsLookup={detailsLookup}
        />
      }
    >
      <button type="button" {...props}>
        {children ?? word}
      </button>
    </Hint>
  );
}
