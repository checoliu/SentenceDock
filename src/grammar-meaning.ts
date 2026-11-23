import type {DictionaryEntry} from './dictionary';
import {normalizeWord} from './domain';
import {licensedAdjectiveModifiers,licensedBaseVerb,safeSyntaxContext} from './contextual-syntax';

const couldRevision='https://zh.wiktionary.org/w/index.php?title=could&oldid=8462584';
const rows=[
 {word:'could',usage:'possibility',gloss:'可能会；可能',record:'zh-could-en-verb-ACEhvcSw',definition:'can 的条件式 — 用来表示某事可能会发生。',url:couldRevision},
 {word:'could',usage:'request',gloss:'可以……吗？；能不能……？',record:'zh-could-en-verb-NdltioQz',definition:'can 的条件式 — 用来礼貌地请求别人做某事。',url:couldRevision},
 {word:'could',usage:'condition',gloss:'（有条件的话）就能；可以',record:'zh-could-en-verb-bHMfSVa3',definition:'can 的条件式 — 用来表示过去虚拟式，表示与现实相对的假设。',url:couldRevision},
 {word:"couldn't",usage:'negative-possibility',gloss:'不可能',record:"simple:couldn't:verb:0",definition:'The negative form of could; could not.',url:"https://simple.wiktionary.org/wiki/couldn%27t"},
 {word:"couldn't",usage:'negative',gloss:'不能；没能',record:"simple:couldn't:verb:0",definition:'The negative form of could; could not.',url:"https://simple.wiktionary.org/wiki/couldn%27t"},
 {word:"can't",usage:'negative',gloss:'不能；不会',record:"simple:can't:verb:0",definition:'cannot',url:"https://simple.wiktionary.org/wiki/can%27t"},
 {word:'cannot',usage:'negative',gloss:'不能；无法',record:'simple:cannot:verb:0',definition:'If you cannot do something, you are not able to do that thing.',url:'https://simple.wiktionary.org/wiki/cannot'},
 {word:'cannot',usage:'prohibition',gloss:'不可以；不得',record:'simple:cannot:verb:1',definition:'If you cannot do something, you are not allowed to do that thing.',url:'https://simple.wiktionary.org/wiki/cannot'},
 {word:'used',usage:'past-state',gloss:'以前；过去曾经',record:'simple:used to:phrase:1',definition:'If something used to be true, it was true for a long time in the past, but it is not true now.',url:'https://simple.wiktionary.org/wiki/used_to'},
 {word:'used',usage:'accustomed',gloss:'习惯于；适应了',record:'oewn-used_to__3.00.03..',definition:'in the habit of or adapted to',url:'https://en-word.net/',pos:'adj'},
 {word:'used',usage:'past-habit',gloss:'过去常常；以前会',record:'simple:used to:phrase:0',definition:'If something used to happen, it happened often in the past, but it does not happen now.',url:'https://simple.wiktionary.org/wiki/used_to'},
] as const;
const byWord=new Map<string,(typeof rows)[number][]>();
for(const row of rows)byWord.set(row.word,[...(byWord.get(row.word)??[]),row]);

function sentenceParts(word:string,sentence:string){
 if(!sentence.trim()||sentence.length>500)return;
 const hits=[...sentence.matchAll(/[a-z]+(?:['’-][a-z]+)*/gi)].filter(t=>normalizeWord(t[0])===word);
 if(hits.length!==1)return;
 const match=hits[0],prefix=sentence.slice(0,match.index),suffix=sentence.slice(match.index!+match[0].length);
 if(/[;:\n]/.test(suffix)||!safeSyntaxContext(prefix,suffix))return;
 return {prefix:prefix.trim().toLowerCase(),suffix:suffix.trim().toLowerCase()};
}

function usedUsage(prefix:string,suffix:string){
 // A finite subject followed by used to + base excludes be/get used to,
 // passive purpose, and a noun or gerund after the preposition to.
 const subject=/^(?:(?:once|years ago|back then),?\s+)?(?:i|you|he|she|it|we|they)$/;
 const base=suffix.match(/^to\s+([a-z]+)\b/)?.[1];
 if(subject.test(prefix)&&base&&(base==='be'||licensedBaseVerb(base))){
  return /^(?:be|live|own|know|belong)$/.test(base)?'past-state':'past-habit';
 }
 if(/\b(?:am|is|are|was|were|be|been|get|gets|got|become|became)$/.test(prefix)){
  const complement=suffix.match(/^to\s+([a-z]+)\b/)?.[1];
  if(complement&&(/^(?:it|them|this|that)$/.test(complement)||/^[a-z]{3,}ing$/.test(complement)&&!licensedBaseVerb(complement)))return 'accustomed';
 }
}

function couldUsage(prefix:string,suffix:string){
 const predicates=suffix.match(/[a-z]+/g)??[];
 const base=predicates[0];
 if(!prefix&&/\?$/.test(suffix)&&/^you\s+(?:please\s+|kindly\s+|(?:help|show|tell|pass|hand|send|lend|hold|open|close|check|bring|give)\s+(?:me|us|the|this|that|my|your)\b)/.test(suffix))return 'request';
 if(!prefix&&/^it\s+be\s+[a-z]+\?$/.test(suffix)&&licensedAdjectiveModifiers([predicates[2]]))return 'possibility';
 if(!base||(!licensedBaseVerb(base)&&base!=='be')||/\?$/.test(suffix))return;
 const ifClause=/^if\s+[^,]{1,65},\s*(?:i|you|he|she|it|we|they)$/;
 if(ifClause.test(prefix)||/^(?:i|you|he|she|it|we|they)$/.test(prefix)&&/\sif\s+(?:i|you|he|she|it|we|they)\s+(?:had|were)\b/.test(suffix))return 'condition';
 if(!prefix||/\b(?:even if|if|unless)\b/.test(prefix+' '+suffix))return;
 if(/^it$/.test(prefix)&&/^(?:rain|snow|hail|thunder)\b/.test(suffix))return 'possibility';
 const adjective=predicates.slice(1).find(w=>!['very','quite','rather','really'].includes(w));
 const subjectEnd=/(?:\b(?:i|you|he|she|it|we|they)|\bthat\s+[a-z][a-z ]{1,55}|\b(?:the|this|that|a|an)\s+[a-z][a-z ]{1,40})$/;
 if(base==='be'&&adjective&&licensedAdjectiveModifiers([adjective])&&subjectEnd.test(prefix)
  &&!/^when\b|^as a\b|\bback then\b/.test(prefix))return 'possibility';
}

function useOf(word:string,sentence:string){
 const context=sentenceParts(word,sentence);
 if(word==='used')return context&&usedUsage(context.prefix,context.suffix);
 if(word==='could')return context&&couldUsage(context.prefix,context.suffix);
 if(word==="couldn't"&&context?.prefix==='it'&&couldUsage(context.prefix,context.suffix)==='possibility')return 'negative-possibility';
 return 'negative';
}

function statusNote(usage:string){
 return `准确性复核 ${usage}，依据原定义或词典用法记录，候选不等于唯一语境义。`;
}

export function grammarMeaningEntries(word:string,sentence:string):DictionaryEntry[]{
 const options=byWord.get(word);
 if(!options)return [];
 const active=word==='used'||word==="couldn't"?useOf(word,sentence):undefined;
 return options.filter(row=>{
  if(word==='used')return row.usage===active;
  return row.usage!=='negative-possibility'||active==='negative-possibility';
 }).map(row=>({
  word,pos:'pos' in row?row.pos:'verb',sourceUrl:row.url,
  license:row.url==='https://en-word.net/'?'CC-BY-4.0 + WordNet attribution':'CC-BY-SA-4.0',phonetics:[],
  senses:[{gloss:row.gloss,tags:[word==='used'?('pos' in row?'predicative':'auxiliary'):'modal'],topics:[],sourceSense:row.definition,sourceRecord:row.record,
   sourceOrder:word==='could'?10:0,reviewStatus:'developer-source-translation-not-independently-reviewed',sourceReviewNote:statusNote(row.usage)}],
 }));
}

export function grammarMeaningPreference(query:string,sentence:string){
 const word=normalizeWord(query),options=byWord.get(word);
 if(!options)return;
 const usage=useOf(word,sentence),row=options.find(r=>r.usage===usage);
 return row?{id:row.record,source:row.url,definition:row.definition,pos:'pos' in row?row.pos:'verb',note:statusNote(row.usage),reason:'词条来源与局部语法支持此候选释义'}:undefined;
}
