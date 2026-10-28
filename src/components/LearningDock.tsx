import {useEffect,useLayoutEffect,useRef,useState,type PointerEvent,type MouseEvent,type ReactNode} from 'react';
import {createPortal} from 'react-dom';
import {dockPosition,loadDockPosition,saveDockPosition} from '../dock-position';
import type {SubtitleSnapshot} from './SubtitleSentence';
import {SubtitleSentence} from './SubtitleSentence';
import type {Selection} from './Reader';
import {PronounceButton} from './PronounceButton';
import {Icon} from './Icon';
export interface CompactProps{subtitle:SubtitleSnapshot;onFull:()=>void;onSelect?:(value:Selection)=>void;onFreeze?:()=>void;onResume?:()=>void;onCollect?:()=>void;recent?:{id:string;text:string}[];selectedId?:string|null;onPick?:(id:string|null)=>void;error?:string;collecting?:boolean;collected?:boolean;speechControls?:boolean;showFull?:boolean;compactHistory?:boolean;allowLiveSelection?:boolean;stayInWindow?:boolean}
export function CompactLearning({subtitle,onFull,onSelect,onFreeze,onResume,onCollect,recent=[],selectedId,onPick,error,collecting=false,collected=false,speechControls=false,showFull=true,compactHistory=false,allowLiveSelection=false,stayInWindow=false}:CompactProps){
 const history=onPick&&recent.length>0&&<label><span className="sr-only">最近句子</span><select aria-label="悬浮窗最近句子" value={selectedId??''} onChange={e=>onPick(e.target.value||null)}><option value="">当前字幕</option>{recent.map(row=><option key={row.id} value={row.id}>{row.text.slice(0,50)}</option>)}</select></label>;
 return <><div className="mini-sentence"><SubtitleSentence subtitle={subtitle} onSelect={onSelect} allowLiveSelection={allowLiveSelection}/></div>{error&&<p role="alert" className="inline-error">{error}</p>}<div className="mini-learning-actions">{compactHistory?history&&<details className="pip-history"><summary>最近句子</summary>{history}</details>:history}{onResume?onResume&&<button type="button" className="text-button" onClick={onResume}>恢复识别</button>:onFreeze&&<button type="button" className="text-button" onClick={onFreeze}>冻结字幕</button>}<PronounceButton word={subtitle.text} compact controls={speechControls} quietPreparation stayInWindow={stayInWindow} label="朗读"/>{onCollect&&<button type="button" className="text-button" disabled={!subtitle.text||collecting||collected} onClick={onCollect}>{collecting?'正在收藏…':collected?'句子已收藏':'收藏当前句子'}</button>}{showFull&&<button type="button" className="text-button" onClick={onFull}>展开完整学习</button>}</div></>;
}
export function LearningDock(props:CompactProps&{onActivate?:()=>void;orbLabel?:string;children?:ReactNode}){
 const [position,setPosition]=useState(()=>loadDockPosition(window.innerWidth,window.innerHeight));
 const [phase,setPhase]=useState<'closed'|'opening'|'open'|'closing'>('closed');
 const priorPhase=useRef(phase),keyboard=useRef(false);
 useLayoutEffect(()=>{if(phase==='opening'&&keyboard.current)close.current?.focus({preventScroll:true});},[phase]);
 useLayoutEffect(()=>{if(phase==='closed'&&priorPhase.current!=='closed')ball.current?.focus({preventScroll:true});priorPhase.current=phase;},[phase]);
 const phaseRef=useRef(phase);phaseRef.current=phase;
 const timer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined),ball=useRef<HTMLButtonElement>(null),close=useRef<HTMLButtonElement>(null),card=useRef<HTMLElement>(null),layer=useRef<HTMLDivElement>(null);
 const drag=useRef<{x:number;y:number;left:number;top:number;moved:boolean}|null>(null),suppress=useRef(false);
 function bounds(point:typeof position,snap=false){const vv=window.visualViewport;const next=dockPosition(point,vv?.width??innerWidth,vv?.height??innerHeight,snap);const styles=layer.current?getComputedStyle(layer.current):null;const nav=document.querySelector('.sidebar'),rect=nav?.getBoundingClientRect();const bottomBar=nav&&getComputedStyle(nav).position==='fixed'&&rect&&rect.top>innerHeight/2?Math.max(0,innerHeight-rect.top):0;next.y=Math.min(next.y,(vv?.height??innerHeight)-56-(parseFloat(styles?.paddingBottom??'')||20)-bottomBar);return next;}
 useEffect(()=>{const resize=()=>setPosition(p=>bounds(p,true));resize();window.addEventListener('resize',resize);window.visualViewport?.addEventListener('resize',resize);return()=>{clearTimeout(timer.current);window.removeEventListener('resize',resize);window.visualViewport?.removeEventListener('resize',resize);};},[]);
 function expand(event:MouseEvent<HTMLButtonElement>){
  if(props.onActivate){props.onActivate();return;}
  if(phaseRef.current==='open'||phaseRef.current==='opening')return;
  clearTimeout(timer.current);keyboard.current=event.detail===0;
  phaseRef.current='opening';setPhase('opening');
  timer.current=setTimeout(()=>{setPhase('open');},keyboard.current||matchMediaSafe()?0:160);
 }
 function collapse(instant=false){
  if(phaseRef.current==='closed'||phaseRef.current==='closing')return;
  clearTimeout(timer.current);keyboard.current=instant;
  if(instant||matchMediaSafe()){phaseRef.current='closed';setPhase('closed');}
  else{phaseRef.current='closing';setPhase('closing');timer.current=setTimeout(()=>{setPhase('closed');},120);}
 }
 function begin(e:PointerEvent<HTMLButtonElement>){if(e.button!==0)return;drag.current={x:e.clientX,y:e.clientY,left:position.x,top:position.y,moved:false};suppress.current=false;e.currentTarget.setPointerCapture?.(e.pointerId);}
 function move(e:PointerEvent<HTMLButtonElement>){const d=drag.current;if(!d)return;if(Math.hypot(e.clientX-d.x,e.clientY-d.y)>6)d.moved=true;if(d.moved){suppress.current=true;setPosition(bounds({x:d.left+e.clientX-d.x,y:d.top+e.clientY-d.y}));}}
 function end(){const d=drag.current;drag.current=null;if(d?.moved)setPosition(p=>{const next=bounds(p,true);saveDockPosition(next);return next;});}
 const width=Math.min(336,window.innerWidth-24),left=Math.max(12,Math.min(position.x+56-width,window.innerWidth-width-12));
 const upwards=position.y+56>=192;
 const anchor=upwards?{bottom:Math.max(12,window.innerHeight-position.y-56),maxHeight:Math.min(320,position.y+44)}:{top:Math.max(12,position.y),maxHeight:Math.min(320,window.innerHeight-position.y-12)};
 return createPortal(<div ref={layer} className="learning-dock-layer experience-dock"><button ref={ball} type="button" className="learning-orb" style={{left:position.x,top:position.y}} hidden={phase==='opening'||phase==='open'} aria-label={props.orbLabel??"展开迷你学习卡"} title={props.onActivate?"独立字幕窗 · 可以跨标签显示":"网页内面板 · 仅当前页面"} data-floating-kind={props.onActivate?"document-pip":"inline"} onPointerDown={begin} onPointerMove={move} onPointerUp={end} onPointerCancel={()=>{drag.current=null;suppress.current=true;}} onKeyDown={e=>{if(e.key.startsWith('Arrow')){e.preventDefault();const point=bounds({x:position.x+(e.key==='ArrowRight'?20:e.key==='ArrowLeft'?-20:0),y:position.y+(e.key==='ArrowDown'?20:e.key==='ArrowUp'?-20:0)});setPosition(point);saveDockPosition(point);}}} onClick={event=>{if(suppress.current){suppress.current=false;return;}expand(event);}}><Icon name="book" size={24}/></button>{phase!=='closed'&&<aside ref={card} role="dialog" aria-label="迷你学习卡" data-motion={keyboard.current?'instant':'pointer'} className={'mini-learning-card '+phase} style={{width,left,...anchor,transformOrigin:(upwards?'bottom ':'top ')+(position.x<window.innerWidth/2?'left':'right')}} onKeyDown={e=>{if(e.key==='Escape'){e.stopPropagation();collapse(true);}}}><header><span className="sr-only">迷你学习卡</span><button ref={close} type="button" className="icon-button" aria-label="收起迷你学习卡" onClick={e=>collapse(e.detail===0)}><Icon name="down" size={18}/></button></header><div className="mini-learning-scroll" inert={phase==='closing'}><CompactLearning {...props}/>{props.children}</div></aside>}</div>,document.body);
}
function matchMediaSafe(){return typeof window.matchMedia==='function'&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;}
