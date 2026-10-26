import type {DictionaryResult} from '../dictionary';
import type {WordDetails} from '../word-details';
import type {WordInput} from './protocol.ts';
import type {LexicalFacts} from './usage.ts';
import {buildSenseCandidates,limitSourcePool,matchExpression,posOf,senseHash,sourceFor,type SenseCandidate,type SenseSource} from './context-senses.ts';
export class BoundedContextCache<T>{
 private rows=new Map<string,{value:T;bytes:number;at:number}>();private bytes=0;
 constructor(private count:number,private limit:number,private ttl:number,private now:()=>number=Date.now){}
 get(key:string){const row=this.rows.get(key);if(!row)return;if(this.now()-row.at>=this.ttl){this.rows.delete(key);this.bytes-=row.bytes;return;}this.rows.delete(key);this.rows.set(key,row);return row.value;}
 set(key:string,value:T){const bytes=new TextEncoder().encode(JSON.stringify(value)).length,old=this.rows.get(key);if(old){this.rows.delete(key);this.bytes-=old.bytes;}if(bytes>this.limit)return;this.rows.set(key,{value,bytes,at:this.now()});this.bytes+=bytes;while(this.rows.size>this.count||this.bytes>this.limit){const key=this.rows.keys().next().value!,row=this.rows.get(key)!;this.rows.delete(key);this.bytes-=row.bytes;}}
 clear(){this.rows.clear();this.bytes=0;}stats(){return{entries:this.rows.size,bytes:this.bytes,maxEntries:this.count,maxBytes:this.limit};}
}
export interface ContextFacts{lexical:LexicalFacts;candidates:SenseCandidate[];neighbors:{word:string;senses:{pos:string;zh:string;en:string}[]}[];signature:string;reason:string;truncated:boolean;sourceCount?:number}
interface Supplement{version:string;sources:{id:string;url:string;license:string;attribution:string}[];entries:{word:string;pos:string;gloss_zh:string;definition_en?:string;sourceId:string;examples?:string[]}[]}
interface Deps{lookup:(word:string)=>Promise<DictionaryResult>;details:(word:string)=>Promise<WordDetails>;supplement:()=>Promise<Supplement|null>}
const normalized=(s:string)=>s.toLowerCase().replace(/’/g,"'");
const tokens=(s:string)=>Array.from(normalized(s).match(/[a-z]+(?:'[a-z]+)*/g)??[]);
export function createContextLexicon(deps:Deps){
 const raw=new BoundedContextCache<{dictionary:DictionaryResult;details:WordDetails}>(64,3*1024*1024,30*60000),contexts=new BoundedContextCache<ContextFacts>(24,1024*1024,30*60000);const pending=new Map<string,Promise<{dictionary:DictionaryResult;details:WordDetails}>>();let epoch=0;
 async function lookup(word:string){const k=normalized(word),cached=raw.get(k);if(cached)return cached;const existing=pending.get(k);if(existing)return existing;const version=epoch;const job=Promise.all([deps.lookup(word),deps.details(word)]).then(([dictionary,details])=>{const value={dictionary,details};if(version===epoch)raw.set(k,value);return value;}).finally(()=>{if(pending.get(k)===job)pending.delete(k);});pending.set(k,job);return job;}
 return{clear(){epoch++;raw.clear();contexts.clear();pending.clear();},stats(){return{raw:raw.stats(),contexts:contexts.stats(),pending:pending.size};},async load(input:WordInput,signal?:AbortSignal):Promise<ContextFacts>{
  const active=()=>{if(signal?.aborted)throw new DOMException('Context cancelled','AbortError');};active();
  const cacheKey=JSON.stringify([input.word,input.sentence,input.previous??'',input.next??'']),cached=contexts.get(cacheKey);if(cached)return cached;const version=epoch;
  const current=await lookup(input.word);active();const entries=current.details.entries,base=buildSenseCandidates(current.dictionary.entries,entries),ts=tokens(input.sentence),indices=ts.flatMap((w,i)=>w===normalized(input.word)?[i]:[]),at=indices[0]??-1;
  const lexical:LexicalFacts={entries:entries.map(e=>({word:e.word,pos:e.pos,forms:e.forms,canonical:e.source==='ewn'||e.forms.some(f=>f.word.toLowerCase()===e.word.toLowerCase()&&f.tags.some(t=>['canonical','positive','singular','Singular'].includes(t)))})),meanings:current.dictionary.entries.flatMap(e=>e.senses.filter(s=>!s.tags.includes('form-of')).map(s=>({pos:e.pos,gloss:s.gloss}))),sources:['Existing licensed offline sources; docs/DICTIONARY.md'],expansions:current.dictionary.expansions};
  const neighbors:ContextFacts['neighbors']=[],groups=entries.map(e=>[normalized(e.word),...e.forms.map(f=>normalized(f.word))]);
  for(const i of [at-1,at+1,at+2]){active();const w=ts[i];if(!w||w===normalized(input.word)||neighbors.some(n=>n.word===w))continue;try{const n=await lookup(w),c=buildSenseCandidates(n.dictionary.entries,n.details.entries);neighbors.push({word:w,senses:c.filter(c=>c.glossZh).slice(0,3).concat(c.filter(c=>!c.glossZh).slice(0,2)).map(c=>({pos:c.pos,zh:c.glossZh,en:c.definition.slice(0,120)}))});groups.push(...n.details.entries.map(e=>[normalized(e.word),...e.forms.map(f=>normalized(f.word))]));}catch{/* Missing neighboring data does not create a sense. */}}
  const phrases=new Set<string>();
  if(at>=0)for(let len=2;len<=4;len++)for(let start=Math.max(0,at-len+1);start<=at&&start+len<=ts.length;start++){
   const segment=ts.slice(start,start+len);phrases.add(segment.join(' '));if(len>=3&&/^(?:it|him|her|them|me|you|us|a|an|the)$/.test(segment[1]))phrases.add(segment[0]+' '+segment.at(-1));
   if(phrases.size>=16)break;
  }
  for(const query of [...phrases]){active();const first=query.split(' ')[0];if(first===normalized(input.word)){for(const root of current.details.lemmas.slice(0,2))phrases.add(root+' '+query.split(' ').slice(1).join(' '));}else{try{const data=await lookup(first);for(const root of data.details.lemmas.slice(0,2))phrases.add(root+' '+query.split(' ').slice(1).join(' '));groups.push(...data.details.entries.map(e=>[normalized(e.word),...e.forms.map(f=>normalized(f.word))]));}catch{/* no invented root */}}if(phrases.size>=28)break;}
  for(const e of entries)for(const p of e.phrases??[]){const span=matchExpression(p.word,input.sentence,groups,at);if(span)base.push({id:'p-'+senseHash(p.source+'|'+p.word+'|'+p.definition),lemma:p.word,pos:'phrase',glossZh:'',definition:p.definition,sources:[sourceFor(p.source,p.word)],examples:[],frames:[],span});}
  for(const phrase of [...phrases].slice(0,28)){active();try{const p=await lookup(phrase);const candidates=buildSenseCandidates(p.dictionary.entries.filter(e=>e.word.includes(' ')),p.details.entries.filter(e=>e.word.includes(' ')));for(const c of candidates){const span=matchExpression(c.lemma,input.sentence,groups,at);if(span)base.push({...c,span});}}catch{/* Missing MWE stays absent; literal candidates are retained. */}}
  try{const extra=await deps.supplement(),{dictionaryChinese}=await import('../chinese');if(extra&&Array.isArray(extra.entries)&&Array.isArray(extra.sources))for(const e of extra.entries){if(normalized(e.word)!==normalized(input.word)||typeof e.gloss_zh!=='string')continue;const source=extra.sources.find(s=>s.id===e.sourceId);if(!source||source.license!=='CC-BY-SA-4.0')continue;const s:SenseSource={id:source.id,name:source.attribution,url:source.url,license:source.license};const gloss=dictionaryChinese(e.gloss_zh);base.push({id:'x-'+senseHash(JSON.stringify([source.id,e.word,e.pos,gloss,e.definition_en??''])),lemma:e.word,pos:posOf(e.pos),glossZh:gloss,definition:e.definition_en??'',sources:[s],examples:(e.examples??[]).filter(x=>typeof x==='string'),frames:[]});}}
  catch{/* Optional source supplement unavailable: keep existing offline candidates. */}
  active();const candidates=[...new Map(base.map(c=>[c.id,c])).values()];let reason='';
  if(indices.length===0)reason='原句没有所选词，拒绝关联其它句子';
  else if(candidates.length>256)reason='候选超过安全上限，未穷尽来源，不作确定选义';
  else if(!candidates.length)reason='本地词典无可靠候选，不生成义项';
  else if(indices.length!==1&&!candidates.every(c=>['det','conj','prep'].includes(c.pos)))reason='无法唯一定位词位，保留候选';
  else if(ts.length===1&&candidates.length>1)reason='单个多义词没有可消歧上下文';
  else if(/___|[□�]|\[(?:unreadable|missing|inaudible)[^\]]*\]|[a-z0-9][?][a-z0-9]|\.{3,}/i.test(input.sentence))reason='上下文存在缺损，不能补写未出现的内容';
  const value:ContextFacts={lexical,candidates:limitSourcePool(candidates,256),neighbors,signature:senseHash(JSON.stringify(candidates)),reason,truncated:candidates.length>256,sourceCount:candidates.length};if(version===epoch)contexts.set(cacheKey,value);return value;
 }};
}
const local=createContextLexicon({lookup:async word=>(await import('../dictionary')).lookupWord(word),details:async word=>(await import('../word-details')).lookupWordDetails(word),supplement:async()=>{const response=await fetch('/context-lexicon/v0352.json',{credentials:'omit',referrerPolicy:'no-referrer'});return response.ok?response.json():null;}});
export const loadContextFacts=local.load;export const clearContextFacts=local.clear;export const contextCacheStats=local.stats;
