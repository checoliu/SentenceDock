import type {CropRegion} from './capture';
export function containRect(width:number,height:number,videoWidth:number,videoHeight:number){
 if(![width,height,videoWidth,videoHeight].every(v=>Number.isFinite(v)&&v>0))return {x:0,y:0,width:0,height:0};
 const scale=Math.min(width/videoWidth,height/videoHeight),w=videoWidth*scale,h=videoHeight*scale;
 return {x:(width-w)/2,y:(height-h)/2,width:w,height:h};
}
export function moveCrop(r:CropRegion,handle:string,dx:number,dy:number):CropRegion{
 if(!Number.isFinite(dx)||!Number.isFinite(dy))return {...r};
 const clamp=(n:number,a:number,b:number)=>Math.max(a,Math.min(b,n));
 if(handle==='move')return {...r,x:clamp(r.x+dx,0,100-r.width),y:clamp(r.y+dy,0,100-r.height)};
 let x=r.x,y=r.y,right=r.x+r.width,bottom=r.y+r.height;
 if(handle.includes('w'))x=clamp(x+dx,0,right-5);
 if(handle.includes('e'))right=clamp(right+dx,x+5,100);
 if(handle.includes('n'))y=clamp(y+dy,0,bottom-3);
 if(handle.includes('s'))bottom=clamp(bottom+dy,y+3,100);
 return {x,y,width:right-x,height:bottom-y};
}
export interface TextLine extends CropRegion {text:string;confidence:number;visualScore?:number}
// Optical evidence only, invariant under polarity inversion; no spelling guesses.
export function subtitleContrast(pixels:Uint8ClampedArray,width:number,height:number,box:CropRegion){
 const values:number[]=[];const x0=Math.max(0,Math.floor(box.x*width/100)),y0=Math.max(0,Math.floor(box.y*height/100));
 const x1=Math.min(width,Math.ceil((box.x+box.width)*width/100)),y1=Math.min(height,Math.ceil((box.y+box.height)*height/100));
 const step=Math.max(1,Math.floor(Math.sqrt((x1-x0)*(y1-y0)/2000)));
 for(let y=y0;y<y1;y+=step)for(let x=x0;x<x1;x+=step){const i=(y*width+x)*4;values.push((pixels[i]+pixels[i+1]+pixels[i+2])/3);}
 values.sort((a,b)=>a-b);return values.length?values[Math.floor((values.length-1)*.95)]-values[Math.floor((values.length-1)*.05)]:0;
}
const distance=(a:CropRegion,b:CropRegion)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y)+Math.abs(a.width-b.width);
export const isSubtitleLine=(()=>{
  const controls=/\b(?:SentenceDock|local OCR|test page|next sentence|start sharing|stop sharing|drag subtitle|adjust subtitle|toggle subtitles|run.*test|click.*button)\b|^(?:play|pause|settings|subscribe|sign in|logo|play settings subscribe)$/i;
 return (l:TextLine)=>l.confidence>=65&&l.y>=18&&l.width>=15&&l.height>=1&&l.height<=14&&l.x+l.width/2>=28&&l.x+l.width/2<=72&&(l.text.match(/[A-Za-z]{2,}/g)??[]).length>=2&&!controls.test(l.text);

})();
export class SubtitleLocator{
 private candidate:CropRegion|null=null;private count=0;private lock:CropRegion|null=null;private misses=0;
 provisional(){return this.candidate?{...this.candidate}:null;}
 status(){return {locked:!!this.lock&&this.misses===0&&this.count>=2,retained:!!this.lock,candidate:!!this.candidate};}
 update(lines:TextLine[]):CropRegion|null{
  const good=lines.filter(isSubtitleLine);
  good.sort((a,b)=>(b.confidence+(b.visualScore??0)*.3+b.y*.05)-(a.confidence+(a.visualScore??0)*.3+a.y*.05));
  let line=good[0];if(!line){this.misses++;this.count=0;this.candidate=null;return this.lock;}
  this.misses=0;
  // Treat adjacent aligned lines as one subtitle block; never cut off a first line.
  for(const other of good.slice(1)){
   const gap=Math.max(other.y,line.y)-Math.min(other.y+other.height,line.y+line.height);
   const overlap=Math.min(other.x+other.width,line.x+line.width)-Math.max(other.x,line.x);
   if(gap<=Math.max(other.height,line.height)*1.5&&overlap>=Math.min(other.width,line.width)*.45&&Math.max(other.y+other.height,line.y+line.height)-Math.min(other.y,line.y)<=24){
    const x=Math.min(line.x,other.x),y=Math.min(line.y,other.y);line={...line,x,y,width:Math.max(line.x+line.width,other.x+other.width)-x,height:Math.max(line.y+line.height,other.y+other.height)-y};
   }
  }
  // Keep the established glyph padding, bounded by actual neighboring text
  // boxes. A clipped non-English row can otherwise look like Latin fragments.
  let topPadding=3,bottomPadding=3;
  for(const other of lines){
   const horizontalOverlap=Math.min(line.x+line.width,other.x+other.width)-Math.max(line.x,other.x);
   if(horizontalOverlap<=0)continue;
   if(other.y+other.height<=line.y)topPadding=Math.min(topPadding,(line.y-other.y-other.height)*.45);
   if(other.y>=line.y+line.height)bottomPadding=Math.min(bottomPadding,(other.y-line.y-line.height)*.45);
  }
  const next={x:Math.max(0,line.x-3),y:Math.max(0,line.y-topPadding),width:Math.min(100,line.x+line.width+3)-Math.max(0,line.x-3),height:Math.min(100,line.y+line.height+bottomPadding)-Math.max(0,line.y-topPadding)};
  this.count=this.candidate&&distance(this.candidate,next)<15?this.count+1:1;this.candidate=next;
  // Smooth horizontal motion without retaining a stale vertical band. The
  // current OCR line group already includes every aligned subtitle row.
  const coverWidth=(a:CropRegion,b:CropRegion)=>{const x=Math.min(a.x,b.x);return {x,y:b.y,width:Math.max(a.x+a.width,b.x+b.width)-x,height:b.height};};
  if(this.lock&&distance(this.lock,next)<15){this.lock=coverWidth({x:this.lock.x*.7+next.x*.3,y:this.lock.y*.7+next.y*.3,width:this.lock.width*.7+next.width*.3,height:this.lock.height*.7+next.height*.3},next);}
  else if(this.count>=2)this.lock=next;
  else if(this.lock)return coverWidth(this.lock,next); // Keep full width while confirming the current vertical band.

  return this.lock;
 }
}
const REGION_KEY='sentence-dock.crop-preferences.v1';
export function loadCropPreference(source:string):CropRegion|null{
 try{const rows=JSON.parse(localStorage.getItem(REGION_KEY)||'[]'),r=rows.find((row:{source:string})=>row.source===source)?.region;
 return r&&[r.x,r.y,r.width,r.height].every(Number.isFinite)&&r.x>=0&&r.y>=0&&r.width>=5&&r.height>=3&&r.x+r.width<=100&&r.y+r.height<=100?r:null;}catch{return null;}
}
export function saveCropPreference(source:string,region:CropRegion){
 if(!source.trim())return;try{const raw=JSON.parse(localStorage.getItem(REGION_KEY)||'[]');const rows=Array.isArray(raw)?raw:[];localStorage.setItem(REGION_KEY,JSON.stringify([{source:source.slice(0,200),region},...rows.filter(r=>r.source!==source)].slice(0,20)));}catch{/* Optional preference only. */}
}
