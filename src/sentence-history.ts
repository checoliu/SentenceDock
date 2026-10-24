export interface HistorySentence {id:string;original:string;text:string;source:string;confidence:number;capturedAt:number;lastSeen:number;needsReview:boolean;edited:boolean}
export interface SubtitleObservation {raw:string;text:string;source:string;confidence:number;time:number}
const key=(s:string)=>s.toLowerCase().replace(/[’]/g,"'").replace(/[^a-z0-9' ]/g,' ').replace(/\s+/g,' ').trim();
function same(a:string,b:string){
 const x=key(a),y=key(b);if(x===y)return true;
 if((x.match(/\b(?:not|no|never|\d+)\b/g)||[]).join()!==(y.match(/\b(?:not|no|never|\d+)\b/g)||[]).join())return false;
 if(x.split(' ').length!==y.split(' ').length||Math.abs(x.length-y.length)>1)return false;
 // One substitution only, bounded; never drop changed negation or numbers.
 let differences=0;for(let i=0;i<Math.max(x.length,y.length);i++)if(x[i]!==y[i])differences++;
 return x.length>=20&&differences===1;
}
export class SubtitleHistory{
 private rows:HistorySentence[]=[];private pending:(SubtitleObservation&{count:number;first:number})|null=null;private sequence=0;
 constructor(private options:{limit?:number;ttl?:number}={}){}
 list(now=Date.now()){this.rows=this.rows.filter(r=>now-r.lastSeen<=(this.options.ttl??30*60000));return [...this.rows];}
 observe(input:SubtitleObservation){
  const text=input.text.trim();if(text.length<3||text.length>600||input.confidence<70||!/[A-Za-z]/.test(text))return;
  this.list(input.time);
  if(this.pending&&this.pending.source===input.source&&same(this.pending.text,text)&&input.time-this.pending.time<=8000){this.pending={...input,count:this.pending.count+1,first:this.pending.first};}
  else{
   // A high-confidence one-frame subtitle that disappears is retained as uncertain.
   if(this.pending&&this.pending.count===1&&this.pending.confidence>=85)this.commit(this.pending,this.pending.first,true);
   this.pending={...input,count:1,first:input.time};return;
  }
  this.commit(this.pending,this.pending.first,false);
 }
 private commit(input:SubtitleObservation,first:number,transient:boolean){
  const existing=this.rows.find(r=>r.source===input.source&&(same(r.original,input.text)||r.original.split("\n").some(piece=>same(piece,input.text))));
  if(existing){existing.lastSeen=input.time;existing.confidence=Math.max(existing.confidence,input.confidence);return;}
  const last=this.rows[0];
  if(last&&!last.edited&&last.source===input.source&&input.time-last.lastSeen<=8000&&!/[.!?]["']?$/.test(last.text)){
   const a=last.text.split(/\s+/),b=input.text.split(/\s+/);let overlap=0;
   for(let n=2;n<=Math.min(a.length,b.length);n++)if(key(a.slice(-n).join(' '))===key(b.slice(0,n).join(' ')))overlap=n;
   const joined=[...a,...b.slice(overlap)].join(' ');
   if(overlap>=2&&joined.length<=600){last.text=joined;last.original=[last.original,input.raw].join('\n').slice(0,1200);last.lastSeen=input.time;last.needsReview=true;return;}
  }
  this.rows.unshift({id:`h-${first}-${++this.sequence}`,original:input.raw.slice(0,600),text:input.text,source:input.source,confidence:input.confidence,capturedAt:first,lastSeen:input.time,needsReview:transient||input.confidence<90||/[|¦~]/.test(input.text)||!/[.!?]["']?$/.test(input.text),edited:false});
  this.rows=this.rows.slice(0,this.options.limit??60);
 }
 edit(id:string,text:string){const row=this.rows.find(r=>r.id===id);if(row&&text.trim()&&text.length<=600){row.text=text.trim();row.edited=true;row.needsReview=false;}}
 remove(id:string){this.rows=this.rows.filter(r=>r.id!==id);}
 clear(){this.rows=[];this.pending=null;}
}
