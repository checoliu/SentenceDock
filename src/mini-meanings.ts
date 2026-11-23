import type {buildWordPresentation} from './word-presentation';
import type {DisplayGroup} from './meaning-policy';
import {previewAdjectiveModifier} from './contextual-syntax';
export function miniMeaningPreference(model:ReturnType<typeof buildWordPresentation>,sentence:string){
 const groups=model.precision.core.length?model.precision.core:model.precision.common.length?model.precision.common:model.precision.special;
 // Scope is the quick view only. Full-card tiers, source identities and all
 // semantic/IPA confirmation states stay on the unchanged presentation model.
 const pos=sentence.trim()?(model.preferredMeaningPOS??model.contextMatch?.pos??model.candidatePos??(previewAdjectiveModifier(model.query,sentence)?'adj':undefined)):undefined;
 const preferred=pos?groups.filter(g=>g.pos===pos):[];
 return {groups:preferred.length?preferred:groups,pos:preferred.length?pos:undefined};
}
export function miniMeaningText(group:DisplayGroup,text:string,preferred:boolean){
 if(!preferred)return text;
 // Reorder existing aliases only, using an exact term in the same POS's
 // primary Chinese dictionary. Never invent text, join senses, or save this.
 const primary=group.concepts.flatMap(c=>c.senses.filter(s=>s.sourceId.startsWith('https://zh.wiktionary.org/ (')).flatMap(s=>s.gloss.split(/[；;]/).map(t=>t.trim())));
 const terms=text.split('；');if(terms.length<2||!primary.length)return text;
 return terms.map((term,index)=>({term,index,rank:primary.indexOf(term.trim())})).sort((a,b)=>
  (a.rank<0?Infinity:a.rank)-(b.rank<0?Infinity:b.rank)||a.index-b.index).map(x=>x.term).join('；');
}
