import type {HistorySentence} from './sentence-history';
export interface HistoryGroup {id:string;sentences:HistorySentence[]}
// Derived references only: changing A/C never writes sentence records.
export function groupHistory(rows:HistorySentence[]):HistoryGroup[]{
 const ordered=[...rows].sort((a,b)=>a.capturedAt-b.capturedAt||(a.order??rows.indexOf(b))-(b.order??rows.indexOf(a)));
 const groups:HistoryGroup[]=[];
 for(const row of ordered){
  const current=groups.at(-1),previous=current?.sentences.at(-1);
  const sameManual=!!row.groupId&&row.groupId===previous?.groupId;
  const continuous=previous&&!row.groupId&&!previous.groupId&&row.source===previous.source&&row.speaker===previous.speaker&&row.scene===previous.scene&&row.capturedAt-previous.lastSeen<=8000;
  if(current&&(sameManual||continuous))current.sentences.push(row);else groups.push({id:row.groupId??'g-'+row.id,sentences:[row]});
 }
 return groups;
}
