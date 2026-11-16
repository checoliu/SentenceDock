import reviews from './context-translation-reviews.json';
import {normalizeWord} from './domain';
import {boundedSyntax,previewAdjectiveModifier,safeSyntaxContext} from './contextual-syntax';
import type {WordDetails} from './word-details';
import type {DisplayGroup,DisplayConcept,MeaningPrecision} from './meaning-policy';
import type {DictionaryEntry} from './dictionary';
import type {senseProvenance} from './sense-provenance';
export interface TranslationProjection{group:DisplayGroup;evidence:ReturnType<typeof senseProvenance>}
const norm=(s:string)=>s.trim().replace(/\s+/g,' ').toLowerCase();
export function sourceContextPreference(precision:MeaningPrecision,word:string,sentence:string,details:WordDetails|null,forms:{root:string;pos:string;tags:string[]}[],translate:(e:DictionaryEntry)=>TranslationProjection|undefined,establishedPOS?:string){
 if(!details||!sentence||sentence.length>3000)return;
 const tokens=[...sentence.matchAll(/[a-z]+(?:['’-][a-z]+)*/gi)],hits=tokens.filter(t=>normalizeWord(t[0])===normalizeWord(word));
 if(hits.length!==1)return;const t=hits[0],prefix=sentence.slice(0,t.index),suffix=sentence.slice(t.index!+t[0].length);
 if(/[;:\n]/.test(prefix+suffix)||!safeSyntaxContext(prefix,suffix))return;
 const keys=new Set([normalizeWord(word),...forms.filter(f=>f.pos==='verb'&&!f.tags.some(t=>['alt-of','alternative'].includes(t))).map(f=>normalizeWord(f.root))]);
 const infinitive=/^\s+to\s+[a-z]+\b/i.test(suffix)&&/^\s*(?:i|you|he|she|it|we|they)\s+(?:(?:do|does|did|will|would|can|could|should)\s+)?(?:not\s+)?$/i.test(prefix);
 const copular=boundedSyntax(word,prefix,'',forms)?.pos==='adj'&&/\b(?:am|is|are|was|were|be)\s+(?:(?:not|very|still)\s+)?$/i.test(prefix);
 const attributive=previewAdjectiveModifier(word,sentence);
 const rows=details.entries.filter(e=>e.source==='ewn'&&(!establishedPOS||e.pos===establishedPOS)&&keys.has(normalizeWord(e.word))).flatMap(entry=>entry.senses.filter(s=>!s.tags.some(t=>['archaic','obsolete','historical'].includes(t))).map(s=>({entry,s})));
 const candidates=rows.filter(({entry,s})=>{
  if(entry.pos==='verb')return infinitive&&s.frames.includes('Somebody ----s to INFINITIVE');
  if(entry.pos!=='adj')return false;
  const prep=/^\(usually followed by [‘'"]([a-z]+)[’'"]\)/i.exec(s.definition)?.[1];
  if(prep)return new RegExp('^\\s+'+prep+'\\b','i').test(suffix);
  return s.examples.some(ex=>{
   const ts=[...ex.text.matchAll(/[a-z]+(?:['’-][a-z]+)*/gi)],m=ts.filter(x=>normalizeWord(x[0])===normalizeWord(entry.word));if(m.length!==1)return false;
   const left=ex.text.slice(0,m[0].index);
   return copular&&/\b(?:am|is|are|was|were|be)\s+(?:(?:not|very|still)\s+)?$/i.test(left)||attributive&&previewAdjectiveModifier(entry.word,ex.text);
  });
 });
 // Complete attested candidate set first; never select a conveniently translated subset.
 if(candidates.length!==1)return;const {entry,s}=candidates[0];
 let additionalEvidence:ReturnType<typeof senseProvenance>=[];
 let group:DisplayGroup|undefined,concept:DisplayConcept|undefined,translationReview:typeof reviews.rows[number]|undefined;
 for(const g of [...precision.core,...precision.common])if(g.pos===entry.pos){const c=g.concepts.find(c=>c.senses.some(x=>x.sourceSynset&&norm(x.sourceSense??'')===norm(s.definition)));if(c){group=g;concept=c;break;}}
 if(!concept){
  const review=reviews.rows.find(r=>r.enabled&&r.targetSource===entry.source&&r.targetSenseId===s.id&&r.targetPOS===entry.pos&&r.targetDefinition===s.definition&&s.synonyms.includes(r.requiredSynonym));
  if(review){const donor=translate(review.donor as DictionaryEntry);if(donor){group={...donor.group,word};concept=donor.group.concepts[0];translationReview=review;additionalEvidence=donor.evidence;}}
 }
 if(!group||!concept)return;
 const selected={...concept,tier:'core' as const};const same=precision.core.find(g=>g.pos===group!.pos&&g.label===group!.label);
 const coreGroup={...(same??group),word,concepts:[selected,...(same?.concepts??[]).filter(c=>c!==concept)],senses:[...selected.senses,...(same?.concepts??[]).filter(c=>c!==concept).flatMap(c=>c.senses)]};
 const common=precision.common.flatMap(g=>g!==group?[g]:g.concepts.length>1?[{...g,concepts:g.concepts.filter(c=>c!==concept),senses:g.concepts.filter(c=>c!==concept).flatMap(c=>c.senses)}]:[]);
 return {additionalEvidence,precision:{...precision,core:[coreGroup,...precision.core.filter(g=>g!==same)],common},pos:entry.pos,evidence:{kind:'source-grammar-preference' as const,source:entry.source,senseId:s.id,definition:s.definition,examples:s.examples.map(e=>e.text),translationReview,limitation:'Candidate preference only; no new sense or IPA confirmation'}};
}
