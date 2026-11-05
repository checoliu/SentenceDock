import data from './category-reviews.json';
import{dictionaryChinese}from'./chinese';
import type{DictionarySense}from'./dictionary';
const usageReviews=new Map(data.usageReviews.map(r=>[r.identity,r]));
const aliases=new Map(data.aliases.map(r=>[r.identity,r.note]));
const bySource=new Map<string,typeof data.rows>();
for(const r of data.rows){const k=JSON.stringify([r.word,r.pos,r.sourceId]);bySource.set(k,[...(bySource.get(k)??[]),r]);}
// Only reviewed source structure, never a keyword filter. Source identities are
// calculated before this derived display classification and remain unchanged.
export function classifySourceCategory<T extends DictionarySense>(word:string,pos:string,sourceId:string,sense:T,identity?:string):T&{categoryHeading?:boolean;usageNote?:string;usageDescription?:boolean;historicalSource?:boolean;usageTags?:string[]}{
 const review=identity?usageReviews.get(identity):undefined;
 if(review)return review.kind==='usage'?{...sense,usageDescription:true,usageNote:review.note,usageTags:review.evidenceTags}:{...sense,historicalSource:true};
 const alias=identity?aliases.get(identity):undefined;if(alias)return{...sense,categoryHeading:true,usageNote:alias};
 const path=(sense as T&{sourceSensePath?:string[]}).sourceSensePath;
 if(!Array.isArray(path)||!path.length||!path.every(p=>typeof p==='string'))return sense;
 const rows=bySource.get(JSON.stringify([word,pos,sourceId]));if(!rows)return sense;
 const original=dictionaryChinese(path.join(' — '));if(original!==dictionaryChinese(sense.gloss))return sense;
 const row=rows.find(r=>r.path.every((p,i)=>p===path[i]));if(!row)return sense;
 if(path.length===row.path.length)return sense.sourceRecord===row.record?{...sense,categoryHeading:true,usageNote:dictionaryChinese(row.gloss)}:sense;
 return{...sense,gloss:dictionaryChinese(path.slice(row.path.length).join(' — ')),usageNote:dictionaryChinese(row.gloss)};
}
