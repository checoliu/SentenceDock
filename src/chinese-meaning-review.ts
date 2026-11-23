import contextReading from './context-reading-reviews.json';
import {requiresDirectModalMeaning} from './grammar-lemma-links';
import {grammarMeaningPreference} from './grammar-meaning';
import data from './chinese-meaning-reviews.json';
import type {DictionaryEntry} from './dictionary';
import type {DisplayConcept,DisplayGroup,MeaningPrecision} from './meaning-policy';
import type {WordDetails} from './word-details';
import {normalizeWord} from './domain';
import {licensedBaseVerb,safeSyntaxContext} from './contextual-syntax';

type LexicalProof = {source:string;word:string;id:string;definition:string};
type Review = {word:string;pos:string;concept:string;identity:string;definition?:string;reason:string;text?:string;
 before?:string;after?:string;defaultEvidence?:LexicalProof;contextEvidence?:LexicalProof;
 inflection?:{root:string;tag:string;complement?:string}};
const reviewRows: Review[]=[...data.reviews,...contextReading.reviews];
const compiled=reviewRows.map(row=>({
 ...row,
 before:row.before?new RegExp(row.before,'i'):undefined,
 after:row.after?new RegExp(row.after,'i'):undefined,
}));
const reviews=new Map<string,typeof compiled>();
for(const row of compiled){
 const key=normalizeWord(row.word),group=reviews.get(key)??[];
 group.push(row);reviews.set(key,group);
}

const supplements=new Map<string,DictionaryEntry[]>();
for(const record of [...data.supplements,...contextReading.supplements]){
 const group=supplements.get(record.word)??[];
 group.push({
  word:record.word,pos:record.pos,phonetics:[],
  sourceUrl:record.source==='simple'?`https://simple.wiktionary.org/wiki/${record.word}`:'https://en-word.net/',
  license:record.source==='simple'?'CC-BY-SA-4.0':'CC-BY-4.0 + WordNet attribution',
  senses:[{gloss:record.gloss,tags:record.tags,topics:[],sourceRecord:record.sourceRecord,
   sourceSense:record.definition,sourceOrder:record.sourceOrder,reviewStatus:'developer-source-translation-not-independently-reviewed',sourceReviewNote:record.note}],
 });
 supplements.set(record.word,group);
}

export function reviewedChineseEntries(word:string){return supplements.get(word)??[];}

const scopes=new Map(data.sourceScope.map(scope=>[scope.word,scope]));
export function scopeReviewedChineseMeanings(precision:MeaningPrecision,query:string):MeaningPrecision{
 const word=normalizeWord(query),scope=scopes.get(word),directOnly=requiresDirectModalMeaning(word);
 if(!scope&&!directOnly)return precision;
 const excluded:DisplayConcept[]=[];
 const trim=(groups:DisplayGroup[])=>groups.flatMap(group=>{
  const concepts=group.concepts.filter(concept=>{
   const wrongRoot=concept.senses.length>0&&concept.senses.every(sense=>sense.provenance?.length&&
    sense.provenance.every(source=>directOnly?normalizeWord(source.word)!==word:normalizeWord(source.word)===scope?.unrelatedRoot));
   if(wrongRoot)excluded.push({...concept,tier:'review',reason:'独立头词或缩约成分的释义，保留在词源资料中。'});
   return !wrongRoot;
  });
  return concepts.length===group.concepts.length?[group]:concepts.length?[{...group,concepts,senses:concepts.flatMap(c=>c.senses)}]:[];
 });
 const core=trim(precision.core),common=trim(precision.common),special=trim(precision.special);
 return excluded.length?{core,common,special,review:[...precision.review,...excluded]}:precision;
}

// Promote a display row only. The source fact and unresolved association remain unchanged.
function promote(precision:MeaningPrecision,group:DisplayGroup,concept:DisplayConcept,row:{reason:string;text?:string},contextual:boolean){
 const selected:DisplayConcept={...concept,tier:'core',text:row.text??concept.text,reason:contextual?row.reason:`入门用法优先（无现代义项词频结论）：${row.reason}`};
 const target=precision.core.find(g=>g.pos===group.pos&&g.label===group.label);
 const concepts=[selected,...(target?.concepts??[]).filter(c=>c!==concept)];
 const remaining=group.concepts.filter(c=>c!==concept);
 return {
  ...precision,
  core:[{...(target??group),concepts,senses:concepts.flatMap(c=>c.senses)},...precision.core.filter(g=>g!==target)],
  common:precision.common.flatMap(g=>g!==group?[g]:remaining.length?[{...g,concepts:remaining,senses:remaining.flatMap(c=>c.senses)}]:[]),
 };
}

export function reviewChineseMeaning(precision:MeaningPrecision,query:string,sentence:string,details:WordDetails|null,forms:readonly {root:string;pos:string;tags:string[]}[]=[]){
 const grammar=grammarMeaningPreference(query,sentence);
 if(grammar){
  for(const group of [...precision.core,...precision.common]){
   if(group.pos!==grammar.pos)continue;
   const concept=group.concepts.find(c=>c.senses.some(s=>s.sourceRecord===grammar.id&&s.sourceId===grammar.source&&s.sourceSense===grammar.definition&&s.sourceReviewNote===grammar.note));
   if(concept)return {precision:promote(precision,group,concept,grammar,!!sentence.trim()),contextual:!!sentence.trim(),pos:group.pos};
  }
 }
 const key=normalizeWord(query),options=reviews.get(key);
 if(!options)return;
 const neutral=!sentence.trim()||normalizeWord(sentence)===key;
 let before='',after='';
 if(!neutral){
  if(sentence.length>3000||/[;:\n]/.test(sentence)||/^[A-Z]{2,}$/.test(query))return;
  const hits=[...sentence.matchAll(/[a-z]+(?:['’-][a-z]+)*/gi)].filter(t=>normalizeWord(t[0])===key);
  if(hits.length!==1)return;
  const token=hits[0];before=sentence.slice(0,token.index);after=sentence.slice(token.index!+token[0].length);
  if(!safeSyntaxContext(before,after))return;
 }
 const applicable=options.filter(row=>{
  if(row.word!==key&&row.word!==query)return false;
  if(!neutral){
   if(!row.before?.test(before)||!row.after?.test(after))return false;
   const link=row.inflection;
   if(link&&!forms.some(f=>f.root===link.root&&f.pos===row.pos&&f.tags.includes(link.tag)&&!f.tags.some(tag=>tag==='alt-of'||tag==='alternative')))return false;
   if(link?.complement==='to-base'&&!licensedBaseVerb(after.match(/^\s+to\s+([a-z]+)\b/i)?.[1]??''))return false;
   if(!row.contextEvidence)return true;
  }
  const evidence=neutral?row.defaultEvidence:row.contextEvidence;
  return !!evidence&&details?.entries.some(entry=>entry.source===evidence.source&&entry.word===evidence.word&&entry.pos===row.pos
   &&entry.senses.some(s=>s.id===evidence.id&&s.definition===evidence.definition));
 });
 // Two constructions may support the same source record. Abstain only
 // when their source-bound selections actually disagree.
 const [row,...others]=applicable;
 if(!row||others.some(other=>other.identity!==row.identity||other.concept!==row.concept
  ||other.pos!==row.pos||other.definition!==row.definition||other.text!==row.text))return;
 const layer=[...precision.core,...precision.common];
 for(const group of layer){
  if(group.pos!==row.pos)continue;
  const hits=group.concepts.filter(c=>c.id===row.concept&&c.definition===row.definition&&c.senses.some(s=>s.sourceIdentity===row.identity));
  if(hits.length!==1)continue;
  if(!neutral&&group===precision.core[0]&&hits[0]===group.concepts[0]&&(!row.text||row.text===hits[0].text))return;
  return {precision:promote(precision,group,hits[0],row,!neutral),contextual:!neutral,pos:row.pos};
 }
}
