import {cleanFragment,fragmentKey,sameFragment,sentenceBoundaries,joinFragments,coveredFragment,spacingEquivalent,usableFragment,plausibleContinuation} from './subtitle-text';
export interface SubtitleFragment {id:string;raw:string;text:string;firstSeen:number;lastSeen:number;confidence:number;speaker?:string;scene?:string}
export interface HistorySentence {id:string;original:string;text:string;source:string;confidence:number;capturedAt:number;lastSeen:number;needsReview:boolean;edited:boolean;fragments?:SubtitleFragment[];quality?:'complete'|'stitched'|'review'|'fragment';mergeReason?:string;groupId?:string;speaker?:string;scene?:string;order?:number;assemblyKey?:string}
export interface SubtitleObservation {raw:string;text:string;source:string;confidence:number;time:number;speaker?:string;scene?:string;sceneChange?:boolean}
type Candidate={input:SubtitleObservation;fragment:SubtitleFragment;seen:number;consumed:boolean;rowIds:string[]};
type Buffer={text:string;source:string;fragments:SubtitleFragment[];speaker?:string;scene?:string;review:boolean;stitched:boolean};
const clone=(rows:HistorySentence[]):HistorySentence[]=>JSON.parse(JSON.stringify(rows));
export interface SubtitleProcessingTiming {time:number;normalizeMs:number;dedupeMs:number;assemblyMs:number;totalMs:number;stableWaitMs?:number}
export const HISTORY_LIMIT=5000;
export class SubtitleHistory{
 private blocked=false;private latestUnstored="";
 capacity(){return {limit:this.options.limit??HISTORY_LIMIT,blocked:this.blocked&&this.rows.length>=(this.options.limit??HISTORY_LIMIT),latestUnstored:this.latestUnstored};}
 private rows:HistorySentence[]=[];private candidate:Candidate|null=null;private buffer:Buffer|null=null;private sequence=0;
 private lastObservation=-Infinity;
 private samples:SubtitleProcessingTiming[]=[];private dedupeWork=0;
 profile(){return this.samples.map(s=>({...s}));}
 private findDuplicate(predicate:(row:HistorySentence)=>boolean,observedAt=this.lastObservation){const at=performance.now();const row=this.rows.find(row=>observedAt-row.lastSeen<=12000&&predicate(row));this.dedupeWork+=performance.now()-at;return row;}
 private evidence:{time:number;raw:string;decision:string}[]=[];
 trace(){return this.evidence.map(e=>({...e}));}
 private record(input:SubtitleObservation,decision:string){this.evidence.push({time:input.time,raw:input.raw.slice(0,600),decision});this.evidence=this.evidence.slice(-60);}
 private changes:{before:HistorySentence[];after:string[]}[]=[];
 constructor(private options:{limit?:number;ttl?:number;gap?:number}={}){}
 list(now=Date.now()){
  if(this.candidate&&!this.candidate.consumed&&now-this.candidate.input.time>(this.options.gap??12000)){if(this.candidate.input.confidence>=85)this.flush("timeout",now);else this.candidate=null;}
  if(this.buffer&&now-this.buffer.fragments.at(-1)!.lastSeen>(this.options.gap??12000))this.flush('timeout',now);
  const ttl=this.options.ttl??30*60000;
  this.rows=this.rows.filter(r=>now-r.lastSeen<=ttl);
  this.evidence=this.evidence.filter(e=>now-e.time<=ttl);this.samples=this.samples.filter(s=>now-s.time<=ttl);
  this.changes=this.changes.filter(change=>change.before.length>0&&change.before.every(row=>now-row.lastSeen<=ttl));
  return [...this.rows];
 }
 draft(){return this.buffer?{text:this.buffer.text,source:this.buffer.source,stable:true}:null;}
 observe(input:SubtitleObservation){
  const started=performance.now();let normalizeMs=0,stableWaitMs:number|undefined;this.dedupeWork=0;
  try{
  if(!Number.isFinite(input.time)||input.time<this.lastObservation){this.record(input,'过期观察，未处理');return;}
  this.lastObservation=input.time;
  const normalizeStart=performance.now();
  const text=cleanFragment(/\n/.test(input.raw)?input.raw:input.text);
  normalizeMs=performance.now()-normalizeStart;
  const context=this.buffer??(this.candidate&&this.candidate.input.source===input.source&&this.candidate.input.speaker===input.speaker&&this.candidate.input.scene===input.scene&&input.time-this.candidate.input.time<=8000?{text:this.candidate.input.text}:null);
  if(!usableFragment(text,!!context&&plausibleContinuation(context.text,text))||!Number.isFinite(input.confidence)||input.confidence<70){this.record(input,'缺乏可靠文本，保留诊断原文');return;}
  this.list(input.time);
  const previous=this.candidate;
  const same=previous&&previous.input.source===input.source&&previous.input.speaker===input.speaker&&previous.input.scene===input.scene&&!input.sceneChange&&input.time-previous.input.time<=8000&&sameFragment(previous.input.text,text);
  if(same){
   if(previous.seen===1)stableWaitMs=input.time-previous.fragment.firstSeen;
   previous.seen++;previous.input={...previous.input,time:input.time};previous.fragment.lastSeen=input.time;
   if(!previous.consumed)this.consume(previous,false);
   // Punctuation may arrive after stable words. Reparse the buffer without appending them twice.
   if(this.buffer&&this.buffer.source===input.source&&this.buffer.speaker===input.speaker&&this.buffer.scene===input.scene&&!input.sceneChange&&fragmentKey(this.buffer.text)===fragmentKey(text)&&sentenceBoundaries(text).complete.length){
    this.buffer.text=text;this.buffer.fragments.push({...previous.fragment,id:'f-'+(++this.sequence),raw:input.raw.slice(0,600),text,firstSeen:input.time,lastSeen:input.time});this.buffer.fragments=this.buffer.fragments.slice(-12);
    const parsed=sentenceBoundaries(text);for(const sentence of parsed.complete){const row=this.emit(sentence,this.buffer,false);if(row)previous.rowIds.push(row.id);}
    if(parsed.tail)this.buffer.text=parsed.tail;else this.buffer=null;
   }
   for(const row of this.rows)if(previous.rowIds.includes(row.id))row.lastSeen=input.time;
   this.record(input,'稳定/重复观察');return;
  }
  if(previous&&!previous.consumed&&previous.input.confidence>=85)this.consume(previous,true);
  if(input.sceneChange)this.flushBuffer('scene');
  this.candidate={input:{...input,text},fragment:{id:'f-'+(++this.sequence),raw:input.raw.slice(0,600),text,firstSeen:input.time,lastSeen:input.time,confidence:input.confidence,speaker:input.speaker,scene:input.scene},seen:1,consumed:false,rowIds:[]};
  this.record(input,'新候选');
  }finally{const totalMs=performance.now()-started;this.samples.push({time:input.time,normalizeMs,dedupeMs:this.dedupeWork,assemblyMs:Math.max(0,totalMs-normalizeMs-this.dedupeWork),totalMs,stableWaitMs});this.samples=this.samples.slice(-120);}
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
    const old=this.findDuplicate(row=>row.source===input.source&&row.speaker===speaker&&row.scene===input.scene&&row.quality!=='fragment'&&input.time-row.lastSeen<=12000&&(row.assemblyKey===fragmentKey(prefix)||fragmentKey(row.text).endsWith(' '+fragmentKey(prefix))), input.time);
    if(!old)break;old.lastSeen=input.time;candidate.rowIds.push(old.id);text=text.slice(text.indexOf(prefix)+prefix.length).trim();
   }
   if(!text)continue;
   const recent=this.findDuplicate(row=>row.source===input.source&&row.speaker===speaker&&row.scene===input.scene&&input.time-row.lastSeen<=12000&&input.time>=row.lastSeen&&(coveredFragment(text,row.edited?row.original:row.text)||(!transient&&spacingEquivalent(row.edited?row.original:row.text,text))), input.time);
   if(recent){
    if(!recent.edited&&spacingEquivalent(recent.text,text)){recent.text=text;recent.assemblyKey=fragmentKey(text);recent.mergeReason='连续稳定画面提供了完整词形；仅修正可逐字符核对的词内空格';}
    recent.lastSeen=input.time;recent.fragments=[...(recent.fragments??[]),{...fragment}].slice(-12);candidate.rowIds.push(recent.id);continue;
   }
   const existing=this.findDuplicate(row=>row.source===input.source&&row.speaker===speaker&&row.scene===input.scene&&input.time-row.lastSeen<=12000&&(row.assemblyKey===fragmentKey(text)||(!row.edited&&sameFragment(row.text,text))), input.time);
   if(existing&&!this.buffer){
    if(!existing.edited&&existing.quality==='fragment'&&sentenceBoundaries(text).complete.length){existing.text=text;existing.quality=transient?'review':'complete';existing.needsReview=transient;existing.fragments=[...(existing.fragments??[]),{...fragment}].slice(-12);existing.mergeReason='后续画面补充了可核对的句尾标点';}
    existing.lastSeen=input.time;candidate.rowIds.push(existing.id);continue;
   }
   // A wider, independently observed frame supersedes its literal cropped fragment.
   let recovered:SubtitleFragment[]=[];
   if(this.buffer&&this.buffer.source===input.source&&this.buffer.speaker===speaker&&this.buffer.scene===input.scene&&coveredFragment(this.buffer.text,text)){recovered=this.buffer.fragments;this.buffer=null;}
   let joined=this.buffer?joinFragments(this.buffer.text,text):{text,overlap:0};
   if(this.buffer){
    const b=this.buffer,last=b.fragments.at(-1)!;
    const compatible=b.source===input.source&&b.speaker===speaker&&b.scene===input.scene&&fragment.firstSeen-last.lastSeen<=(this.options.gap??12000);
    const continuation=joined.overlap>0||plausibleContinuation(b.text,text);
    if(!compatible||!continuation||joined.text.length>600||b.fragments.length>=12){this.flushBuffer(!compatible?'boundary':'uncertain');joined={text,overlap:0};}
   }
   if(!this.buffer)this.buffer={text:'',source:input.source,speaker,scene:input.scene,fragments:recovered,review:false,stitched:false};
   const b=this.buffer;b.stitched ||=b.fragments.length>0;b.review ||=transient||input.confidence<90||/[|¦~]/.test(text)||(joined.overlap===0&&joined.text!==text);
   b.text=joined.text;b.fragments.push(fragment);
   const parsed=sentenceBoundaries(b.text);
   for(const sentence of parsed.complete){const row=this.emit(sentence,b,false);if(row)candidate.rowIds.push(row.id);}
   if(parsed.tail){b.text=parsed.tail;if(parsed.complete.length)b.fragments=[fragment];}
   else this.buffer=null;
  }
 }
 private emit(text:string,b:Buffer,incomplete:boolean){
  const identity=fragmentKey(text),old=this.findDuplicate(r=>r.source===b.source&&r.speaker===b.speaker&&r.scene===b.scene&&b.fragments.at(-1)!.lastSeen-r.lastSeen<=12000&&r.assemblyKey===identity, b.fragments.at(-1)!.lastSeen);
  if(old){old.lastSeen=b.fragments.at(-1)!.lastSeen;return old;}
  if(this.rows.length>=(this.options.limit??HISTORY_LIMIT)){this.blocked=true;this.latestUnstored=text;return undefined;}
  this.blocked=false;this.latestUnstored="";
  const capturedAt=b.fragments[0].firstSeen,review=b.review||incomplete;
  const row:HistorySentence={id:`h-${capturedAt}-${++this.sequence}`,original:b.fragments.map(f=>f.raw).join('\n').slice(0,1200),text,source:b.source,confidence:Math.min(...b.fragments.map(f=>f.confidence)),capturedAt,lastSeen:b.fragments.at(-1)!.lastSeen,needsReview:review,edited:false,fragments:cloneFragments(b.fragments),quality:incomplete?'fragment':review?'review':b.stitched?'stitched':'complete',mergeReason:incomplete?'未确认句尾；保留片段供校对':b.stitched?'同来源短时间字幕连续/重叠拼接':'明确标点',speaker:b.speaker,scene:b.scene,order:this.sequence,assemblyKey:identity};
  this.rows.unshift(row);return row;
 }
 private flushBuffer(reason:string){if(this.buffer){this.buffer.review=true;const row=this.emit(this.buffer.text,this.buffer,true);if(row)row.mergeReason=reason==='stop'?'识别结束，句尾未确认':reason==='timeout'?'字幕间隔超时，未猜测后文':'来源、场景或连续性变化，保留可编辑片段';this.buffer=null;}}
 flush(reason='stop',_now=Date.now()){if(this.candidate&&!this.candidate.consumed&&this.candidate.input.confidence>=85)this.consume(this.candidate,true);this.flushBuffer(reason);this.candidate=null;}
 private remember(before:HistorySentence[],after:string[]){this.changes.push({before:clone(before),after});this.changes=this.changes.slice(-20);}
 edit(id:string,text:string){const row=this.rows.find(r=>r.id===id);if(row&&text.trim()&&text.length<=600){this.remember([row],[id]);row.text=text.trim();row.edited=true;row.needsReview=false;row.quality='complete';}}
 split(id:string){const row=this.rows.find(r=>r.id===id);if(!row)return false;const parsed=sentenceBoundaries(row.text);const pieces=row.text.includes('\n')?row.text.split(/\n+/).map(t=>t.trim()).filter(Boolean):[...parsed.complete,...(parsed.tail?[parsed.tail]:[])];if(pieces.length<2||this.rows.length-1+pieces.length>(this.options.limit??HISTORY_LIMIT))return false;
  const parts=pieces.map((text,i)=>({...row,id:i?`h-split-${++this.sequence}`:id,text,order:(row.order??0)+i*.001,edited:true,needsReview:!/[.!?][\"']?$/.test(text),quality:(/[.!?][\"']?$/.test(text)?'complete':'fragment') as HistorySentence['quality']}));this.remember([row],parts.map(p=>p.id));this.rows.splice(this.rows.indexOf(row),1,...parts.reverse());return true;
 }
 merge(ids:string[]){const chosen=this.rows.filter(r=>ids.includes(r.id)).reverse();if(chosen.length<2||chosen.some(r=>r.source!==chosen[0].source||r.speaker!==chosen[0].speaker))return false;
  const first=chosen[0],text=chosen.map(r=>r.text).join(' ');if(text.length>600)return false;const merged={...first,text,original:chosen.map(r=>r.original).join('\n').slice(0,1200),lastSeen:chosen.at(-1)!.lastSeen,fragments:chosen.flatMap(r=>r.fragments??[]).slice(0,12),edited:true,needsReview:false};this.remember(chosen,[first.id]);this.rows=this.rows.filter(r=>!ids.includes(r.id));this.rows.push(merged);this.sort();return true;
 }
 group(ids:string[],groupId='g-manual-'+(++this.sequence)){const rows=this.rows.filter(r=>ids.includes(r.id));this.remember(rows,ids);rows.forEach(r=>r.groupId=groupId);}
 undo(){const next=this.changes.at(-1);if(!next)return false;if(this.rows.filter(row=>!next.after.includes(row.id)&&!next.before.some(old=>old.id===row.id)).length+next.before.length>(this.options.limit??HISTORY_LIMIT))return false;const change=this.changes.pop()!;for(const old of change.before){const current=this.rows.find(r=>r.id===old.id);if(current){old.lastSeen=Math.max(old.lastSeen,current.lastSeen);for(const fragment of old.fragments??[]){const newer=current.fragments?.find(f=>f.id===fragment.id);if(newer)fragment.lastSeen=Math.max(fragment.lastSeen,newer.lastSeen);}}}this.rows=this.rows.filter(row=>!change.after.includes(row.id)&&!change.before.some(old=>old.id===row.id));this.rows.push(...change.before);this.sort();return true;}
 private sort(){this.rows.sort((a,b)=>b.capturedAt-a.capturedAt||(b.order??0)-(a.order??0));}
 remove(id:string){const rows=this.rows.filter(r=>r.id===id);this.remember(rows,[]);this.rows=this.rows.filter(r=>r.id!==id);}
 clear(){this.blocked=false;this.latestUnstored="";this.rows=[];this.candidate=null;this.buffer=null;this.changes=[];this.evidence=[];this.samples=[];this.lastObservation=-Infinity;}
}
function cloneFragments(fragments:SubtitleFragment[]):SubtitleFragment[]{return fragments.map(f=>({...f}));}
