import { useEffect, useState, type ButtonHTMLAttributes } from "react";
import { lookupWord, primaryChineseEntries, POS_LABELS, type DictionaryResult } from "../dictionary";
import { Hint } from "./Hint";
interface PreviewProps {
  word: string;
  sentence: string;
  saved?: { meaning: string; lemma: string };
  lookup?: typeof lookupWord;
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
}: PreviewProps) {
  const [result, setResult] = useState<DictionaryResult | null>(null),
    [error, setError] = useState(false);
  useEffect(() => {
    let active = true;
    lookup(word, sentence)
      .then((value) => {
        if (active) setResult(value);
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
    };
  }, [word, sentence, lookup]);
  const definitions =
    (result?primaryChineseEntries(result):[]).flatMap((entry) =>
      entry.senses.map(
        (s) => `${POS_LABELS[entry.pos] ?? entry.pos} · ${s.gloss}`,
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
          {definitions.length ? brief(definitions[0]) : "未收录可靠中文释义"}
        </p>
      ) : (
        <p>{error ? "本地词典暂不可用" : "正在查词…"}</p>
      )}
      {saved && result?.entries.length ? (
        <small>
          {[...new Set(result.entries.map((e) => POS_LABELS[e.pos] ?? e.pos))]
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
        />
      }
    >
      <button type="button" {...props}>
        {children ?? word}
      </button>
    </Hint>
  );
}
