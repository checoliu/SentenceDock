import reviews from './context-ranking-reviews.json';
import type{MeaningPrecision}from'./meaning-policy';
import type{SourceRecord}from'./semantic-evidence';
import type{WordDetails}from'./word-details';
import{normalizeWord}from'./domain';
const rules=new Map(reviews.rows.map(r=>[r.word,{...r,before:new RegExp(r.beforePattern,'i'),after:new RegExp(r.afterPattern,'i')}]));
// Exact reviewed facts + literal grammatical context only. No default frequency
// inference, synonym merging, source-size score or change to source identities.
export function rankReviewedContext(precision:MeaningPrecision,query:string,sentence:string,records:SourceRecord[],details:WordDetails|null):MeaningPrecision{
 const rule=rules.get(normalizeWord(query));if(!rule||!sentence)return precision;
 const escaped=query.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),matches=[...sentence.matchAll(new RegExp('\\b'+escaped+'\\b','gi'))];
 if(matches.length!==1)return precision;
 const match=matches[0],before=sentence.slice(0,match.index).split(/[.!?;:\n]/).at(-1)??'',after=sentence.slice(match.index!+match[0].length).split(/[.!?;:\n]/)[0];
 if(after.length>160)return precision;
 if(!rule.before.test(before)||!rule.after.test(after))return precision;
 const e=rule.lexicalEvidence;
 if(!details?.entries.some(entry=>entry.word===rule.word&&entry.pos===e.pos&&entry.source===e.source&&entry.senses.some(s=>s.id===e.id&&s.definition===e.definition&&s.tags.length===e.tags.length&&s.tags.every(t=>e.tags.includes(t)))))return precision;
 if(!records.some(s=>s.identity===rule.sourceIdentity))return precision;
 const targets=precision.core.flatMap(group=>group.pos===rule.pos&&group.label===rule.label?group.concepts.filter(c=>c.senses.some(s=>s.sourceIdentity===rule.sourceIdentity)).map(concept=>({group,concept})):[]);
 if(targets.length!==1)return precision;
 const{group,concept}=targets[0],concepts=[concept,...group.concepts.filter(c=>c!==concept)],preferred={...group,concepts,senses:concepts.flatMap(c=>c.senses)};
 return{...precision,core:[preferred,...precision.core.filter(g=>g!==group)]};
}
