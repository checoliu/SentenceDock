import {useEffect,useRef,useState} from 'react';
import {normalizeWord,type WordCard} from '../domain';
import type {Selection} from './Reader';
import {Icon} from './Icon';
import {WordEditor} from './WordEditor';
import {SubtitleSentence,type SubtitleSnapshot} from './SubtitleSentence';
import {LearningDock} from './LearningDock';
interface Props{selection:Selection|null;existing?:WordCard;busy:boolean;onSave:(word:WordCard)=>Promise<boolean>;onClose:()=>void;subtitle?:SubtitleSnapshot;inlineContext?:boolean;onSubtitleSelect?:(selection:Selection)=>void}
export function WordPanel({selection,existing,busy,onSave,onClose,subtitle,inlineContext=false,onSubtitleSelect}:Props){
 const [collapsed,setCollapsed]=useState(!selection),panel=useRef<HTMLElement>(null),opener=useRef<HTMLElement|null>(null),focusOnExpand=useRef(false);
 useEffect(()=>setCollapsed(!selection),[selection]);
 useEffect(()=>{
  if(!selection||collapsed||!panel.current)return;
  const active=document.activeElement;
  let keyboard=focusOnExpand.current;
  focusOnExpand.current=false;
  if(active instanceof HTMLElement&&active!==document.body&&!panel.current.contains(active)){
   opener.current=active;
   keyboard=keyboard||active.matches(':focus-visible');
  }
  if(keyboard)panel.current.focus({preventScroll:true});
  if(window.innerWidth<=1100){
   const reduced=typeof window.matchMedia==='function'&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
   panel.current.scrollIntoView?.({block:'nearest',behavior:reduced?'instant':'smooth'});
  }
 },[selection,collapsed]);
 function expand(){const active=document.activeElement;focusOnExpand.current=!!selection&&active instanceof HTMLElement&&active.matches(':focus-visible');setCollapsed(false);}
 function returnFocus(){if(opener.current?.isConnected)opener.current.focus({preventScroll:true});}
 const current=selection?{text:selection.sentence,frozen:true,sourceTitle:selection.sourceTitle}:subtitle??{text:'',frozen:true,sourceTitle:'阅读空间'};
 return <>{collapsed&&<LearningDock subtitle={current} onSelect={onSubtitleSelect} onFull={expand}/>}
 <aside ref={panel} tabIndex={-1} className="word-panel" hidden={collapsed} aria-label="单词学习面板"><header className="panel-header"><span className="sr-only">单词学习</span><button type="button" className="icon-button" aria-label="收起学习面板" onClick={()=>{returnFocus();setCollapsed(true);}}><Icon name="down" size={18}/></button><button type="button" className="icon-button" aria-label="关闭单词卡片" onClick={()=>{returnFocus();onClose();}}><Icon name="close" size={18}/></button></header>{subtitle&&!selection&&!inlineContext&&<SubtitleSentence subtitle={subtitle} onSelect={onSubtitleSelect}/>}{selection&&<div className="panel-editor"><WordEditor key={normalizeWord(selection.word)+'|'+selection.sentence+'|'+selection.sourceTitle+'|'+(existing?.updatedAt??0)} selection={selection} existing={existing} busy={busy} onSave={onSave}/></div>}</aside></>;
}
