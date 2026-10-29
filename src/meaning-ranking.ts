import type {DictionaryEntry,DictionarySense} from './dictionary';
import type {WordDetails} from './word-details';
import type {LearningMeaningGroup} from './word-presentation';
import {normalizeWord} from './domain';
import {chineseSenseKey} from './word-details';
import {dictionaryChinese} from './chinese';
const limited=new Set(['rare','dated','obsolete','archaic','historical','dialectal','nonstandard','Hokkien','Min-Nan','Cantonese','Hakka','Wu','古語','古语','廢棄','废弃','過時','过时','罕用','方言','非標準','非标准']);
export function isFormReference(sense:DictionarySense){return /^[a-z][a-z’' -]*\s*(?:的|之)(?:过去式|过去分词|现在分词|复数|比较级|最高级|第三人称)/i.test(sense.gloss);}
export function senseRestriction(sense:DictionarySense){if(/(?:place|person|thing)[12](?![a-z0-9])|&\([a-z-]+\)/i.test(sense.gloss))return 3;return sense.tags.some(t=>limited.has(t))?2:sense.topics.length?1:0;}
const escaped=(word:string)=>word.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
// Some Wiktionaries classify language names as proper nouns. A learner noun
// display is supported only for the language sense, never the surname/places.
export function languageSense(entry:DictionaryEntry,sense:DictionarySense,details:WordDetails|null,entries:DictionaryEntry[]=[]){
 if(entry.pos!=='name')return false;
 const language=details?.entries.some(e=>normalizeWord(e.word)===normalizeWord(entry.word)&&e.senses.some(s=>/\bis (?:an? )?(?:[a-z-]+ )?language\b/i.test(s.definition)||s.synonyms.some(x=>/ language$/i.test(x))));
 const explicit=(s:DictionarySense)=>/^(?:the |an? )?(?:[a-z-]+ ){0,6}language(?:$|[,.;]| (?:of|spoken|used|primarily|that)\b)/i.test(s.sourceSense??'');
 const key=chineseSenseKey(dictionaryChinese(sense.gloss));
 const equivalent=entries.some(e=>e.pos==='name'&&normalizeWord(e.word)===normalizeWord(entry.word)&&e.senses.some(s=>explicit(s)&&chineseSenseKey(dictionaryChinese(s.gloss))===key));
 return explicit(sense)||!!language&&equivalent;
}
// This is evidence of an introductory *unqualified* learner definition, not a
// usage-frequency score. Without it retain source order (no verb-first rule).
function learnerOrder(group:LearningMeaningGroup,details:WordDetails|null){
 const key=normalizeWord(group.lemma??group.mappedFrom??group.word),word=escaped(key);
 const entries=(details?.entries??[]).filter(e=>normalizeWord(e.word)===key&&e.source==='simple');
 const matches=(pos:string)=>pos===group.pos||group.pos==='article'&&pos==='det';
 const supported=entries.filter(e=>matches(e.pos));
 const start=new RegExp('^(?:(?:a|an|the|to|if you|when you) )?'+word+'\\b|^(?:something that is|if something is) '+word+'\\b','i');
 const introductory=supported.some(e=>e.senses.some(s=>!s.tags.some(t=>limited.has(t))&&start.test(s.definition)));
 return {level:introductory?0:supported.length?1:2,order:entries.findIndex(e=>matches(e.pos))};
}
export function grammaticalCandidate(query:string,sentence:string,groups:LearningMeaningGroup[]){
 const word=escaped(normalizeWord(query));
 // Immediate explicit subject/modal + finite/base verb, not a guessed object
 // sense. POS is a candidate only; all other senses remain visible.
 if(groups.some(g=>g.pos==='verb')&&new RegExp('\\b(?:i|we|you|they|he|she|it|can|could|will|would|shall|should|must|may|might|to)\\s+(?:not\\s+)?'+word+'\\b','i').test(sentence))return 'verb';
 return undefined;
}
export function rankMeanings(groups:LearningMeaningGroup[],details:WordDetails|null,candidatePos?:string){
 const hasDirectLexical=groups.some(g=>!g.mappedFrom&&!['name','unknown'].includes(g.pos));
 for(const group of groups){
  const priority=(s:DictionarySense)=>[Number(isFormReference(s)),Number(!!(s as {basicLanguage?:boolean}).basicLanguage),Number(!!s.contextPreferred),senseRestriction(s)].join('|');
  group.senses.sort((a,b)=>Number(isFormReference(a))-Number(isFormReference(b))||Number(!!b.basicLanguage)-Number(!!a.basicLanguage)||Number(!!b.contextPreferred)-Number(!!a.contextPreferred)||senseRestriction(a)-senseRestriction(b));
  // Counts are comparable only for measured PWN senses at the same evidence
  // priority. Keep unmeasured source positions; unknown is never treated as zero.
  for(const level of new Set(group.senses.map(priority))){
   const slots=group.senses.flatMap((s,i)=>priority(s)===level&&s.sourceSynset&&typeof s.taggedCount==='number'?[i]:[]);
   const measured=slots.map(i=>group.senses[i]).sort((a,b)=>b.taggedCount!-a.taggedCount!||(a.sourceOrder??0)-(b.sourceOrder??0));
   slots.forEach((slot,i)=>group.senses[slot]=measured[i]);
  }
 }
 groups.sort((a,b)=>Number(b.pos===candidatePos)-Number(a.pos===candidatePos)||Number(hasDirectLexical&&!!a.mappedFrom)-Number(hasDirectLexical&&!!b.mappedFrom)||Number(!!b.senses.some(s=>s.basicLanguage))-Number(!!a.senses.some(s=>s.basicLanguage))||Number(a.senses.every(s=>senseRestriction(s)===2))-Number(b.senses.every(s=>senseRestriction(s)===2))||Number(a.pos==='name'&&learnerOrder(a,details).level===2)-Number(b.pos==='name'&&learnerOrder(b,details).level===2)||Number(a.pos==='unknown')-Number(b.pos==='unknown')||Number(a.pos==='name'&&groups.some(g=>g.senses.some(s=>s.basicLanguage)))-Number(b.pos==='name'&&groups.some(g=>g.senses.some(s=>s.basicLanguage)))||learnerOrder(a,details).level-learnerOrder(b,details).level||learnerOrder(a,details).order-learnerOrder(b,details).order||Number(!!a.mappedFrom)-Number(!!b.mappedFrom));
}
