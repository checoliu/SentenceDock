import {useEffect,useRef,useState,type RefObject} from 'react';
import type {CropRegion} from '../capture';
import {containRect,moveCrop} from '../crop-geometry';
export function CropOverlay({video,region,onChange}:{video:RefObject<HTMLVideoElement|null>;region:CropRegion;onChange:(r:CropRegion)=>void}){
 const layer=useRef<HTMLDivElement>(null),drag=useRef<{x:number;y:number;r:CropRegion;handle:string}|null>(null);
 const [adjusting,setAdjusting]=useState(false);
 const [box,setBox]=useState({x:0,y:0,width:0,height:0});
 useEffect(()=>{
  const element=video.current;if(!element)return;
  const update=()=>{const parent=element.parentElement!;setBox(containRect(parent.clientWidth,parent.clientHeight,element.videoWidth,element.videoHeight));};
  const observer=typeof ResizeObserver==='undefined'?null:new ResizeObserver(update);observer?.observe(element.parentElement!);
  element.addEventListener('loadedmetadata',update);element.addEventListener('resize',update);update();
  return()=>{observer?.disconnect();element.removeEventListener('loadedmetadata',update);element.removeEventListener('resize',update);};
 },[video]);
 const handles=['nw','ne','se','sw'];
 return <div ref={layer} className="crop-hit-area" style={{left:box.x,top:box.y,width:box.width,height:box.height}} onPointerDown={event=>{
  const target=(event.target as HTMLElement).closest<HTMLElement>('[data-crop-handle]');if(!target||!box.width)return;
  setAdjusting(true);event.preventDefault();event.currentTarget.setPointerCapture?.(event.pointerId);drag.current={x:event.clientX,y:event.clientY,r:{...region},handle:target.dataset.cropHandle!};
 }} onPointerMove={event=>{const start=drag.current;if(start&&box.width&&box.height)onChange(moveCrop(start.r,start.handle,(event.clientX-start.x)/box.width*100,(event.clientY-start.y)/box.height*100));}} onPointerUp={()=>{drag.current=null;setAdjusting(false);}} onPointerCancel={()=>{drag.current=null;setAdjusting(false);}}>
  <div className={"crop-overlay interactive-crop "+(adjusting?"is-adjusting":"")} data-crop-handle="move" role="group" aria-label="字幕识别框" style={{left:region.x+'%',top:region.y+'%',width:region.width+'%',height:region.height+'%'}}>
   <button type="button" className="crop-move" data-crop-handle="move" aria-label="移动字幕识别框" onKeyDown={event=>{const n=event.shiftKey?5:1;const d:Record<string,[number,number]>={ArrowLeft:[-n,0],ArrowRight:[n,0],ArrowUp:[0,-n],ArrowDown:[0,n]};if(d[event.key]){event.preventDefault();onChange(moveCrop(region,'move',...d[event.key]));}}}>{adjusting?"调整中":"拖动字幕区"}</button>
   {handles.map(handle=><button type="button" key={handle} className={'crop-handle handle-'+handle} data-crop-handle={handle} aria-label={'调整字幕框 '+handle} onKeyDown={event=>{const d:Record<string,[number,number]>={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};if(d[event.key]){event.preventDefault();onChange(moveCrop(region,handle,...d[event.key]));}}}/>)}
  </div>
 </div>;
}
