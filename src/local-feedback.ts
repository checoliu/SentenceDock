import {APP_VERSION} from './version';

// Separate from learning data and its version-1 backup; never uploads or evicts.
export const FEEDBACK_KEY='sentence-dock.feedback.v1';
export const MAX_FEEDBACK_COUNT=200;
const MAX_BYTES=2*1024*1024;
export const FEEDBACK_TYPES={meaning:'中文释义不合适',pos:'词性错误',example:'例句有问题',pronunciation:'发音不自然',other:'其他问题'} as const;
export type FeedbackType=keyof typeof FEEDBACK_TYPES;
export interface FeedbackContext {
 word:string;lemma:string;
 meanings:{pos:string;senseId:string;chinese:string;english?:string;sources:{identity:string;sourceId:string;sourceRecord?:string;sourceSynset?:string;license?:string}[]}[];
 contextStatus:string;
 manualMeaning?:string;
}
export interface LocalFeedback {
 id:string;createdAt:string;appVersion:string;type:FeedbackType;note:string;
 context:FeedbackContext;sentence?:string;
}
function text(v:unknown,max:number):v is string{return typeof v==='string'&&v.length<=max;}
function valid(row:LocalFeedback){
 const c=row?.context;
 return text(row?.id,100)&&text(row.createdAt,50)&&!Number.isNaN(Date.parse(row.createdAt))&&text(row.appVersion,80)
  &&Object.hasOwn(FEEDBACK_TYPES,row.type)&&text(row.note,2000)&&(row.sentence===undefined||text(row.sentence,100000))
  &&c&&text(c.word,100)&&!!c.word.trim()&&text(c.lemma,100)&&text(c.contextStatus,100)
  &&(c.manualMeaning===undefined||text(c.manualMeaning,2000))&&Array.isArray(c.meanings)&&c.meanings.length<=300
  &&c.meanings.every(m=>text(m.pos,100)&&text(m.senseId,2000)&&text(m.chinese,20000)&&(m.english===undefined||text(m.english,20000))
   &&Array.isArray(m.sources)&&m.sources.length<=300&&m.sources.every(s=>text(s.identity,50000)&&text(s.sourceId,2000)
    &&(s.sourceRecord===undefined||text(s.sourceRecord,2000))&&(s.sourceSynset===undefined||text(s.sourceSynset,500))&&(s.license===undefined||text(s.license,2000))));
}
export function readFeedback():LocalFeedback[]{
 const raw=localStorage.getItem(FEEDBACK_KEY);
 if(raw===null)return [];
 try{
  if(new TextEncoder().encode(raw).byteLength>MAX_BYTES)throw Error();
  const rows:LocalFeedback[]=JSON.parse(raw);
  if(!Array.isArray(rows)||rows.length>MAX_FEEDBACK_COUNT||!rows.every(valid)||new Set(rows.map(r=>r.id)).size!==rows.length)throw Error();
  return rows;
 }catch{throw Error('本地反馈记录无法读取，原记录未修改；请保留站点数据并联系维护者。');}
}
export function appendFeedback(input:Pick<LocalFeedback,'type'|'note'|'context'|'sentence'>):LocalFeedback{
 const row:LocalFeedback={id:crypto.randomUUID(),createdAt:new Date().toISOString(),appVersion:APP_VERSION,...input};
 if(!valid(row))throw Error('反馈内容超出支持范围，尚未保存。请缩短说明后重试。');
 const rows=readFeedback();
 if(rows.length>=MAX_FEEDBACK_COUNT)throw Error('本地反馈已达200条，尚未保存；请先导出留存，原记录不会自动删除。');
 const next=JSON.stringify([...rows,row]);
 if(new TextEncoder().encode(next).byteLength>MAX_BYTES)throw Error('本地反馈空间已满，尚未保存；请导出留存，原记录不会自动删除。');
 try{localStorage.setItem(FEEDBACK_KEY,next);}catch{throw Error('本地反馈保存失败，请检查浏览器存储空间；说明仍保留，可重试。');}
 window.dispatchEvent(new Event('sentence-dock-feedback-changed'));
 return row;
}
export function serializeFeedback(){
 const records=readFeedback();
 return JSON.stringify({format:'sentence-dock-feedback',schemaVersion:1,appVersion:APP_VERSION,exportedAt:new Date().toISOString(),count:records.length,privacy:'Local feedback only. Sentences are included only when explicitly selected. Export manually; no automatic uploads.',records},null,2);
}
