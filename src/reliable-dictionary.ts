import type {DictionaryEntry} from './dictionary';
import {dictionaryChinese} from './chinese';
import {normalizeWord} from './domain';
interface Source{id:string;url:string;license:string;sha256:string;attribution:string}
// Source-authored Chinese only. English definitions/AI translations are never promoted here.
export function verifiedChineseEntries(value:unknown,words:string[]):DictionaryEntry[]{
 if(!value||typeof value!=='object')return[];const data=value as {sources?:Source[];entries?:{word:string;pos:string;sourceId:string;gloss:string;sourceSense?:string}[]};if(!Array.isArray(data.sources)||!Array.isArray(data.entries))return[];
 const wanted=new Set(words.map(normalizeWord)),sources=data.sources.filter(s=>s&&typeof s.id==='string'&&s.license==='CC-BY-SA-4.0'&&/^[a-f0-9]{64}$/.test(s.sha256)&&typeof s.attribution==='string'&&s.attribution.trim()&&/^https:\/\/(?:zh\.wiktionary\.org|en\.wiktionary\.org|kaikki\.org)\//.test(s.url));
 return data.entries.flatMap(e=>{if(!e||typeof e!=='object')return[];const source=sources.find(s=>s.id===e.sourceId);if(!source||typeof e.word!=='string'||!wanted.has(normalizeWord(e.word))||!['noun','verb','adj','adv'].includes(e.pos)||typeof e.gloss!=='string'||!/[\u3400-\u9fff]/.test(e.gloss)||/Template:|模板:|\{\{|\}\}/i.test(e.gloss))return[];
 const normalized=dictionaryChinese(e.gloss).trim(),parts=normalized.split(/\s*\/\s*/);const gloss=parts.length>1&&parts.every(p=>p===parts[0])?parts[0]:normalized;
 return[{word:e.word,pos:e.pos,phonetics:[],sourceUrl:source.url,source:source.id,senses:[{gloss,tags:[],topics:[],...(typeof e.sourceSense==='string'?{sourceSense:e.sourceSense}:{})}]}];});
}
let cached:Promise<unknown>|undefined;
export async function reliableChinese(words:string[]){
 if(!cached)cached=fetch('/dictionary/reliable-zh-v0353.json',{credentials:'omit',referrerPolicy:'no-referrer'}).then(r=>{if(!r.ok)throw Error('optional source unavailable');return r.json();}).catch(()=>{cached=undefined;return null;});
 return verifiedChineseEntries(await cached,words);
}
