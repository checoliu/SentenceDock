import { splitSentences, tokenize } from "../domain";
import { WordButton } from "./WordButton";
import type { Selection } from "./Reader";
export interface SubtitleSnapshot {
  text: string;
  frozen: boolean;
  sourceTitle: string;
}
export function SubtitleSentence({
  subtitle,
  onSelect,
  allowLiveSelection=false,
}: {
  subtitle: SubtitleSnapshot;
  onSelect?: (selection: Selection) => void;
  allowLiveSelection?:boolean;
}) {
  return (
    <section className="subtitle-sentence" aria-label="当前字幕学习句子">
      <div className="dictionary-heading">
        <strong>
          {subtitle.frozen ? "已冻结 · 点击单词" : allowLiveSelection ? "实时字幕 · 点击查词" : "实时字幕 · 冻结后学习"}
        </strong>
      </div>
      {subtitle.text ? (
        splitSentences(subtitle.text).map((sentence, i) => (
          <p key={i}>
            {tokenize(sentence).map((token, j) =>
              token.word ? (
                <WordButton
                  word={token.text}
                  sentence={sentence}
                  className="word-token"
                  type="button"
                  key={j}
                  disabled={!subtitle.frozen&&!allowLiveSelection}
                  aria-label={"学习字幕单词 " + token.text}
                  onClick={() =>
                    onSelect?.({
                      word: token.text,
                      sentence,
                      sourceTitle: subtitle.sourceTitle,
                    })
                  }
                >
                  {token.text}
                </WordButton>
              ) : (
                <span key={j}>{token.text}</span>
              ),
            )}
          </p>
        ))
      ) : (
        <p className="subtle">等待字幕；冻结后也可手动填写。</p>
      )}
      <small>{subtitle.sourceTitle}</small>
    </section>
  );
}
