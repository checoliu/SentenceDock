import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {PictureInPictureSession,documentPipAPI,type DocumentPipAPI} from '../pip';
import {normalizeWord,type WordCard} from '../domain';
import type {CaptureState} from '../capture';
import type {Selection} from './Reader';
import {SubtitleSentence,type SubtitleSnapshot} from './SubtitleSentence';
import type {HistoryActions} from "./SentenceHistory";
import {PronounceButton} from "./PronounceButton";
import {MiniWordCard} from './MiniWordCard';
export interface FloatingProps {onReturnToMain?:()=>void;state:CaptureState;subtitle:SubtitleSnapshot;selection:Selection|null;words:WordCard[];busy:boolean;onSelect:(selection:Selection)=>void;onSave:(card:WordCard)=>Promise<boolean>;onFreeze:()=>void;onResume:()=>void;api?:DocumentPipAPI;historyActions?:HistoryActions}
export function FloatingLearning(props:FloatingProps){
 const [child,setChild]=useState<Window|null>(null),[error,setError]=useState(''),[opening,setOpening]=useState(false),[lifecycle,setLifecycle]=useState('');
 const session=useRef<PictureInPictureSession|null>(null);
 const latestApi=useRef(props.api);latestApi.current=props.api;
 useEffect(()=>{const value=new PictureInPictureSession(window,value=>{setChild(value);setLifecycle(value?"独立悬浮窗已打开。":"独立悬浮窗已关闭（"+(session.current?.status().reason??"窗口结束")+"）；阅读空间词卡仍可使用。");},{requestWindow:options=>{const api=latestApi.current??documentPipAPI(window);if(!api)return Promise.reject(new Error("此浏览器不支持独立悬浮窗，阅读空间词卡仍可使用。"));return api.requestWindow(options);}});session.current=value;return()=>{value.dispose();session.current=null;};},[]);
 async function open(){setError('');setOpening(true);try{if(!session.current)throw new Error('学习窗尚未准备完成，请重试。');await session.current.open();}catch(error){setError(error instanceof Error?error.message:'无法打开独立学习窗。');}finally{setOpening(false);}}
 function returnToMain(){window.focus();session.current?.close();props.onReturnToMain?.();}
 const recent=props.historyActions?.rows.slice(0,5)??[];
 const selectedHistory=props.historyActions?.rows.find(row=>row.id===props.historyActions?.selectedId);
 if(selectedHistory&&!recent.some(row=>row.id===selectedHistory.id))recent.push(selectedHistory);
 const label=props.state.phase==='live'?'实时识别':props.state.phase==='frozen'?'已冻结':props.state.phase==='starting'?'准备共享':'未共享';
 return <div className="floating-launcher"><button type="button" className="button secondary" disabled={opening} onClick={()=>void open()}>{child?'返回悬浮窗':opening?'正在打开…':'开启独立悬浮窗'}</button>{error&&<p role="status">{error}</p>}{lifecycle&&<p role="status">{lifecycle}</p>}
  {child&&createPortal(<main className="pip-root"><header><strong>拾句英语</strong><span className="status-pill">{label}</span></header>
    <div className="pip-actions">{props.state.phase==='live'?<button className="button primary" onClick={props.onFreeze}>冻结字幕</button>:props.state.phase==='frozen'?<button className="button primary" onClick={props.onResume}>恢复识别</button>:null}<button className="text-button" onClick={returnToMain}>返回主页面</button></div>
    {props.state.error&&<p role="alert" className="inline-error">{props.state.error}</p>}
    {props.state.notice&&<p className="pip-notice" role="status">{props.state.notice}</p>}
    {props.historyActions&&<div className="pip-actions"><label>最近句子<select aria-label="悬浮窗最近句子" value={props.historyActions.selectedId??''} onChange={e=>props.historyActions?.onPick(e.target.value||null)}><option value="">当前字幕</option>{recent.map(row=><option key={row.id} value={row.id}>{row.text.slice(0,60)}</option>)}</select></label><button className="text-button" disabled={!props.subtitle.text} onClick={()=>{const old=props.historyActions?.rows.find(r=>r.id===props.historyActions?.selectedId)??props.historyActions?.rows.find(r=>r.text===props.subtitle.text&&r.source===props.subtitle.sourceTitle);if(old)void props.historyActions?.onSave(old);else if(props.subtitle.text){const now=Date.now();void props.historyActions?.onSave({id:'current',text:props.subtitle.text,original:props.subtitle.text,source:props.subtitle.sourceTitle,confidence:props.state.observation?.confidence??0,capturedAt:now,lastSeen:now,needsReview:true,edited:false});}}}>收藏当前句子</button></div>}
    <SubtitleSentence subtitle={{...props.subtitle,frozen:!!props.subtitle.text}} onSelect={props.onSelect}/><PronounceButton word={props.subtitle.text} compact/>
    <div className="capture-guard" aria-hidden="true">SentenceDock Local Learning</div>
    {props.selection&&<MiniWordCard key={props.selection.word+'|'+props.selection.sentence} selection={props.selection} existing={props.words.find(word=>word.id===normalizeWord(props.selection!.word))} busy={props.busy} onSave={props.onSave} onReturn={returnToMain}/>}
  </main>,child.document.body)}
 </div>;
}
