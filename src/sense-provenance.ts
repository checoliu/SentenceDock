import type{SourceRecord}from'./semantic-evidence';
import type{LearningSense}from'./word-presentation';
export type VerificationStatus='verified'|'partiallyVerified'|'unverified'|'conflicting'|'unresolved'|'notLicensed';
export interface VerificationReference{source:string;url:string;method:'licensed-definition-review'|'official-index-check'|'official-page-check';scope:string;status:VerificationStatus;checkedAt?:string}
export function sourceLicenseStatus(source:string,license:string):'licensed'|'notLicensed'|'unresolved'{
 // No project-specific commercial grant is present. A supplied label cannot grant one.
 if(/^https:\/\/(?:dictionary\.cambridge\.org|(?:www\.)?youdao\.com|dict\.youdao\.com|openapi\.youdao\.com)(?:\/|$)/.test(source))return'notLicensed';
 const cc=/CC-BY-SA-4\.0/.test(license),wn=/WordNet/.test(license);
 if((source==='https://omwn.org/omw1.html'||source==='https://github.com/bond-lab/cow/releases/tag/v1.0')&&wn)return'licensed';
 if(source==='https://en-word.net/'&&wn&&license.includes('CC-BY-4.0'))return'licensed';
 if(source.startsWith('https://github.com/DanielGregorini/koreader-dicts/releases')&&cc&&wn)return'licensed';
 if((source.startsWith('https://zh.wiktionary.org/')||source.startsWith('https://simple.wiktionary.org/wiki/')||source.startsWith('https://kaikki.org/')||source.startsWith('https://github.com/rhcarvalho/cedict/blob/'))&&cc)return'licensed';
 return'unresolved';
}
export function senseProvenance(records:SourceRecord[],surfaceForm:string,projections:{senses:LearningSense[]}[]){
 const displayed=new Map<string,LearningSense>();for(const g of projections)for(const s of g.senses)if(s.sourceIdentity)displayed.set(s.sourceIdentity,s);
 return records.map(record=>{
  const sense=displayed.get(record.identity),pwn=/^\d{8}-[nvars]$/.test(record.sourceSynset??''),expected:Record<string,string[]>={noun:['n'],verb:['v'],adj:['a','s'],adv:['r']};
  const mismatch=pwn&&expected[record.pos]&&!expected[record.pos].includes(record.sourceSynset!.at(-1)!);
  const identity:VerificationStatus=mismatch?'conflicting':pwn&&record.sourceSense?'partiallyVerified':'unresolved';
  const contentProvenance={source:record.sourceId,license:record.license,recordIdentity:record.identity,originalMeaning:record.gloss};
  const correction=sense?.sourceCorrection;
  const verificationReference:VerificationReference[]=correction?(correction.referenceUrls??[]).map(url=>({source:url,url,method:'licensed-definition-review',scope:'Exact original definition and editorial display correction only; not a complete dictionary audit',status:'partiallyVerified'})):[];
  return {lemma:record.word,surfaceForm,partOfSpeech:record.pos,
   senseKey:pwn?{namespace:'pwn3',kind:'synset' as const,value:record.sourceSynset!}:{namespace:'sentenceDock',kind:'internalRecord' as const,value:record.identity},
   // These assets do not provide an upstream lexical-entry/sense-key pair.
   // Extractor IDs and PWN synsets remain separately typed, never relabelled.
   sourceEntryId:null,sourceSenseId:null,extractedRecordId:record.sourceRecord??null,sourceRecordIdentity:record.identity,sourceReference:record.sourceId,
   englishDefinition:record.sourceSense??null,englishDefinitionSource:record.sourceSense?contentProvenance:null,chineseMeaningSource:contentProvenance,contentProvenance,verificationReference,
   usageRestriction:{tags:record.tags,topics:record.topics},region:record.tags.filter(t=>['US','UK','GB','British','American','Australia','Canada'].includes(t)),
   verificationStatus:{identity,partOfSpeech:mismatch?'conflicting' as const:'unverified' as const,translation:correction?.displayTier==='review'?'conflicting' as const:correction?'partiallyVerified' as const:'unverified' as const,ipa:'unverified' as const,context:'unverified' as const},
   licenseStatus:sourceLicenseStatus(record.sourceId,record.license),contextEvidence:[],displayMeaning:sense?.gloss??record.gloss,
   editorialDerivation:correction?{id:correction.id,reason:correction.correctionReason,originalMeaning:correction.originalMeaning}:null};
 });
}
