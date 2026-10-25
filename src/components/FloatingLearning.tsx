import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {PictureInPictureSession,documentPipAPI,type DocumentPipAPI} from '../pip';
import {normalizeWord,type WordCard} from '../domain';
import type {CaptureState} from '../capture';
import type {Selection} from './Reader';
import {type SubtitleSnapshot} from './SubtitleSentence';
import type {HistoryActions} from "./SentenceHistory";
import {LearningDock,CompactLearning} from './LearningDock';
import {MiniWordCard} from './MiniWordCard';
export interface FloatingProps {onReturnToMain?:()=>void;state:CaptureState;subtitle:SubtitleSnapshot;selection:Selection|null;words:WordCard[];busy:boolean;onSelect:(selection:Selection)=>void;onSave:(card:WordCard)=>Promise<boolean>;onFreeze:()=>void;onResume:()=>void;api?:DocumentPipAPI;historyActions?:HistoryActions}
export function FloatingLearning(props:FloatingProps){
 const [expanded,setExpanded]=useState(false);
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
 function collect(){const old=props.historyActions?.rows.find(r=>r.id===props.historyActions?.selectedId)??props.historyActions?.rows.find(r=>r.text===props.subtitle.text&&r.source===props.subtitle.sourceTitle);if(old)void props.historyActions?.onSave(old);else if(props.subtitle.text){const now=Date.now();void props.historyActions?.onSave({id:'current',text:props.subtitle.text,original:props.subtitle.text,source:props.subtitle.sourceTitle,confidence:props.state.observation?.confidence??0,capturedAt:now,lastSeen:now,needsReview:true,edited:false});}}
 const compact={subtitle:props.subtitle,onFull:returnToMain,onSelect:props.onSelect,onFreeze:props.state.phase==='live'?props.onFreeze:undefined,onResume:props.state.phase==='frozen'?props.onResume:undefined,onCollect:props.historyActions?collect:undefined,recent,selectedId:props.historyActions?.selectedId,onPick:props.historyActions?.onPick,error:props.state.error};
 function size(value:boolean){session.current?.resize(value);setExpanded(value);}
 return <div className="floating-launcher"><button type="button" className="button secondary" disabled={opening} onClick={()=>{if(!child)setExpanded(false);void open();}}>{child?'返回悬浮窗':opening?'正在打开…':'开启独立悬浮窗'}</button>{error&&<p role="status">{error}</p>}{lifecycle&&<p className="sr-only" role="status">{lifecycle}</p>}
  {!props.selection&&<LearningDock {...compact} onFull={()=>props.onReturnToMain?.()} onSelect={value=>{props.onSelect(value);props.onReturnToMain?.();}}/>}
  {child&&createPortal(<main className={'pip-root pip-compact '+(expanded?'expanded':'minimized')}><header><span className="pip-state" title={label} aria-label={label}/><strong>拾句英语</strong><button type="button" className="text-button" aria-label={expanded?'收起独立悬浮窗':'展开独立悬浮窗'} onClick={()=>size(!expanded)}>{expanded?'收起':'展开'}</button><button type="button" className="text-button" onClick={returnToMain}>返回主页面</button></header>
    <div className="pip-learning-body"><CompactLearning {...compact}/>{props.selection&&<details open><summary>所选单词</summary><MiniWordCard key={props.selection.word+'|'+props.selection.sentence} selection={props.selection} existing={props.words.find(word=>word.id===normalizeWord(props.selection!.word))} busy={props.busy} onSave={props.onSave} onReturn={returnToMain}/></details>}</div>
    <div className="capture-guard" aria-hidden="true">SentenceDock Local Learning</div>
  </main>,child.document.body)}
 </div>;
}
