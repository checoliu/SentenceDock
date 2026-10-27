import {useLayoutEffect,useRef,useState} from 'react';
import {enterSurface,exitSurface} from '../ui/surface-motion';
import {normalizeWord,type WordCard} from '../domain';
import type {Selection} from './Reader';
import {Icon} from './Icon';
import {WordEditor} from './WordEditor';
import {SubtitleSentence,type SubtitleSnapshot} from './SubtitleSentence';
import {LearningDock} from './LearningDock';
interface Props{selection:Selection|null;existing?:WordCard;busy:boolean;onSave:(word:WordCard)=>Promise<boolean>;onClose:()=>void;subtitle?:SubtitleSnapshot;inlineContext?:boolean;onSubtitleSelect?:(selection:Selection)=>void}
export function WordPanel({selection,existing,busy,onSave,onClose,subtitle,inlineContext=false,onSubtitleSelect}:Props){
 const [collapsed,setCollapsed]=useState(!selection),panel=useRef<HTMLElement>(null),opener=useRef<HTMLElement|null>(null),focusOnExpand=useRef(false),fromMini=useRef(false);
 useLayoutEffect(()=>setCollapsed(!selection),[selection]);
 useLayoutEffect(()=>{
  if(!selection||collapsed||!panel.current)return;
  const active=document.activeElement;
  let keyboard=focusOnExpand.current;
  focusOnExpand.current=false;
  if(active instanceof HTMLElement&&active!==document.body&&!panel.current.contains(active)){
   opener.current=active;
   keyboard=keyboard||active.matches(':focus-visible');
  }
  if(keyboard)panel.current.focus({preventScroll:true});
  if(window.innerWidth<=1100&&opener.current?.isConnected){
   const reduced=typeof window.matchMedia==='function'&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
   const sentence=opener.current.closest('.sentence-row')?.querySelector<HTMLElement>('p');
   const toast=document.querySelector<HTMLElement>('.product-v038 .toast')?.getBoundingClientRect();
   const safeTop=Math.max(window.innerWidth<=700?72:24,toast?toast.bottom+12:0);
   const room=panel.current.getBoundingClientRect().top-safeTop-12;
   const anchor=sentence&&sentence.getBoundingClientRect().height<=room?sentence:opener.current;
   anchor.scrollIntoView?.({block:'nearest',behavior:reduced||keyboard?'instant':'smooth'});
  }
 },[selection,collapsed]);
 useLayoutEffect(()=>{
  if(collapsed||!panel.current)return;
  const keyboard=panel.current===document.activeElement||focusOnExpand.current;
  const cancel=enterSurface(panel.current,keyboard,fromMini.current);fromMini.current=false;
  return cancel;
 },[collapsed]);
 function dismiss(close:boolean,keyboard=false){exitSurface(panel.current,keyboard);returnFocus();if(close)onClose();else setCollapsed(true);}
 function expand(){const active=document.activeElement;focusOnExpand.current=!!selection&&active instanceof HTMLElement&&active.matches(':focus-visible');fromMini.current=true;setCollapsed(false);}
 function returnFocus(){if(opener.current?.isConnected)opener.current.focus({preventScroll:true});}
 const current=selection?{text:selection.sentence,frozen:true,sourceTitle:selection.sourceTitle}:subtitle??{text:'',frozen:true,sourceTitle:'阅读空间'};
 return <>{collapsed&&<LearningDock subtitle={current} onSelect={onSubtitleSelect} onFull={expand}/>}
 <aside ref={panel} tabIndex={-1} className="word-panel" hidden={collapsed} aria-label="单词学习面板" onKeyDown={e=>{if(e.key==='Escape'&&!e.nativeEvent.isComposing&&e.keyCode!==229&&!e.defaultPrevented){e.stopPropagation();dismiss(true,true);}}}><header className="panel-header"><span className="panel-label"><Icon name="book" size={15}/> 单词学习</span><button type="button" className="icon-button" aria-label="收起学习面板" onClick={e=>dismiss(false,e.detail===0)}><Icon name="down" size={18}/></button><button type="button" className="icon-button" aria-label="关闭单词卡片" onClick={e=>dismiss(true,e.detail===0)}><Icon name="close" size={18}/></button></header>{subtitle&&!selection&&!inlineContext&&<SubtitleSentence subtitle={subtitle} onSelect={onSubtitleSelect}/>}{selection&&<div className="panel-editor"><WordEditor key={normalizeWord(selection.word)+'|'+selection.sentence+'|'+selection.sourceTitle+'|'+(existing?.updatedAt??0)} selection={selection} existing={existing} busy={busy} onSave={onSave}/></div>}</aside></>;
}
