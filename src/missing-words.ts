import {normalizeWord} from './domain';
const KEY='sentence-dock.missing-words.v1';
export interface MissingWord {word:string;count:number;last:number}
export function missingWords():MissingWord[]{
 try{const value=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(value)?value.filter(v=>typeof v?.word==='string'&&v.word.length<=100&&Number.isFinite(v.count)&&Number.isFinite(v.last)).slice(0,100):[];}catch{return [];}
}
// Only full-card missing lookups; no sentences, screenshots, telemetry or external service.
export function recordMissingWord(input:string){
 const word=normalizeWord(input);if(!/^[a-z][a-z' .-]{0,99}$/.test(word))return;
 const rows=missingWords(),old=rows.find(row=>row.word===word),now=Date.now();
 if(old&&now-old.last<60000)return;
 const next=[{word,count:(old?.count??0)+1,last:now},...rows.filter(row=>row.word!==word)].slice(0,100);
 try{localStorage.setItem(KEY,JSON.stringify(next));}catch{/* A missing-word counter must not block learning. */}
}
export function clearMissingWords(){localStorage.removeItem(KEY);}
