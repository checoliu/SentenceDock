import type{LearningMeaningGroup,LearningSense}from'./word-presentation';
// A source concept groups synonymous labels, not unrelated Chinese lookalikes.
// Unlinked/coarse reversed glosses remain separate; these are not gold accuracy counts.
export interface SemanticMeaningGroup{id:string;pos:string;label:string;senses:LearningSense[];definition?:string;linked:boolean}
export function semanticSenseGroups(groups:LearningMeaningGroup[]):SemanticMeaningGroup[]{
 const out:SemanticMeaningGroup[]=[];
 for(const group of groups)for(const[senseIndex,sense]of group.senses.entries()){
  const evidence=sense.sourceSynset?'pwn3:'+sense.sourceSynset:sense.semanticGroup??(!sense.sourceIdentity&&sense.sourceSense&&!sense.sourceRecord?sense.sourceId+'|'+sense.sourceSense.trim():undefined);
  const id=group.pos+'|'+(evidence??'unlinked:'+(sense.sourceIdentity??group.label+':'+senseIndex));let existing=out.find(g=>g.id===id);
  if(!existing){existing={id,pos:group.pos,label:group.label,senses:[],definition:sense.sourceSense||undefined,linked:!!evidence};out.push(existing);}
  existing.senses.push(sense);
 }
 return out;
}
export function contextualSenseEvidence(query:string,sentence:string,sense:LearningSense):string[]{
 if(!sense.contextCues?.length||!sense.sourceSynset)return [];
 const escaped=query.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),pattern=new RegExp('\\b'+escaped+'\\b','gi'),matches=[...sentence.matchAll(pattern)];
 if(matches.length!==1)return [];
 // Only nearby following arguments. Evidence ranks candidates; never deletes
 // other senses, changes a saved meaning or claims unique semantic certainty.
 const tail=sentence.slice(matches[0].index!+matches[0][0].length).split(/[.!?;:]/)[0].match(/[a-z]+(?:'[a-z]+)?/gi)?.slice(0,6).map(w=>w.toLowerCase())??[];
 const functionWords=new Set('a an the and or but if as of to in on at by for from with without is are was were be been being have has had do does did that this these those it its i we you they he she not no so than then'.split(' '));
 return [...new Set(tail.filter(w=>w.length>2&&!functionWords.has(w)&&sense.contextCues!.includes(w)))];
}
