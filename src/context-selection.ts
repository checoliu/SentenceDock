import{normalizeWord}from'./domain';
import type{MeaningPrecision}from'./meaning-policy';
import type{senseProvenance}from'./sense-provenance';
type Evidence=ReturnType<typeof senseProvenance>;
export type ContextSelectionStatus='confirmed'|'candidate'|'insufficientEvidence'|'sourceConflict'|'missingSense';
export function contextSelection({query,sentence,precision,evidence,match,candidatePOS}:{query:string;sentence:string;precision:MeaningPrecision;evidence:Evidence;match?:{senseMatched:boolean;pos?:string};candidatePOS?:string}){
 if(!sentence.trim()||normalizeWord(sentence)===normalizeWord(query))return undefined;
 const candidates=[...precision.core,...precision.common,...precision.special].flatMap(g=>g.concepts),first=candidates[0];
 const identities=new Set(first?.senses.map(s=>s.sourceIdentity).filter(Boolean)),proofs=evidence.filter(e=>identities.has(e.sourceRecordIdentity));
 let status:ContextSelectionStatus='insufficientEvidence';
 if(!candidates.length)status=precision.review.some(c=>c.senses.some(s=>evidence.some(e=>e.sourceRecordIdentity===s.sourceIdentity&&e.verificationStatus.translation==='conflicting')))?'sourceConflict':'missingSense';
 else if(proofs.some(e=>e.verificationStatus.identity==='conflicting'||e.verificationStatus.translation==='conflicting'))status='sourceConflict';
 // The established matcher already requires an exact bound source record or
 // an attested phrase/frame. This layer records its limited conclusion; it
 // never infers sense identity from Chinese text, POS or candidate order.
 else if(match?.senseMatched&&proofs.length&&proofs.every(e=>e.licenseStatus==='licensed'))status='confirmed';
 else if(!match?.senseMatched&&(match?.pos||candidatePOS))status='candidate';
 return{status,candidateCount:candidates.length,partOfSpeech:match?.pos??candidatePOS,
  selectedSourceIdentities:status==='confirmed'?proofs.map(e=>e.sourceRecordIdentity):[],
  evidence:status==='confirmed'?proofs.map(e=>({sourceRecordIdentity:e.sourceRecordIdentity,sourceReference:e.sourceReference,scope:'Existing source-bound context match only; IPA and translation quality remain separately reviewed'})):[],
  reason:status==='confirmed'?'existing-source-bound-match':status==='sourceConflict'?'explicit-source-conflict':status==='missingSense'?'no-usable-Chinese-sense':status==='candidate'?'POS-candidates-not-unique-sense':'no-specific-sense-evidence'};
}
