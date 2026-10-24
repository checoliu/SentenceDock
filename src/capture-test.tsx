import {useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {CaptureStudio} from './components/CaptureStudio';
import {SentenceHistory,type HistoryActions} from './components/SentenceHistory';
import {FloatingLearning} from './components/FloatingLearning';
import {WordPanel} from './components/WordPanel';
import type {Selection} from './components/Reader';
import {SubtitleHistory,type HistorySentence,type SubtitleObservation} from './sentence-history';
import {browserCapture} from './capture-browser';
import {cropPixels} from './capture';
import type {WordCard} from './domain';
import './styles.css';
function CaptureTest(){
 const canvas=useRef<HTMLCanvasElement>(null),model=useRef(new SubtitleHistory());
 const [index,setIndex]=useState(0),[run,setRun]=useState(false),[frameIndex,setFrameIndex]=useState(0),[draftText,setDraftText]=useState(""),[shift,setShift]=useState(false),[twoLines,setTwoLines]=useState(false),[rows,setRows]=useState<HistorySentence[]>([]),[selectedId,setSelectedId]=useState<string|null>(null),[selection,setSelection]=useState<Selection|null>(null),[words,setWords]=useState<WordCard[]>([]),[saved,setSaved]=useState<string[]>([]),[pixels,setPixels]=useState('尚未采样'),[workers,setWorkers]=useState(0);
 const screens=['I never thought we would','meet again.I really wanted to tell you','the truth.'];
 useEffect(()=>{if(!run)return;setFrameIndex(0);const timer=setInterval(()=>setFrameIndex(i=>Math.min(2,i+1)),6000);return()=>clearInterval(timer);},[run]);
 const text=run?screens[frameIndex]:['We preserve the forest.','I realized that learning English could be interesting.','Small discoveries make learning enjoyable.'][index];
 useEffect(()=>{const c=canvas.current!,ctx=c.getContext('2d')!;ctx.fillStyle='#193e30';ctx.fillRect(0,0,1280,720);ctx.fillStyle='#f6f4e7';ctx.font=run?'44px Georgia':'40px Arial';ctx.textAlign='center';if(twoLines){const parts=text.split(' '),middle=Math.ceil(parts.length/2);ctx.fillText(parts.slice(0,middle).join(' '),640,shift?490:560);ctx.fillText(parts.slice(middle).join(' '),640,shift?540:610);}else ctx.fillText(text,640,shift?540:610);},[text,shift,twoLines,run]);
 const dependencies=useMemo(()=>((video:HTMLVideoElement,surface:(kind:string)=>void)=>{
  const deps=browserCapture(video,surface),frame=deps.frame,create=deps.createOcr;
  let refresh:ReturnType<typeof setInterval>|undefined;
  return {...deps,request:async()=>{const c=canvas.current!,stream=c.captureStream(2);refresh=setInterval(()=>c.getContext('2d')!.drawImage(c,0,0),500);c.getContext('2d')!.drawImage(c,0,0);return stream;},detach:()=>{clearInterval(refresh);deps.detach();},frame:(region:Parameters<typeof frame>[0])=>{const r=cropPixels(region,video.videoWidth,video.videoHeight);setPixels(JSON.stringify(r));return frame(region);},createOcr:async(signal:AbortSignal)=>{setWorkers(n=>n+1);return create(signal);}};
 }),[]);
 const observe=useCallback((value:SubtitleObservation)=>{model.current.observe(value);setRows(model.current.list(value.time));setDraftText(model.current.draft()?.text??"");},[]);
 const refresh=()=>{setRows(model.current.list());setDraftText(model.current.draft()?.text??"");};
 const actions:HistoryActions={rows,draftText,onSplit:id=>{const ok=model.current.split(id);refresh();return ok;},onMerge:ids=>{const ok=model.current.merge(ids);refresh();return ok;},onGroup:(ids,group)=>{model.current.group(ids,group);refresh();},onUndo:()=>{const ok=model.current.undo();refresh();return ok;},onBoundary:()=>{model.current.flush("scene");refresh();},selectedId,onPick:setSelectedId,onSelect:setSelection,onSave:async row=>{setSaved(old=>[...new Set([...old,row.text])]);return true;},onEdit:(id,text)=>{model.current.edit(id,text);setRows(model.current.list());},onDelete:id=>{model.current.remove(id);setRows(model.current.list());},onClear:()=>{model.current.clear();setRows([]);}};
 return <main className="capture-test-page"><h1>字幕交互验收</h1><p>本页“开始共享”仅采样下方原创 Canvas，不打开系统共享选择器。收藏仅留本页内存，不写用户学习库。</p><canvas ref={canvas} width={1280} height={720} style={{width:'100%',maxWidth:640}} aria-label="原创测试画面"/>
 <div className="pip-actions"><button onClick={()=>{model.current.clear();refresh();setRun(v=>!v);}}>运行/停止三屏场景</button><span>{run?"三屏进度 "+(frameIndex+1)+"/3":"单场景"}</span><button onClick={()=>setIndex(n=>(n+1)%3)}>切换原创句子</button><button onClick={()=>setShift(v=>!v)}>上下移动测试字幕</button><button onClick={()=>setTwoLines(v=>!v)}>切换双行字幕</button></div><output aria-label="实际裁剪像素">1280×720 · 实际裁剪 {pixels} · OCR Worker 创建 {workers} 次 · 结构化句子 {rows.length} 条 · 测试收藏 {saved.length} 条</output>
 <CaptureStudio onSubtitle={()=>{}} onEnd={()=>{model.current.flush("stop");refresh();}} onObservation={observe} createDependencies={dependencies} historyPanel={<SentenceHistory {...actions}/>} renderFloating={props=><FloatingLearning {...props} subtitle={rows.find(r=>r.id===selectedId)?{text:rows.find(r=>r.id===selectedId)!.text,frozen:true,sourceTitle:'原创测试'}:props.subtitle} selection={selection} words={words} busy={false} onSelect={setSelection} onSave={async w=>{setWords(old=>[...old.filter(v=>v.id!==w.id),w]);return true;}} historyActions={actions}/>}/>
 <WordPanel selection={selection} busy={false} onSave={async w=>{setWords(old=>[...old.filter(v=>v.id!==w.id),w]);return true;}} onClose={()=>setSelection(null)}/>
 </main>;
}
createRoot(document.getElementById('root')!).render(<CaptureTest/>);
