import {cleanFragment,fragmentKey,sameFragment,sentenceBoundaries,joinFragments} from './subtitle-text';
export interface SubtitleFragment {id:string;raw:string;text:string;firstSeen:number;lastSeen:number;confidence:number;speaker?:string;scene?:string}
export interface HistorySentence {id:string;original:string;text:string;source:string;confidence:number;capturedAt:number;lastSeen:number;needsReview:boolean;edited:boolean;fragments?:SubtitleFragment[];quality?:'complete'|'stitched'|'review'|'fragment';mergeReason?:string;groupId?:string;speaker?:string;scene?:string;order?:number;assemblyKey?:string}
export interface SubtitleObservation {raw:string;text:string;source:string;confidence:number;time:number;speaker?:string;scene?:string;sceneChange?:boolean}
type Candidate={input:SubtitleObservation;fragment:SubtitleFragment;seen:number;consumed:boolean;rowIds:string[]};
type Buffer={text:string;source:string;fragments:SubtitleFragment[];speaker?:string;scene?:string;review:boolean;stitched:boolean};
const clone=(rows:HistorySentence[]):HistorySentence[]=>JSON.parse(JSON.stringify(rows));
export class SubtitleHistory{
 private rows:HistorySentence[]=[];private candidate:Candidate|null=null;private buffer:Buffer|null=null;private sequence=0;
 private changes:{before:HistorySentence[];after:string[]}[]=[];
 constructor(private options:{limit?:number;ttl?:number;gap?:number}={}){}
 list(now=Date.now()){
  if(this.candidate&&!this.candidate.consumed&&now-this.candidate.input.time>(this.options.gap??12000)){if(this.candidate.input.confidence>=85)this.flush("timeout",now);else this.candidate=null;}
  if(this.buffer&&now-this.buffer.fragments.at(-1)!.lastSeen>(this.options.gap??12000))this.flush('timeout',now);
  this.rows=this.rows.filter(r=>now-r.lastSeen<=(this.options.ttl??30*60000));return [...this.rows];
 }
 draft(){return this.buffer?{text:this.buffer.text,source:this.buffer.source,stable:true}:null;}
 observe(input:SubtitleObservation){
  const text=cleanFragment(/\n/.test(input.raw)?input.raw:input.text);if(text.length<3||text.length>600||!Number.isFinite(input.confidence)||input.confidence<70||!/[A-Za-z]/.test(text))return;
  this.list(input.time);
  const previous=this.candidate;
  const same=previous&&previous.input.source===input.source&&previous.input.speaker===input.speaker&&previous.input.scene===input.scene&&!input.sceneChange&&input.time-previous.input.time<=8000&&sameFragment(previous.input.text,text);
  if(same){
   previous.seen++;previous.input={...previous.input,time:input.time};previous.fragment.lastSeen=input.time;
   if(!previous.consumed)this.consume(previous,false);
   for(const row of this.rows)if(previous.rowIds.includes(row.id))row.lastSeen=input.time;
   return;
  }
  if(previous&&!previous.consumed&&previous.input.confidence>=85)this.consume(previous,true);
  if(input.sceneChange)this.flushBuffer('scene');
  this.candidate={input:{...input,text},fragment:{id:'f-'+(++this.sequence),raw:input.raw.slice(0,600),text,firstSeen:input.time,lastSeen:input.time,confidence:input.confidence,speaker:input.speaker,scene:input.scene},seen:1,consumed:false,rowIds:[]};
 }
 private consume(candidate:Candidate,transient:boolean){
  if(candidate.consumed)return;candidate.consumed=true;
  const {input,fragment}=candidate;
  const pieces=input.text.split(/\n(?=\s*[-—]\s)/);
  for(let i=0;i<pieces.length;i++){
   const mark=pieces[i].match(/^\s*[-—]\s*(?:([A-Z][\w ]{0,25}):\s*)?/);
   const speaker=mark?(mark[1]??`${fragment.id}:${i}`):input.speaker;
   let text=pieces[i].slice(mark?.[0].length??0).replace(/\s+/g,' ').trim();if(!text)continue;
   // Rolling frames can repeat a completed sentence before an unfinished tail.
   for(const prefix of sentenceBoundaries(text).complete){
    const old=this.rows.find(row=>row.source===input.source&&row.speaker===speaker&&input.time-row.lastSeen<=12000&&(row.assemblyKey===fragmentKey(prefix)||fragmentKey(row.text).endsWith(' '+fragmentKey(prefix))));
    if(!old)break;old.lastSeen=input.time;candidate.rowIds.push(old.id);text=text.slice(text.indexOf(prefix)+prefix.length).trim();
   }
   if(!text)continue;
   const existing=this.rows.find(row=>row.source===input.source&&row.speaker===speaker&&(row.assemblyKey===fragmentKey(text)||(!row.edited&&sameFragment(row.text,text))));
   if(existing&&!this.buffer){existing.lastSeen=input.time;candidate.rowIds.push(existing.id);continue;}
   let joined=this.buffer?joinFragments(this.buffer.text,text):{text,overlap:0};
   if(this.buffer){
    const b=this.buffer,last=b.fragments.at(-1)!;
    const compatible=b.source===input.source&&b.speaker===speaker&&b.scene===input.scene&&fragment.firstSeen-last.lastSeen<=(this.options.gap??12000);
    const continuation=joined.overlap>0||/^[a-z]/.test(text)||/,$/.test(b.text);
    if(!compatible||!continuation||joined.text.length>600||b.fragments.length>=12){this.flushBuffer(!compatible?'boundary':'uncertain');joined={text,overlap:0};}
   }
   if(!this.buffer)this.buffer={text:'',source:input.source,speaker,scene:input.scene,fragments:[],review:false,stitched:false};
   const b=this.buffer;b.stitched ||=b.fragments.length>0;b.review ||=transient||input.confidence<90||/[|¦~]/.test(text);
   b.text=joined.text;b.fragments.push(fragment);
   const parsed=sentenceBoundaries(b.text);
   for(const sentence of parsed.complete){const row=this.emit(sentence,b,false);if(row)candidate.rowIds.push(row.id);}
   if(parsed.tail){b.text=parsed.tail;if(parsed.complete.length)b.fragments=[fragment];}
   else this.buffer=null;
  }
 }
 private emit(text:string,b:Buffer,incomplete:boolean){
  const identity=fragmentKey(text),old=this.rows.find(r=>r.source===b.source&&r.speaker===b.speaker&&r.assemblyKey===identity);
  if(old){old.lastSeen=b.fragments.at(-1)!.lastSeen;return old;}
  const capturedAt=b.fragments[0].firstSeen,review=b.review||incomplete;
  const row:HistorySentence={id:`h-${capturedAt}-${++this.sequence}`,original:b.fragments.map(f=>f.raw).join('\n').slice(0,1200),text,source:b.source,confidence:Math.min(...b.fragments.map(f=>f.confidence)),capturedAt,lastSeen:b.fragments.at(-1)!.lastSeen,needsReview:review,edited:false,fragments:cloneFragments(b.fragments),quality:incomplete?'fragment':review?'review':b.stitched?'stitched':'complete',mergeReason:incomplete?'未确认句尾；保留片段供校对':b.stitched?'同来源短时间字幕连续/重叠拼接':'明确标点',speaker:b.speaker,scene:b.scene,order:this.sequence,assemblyKey:identity};
  this.rows.unshift(row);this.rows=this.rows.slice(0,this.options.limit??60);return row;
 }
 private flushBuffer(reason:string){if(this.buffer){this.buffer.review=true;const row=this.emit(this.buffer.text,this.buffer,true);if(row)row.mergeReason=reason==='stop'?'识别结束，句尾未确认':reason==='timeout'?'字幕间隔超时，未猜测后文':'来源、场景或连续性变化，保留可编辑片段';this.buffer=null;}}
 flush(reason='stop',_now=Date.now()){if(this.candidate&&!this.candidate.consumed&&this.candidate.input.confidence>=85)this.consume(this.candidate,true);this.flushBuffer(reason);this.candidate=null;}
 private remember(before:HistorySentence[],after:string[]){this.changes.push({before:clone(before),after});this.changes=this.changes.slice(-20);}
 edit(id:string,text:string){const row=this.rows.find(r=>r.id===id);if(row&&text.trim()&&text.length<=600){this.remember([row],[id]);row.text=text.trim();row.edited=true;row.needsReview=false;row.quality='complete';}}
 split(id:string){const row=this.rows.find(r=>r.id===id);if(!row)return false;const parsed=sentenceBoundaries(row.text);const pieces=row.text.includes('\n')?row.text.split(/\n+/).map(t=>t.trim()).filter(Boolean):[...parsed.complete,...(parsed.tail?[parsed.tail]:[])];if(pieces.length<2)return false;
  const parts=pieces.map((text,i)=>({...row,id:i?`h-split-${++this.sequence}`:id,text,order:(row.order??0)+i*.001,edited:true,needsReview:!/[.!?][\"']?$/.test(text),quality:(/[.!?][\"']?$/.test(text)?'complete':'fragment') as HistorySentence['quality']}));this.remember([row],parts.map(p=>p.id));this.rows.splice(this.rows.indexOf(row),1,...parts.reverse());return true;
 }
 merge(ids:string[]){const chosen=this.rows.filter(r=>ids.includes(r.id)).reverse();if(chosen.length<2||chosen.some(r=>r.source!==chosen[0].source||r.speaker!==chosen[0].speaker))return false;
  const first=chosen[0],text=chosen.map(r=>r.text).join(' ');if(text.length>600)return false;const merged={...first,text,original:chosen.map(r=>r.original).join('\n').slice(0,1200),lastSeen:chosen.at(-1)!.lastSeen,fragments:chosen.flatMap(r=>r.fragments??[]).slice(0,12),edited:true,needsReview:false};this.remember(chosen,[first.id]);this.rows=this.rows.filter(r=>!ids.includes(r.id));this.rows.push(merged);this.sort();return true;
 }
 group(ids:string[],groupId='g-manual-'+(++this.sequence)){const rows=this.rows.filter(r=>ids.includes(r.id));this.remember(rows,ids);rows.forEach(r=>r.groupId=groupId);}
 undo(){const change=this.changes.pop();if(!change)return false;for(const old of change.before){const current=this.rows.find(r=>r.id===old.id);if(current){old.lastSeen=Math.max(old.lastSeen,current.lastSeen);for(const fragment of old.fragments??[]){const newer=current.fragments?.find(f=>f.id===fragment.id);if(newer)fragment.lastSeen=Math.max(fragment.lastSeen,newer.lastSeen);}}}this.rows=this.rows.filter(row=>!change.after.includes(row.id)&&!change.before.some(old=>old.id===row.id));this.rows.push(...change.before);this.sort();return true;}
 private sort(){this.rows.sort((a,b)=>b.capturedAt-a.capturedAt||(b.order??0)-(a.order??0));this.rows=this.rows.slice(0,this.options.limit??60);}
 remove(id:string){const rows=this.rows.filter(r=>r.id===id);this.remember(rows,[]);this.rows=this.rows.filter(r=>r.id!==id);}
 clear(){this.rows=[];this.candidate=null;this.buffer=null;this.changes=[];}
}
function cloneFragments(fragments:SubtitleFragment[]):SubtitleFragment[]{return fragments.map(f=>({...f}));}
