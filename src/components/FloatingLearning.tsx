import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {PictureInPictureSession,documentPipAPI,type DocumentPipAPI} from '../pip';
import {normalizeWord,type WordCard} from '../domain';
import type {CaptureState} from '../capture';
import type {Selection} from './Reader';
import {type SubtitleSnapshot} from './SubtitleSentence';
import type {HistoryActions} from './SentenceHistory';
import {LearningDock,CompactLearning} from './LearningDock';
import {MiniWordCard} from './MiniWordCard';
import {BrandIcon} from './BrandIcon';
export interface FloatingProps {onReturnToMain?:()=>void;onCloseWord?:()=>void;state:CaptureState;subtitle:SubtitleSnapshot;selection:Selection|null;words:WordCard[];busy:boolean;onSelect:(selection:Selection)=>void;onSave:(card:WordCard)=>Promise<boolean>;onFreeze:()=>void;onResume:()=>void;api?:DocumentPipAPI;historyActions?:HistoryActions}
export function FloatingLearning(props:FloatingProps){
 const [expanded,setExpanded]=useState(false),[sizeNotice,setSizeNotice]=useState('');
 const [child,setChild]=useState<Window|null>(null),[error,setError]=useState(''),[opening,setOpening]=useState(false),[lifecycle,setLifecycle]=useState('');
 const [collecting,setCollecting]=useState(false),[savedKey,setSavedKey]=useState(''),[feedback,setFeedback]=useState('');
 const saving=useRef(false),current=useRef(props);current.current=props;
 const session=useRef<PictureInPictureSession|null>(null);
 const sizeRequest=useRef<{width:number;height:number;expanded:boolean}|null>(null);
 const latestApi=useRef(props.api);latestApi.current=props.api;
 useEffect(()=>{const value=new PictureInPictureSession(window,next=>{setChild(next);setLifecycle(next?'独立悬浮窗已打开。':'独立悬浮窗已关闭；网页内学习面板仍可使用。');},{requestWindow:options=>{const api=latestApi.current??documentPipAPI(window);if(!api)return Promise.reject(new Error('此浏览器不支持独立悬浮窗，网页内学习面板仍可使用。'));return api.requestWindow(options);}});session.current=value;return()=>{value.dispose();session.current=null;};},[]);
 // Install keyboard ownership before the portal can receive its first user event.
 useLayoutEffect(()=>{
  if(!child)return;
  child.document.querySelector<HTMLButtonElement>('[data-pip-close]')?.focus({preventScroll:true});
  const key=(event:KeyboardEvent)=>{
   if(event.key!=='Escape'||event.isComposing||event.keyCode===229||event.defaultPrevented)return;
   event.preventDefault();event.stopPropagation();
   if(current.current.selection&&current.current.onCloseWord){const word=current.current.selection.word;current.current.onCloseWord();([...child.document.querySelectorAll<HTMLButtonElement>('.mini-sentence .word-token')].find(el=>el.textContent===word)??child.document.querySelector<HTMLButtonElement>('[data-pip-close]'))?.focus({preventScroll:true});}
   else session.current?.close();
  };
  const resized=()=>{const target=sizeRequest.current;if(!target)return;sizeRequest.current=null;const limited=Math.abs(child.innerWidth-target.width)>2||Math.abs(child.innerHeight-target.height)>2;setSizeNotice(limited?'窗口尺寸由 Chrome 调整；可拖动边缘缩放，内容仍可滚动。':'');setExpanded(target.expanded&&!limited);};
  child.document.addEventListener('keydown',key);child.addEventListener('resize',resized);return()=>{child.document.removeEventListener('keydown',key);child.removeEventListener('resize',resized);sizeRequest.current=null;};
 },[child]);
 const collectKey=props.subtitle.sourceTitle+'|'+props.subtitle.text;
 useEffect(()=>setFeedback(''),[collectKey]);
 async function open(){setError('');setOpening(true);try{if(!session.current)throw new Error('学习窗尚未准备完成，请重试。');await session.current.open();}catch(error){setError(error instanceof Error?error.message:'无法打开独立学习窗。');}finally{setOpening(false);}}
 function returnToMain(){session.current?.close();props.onReturnToMain?.();window.focus();}
 function closeWord(){const word=props.selection?.word;props.onCloseWord?.();const tokens=[...child?.document.querySelectorAll<HTMLButtonElement>('.mini-sentence .word-token')??[]];(tokens.find(el=>el.textContent===word)??child?.document.querySelector<HTMLButtonElement>('[data-pip-close]'))?.focus({preventScroll:true});}
 const recent=props.historyActions?.rows.slice(0,5)??[];
 const selectedHistory=props.historyActions?.rows.find(row=>row.id===props.historyActions?.selectedId);
 if(selectedHistory&&!recent.some(row=>row.id===selectedHistory.id))recent.push(selectedHistory);
 const shown=selectedHistory??props.historyActions?.rows.find(row=>row.text===props.subtitle.text&&row.source===props.subtitle.sourceTitle);
 const quality=props.subtitle.text?(shown?(shown.needsReview||shown.quality==='fragment'?'待核对':'完整句'):'待核对'):'等待字幕';
 const label=props.state.ocrStatus==='failed'?'识别失败':props.state.ocrStatus==='recovering'?'正在恢复':props.state.ocrStatus==='paused'?'共享已暂停':props.state.ocrStatus==='initializing'?'加载本地 OCR':props.state.phase==='live'?'实时识别':props.state.phase==='frozen'?'已冻结':props.state.phase==='starting'?'准备共享':'未共享';
 async function collect(){
  if(saving.current||savedKey===collectKey||!props.subtitle.text||!props.historyActions)return;
  saving.current=true;setCollecting(true);setFeedback('');const key=collectKey,now=Date.now();
  try{const ok=await props.historyActions.onSave(shown??{id:'current',text:props.subtitle.text,original:props.subtitle.text,source:props.subtitle.sourceTitle,confidence:props.state.observation?.confidence??0,capturedAt:now,lastSeen:now,needsReview:true,edited:false});
   if(current.current.subtitle.sourceTitle+'|'+current.current.subtitle.text===key){if(ok)setSavedKey(key);setFeedback(ok?'句子已收藏；主页面已同步':'收藏失败，请返回主页面检查本地存储。');}
  }catch{if(current.current.subtitle.sourceTitle+'|'+current.current.subtitle.text===key)setFeedback('收藏失败，请返回主页面检查本地存储。');}finally{saving.current=false;setCollecting(false);}
 }
 const compact={subtitle:props.subtitle,onFull:returnToMain,onSelect:props.onSelect,onFreeze:props.state.phase==='live'?props.onFreeze:undefined,onResume:props.state.phase==='frozen'?props.onResume:undefined,onCollect:props.historyActions?()=>void collect():undefined,collecting,collected:savedKey===collectKey,recent,selectedId:props.historyActions?.selectedId,onPick:props.historyActions?.onPick,error:props.state.error};
 function size(value:boolean){const result=session.current?.resize(value);sizeRequest.current=result?{...result.requested,expanded:value}:null;setExpanded(value&&!result?.constrained);setSizeNotice(result?.constrained?'窗口尺寸由 Chrome 调整；可拖动边缘缩放，内容仍可滚动。':'');}
 return <div className="floating-launcher"><button data-pip-launch type="button" className="button secondary" disabled={opening} onClick={()=>{if(!child){setExpanded(false);setSizeNotice('');}void open();}}>{child?'返回悬浮窗':opening?'正在打开…':'开启独立悬浮窗'}</button>{error&&<p role="status">{error}</p>}{lifecycle&&<p className="sr-only" role="status">{lifecycle}</p>}
  {!props.selection&&<LearningDock {...compact} onFull={()=>props.onReturnToMain?.()} onSelect={value=>{props.onSelect(value);props.onReturnToMain?.();}}/>}
  {child&&createPortal(<main className={'pip-root pip-compact '+(expanded?'expanded':'minimized')} aria-label="独立字幕学习窗"><header><BrandIcon size={24}/><strong>拾句英语</strong><button type="button" className="text-button" aria-label={expanded?'收起独立悬浮窗':'展开独立悬浮窗'} aria-expanded={expanded} onClick={()=>size(!expanded)}>{expanded?'收起':'展开'}</button><button type="button" className="text-button" aria-label="返回主页面" onClick={returnToMain}>返回</button><button data-pip-close type="button" className="text-button" aria-label="关闭独立悬浮窗" onClick={()=>session.current?.close()}>关闭</button></header>
    <div className="pip-meta"><span className="pip-state" title={label} aria-hidden="true"/><span aria-label={label}>{label}</span><span className={'pip-quality '+(quality==='待核对'?'review':'')}>{quality}</span></div>
    <div className="pip-learning-body">{sizeNotice&&<p className="pip-feedback" role="status">{sizeNotice}</p>}<CompactLearning {...compact} speechControls showFull={false}/>{feedback&&<p className="pip-feedback" role="status">{feedback}</p>}{props.selection&&<MiniWordCard key={props.selection.word+'|'+props.selection.sentence} selection={props.selection} existing={props.words.find(word=>word.id===normalizeWord(props.selection!.word))} busy={props.busy} onSave={props.onSave} onReturn={returnToMain} onClose={props.onCloseWord?closeWord:undefined}/>}</div>
    <div className="capture-guard" aria-hidden="true">SentenceDock Local Learning</div>
  </main>,child.document.body)}
 </div>;
}
