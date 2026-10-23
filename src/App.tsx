import { useCallback, useEffect, useState } from "react";
import {
  DataLimitError,
  dueWords,
  normalizeWord,
  scheduleReview,
  type Backup,
  type LearningDocument,
  type Mastery,
  type WordCard,
} from "./domain";
import { learningStore } from "./storage";
import { Reader, type Selection } from "./components/Reader";
import { WordPanel } from "./components/WordPanel";
import { Library } from "./components/Library";
import { Review } from "./components/Review";
import { DataSettings } from "./components/DataSettings";
import { Icon } from "./components/Icon";
import { CaptureStudio } from "./components/CaptureStudio";
import type { SubtitleSnapshot } from "./components/SubtitleSentence";
type View = "capture" | "reader" | "library" | "review" | "settings";
export default function App() {
  const [view, setView] = useState<View>("reader");
  const [words, setWords] = useState<WordCard[]>([]);
  const [documents, setDocuments] = useState<LearningDocument[]>([]);
  const [current, setCurrent] = useState<LearningDocument | null>(null);
  const [subtitle, setSubtitle] = useState<SubtitleSnapshot>({
    text: "",
    frozen: false,
    sourceTitle: "共享字幕",
  });
  const handleSubtitle = useCallback((value: SubtitleSnapshot) => {
    setSubtitle(value);
    setSelection(null);
  }, []);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [now, setNow] = useState(Date.now());
  async function load() {
    const [w, d] = await Promise.all([
      learningStore.getWords(),
      learningStore.getDocuments(),
    ]);
    setWords(w);
    setDocuments(d.sort((a, b) => b.updatedAt - a.updatedAt));
    setCurrent(
      (previous) =>
        d.find((document) => document.id === previous?.id) ?? d[0] ?? null,
    );
    return d;
  }
  async function initialize() {
    setLoading(true);
    setError("");
    try {
      const d = await load();
      setCurrent(d[0] ?? null);
    } catch {
      setError(
        "无法访问本地数据库。请允许此网站保存数据，检查是否在受限或隐私模式，然后重试。",
      );
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    void initialize();
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 3500);
    return () => clearTimeout(timer);
  }, [toast]);
  async function action(operation: () => Promise<void>, message: string) {
    setBusy(true);
    setError("");
    try {
      await operation();
      await load();
      setNow(Date.now());
      setToast(message);
      return true;
    } catch (error) {
      setError(
        error instanceof DataLimitError
          ? error.message
          : "操作失败，数据未确认保存。可能是存储空间不足或浏览器禁止写入，请保留当前内容并检查设置后重试。",
      );
      return false;
    } finally {
      setBusy(false);
    }
  }
  async function saveDocument(title: string, text: string, id?: string) {
    const timestamp = Date.now();
    const old = documents.find((d) => d.id === id);
    const doc: LearningDocument = {
      id: old?.id ?? crypto.randomUUID(),
      title,
      text,
      kind: "text",
      createdAt: old?.createdAt ?? timestamp,
      updatedAt: timestamp,
    };
    return action(async () => {
      await learningStore.saveDocument(doc);
      setCurrent(doc);
    }, "阅读材料已保存在本机");
  }
  async function review(w: WordCard, status: Mastery) {
    await action(
      () => learningStore.saveWord(scheduleReview(w, status)),
      "复习进度已更新",
    );
  }
  const queue = dueWords(words, now);
  const mastered = words.filter((w) => w.status === "mastered").length;
  const nav: { id: View; name: string; icon: string; count?: number }[] = [
    { id: "reader", name: "阅读空间", icon: "book" },
    { id: "capture", name: "字幕学习", icon: "screen" },
    { id: "library", name: "我的词库", icon: "layers", count: words.length },
    { id: "review", name: "每日复习", icon: "repeat", count: queue.length },
  ];
  function navigate(id: View) {
    if (id === "capture" && id === view) return;
    setView(id);
    setSelection(null);
    setSubtitle({ text: "", frozen: false, sourceTitle: "共享字幕" });
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a
          className="brand"
          href="#"
          onClick={(e) => {
            e.preventDefault();
            navigate("reader");
          }}
        >
          <span className="brand-logo">”</span>
          <span>
            <strong>拾句英语</strong>
            <small>SentenceDock</small>
          </span>
        </a>
        <div className="nav-label">LEARNING WORKSPACE</div>
        <nav aria-label="主导航">
          {nav.map((n) => (
            <button
              key={n.id}
              aria-label={n.name}
              aria-current={view === n.id ? "page" : undefined}
              className={"nav-item " + (view === n.id ? "active" : "")}
              onClick={() => navigate(n.id)}
            >
              <Icon name={n.icon} />
              <span>{n.name}</span>
              {n.count !== undefined && <b>{n.count}</b>}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-quote">
            <Icon name="leaf" size={24} />
            <p>
              A sentence a day.
              <br />A world of possibilities.
            </p>
            <small>日拾一句，自有回响。</small>
          </div>
          <button
            aria-label="数据与设置"
            className={"nav-item " + (view === "settings" ? "active" : "")}
            aria-current={view === "settings" ? "page" : undefined}
            onClick={() => navigate("settings")}
          >
            <Icon name="settings" />
            <span>数据与设置</span>
          </button>
          <div className="sidebar-version">
            <i /> 本地优先 <span>V0.2</span>
          </div>
        </div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <div className="breadcrumb">
            我的学习空间 <span>/</span>
            <strong>
              {view === "settings"
                ? "数据与设置"
                : nav.find((n) => n.id === view)?.name}
            </strong>
          </div>
          <span className="local-indicator">
            <Icon name="lock" size={13} />
            <span>学习数据仅存本机</span>
            <i className="green-dot" />
          </span>
        </header>
        <main>
          <div className="dashboard-stats">
            <span className="today-label">
              <span className="sun-symbol">☼</span> 慢慢学，每天进步一点
            </span>
            <div className="stat">
              <Icon name="layers" size={17} />
              <strong>{words.length}</strong>
              <span>已收藏</span>
            </div>
            <div className="stat">
              <Icon name="clock" size={17} />
              <strong>{queue.length}</strong>
              <span>待复习</span>
            </div>
            <div className="stat">
              <Icon name="check" size={17} />
              <strong>{mastered}</strong>
              <span>已掌握</span>
            </div>
          </div>
          {error && (
            <div className="error-banner" role="alert">
              <Icon name="info" size={18} />
              <span>{error}</span>
              <button className="text-button" onClick={() => void initialize()}>
                重试读取
              </button>
              <button
                className="icon-button"
                aria-label="关闭错误提示"
                onClick={() => setError("")}
              >
                <Icon name="close" size={16} />
              </button>
            </div>
          )}
          {loading ? (
            <div className="large-empty" role="status">
              正在打开你的本地学习空间…
            </div>
          ) : (
            <>
              {view === "reader" && (
                <Reader
                  key={current ? "loaded" : "empty"}
                  documents={documents}
                  current={current}
                  words={words}
                  busy={busy}
                  onSave={saveDocument}
                  onSelect={setSelection}
                  onDocument={setCurrent}
                  selected={
                    selection ? normalizeWord(selection.word) : undefined
                  }
                />
              )}
              {view === "capture" && (
                <CaptureStudio onSubtitle={handleSubtitle} />
              )}
              {view === "library" && (
                <Library
                  words={words}
                  busy={busy}
                  onOpen={(w) =>
                    setSelection({
                      word: w.original,
                      sentence: w.sentence,
                      sourceTitle: w.sourceTitle,
                    })
                  }
                  onDelete={async (id) => {
                    if (
                      await action(
                        () => learningStore.deleteWord(id),
                        "词卡已删除",
                      )
                    )
                      setSelection(null);
                  }}
                  onRead={() => navigate("reader")}
                />
              )}
              {view === "review" && (
                <Review
                  key={queue[0]?.id ?? "empty"}
                  queue={queue}
                  words={words}
                  busy={busy}
                  onReview={review}
                  onRead={() => navigate("reader")}
                />
              )}
              {view === "settings" && (
                <DataSettings
                  words={words}
                  documents={documents}
                  busy={busy}
                  onImport={(b: Backup) =>
                    action(
                      () => learningStore.importBackup(b),
                      "备份已合并到本机",
                    )
                  }
                  onExportError={setError}
                />
              )}
            </>
          )}
        </main>
        <footer className="app-footer">
          <span>SentenceDock · 拾起句子，停靠记忆。</span>
          <span>MADE FOR YOUR OWN PACE</span>
        </footer>
      </div>
      {!loading && (view === "reader" || view === "capture" || selection) && (
        <WordPanel
          selection={selection}
          subtitle={view === "capture" ? subtitle : undefined}
          onSubtitleSelect={setSelection}
          existing={words.find(
            (w) => w.id === normalizeWord(selection?.word ?? ""),
          )}
          busy={busy}
          onSave={(w) =>
            action(() => learningStore.saveWord(w), "词卡已保存到我的词库")
          }
          onClose={() => setSelection(null)}
        />
      )}
      {toast && (
        <div className="toast" role="status">
          <Icon name="check" size={18} />
          {toast}
        </div>
      )}
    </div>
  );
}
