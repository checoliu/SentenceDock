import type {SubtitleFragment} from "./sentence-history";
export interface SavedSentence {id:string;original:string;text:string;translation:string;source:string;createdAt:number;updatedAt:number;words:string[];status:'new'|'learning'|'mastered';capture?:{capturedAt:number;quality:string;mergeReason?:string;fragments:SubtitleFragment[]}}
const request=<T>(r:IDBRequest<T>)=>new Promise<T>((resolve,reject)=>{r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
const finish=(tx:IDBTransaction)=>new Promise<void>((resolve,reject)=>{tx.oncomplete=()=>resolve();tx.onerror=tx.onabort=()=>reject(tx.error??new Error('句子本保存失败'));});
export function validateSentences(value:unknown):SavedSentence[]{
 const backup=value as {version:number;sentences:SavedSentence[]};
 if(backup?.version!==1||!Array.isArray(backup.sentences)||backup.sentences.length>1000)throw Error('句子备份格式错误或超过1000条。');
 const ids=new Set<string>();
 for(const s of backup.sentences){
  if(s?.capture){const c=s.capture;if(!Number.isFinite(c.capturedAt)||c.capturedAt<0||!['complete','stitched','review','fragment'].includes(c.quality)||(c.mergeReason!==undefined&&(typeof c.mergeReason!=='string'||c.mergeReason.length>300))||!Array.isArray(c.fragments)||c.fragments.length>12||!c.fragments.every(f=>typeof f?.id==='string'&&f.id.length<=160&&typeof f.raw==='string'&&f.raw.length<=600&&typeof f.text==='string'&&f.text.length<=600&&[f.firstSeen,f.lastSeen,f.confidence].every(Number.isFinite)&&f.firstSeen>=0&&f.lastSeen>=f.firstSeen&&f.confidence>=0&&f.confidence<=100))throw Error('句子片段来源格式或长度错误。');}

  if(!s||!['id','original','text','translation','source'].every(k=>typeof s[k as keyof SavedSentence]==='string')||!s.id||s.id.length>160||ids.has(s.id)||!s.text.trim()||s.text.length>600||s.original.length>1200||s.translation.length>2000||s.source.length>200||![s.createdAt,s.updatedAt].every(v=>Number.isFinite(v)&&v>=0)||!['new','learning','mastered'].includes(s.status)||!Array.isArray(s.words)||s.words.length>30||!s.words.every(w=>typeof w==='string'&&w.length<=160))throw Error('句子记录格式或长度错误。');ids.add(s.id);
 }
 if(new TextEncoder().encode(JSON.stringify(backup)).byteLength>2*1024*1024)throw Error('句子本超过2MiB，请先备份整理。');
 return backup.sentences.map(s=>({...s,words:[...s.words]}));
}
// Explicitly saved excerpts only; never touches sentence-dock words/documents or transient history.
export class SentenceStore{
 private connection:Promise<IDBDatabase>|undefined;
 constructor(private factory?:IDBFactory,private name='sentence-dock-sentences-v1'){}
 private db(){return this.connection??=new Promise<IDBDatabase>((resolve,reject)=>{
  const r=(this.factory??indexedDB).open(this.name,1);r.onupgradeneeded=()=>r.result.createObjectStore('sentences',{keyPath:'id'});
  r.onsuccess=()=>{r.result.onversionchange=()=>{r.result.close();this.connection=undefined;};resolve(r.result);};r.onerror=()=>{this.connection=undefined;reject(r.error);};r.onblocked=()=>{this.connection=undefined;reject(Error('句子本被其他页面占用，请关闭旧版本后重试。'));};
 });}
 async all():Promise<SavedSentence[]>{const db=await this.db(),tx=db.transaction('sentences','readonly'),done=finish(tx);const rows=await request(tx.objectStore('sentences').getAll());await done;return rows.sort((a,b)=>b.updatedAt-a.updatedAt);}
 async save(card:SavedSentence){await this.merge({version:1,sentences:[card]});}
 async merge(value:unknown){
  const incoming=validateSentences(value);const db=await this.db(),tx=db.transaction('sentences','readwrite'),done=finish(tx),store=tx.objectStore('sentences');
  try{const current=await request(store.getAll()) as SavedSentence[],map=new Map(current.map(s=>[s.id,s]));
   for(const s of incoming)if(!map.has(s.id)||map.get(s.id)!.updatedAt<s.updatedAt)map.set(s.id,s);
   const next=validateSentences({version:1,sentences:[...map.values()]});for(const s of next)store.put(s);await done;
  }catch(error){try{tx.abort();}catch{}await done.catch(()=>{});throw error;}
 }
 async remove(id:string){const db=await this.db(),tx=db.transaction('sentences','readwrite'),done=finish(tx);tx.objectStore('sentences').delete(id);await done;}
}
export const sentenceStore=new SentenceStore();
