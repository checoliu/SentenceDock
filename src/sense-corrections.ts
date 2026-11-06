import data from './sense-corrections.json';
import editorial from './definition-translation-reviews.json';
import type {LearningSense} from './word-presentation';
export type SenseCorrection=(typeof data.rows)[number]|(typeof editorial.rows)[number];
const byWord=new Map<string,SenseCorrection[]>();
for(const row of [...data.rows,...editorial.rows])byWord.set(row.word,[...(byWord.get(row.word)??[]),row]);
export function correctedSourceSense(word:string,sense:LearningSense,originalGloss=sense.gloss):LearningSense{
 const same=(a:string[],b:string[])=>a.length===b.length&&[...a].sort().join('\0')===[...b].sort().join('\0');
 const row=byWord.get(word)?.find(r=>r.partOfSpeech===sense.sourcePos&&r.sourceId===sense.sourceId&&(r.sourceRecordId??undefined)===sense.sourceRecord&&(r.sourceDefinition??undefined)===(sense.sourceSense??undefined)&&
  (!('semanticGroup' in r)||((r.sourceSynset??undefined)===sense.sourceSynset&&r.semanticGroup===sense.semanticGroup))&&
  r.originalMeaning===originalGloss&&same(r.usageTags,sense.tags)&&same(r.topics,sense.topics));
 return row?{...sense,gloss:row.correctedMeaning,sourceCorrection:structuredClone(row)}:sense;
}
