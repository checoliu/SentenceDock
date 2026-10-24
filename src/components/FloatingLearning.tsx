import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {PictureInPictureSession,type DocumentPipAPI} from '../pip';
import {normalizeWord,type WordCard} from '../domain';
import type {CaptureState} from '../capture';
import type {Selection} from './Reader';
import {SubtitleSentence,type SubtitleSnapshot} from './SubtitleSentence';
import {MiniWordCard} from './MiniWordCard';
export interface FloatingProps {state:CaptureState;subtitle:SubtitleSnapshot;selection:Selection|null;words:WordCard[];busy:boolean;onSelect:(selection:Selection)=>void;onSave:(card:WordCard)=>Promise<boolean>;onFreeze:()=>void;onResume:()=>void;api?:DocumentPipAPI}
export function FloatingLearning(props:FloatingProps){
 const [child,setChild]=useState<Window|null>(null),[error,setError]=useState(''),[opening,setOpening]=useState(false),[lifecycle,setLifecycle]=useState('');
 const session=useRef<PictureInPictureSession|null>(null);
 useEffect(()=>{const value=new PictureInPictureSession(window,value=>{setChild(value);setLifecycle(value?"独立悬浮窗已打开。":"悬浮窗已关闭；网页内学习面板仍可使用。");},props.api);session.current=value;return()=>{value.dispose();session.current=null;};},[props.api]);
 async function open(){setError('');setOpening(true);try{if(!session.current)throw new Error('学习窗尚未准备完成，请重试。');await session.current.open();}catch(error){setError(error instanceof Error?error.message:'无法打开独立学习窗。');}finally{setOpening(false);}}
 function returnToMain(){window.focus();session.current?.close();}
 const label=props.state.phase==='live'?'实时识别':props.state.phase==='frozen'?'已冻结':props.state.phase==='starting'?'准备共享':'未共享';
 return <div className="floating-launcher"><button type="button" className="button secondary" disabled={opening} onClick={()=>void open()}>{child?'返回悬浮窗':opening?'正在打开…':'开启悬浮窗'}</button>{error&&<p role="status">{error}</p>}{lifecycle&&<p role="status">{lifecycle}</p>}
  {child&&createPortal(<main className="pip-root"><header><strong>拾句英语</strong><span className="status-pill">{label}</span></header>
    <div className="pip-actions">{props.state.phase==='live'?<button className="button primary" onClick={props.onFreeze}>冻结字幕</button>:props.state.phase==='frozen'?<button className="button primary" onClick={props.onResume}>恢复识别</button>:null}<button className="text-button" onClick={returnToMain}>返回主页面</button></div>
    {props.state.error&&<p role="alert" className="inline-error">{props.state.error}</p>}
    {props.state.notice&&<p className="pip-notice" role="status">{props.state.notice}</p>}
    <SubtitleSentence subtitle={props.subtitle} onSelect={props.onSelect}/>
    <div className="capture-guard" aria-hidden="true">SENTENCEDOCK_CAPTURE_GUARD</div>
    {props.selection&&<MiniWordCard key={props.selection.word+'|'+props.selection.sentence} selection={props.selection} existing={props.words.find(word=>word.id===normalizeWord(props.selection!.word))} busy={props.busy} onSave={props.onSave} onReturn={returnToMain}/>}
  </main>,child.document.body)}
 </div>;
}
