import{boundedSyntax,licensedAdjectiveModifiers}from'./contextual-syntax';
import reviews from './context-ranking-reviews.json';
import type{MeaningPrecision}from'./meaning-policy';
import type{SourceRecord}from'./semantic-evidence';
import type{WordDetails}from'./word-details';
import{normalizeWord}from'./domain';
const rules=new Map(reviews.rows.map(r=>[r.word,{...r,before:new RegExp(r.beforePattern,'i'),after:new RegExp(r.afterPattern,'i')}]));
// Exact reviewed facts + literal grammatical context only. No default frequency
// inference, synonym merging, source-size score or change to source identities.
export function rankReviewedContext(precision:MeaningPrecision,query:string,sentence:string,records:SourceRecord[],details:WordDetails|null,forms:{root:string;pos:string;tags:string[]}[]=[]){
 const key=normalizeWord(query),direct=rules.get(key);
 const roots=[...new Set(forms.filter(f=>f.pos==='verb'&&f.tags.includes('past')&&!f.tags.includes('alternative')&&!f.tags.includes('alt-of')).map(f=>normalizeWord(f.root)))];
 const options=direct?[direct]:roots.flatMap(root=>{const r=rules.get(root);return r&&'inflectedHandEvidence'in r&&r.inflectedHandEvidence?.lemma===root?[r]:[];});
 if(options.length!==1||!sentence)return undefined;const rule=options[0],inflected=!direct;
 if(inflected&&!details?.entries.some(e=>e.source==='simple'&&e.word===rule.word&&e.pos==='verb'&&e.forms.some(f=>normalizeWord(f.word)===key&&f.tags.includes('past'))))return undefined;
 const escaped=query.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),matches=[...sentence.matchAll(new RegExp('\\b'+escaped+'\\b','gi'))];
 if(matches.length!==1)return undefined;
 const match=matches[0],prefix=sentence.slice(0,match.index),suffix=sentence.slice(match.index!+match[0].length);
 // A confirmed rule must see the whole sentence so a colon or other clause
 // separator cannot conceal a quoted, named or metalinguistic use.
 const before=rule.wholeSentenceEvidence?prefix:prefix.split(/[.!?;:\n]/).at(-1)??'';
 const after=rule.wholeSentenceEvidence?suffix.replace(/[.!?]\s*$/,''):suffix.split(/[.!?;:\n]/)[0];
 if(after.length>160)return undefined;
 if(inflected){
  const syntax=boundedSyntax(query,prefix,suffix,forms);if(syntax?.evidence.slot!=='attested-finite-NP-predicate')return undefined;
  const hand=/^\s+(?:the|a|an|this|that|my|your|his|her|our|their)\s+([a-z-]+(?:\s+[a-z-]+){0,2})\s+(?:with\s+both\s+hands|in\s+(?:my|your|his|her|our|their)\s+(?:(?:left|right)\s+)?hands?)\s*$/i.exec(after);
  if(!hand)return undefined;const words=hand[1].toLowerCase().split(/\s+/),head=words.pop()!;
  if(!('objectEvidence'in rule)||!rule.objectEvidence?.some(e=>e.word===head)||!licensedAdjectiveModifiers(words))return undefined;
 }else if(!rule.before.test(before)||!rule.after.test(after))return undefined;
 const e=rule.lexicalEvidence;
 if(!details?.entries.some(entry=>entry.word===rule.word&&entry.pos===e.pos&&entry.source===e.source&&entry.senses.some(s=>s.id===e.id&&s.definition===e.definition&&s.tags.length===e.tags.length&&s.tags.every(t=>e.tags.includes(t)))))return undefined;
 if(!records.some(s=>s.identity===rule.sourceIdentity))return undefined;
 const targets=precision.core.flatMap(group=>group.pos===rule.pos&&group.label===rule.label?group.concepts.filter(c=>c.senses.some(s=>s.sourceIdentity===rule.sourceIdentity)).map(concept=>({group,concept})):[]);
 if(targets.length!==1)return undefined;
 const{group,concept}=targets[0],concepts=[concept,...group.concepts.filter(c=>c!==concept)],preferred={...group,concepts,senses:concepts.flatMap(c=>c.senses)};
 return{pos:rule.pos,confirmed:!inflected&&rule.wholeSentenceEvidence,precision:{...precision,core:[preferred,...precision.core.filter(g=>g!==group)]}};
}
