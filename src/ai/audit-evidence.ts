import type{DictionaryResult}from'../dictionary';
import type{AuditEvidence}from'./dictionary-audit';
import{normalizePartOfSpeech}from'../word-presentation';
import{senseHash}from'./context-senses';
export function auditEvidence(result:DictionaryResult,sentence=''):AuditEvidence{
 const sources:AuditEvidence['sources']=[],senses:AuditEvidence['senses']=[];
 for(const e of result.entries){if(!e.sourceUrl?.startsWith('https://')||!e.license)continue;const id='src-'+senseHash(e.sourceUrl+'|'+e.license);if(!sources.some(s=>s.id===id))sources.push({id,url:e.sourceUrl,license:e.license});
  for(const s of e.senses){if(s.tags.includes('form-of')||!s.gloss.trim())continue;const record={id:'sense-'+senseHash(JSON.stringify([id,e.word,e.pos,s.sourceRecord,s.sourceSynset,s.gloss])),sourceId:id,pos:normalizePartOfSpeech(e.pos).pos,gloss:s.gloss,definition:s.sourceSense??''};if(!senses.some(v=>v.id===record.id))senses.push(record);if(senses.length===24)break;}
  if(senses.length===24)break;
 }
 const used=new Set(senses.map(s=>s.sourceId));return{word:result.query,lemma:result.lemmas.length===1?result.lemmas[0]:result.query,sentence,sources:sources.filter(s=>used.has(s.id)),senses};
}
