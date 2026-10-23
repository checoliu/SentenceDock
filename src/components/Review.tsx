import { useState } from "react";
import type { Mastery, WordCard } from "../domain";
import { Icon } from "./Icon";
export function Review({
  queue,
  words,
  busy,
  onReview,
  onRead,
}: {
  queue: WordCard[];
  words: WordCard[];
  busy: boolean;
  onReview: (w: WordCard, status: Mastery) => Promise<void>;
  onRead: () => void;
}) {
  const [revealed, setRevealed] = useState(false);
  const current = queue[0];
  const upcoming = words
    .filter((w) => w.status !== "mastered" && w.dueAt !== null)
    .sort((a, b) => a.dueAt! - b.dueAt!)[0];
  return (
    <section className="wide-view review-view">
      <div className="section-eyebrow">A LITTLE PRACTICE, EVERY DAY</div>
      <div className="view-title">
        <div>
          <h1>
            温故，知新<span className="title-dot">.</span>
          </h1>
          <p>给记忆一点时间，也给自己一点耐心。</p>
        </div>
        <span className="count-label">{queue.length} 个待复习</span>
      </div>
      {current ? (
        <>
          <div className="review-progress">
            <span>本轮待复习</span>
            <span>{queue.length} 个</span>
          </div>
          <article className="review-card">
            <span className="review-eyebrow">你还记得这个词吗？</span>
            <h2>{current.original}</h2>
            <p className="lemma">词形 · {current.lemma}</p>
            <blockquote>{current.sentence}</blockquote>
            <small>摘自 {current.sourceTitle}</small>
            {revealed ? (
              <div className="review-answer">
                <span>你的释义</span>
                <p>
                  {current.meaning ||
                    "这张词卡尚未填写释义，可在我的词库中补充。"}
                </p>
              </div>
            ) : (
              <button
                className="button secondary reveal"
                onClick={() => setRevealed(true)}
              >
                查看我的释义 <Icon name="down" size={16} />
              </button>
            )}
          </article>
          {revealed && (
            <div className="review-ratings">
              <button
                disabled={busy}
                onClick={() => void onReview(current, "new")}
              >
                <span>再记一次</span>
                <small>10 分钟后复习</small>
              </button>
              <button
                disabled={busy}
                onClick={() => void onReview(current, "learning")}
              >
                <span>基本记住</span>
                <small>1 天后复习</small>
              </button>
              <button
                disabled={busy}
                onClick={() => void onReview(current, "mastered")}
              >
                <span>
                  <Icon name="check" size={16} />
                  已掌握
                </span>
                <small>移出复习队列</small>
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="large-empty">
          <div className="success-orbit">
            <Icon name={words.length ? "check" : "leaf"} size={36} />
          </div>
          <h2>
            {words.length ? "此刻的复习，已完成。" : "还没有待复习的单词。"}
          </h2>
          <p>
            {upcoming
              ? `下次复习：${new Date(upcoming.dueAt!).toLocaleString("zh-CN")}`
              : words.length
                ? "所有词卡都已掌握。继续阅读，遇见下一句。"
                : "收藏的生词会自动加入复习队列。从一句英语开始吧。"}
          </p>
          <button className="button primary" onClick={onRead}>
            继续阅读 <Icon name="arrow" size={16} />
          </button>
        </div>
      )}
      <div className="review-note">
        <Icon name="info" size={17} />
        <p>
          这是基础复习队列，按你的选择安排下一次时间。已掌握的词可在词库中重新设为待学习。
        </p>
      </div>
    </section>
  );
}
