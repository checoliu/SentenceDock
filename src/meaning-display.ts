import type {DisplayConcept} from './meaning-policy';
// Text buckets are a UI projection, never semantic-equivalence groups.
export function displayRows(concepts:DisplayConcept[]):(DisplayConcept&{members:DisplayConcept[];displayKey:string})[]{
 const rows=new Map<string,DisplayConcept&{members:DisplayConcept[];displayKey:string}>();
 for(const concept of concepts){
  const key=JSON.stringify([concept.text,concept.label]);const row=rows.get(key);
  if(row){row.members.push(concept);row.senses.push(...concept.senses);}
  else rows.set(key,{...concept,senses:[...concept.senses],members:[concept],displayKey:JSON.stringify([concept.id,concept.label,concept.text])});
 }
 return [...rows.values()];
}
