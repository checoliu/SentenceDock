import {normalizeWord} from './domain';
import type {DisplayGroup,DisplayConcept,MeaningPrecision} from './meaning-policy';
import type {WordDetails} from './word-details';

// Only the already bundled, licensed PWN-backed source families participate.
// This is a contextual projection; no source records or associations are joined.
const sources=new Set([
 'https://omwn.org/omw1.html',
 'https://github.com/DanielGregorini/koreader-dicts/releases',
 'https://github.com/rhcarvalho/cedict/blob/0b813dce9ed4392c6b7262c7affdea2c8efe10d6/cedict_1_0_ts_utf-8_mdbg.txt',
]);
const definitionKey=(value:string)=>value.trim().replace(/\s+/g,' ').toLowerCase();
const subject='(?:(?:i|you|he|she|it|we|they)|(?:the|a|an|this|that|these|those|my|your|his|her|our|their)\\s+(?:[a-z-]+\\s+){0,3}[a-z-]+)';
const simpleCopula=new RegExp('^\\s*that\\s+'+subject+'\\s+(?:is|are|was|were)\\s+(?:not\\s+)?[a-z-]+\\s*$','i');
const finiteThat=new RegExp('^\\s*that\\s+'+subject+'\\s+(?:is|are|was|were|has|have|had|will|would|can|could|should|must|might)\\s+(.+)$','i');
const predicatePrefix=/\b(?:i|you|he|she|it|we|they)\s+(?:(?:will|would|can|could|must|shall|should|may|might|have|has|had|do|does|did)\s+)?(?:(?:not|already|just|never|ever)\s+){0,2}$/i;
const inverseAux=new Set('do does did will would can could shall should may might must'.split(' '));
const personalSubject=/^(?:i|you|he|she|it|we|they)$/i;
export const quotedContext=(text:string)=>/["“”`]/.test(text)||/(?:^|[^a-z])['‘]|['’](?=[^a-z]|$)/i.test(text);
const properSubject=/^\s*[A-Z][a-z]+(?:\s+[A-Z][a-z]+)?\s+$/;
export function contextualFrame(precision:MeaningPrecision,word:string,prefix:string,suffix:string,details:WordDetails,forms:{root:string;pos:string;tags:string[]}[]){
 const tail=suffix.replace(/[.!?]\s*$/,'');
 if(/[;:\n]/.test(prefix+tail)||quotedContext(prefix+tail)||/[.!?]/.test(tail)||/\b(?:name|title|heading|headline|named|called)\b/i.test(tail))return undefined;
 const inverse=/\b([a-z]+)\s+([a-z]+)\s+$/i.exec(prefix);
 const isInversion=!!inverse&&inverseAux.has(inverse[1].toLowerCase())&&(personalSubject.test(inverse[2])||/^[A-Z][a-z]+$/.test(inverse[2]));
 const pastForm=forms.some(f=>f.pos==='verb'&&f.tags.includes('past'));
 if(!predicatePrefix.test(prefix)&&!isInversion&&!(pastForm&&properSubject.test(prefix)))return undefined;
 const clause=finiteThat.exec(tail);
 if(!clause||/\b(?:a|an|the|this|that|these|those|my|your|his|her|our|their|not|never|already|just|ever|to|of|for|from|with|at|in|on|by|and|or|but|because|although|though|if|unless|when|while|since|until)\s*$/i.test(clause[1]))return undefined;
 const keys=new Set([normalizeWord(word),...forms.filter(f=>f.pos==='verb'&&f.tags.some(t=>t==='past'||t==='participle')&&!f.tags.includes('alternative')&&!f.tags.includes('alt-of')).map(f=>normalizeWord(f.root))]);
 const rows=details.entries.filter(e=>e.source==='ewn'&&e.pos==='verb'&&keys.has(normalizeWord(e.word))).flatMap(e=>e.senses.filter(s=>s.frames.includes('Somebody ----s that CLAUSE')&&!s.tags.some(t=>['archaic','obsolete','historical'].includes(t))).map(s=>({word:e.word,id:s.id,definition:s.definition}))).sort((a,b)=>a.id.localeCompare(b.id));
 if(!rows.length)return undefined;
 const byDefinition=new Map<string,typeof rows>();
 for(const row of rows){const key=definitionKey(row.definition),list=byDefinition.get(key)??[];list.push(row);byDefinition.set(key,list);}
 const layers=[...precision.core,...precision.common,...precision.special];
 const active:{group:DisplayGroup;concept:DisplayConcept;synsets:string[]}[]=[];
 for(const [definition,proofs]of byDefinition){
  const found=layers.flatMap(group=>group.pos!=='verb'?[]:group.concepts.flatMap(concept=>{
   if(!/[\u3400-\u9fff]/.test(concept.text))return [];
   const evidence=concept.senses.filter(s=>s.sourceSynset&&/^\d{8}-v$/.test(s.sourceSynset)&&sources.has(s.sourceId)&&s.sourceLicense?.includes('WordNet')&&definitionKey(s.sourceSense??'')===definition&&s.provenance?.some(p=>proofs.some(r=>normalizeWord(p.word)===normalizeWord(r.word))));
   return evidence.length?[{group,concept,synsets:[...new Set(evidence.map(s=>s.sourceSynset!))]}]:[];
  }));
  // Do not choose from a conveniently translated subset of competing frames.
  if(!found.length||new Set(found.flatMap(x=>x.synsets)).size!==1)return undefined;
  active.push(...found.filter(x=>x.concept.tier!=='special'));
 }
 const synsets=new Set(active.flatMap(x=>x.synsets));
 if(synsets.size!==1||!active.length)return undefined;
 const first=active[0];
 const certain=byDefinition.size===1&&simpleCopula.test(tail);
 return {...first,certain,evidence:{kind:'attested-that-frame' as const,lexicalSenseIds:rows.map(r=>r.id),definition:first.concept.definition,sourceSynset:[...synsets][0],sourceIdentities:first.concept.senses.map(s=>s.sourceIdentity),limitation:certain?'unique mapped frame and bounded simple copular complement':'special alternatives or complex complement retained; candidate preference only'}};
}
