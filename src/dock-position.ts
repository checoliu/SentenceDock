export interface DockPoint {x:number;y:number}
const KEY='sentence-dock:dock-position';
export function dockPosition(point:DockPoint,width:number,height:number,snap=false):DockPoint{
 const right=Math.max(12,width-76),bottom=Math.max(12,height-76);
 return {x:snap?(point.x+28<width/2?20:right):Math.max(20,Math.min(point.x,right)),y:Math.max(20,Math.min(point.y,bottom))};
}
export function loadDockPosition(width:number,height:number):DockPoint{
 try{const saved=JSON.parse(localStorage.getItem(KEY)??'null');if(saved&&Number.isFinite(saved.x)&&Number.isFinite(saved.y))return dockPosition(saved,width,height,true);}catch{/* Position is optional; learning data is untouched. */}
 return dockPosition({x:width-76,y:height-76},width,height);
}
export function saveDockPosition(point:DockPoint){try{localStorage.setItem(KEY,JSON.stringify(point));}catch{/* A denied preference write must not block learning. */}}
