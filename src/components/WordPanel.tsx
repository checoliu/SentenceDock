import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {enterSurface,exitSurface} from '../ui/surface-motion';
import {normalizeWord,type WordCard} from '../domain';
import type {Selection} from './Reader';
import {Icon} from './Icon';
import {WordEditor} from './WordEditor';
import {MiniWordCard} from './MiniWordCard';
import {SubtitleSentence,type SubtitleSnapshot} from './SubtitleSentence';
import {LearningDock} from './LearningDock';
interface Props{selection:Selection|null;existing?:WordCard;busy:boolean;onSave:(word:WordCard)=>Promise<boolean>;onClose:()=>void;subtitle?:SubtitleSnapshot;inlineContext?:boolean;previewFirst?:boolean;onSubtitleSelect?:(selection:Selection)=>void}
export function WordPanel({selection,existing,busy,onSave,onClose,subtitle,inlineContext=false,previewFirst=false,onSubtitleSelect}:Props){
 const feedbackDialog=useRef<HTMLDialogElement>(null);
 const [previewSaving,setPreviewSaving]=useState(false);
 const [collapsed,setCollapsed]=useState(!selection),[preview,setPreview]=useState(previewFirst),panel=useRef<HTMLElement>(null),opener=useRef<HTMLElement|null>(null),focusOnExpand=useRef(false),fromMini=useRef(false);
 const pendingSaveFocus=useRef<{selection:Selection;updatedAt:number|undefined}|null>(null);
 const position=useRef({x:window.scrollX,y:window.scrollY,moved:false,manual:false}),priorSelection=useRef(selection);
 useLayoutEffect(()=>{if(priorSelection.current!==selection){position.current={x:window.scrollX,y:window.scrollY,moved:false,manual:false};priorSelection.current=selection;}setCollapsed(!selection);setPreview(previewFirst);},[selection,previewFirst]);
 useEffect(()=>{
  if(!selection||collapsed)return;
  const manual=(event:Event)=>{if(!panel.current?.contains(event.target as Node))position.current.manual=true;};
  const escape=(event:KeyboardEvent)=>{if(preview&&event.key==='Escape'&&!event.isComposing&&event.keyCode!==229&&!event.defaultPrevented&&(event.target===opener.current||panel.current?.contains(event.target as Node))){event.preventDefault();event.stopPropagation();dismiss(true,true);}};
  document.addEventListener('keydown',escape,true);
  const keys=(event:KeyboardEvent)=>{if(!event.defaultPrevented&&['PageDown','PageUp','Home','End','ArrowDown','ArrowUp'].includes(event.key))manual(event);};
  window.addEventListener('wheel',manual,{passive:true});window.addEventListener('touchmove',manual,{passive:true});window.addEventListener('keydown',keys);
  return()=>{document.removeEventListener('keydown',escape,true);window.removeEventListener('wheel',manual);window.removeEventListener('touchmove',manual);window.removeEventListener('keydown',keys);};
 },[selection,collapsed,preview]);
 useLayoutEffect(()=>{
  if(!selection||collapsed||!panel.current)return;
  const active=document.activeElement;
  const keyboard=focusOnExpand.current||(active instanceof HTMLElement&&active.matches(':focus-visible'));
  focusOnExpand.current=false;
  if(active instanceof HTMLElement&&active!==document.body&&!panel.current.contains(active))opener.current=active;
  if(keyboard)panel.current.focus({preventScroll:true});
  function ensureVisible(){
   if(window.innerWidth>1100||!opener.current?.isConnected||!panel.current)return;
   const rect=opener.current.getBoundingClientRect(),toast=document.querySelector<HTMLElement>('.product-v038 .toast')?.getBoundingClientRect();
   const safeTop=Math.max(window.innerWidth<=700?72:24,toast&&toast.top<window.innerHeight/2?toast.bottom+12:0),bottom=panel.current.getBoundingClientRect().top-12;
   if(rect.top>=safeTop&&rect.bottom<=bottom)return;
   position.current.moved=true;
   if(preview){window.scrollBy({top:rect.bottom>bottom?rect.bottom-bottom:rect.top-safeTop,behavior:'instant'});return;}
   const reduced=typeof window.matchMedia==='function'&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
   opener.current.scrollIntoView?.({block:'nearest',behavior:preview||reduced||keyboard?'instant':'smooth'});
  }
  ensureVisible();
  const observer=typeof ResizeObserver==='undefined'?null:new ResizeObserver(ensureVisible);observer?.observe(panel.current);
  return()=>observer?.disconnect();
 },[selection,collapsed,preview]);
 useLayoutEffect(()=>{
  if(collapsed||!panel.current)return;
  const keyboard=panel.current===document.activeElement||focusOnExpand.current;
  const cancel=enterSurface(panel.current,keyboard,fromMini.current);fromMini.current=false;
  return cancel;
 },[collapsed,preview]);
 useLayoutEffect(()=>{
  const pending=pendingSaveFocus.current;
  if(!pending)return;
  if(pending.selection!==selection||collapsed||preview){pendingSaveFocus.current=null;return;}
  if(pending.updatedAt===existing?.updatedAt||busy)return;
  pendingSaveFocus.current=null;
  const card=panel.current;
  // The editor is keyed to the saved revision and replaces the old submit
  // control. Restore keyboard focus only if the learner has not moved it.
  if(card&&card.ownerDocument.activeElement===card.ownerDocument.body)
   card.querySelector<HTMLButtonElement>('.word-card-footer button[type="submit"]:enabled')?.focus({preventScroll:true});
 },[selection,existing?.updatedAt,busy,collapsed,preview]);
 async function saveFromPanel(word:WordCard){
  const card=panel.current,active=card?.ownerDocument.activeElement;
  const pending=selection&&word.id===normalizeWord(selection.word)&&active&&card?.contains(active)&&
   active.matches('.word-card-footer button[type="submit"]:focus-visible')
   ?{selection,updatedAt:existing?.updatedAt}:null;
  if(pending)pendingSaveFocus.current=pending;
  let saved=false;
  try{saved=await onSave(word);return saved;}
  finally{if(!saved&&pendingSaveFocus.current===pending)pendingSaveFocus.current=null;}
 }
 function dismiss(close:boolean,keyboard=false){
  exitSurface(panel.current,keyboard);if(opener.current?.isConnected)opener.current.focus({preventScroll:true});
  const saved={...position.current};if(close)onClose();else setCollapsed(true);
  if(previewFirst&&saved.moved&&!saved.manual)requestAnimationFrame(()=>{if(!document.querySelector('.word-panel:not([hidden]):not(.surface-exit)'))window.scrollTo({left:saved.x,top:saved.y,behavior:'instant'});});
 }
 function expand(){const active=document.activeElement;focusOnExpand.current=!!selection&&active instanceof HTMLElement&&active.matches(':focus-visible');fromMini.current=true;setPreview(false);setCollapsed(false);}
 function expandPreview(_keyboard=false){if(previewSaving||busy)return;focusOnExpand.current=true;fromMini.current=true;setPreview(false);}
 const current=selection?{text:selection.sentence,frozen:true,sourceTitle:selection.sourceTitle}:subtitle??{text:'',frozen:true,sourceTitle:'阅读空间'};
 const key=selection?normalizeWord(selection.word)+'|'+selection.sentence+'|'+selection.sourceTitle:'';
 return <>{collapsed&&<LearningDock subtitle={current} onSelect={onSubtitleSelect} onFull={expand}/>}
 <aside ref={panel} tabIndex={-1} className={'word-panel'+(preview?' reading-preview':'')} hidden={collapsed} aria-label="单词学习面板" onKeyDown={e=>{if(e.key==='Escape'&&!e.nativeEvent.isComposing&&e.keyCode!==229&&!e.defaultPrevented){e.stopPropagation();dismiss(true,true);}}}><header className="panel-header"><span className="panel-label"><Icon name="book" size={15}/> {preview?'单词速览':'单词学习'}</span>{!preview&&selection&&<button type="button" className="icon-button word-feedback-trigger" aria-label="反馈这个词的问题" aria-haspopup="dialog" onClick={event=>{event.currentTarget.focus({preventScroll:true});feedbackDialog.current?.showModal();}}><Icon name="feedback" size={18}/></button>}<button type="button" className="icon-button" aria-label={preview?"展开单词学习面板":"收起学习面板"} disabled={preview&&(previewSaving||busy)} onClick={e=>preview?expandPreview(e.detail===0):dismiss(false,e.detail===0)}><Icon name={preview?"arrow":"down"} size={18}/></button><button type="button" className="icon-button" aria-label="关闭单词卡片" onClick={e=>dismiss(true,e.detail===0)}><Icon name="close" size={18}/></button></header>{subtitle&&!selection&&!inlineContext&&<SubtitleSentence subtitle={subtitle} onSelect={onSubtitleSelect}/>}{selection&&<div className="panel-editor">{preview?<MiniWordCard key={key} selection={selection} existing={existing} busy={busy} onSave={onSave} onReturn={expandPreview} onSavingChange={setPreviewSaving} variant="reading"/>:<WordEditor key={key} feedbackDialog={feedbackDialog} selection={selection} existing={existing} busy={busy} onSave={saveFromPanel}/>}</div>}</aside></>;
}
