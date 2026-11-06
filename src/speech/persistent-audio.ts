import {MODEL_REVISION} from './model';
export interface CachedPCM {audio:Float32Array<ArrayBuffer>;sampleRate:number}
interface Meta {key:string;bytes:number;lastUsed:number;created:number}
const request=<T>(r:IDBRequest<T>)=>new Promise<T>((resolve,reject)=>{r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
const finished=(tx:IDBTransaction)=>new Promise<void>((resolve,reject)=>{tx.oncomplete=()=>resolve();tx.onerror=tx.onabort=()=>reject(tx.error??new Error('发音缓存不可用'));});
export async function speechAudioKey(input:{text:string;voice:string;accent:string;speed:number;phonemes?:string}) {
 const raw=JSON.stringify(['kokoro-q8-v1',MODEL_REVISION,input.voice,input.accent,input.speed,input.text,
  ...(input.phonemes === undefined ? [] : ["kokoro-phonemes-v1", input.phonemes])]);
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw));
 return [...new Uint8Array(digest)].map(b=>b.toString(16).padStart(2,'0')).join('');
}
// Derived and disposable data ONLY. Never open/upgrade the sentence-dock learning database.
export class PersistentAudioCache {
 private connection:Promise<IDBDatabase>|undefined;
 private limit:number;
 private now:()=>number;
 private ttl:number;
 constructor(private options:{factory?:IDBFactory;name?:string;maxBytes?:number;now?:()=>number;ttl?:number}={}) {
  this.limit=options.maxBytes??64*1024*1024;this.now=options.now??Date.now;this.ttl=options.ttl??30*86400000;
 }
 private db(){
  if(!this.connection)this.connection=new Promise<IDBDatabase>((resolve,reject)=>{
   const factory=this.options.factory??(typeof indexedDB==='undefined'?undefined:indexedDB);
   if(!factory){reject(new Error('浏览器不支持本地发音缓存'));return;}
   const r=factory.open(this.options.name??'sentence-dock-audio-v1',1);
   r.onupgradeneeded=()=>{r.result.createObjectStore('audio');r.result.createObjectStore('meta',{keyPath:'key'});};
   r.onerror=()=>reject(r.error);r.onblocked=()=>reject(new Error('发音缓存被其他页面占用'));
   r.onsuccess=()=>{r.result.onversionchange=()=>r.result.close();resolve(r.result);};
  }).catch(error=>{this.connection=undefined;throw error;});
  return this.connection;
 }
 async get(key:string):Promise<CachedPCM|undefined>{
  if(!this.limit)return;
  const db=await this.db(),tx=db.transaction(['audio','meta'],'readwrite'),done=finished(tx);
  // The exact-key array distinguishes a missing row from a stored undefined.
  const [rows,meta]=await Promise.all([request(tx.objectStore('audio').getAll(key,1)),request(tx.objectStore('meta').get(key))]);
  const row=rows[0];
  const valid=meta&&this.now()-meta.created<=this.ttl&&row?.audio instanceof ArrayBuffer&&row.audio.byteLength===meta.bytes&&row.sampleRate===24000&&row.audio.byteLength>0&&row.audio.byteLength<=this.limit&&row.audio.byteLength%4===0;
  let value:CachedPCM|undefined;
  if(valid){const audio=new Float32Array(row.audio);if(audio.every(Number.isFinite)){value={audio,sampleRate:row.sampleRate};tx.objectStore('meta').put({...meta,lastUsed:this.now()});}}
  if(!value){
   if(rows.length)tx.objectStore('audio').delete(key);
   if(meta!==undefined)tx.objectStore('meta').delete(key);
  }
  await done;return value;
 }
 async put(key:string,value:CachedPCM){
  const bytes=value.audio.byteLength;
  if(!this.limit||!bytes||bytes>this.limit||value.sampleRate!==24000||!value.audio.every(Number.isFinite))return;
  const db=await this.db();if(!this.limit||bytes>this.limit)return;
  const tx=db.transaction(['audio','meta'],'readwrite'),done=finished(tx);
  const meta=tx.objectStore('meta'),audio=tx.objectStore('audio');
  const rows=(await request(meta.getAll()) as Meta[]).filter(row=>row.key!==key).sort((a,b)=>a.lastUsed-b.lastUsed);
  let total=rows.reduce((sum,row)=>sum+row.bytes,bytes);
  for(let i=rows.length-1;i>=0;i--)if(this.now()-rows[i].created>this.ttl){const [old]=rows.splice(i,1);total-=old.bytes;meta.delete(old.key);audio.delete(old.key);}
  while(rows.length&&(total>this.limit||rows.length>=255)){const old=rows.shift()!;total-=old.bytes;meta.delete(old.key);audio.delete(old.key);}
  if(!this.limit){await done;return;}
  audio.put({audio:value.audio.slice().buffer,sampleRate:value.sampleRate},key);
  meta.put({key,bytes,lastUsed:this.now(),created:this.now()});await done;
 }
 async stats(){
  const db=await this.db(),tx=db.transaction('meta','readonly'),done=finished(tx);
  const rows=await request(tx.objectStore('meta').getAll()) as Meta[];await done;
  return {entries:rows.length,bytes:rows.reduce((sum,row)=>sum+row.bytes,0),limit:this.limit};
 }
 async setLimit(bytes:number){this.limit=Math.max(0,Math.min(128*1024*1024,bytes));if(!this.limit)await this.clear();else await this.trim();}
 private async trim(){
  const db=await this.db(),tx=db.transaction(['audio','meta'],'readwrite'),done=finished(tx);
  const meta=tx.objectStore('meta'),rows=(await request(meta.getAll()) as Meta[]).sort((a,b)=>a.lastUsed-b.lastUsed);
  let total=rows.reduce((sum,row)=>sum+row.bytes,0);
  while(rows.length&&total>this.limit){const row=rows.shift()!;total-=row.bytes;meta.delete(row.key);tx.objectStore('audio').delete(row.key);}
  await done;
 }
 async clear(){const db=await this.db(),tx=db.transaction(['audio','meta'],'readwrite'),done=finished(tx);tx.objectStore('audio').clear();tx.objectStore('meta').clear();await done;}
 close(){void this.connection?.then(db=>db.close());this.connection=undefined;}
}
