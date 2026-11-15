import {useStartupDownload} from './speech/use-startup-download';
import {APP_VERSION} from './version';
import{LearningActivity}from'./components/LearningActivity';
import {OPEN_LEARNING_SOURCES,type LearningSourcesContext} from './learning-sources';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  DataLimitError,
  dueWords,
  normalizeWord,
  tokenize,
  scheduleReview,
  type Backup,
  type LearningDocument,
  type Mastery,
  type WordCard,
} from "./domain";
import {useSpeechPreparation} from "./speech/use-preparation";
import {wakeSpeechOutput} from "./speech/player";
import { learningStore } from "./storage";
import { Reader, type Selection } from "./components/Reader";
import { WordPanel } from "./components/WordPanel";
import { Library } from "./components/Library";
import { Review } from "./components/Review";
import { DataSettings } from "./components/DataSettings";
import { Icon } from "./components/Icon";
import {BrandIcon} from "./components/BrandIcon";
import {LearningDock} from './components/LearningDock';
import {FloatingLearning} from "./components/FloatingLearning";
import { CaptureStudio } from "./components/CaptureStudio";
import type { SubtitleSnapshot } from "./components/SubtitleSentence";
import {SubtitleHistory,type HistorySentence,type SubtitleObservation} from "./sentence-history";
import {sentenceStore,type SavedSentence} from "./sentence-store";
import {SentenceHistory,type HistoryActions} from "./components/SentenceHistory";
import {SentenceBook} from "./components/SentenceBook";
type View = "sentences" | "capture" | "reader" | "library" | "review" | "settings";
export default function App() {
  const [sourceContext,setSourceContext]=useState<LearningSourcesContext|null>(null);
  const sourcesPending=useRef(false);
  const [view, setView] = useState<View>("reader");
  const [captureVisited,setCaptureVisited]=useState(false);
  const [readingTab,setReadingTab]=useState<"articles"|"subtitles"|"sentences">("articles");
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
  }, []);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [loading, setLoading] = useState(true);
  useStartupDownload(!loading);
  // Session-only view state. Keep the original conditional mounts and audio cleanup.
  const readingPositions=useRef(new Map<string,number>());
  const readingPositionKey=readingTab==="articles"?"article:"+(current?.id??"empty"):readingTab;
  useLayoutEffect(()=>{if(view==="reader"&&!loading)window.scrollTo({top:readingPositions.current.get(readingPositionKey)??0,behavior:"instant"});},[view,readingPositionKey,loading]);
  function rememberReadingPosition(){
    if(view!=="reader")return;
    readingPositions.current.set(readingPositionKey,window.scrollY);
    if(readingPositions.current.size>64)readingPositions.current.delete(readingPositions.current.keys().next().value!);
  }
  function chooseReadingTab(tab:typeof readingTab){rememberReadingPosition();setReadingTab(tab);setSelection(null);}
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [now, setNow] = useState(Date.now());
  const historyModel=useRef(new SubtitleHistory());
  const collectingSentences=useRef(new Map<string,Promise<boolean>>());
  const [draftFragment,setDraftFragment]=useState("");
  const [history,setHistory]=useState<HistorySentence[]>([]),[historyId,setHistoryId]=useState<string|null>(null),[sentences,setSentences]=useState<SavedSentence[]>([]);
  const observe=useCallback((value:SubtitleObservation)=>{historyModel.current.observe(value);setHistory(historyModel.current.list(value.time));setDraftFragment(historyModel.current.draft()?.text??"");},[]);
  const refreshHistory=useCallback(()=>{setHistory(historyModel.current.list());setDraftFragment(historyModel.current.draft()?.text??"");},[]);
  const endHistory=useCallback(()=>{historyModel.current.flush("stop");refreshHistory();},[refreshHistory]);
  useEffect(()=>{const timer=setInterval(refreshHistory,2000);return()=>clearInterval(timer);},[refreshHistory]);
  const selectedHistory=history.find(row=>row.id===historyId);
  const latestComplete=history.find(row=>row.quality!=="fragment");
  // History deduplication must not pin the live window to an older sentence.
  const currentSentence=selectedHistory;
  const studySubtitle=currentSentence?{text:currentSentence.text,frozen:true,sourceTitle:currentSentence.source}:subtitle;
  const capturingPrep=view==="capture"&&!selection;
  const stableKeywords=capturingPrep?tokenize(draftFragment||latestComplete?.text||"").filter(t=>t.word&&t.text.length>=5).sort((a,b)=>b.text.length-a.text.length).slice(0,2).map(t=>t.text):[];
  useSpeechPreparation(stableKeywords,capturingPrep?latestComplete?.text:undefined);
  async function sentenceAction(operation:()=>Promise<void>){try{await operation();setSentences(await sentenceStore.all());setToast("句子已保存");return true;}catch(error){setError(error instanceof Error?error.message:"句子本保存失败，请保留当前内容。");return false;}}
  function collectSentence(row:HistorySentence):Promise<boolean>{
    const key=row.source+"|"+row.text;
    const pending=collectingSentences.current.get(key);if(pending)return pending;
    const job=(async()=>{
      try{const existing=await sentenceStore.all();if(existing.some(s=>s.text===row.text&&s.source===row.source)){setToast("句子已收藏");return true;}}
      catch{setError("句子本无法读取，未确认保存。");return false;}
      const time=Date.now();return sentenceAction(()=>sentenceStore.save({id:crypto.randomUUID(),original:row.original,text:row.text,translation:"",source:row.source,createdAt:time,updatedAt:time,...(row.fragments?{capture:{capturedAt:row.capturedAt,quality:row.quality??(row.needsReview?"review":"complete"),mergeReason:row.mergeReason,fragments:row.fragments}}:{}),words:words.filter(w=>tokenize(row.text).some(t=>normalizeWord(t.text)===w.id)).map(w=>w.id).slice(0,30),status:"new"}));
    })().finally(()=>collectingSentences.current.delete(key));collectingSentences.current.set(key,job);return job;
  }

  const historyActions:HistoryActions={capacity:historyModel.current.capacity(),rows:history,draftText:draftFragment,onSplit:id=>{const ok=historyModel.current.split(id);refreshHistory();return ok;},onMerge:ids=>{const ok=historyModel.current.merge(ids);refreshHistory();return ok;},onGroup:(ids,group)=>{historyModel.current.group(ids,group);refreshHistory();},onUndo:()=>{const ok=historyModel.current.undo();refreshHistory();return ok;},onBoundary:()=>{historyModel.current.flush("scene");refreshHistory();},selectedId:historyId,onPick:id=>{setHistoryId(id);setSelection(null);},onEdit:(id,text)=>{historyModel.current.edit(id,text);setHistory(historyModel.current.list());},onDelete:id=>{historyModel.current.remove(id);setHistory(historyModel.current.list());if(historyId===id)setHistoryId(null);},onClear:()=>{historyModel.current.clear();setHistory([]);setDraftFragment("");setHistoryId(null);},onSave:collectSentence,onSelect:setSelection};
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
      try{setSentences(await sentenceStore.all());}catch{setError("句子本暂时无法读取，原有词库与材料仍可使用。");}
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
    }, "阅读已保存");
  }
  async function review(w: WordCard, status: Mastery) {
    await action(
      () => learningStore.saveWord(scheduleReview(w, status)),
      "复习进度已更新",
    );
  }
  const queue = dueWords(words, now);
  const mastered = words.filter((w) => w.status === "mastered").length;
  const speechSettingsPending=useRef(false);
  useEffect(()=>{
    const open=()=>{rememberReadingPosition();speechSettingsPending.current=true;setSelection(null);setView('settings');};
    window.addEventListener('sentence-dock:open-speech-settings',open);return()=>window.removeEventListener('sentence-dock:open-speech-settings',open);
  },[view,readingPositionKey]);
  useEffect(()=>{
    if(view!=='settings'||!speechSettingsPending.current)return;
    let timer:ReturnType<typeof setTimeout>,tries=0;
    const focus=()=>{const section=document.getElementById('speech-settings');if(section){speechSettingsPending.current=false;section.scrollIntoView({block:'start',behavior:'instant'});section.focus({preventScroll:true});}else if(++tries<40)timer=setTimeout(focus,50);};
    timer=setTimeout(focus,0);return()=>clearTimeout(timer);
  },[view]);
  useEffect(()=>{
    const open=(event:Event)=>{rememberReadingPosition();setSourceContext((event as CustomEvent<LearningSourcesContext>).detail);sourcesPending.current=true;setSelection(null);setView('settings');};
    window.addEventListener(OPEN_LEARNING_SOURCES,open);return()=>window.removeEventListener(OPEN_LEARNING_SOURCES,open);
  },[view,readingPositionKey]);
  useEffect(()=>{
    if(view!=='settings'||!sourcesPending.current)return;
    const timer=setTimeout(()=>{const section=document.getElementById('learning-sources');if(section){sourcesPending.current=false;section.scrollIntoView({block:'start',behavior:'instant'});section.focus({preventScroll:true});}},0);
    return()=>clearTimeout(timer);
  },[view,sourceContext]);
  const nav: { id: View; name: string; icon: string; count?: number }[] = [
    { id: "reader", name: "阅读空间", icon: "book" },
    { id: "capture", name: "字幕学习", icon: "screen" },
    { id: "library", name: "我的词库", icon: "layers", count: words.length },
    { id: "sentences", name: "我的句子", icon:"book",count:sentences.length },
    { id: "review", name: "每日复习", icon: "repeat", count: queue.length },
  ];
  function navigate(id: View) {
    rememberReadingPosition();
    if(id==="capture")setCaptureVisited(true);
    if (id === "capture" && id === view) return;
    if(id==="sentences"){setReadingTab("sentences");setView("reader");}else setView(id);
    setSelection(null);
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  return (
    <div className={"app-shell product-v033 product-v038 "+(selection&&view!=="capture"?"word-open":"")} data-view={view} onPointerDown={()=>void wakeSpeechOutput().catch(()=>{})} onKeyDown={e=>{if(e.key==="Enter"||e.key===" ")void wakeSpeechOutput().catch(()=>{});}}>
      <LearningActivity/>
      <aside className="sidebar">
        <a
          className="brand"
          href="#"
          onClick={(e) => {
            e.preventDefault();
            navigate("reader");
          }}
        >
          <BrandIcon className="brand-logo"/>
          <span>
            <strong>拾句英语</strong>
            <small>SentenceDock</small>
          </span>
        </a>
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
            <i /> 本地优先 <span>V{APP_VERSION}</span>
          </div>
        </div>
      </aside>
      <div className="workspace">
        <main>
          <div className="dashboard-stats">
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
              {view === "reader" && <><header className="reading-heading"><h1>阅读空间</h1><div className="reading-tabs" role="tablist" aria-label="阅读内容">{([["articles","文章阅读"],["subtitles","字幕摘录"],["sentences","我的句子"]] as const).map(([id,label])=><button type="button" role="tab" aria-selected={readingTab===id} key={id} onClick={()=>chooseReadingTab(id)}>{label}</button>)}</div></header>{readingTab==="subtitles"&&<SentenceHistory {...historyActions}/>} {readingTab==="sentences"&&<SentenceBook rows={sentences} onSave={row=>sentenceAction(()=>sentenceStore.save(row))} onDelete={id=>sentenceAction(()=>sentenceStore.remove(id))} onSelect={setSelection} onImport={value=>sentenceAction(()=>sentenceStore.merge(value))}/>}</>}
              {view === "reader" && readingTab==="articles" && (
                <Reader embedded
                  key={current ? "loaded" : "empty"}
                  documents={documents}
                  current={current}
                  words={words}
                  busy={busy}
                  onSave={saveDocument}
                  onCollectSentence={(text,source)=>collectSentence({id:"reading",original:text,text,source,confidence:100,capturedAt:Date.now(),lastSeen:Date.now(),needsReview:false,edited:false})}
                  onSelect={setSelection}
                  onDocument={doc=>{rememberReadingPosition();setCurrent(doc);}}
                  selected={
                    selection ? normalizeWord(selection.word) : undefined
                  }
                />
              )}
              {captureVisited&&<div hidden={view!=="capture"} className="capture-host"><CaptureStudio onFreeze={()=>{historyModel.current.flush("freeze");refreshHistory();}} onSubtitle={handleSubtitle} onObservation={observe} onEnd={endHistory} onReadExcerpts={()=>{setReadingTab("subtitles");navigate("reader");}} renderFloating={props=><FloatingLearning {...props} inlineVisible={view==="capture"} onCloseWord={()=>setSelection(null)} onReturnToMain={()=>{setReadingTab("subtitles");setView("reader");}} subtitle={studySubtitle} historyActions={historyActions} selection={selection} words={words} busy={busy} onSelect={setSelection} onSave={word=>action(()=>learningStore.saveWord(word),"词卡已保存")}/>}/></div>}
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
                  sourceContext={sourceContext}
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
      </div>
      {!loading&&view==="reader"&&!selection&&<aside className="reading-companion" aria-label="单词学习提示"><span className="companion-symbol"><BrandIcon size={48}/></span><h2>单词学习</h2><p>点选正文中的单词，<br/>在这里查看释义、发音与笔记。</p><span className="companion-meta">离线词典 · 双口音朗读</span></aside>}
      {!loading && view!=="capture" && selection && (
        <WordPanel
          selection={selection}
          inlineContext={view==="reader"}
          previewFirst={view==="reader"&&readingTab==="articles"}
          subtitle={undefined}
          onSubtitleSelect={setSelection}
          existing={words.find(
            (w) => w.id === normalizeWord(selection?.word ?? ""),
          )}
          busy={busy}
          onSave={(w) => {
            if(w.id!==normalizeWord(selection?.word??"")&&words.some(old=>old.id===w.id)){setToast("短语已收藏，笔记保留");return Promise.resolve(true);}
            return action(() => learningStore.saveWord(w), "词卡已保存");
          }}
          onClose={() => setSelection(null)}
        />
      )}
      {!captureVisited&&!selection&&<LearningDock subtitle={{text:current?.text.split(/(?<=[.!?])\s+/)[0]??"",frozen:true,sourceTitle:current?.title??"阅读空间"}} onSelect={setSelection} onFull={()=>{setView("reader");}}/>}
      {toast && (
        <div className="toast" role="status">
          <Icon name="check" size={18} />
          {toast}
        </div>
      )}
    </div>
  );
}
