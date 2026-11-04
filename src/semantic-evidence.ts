import type {DictionaryResult, DictionarySense} from './dictionary';

// This layer preserves source facts independently of learner-facing grouping.
// The full canonical value is the identity: unlike a short hash it cannot collide.
export interface SourceRecord extends DictionarySense {
  identity: string;
  sourceId: string;
  license: string;
  word: string;
  pos: string;
}
export interface SemanticAssociation {
  status: 'confirmed' | 'unresolved';
  identity: string;
  records: string[];
}
export function canonicalEvidence(value: unknown): string {
  if (Array.isArray(value)) return '[' + value.map(canonicalEvidence).join(',') + ']';
  if (value && typeof value === 'object') return '{' + Object.entries(value).filter(([,v])=>v!==undefined).sort(([a],[b])=>a<b?-1:a>b?1:0).map(([k,v])=>JSON.stringify(k)+':'+canonicalEvidence(v)).join(',') + '}';
  return JSON.stringify(value) ?? 'null';
}
const identityCache=new Map<string,{value:string;bytes:number}>();
let identityBytes=0;
export function sourceRecordIdentity(fact:object):string {
 const {contextPreferred: _context, ...source}=fact as Record<string,unknown>;
 const key=JSON.stringify(source),cached=identityCache.get(key);
 if(cached){identityCache.delete(key);identityCache.set(key,cached);return cached.value;}
 const value=canonicalEvidence(source),bytes=(key.length+value.length)*2;
 if(bytes<=32768){identityCache.set(key,{value,bytes});identityBytes+=bytes;while(identityCache.size>512||identityBytes>512*1024){const oldest=identityCache.keys().next().value!;identityBytes-=identityCache.get(oldest)!.bytes;identityCache.delete(oldest);}}
 return value;
}
export function sourceEvidence(result: DictionaryResult | null): {sourceRecords:SourceRecord[];semanticAssociations:SemanticAssociation[]} {
  const records:SourceRecord[]=[];
  for(const entry of result?.entries??[]) for(const sense of entry.senses) {
    const fact={...structuredClone(sense),tags:[...sense.tags],topics:[...sense.topics],sourceId:entry.sourceUrl??entry.source??'https://zh.wiktionary.org/ (CC BY-SA 4.0; Kaikki 2026-10-01)',license:entry.license??'CC-BY-SA-4.0',word:entry.word,pos:entry.sourcePosOriginal??entry.pos};
    records.push({...fact,identity:sourceRecordIdentity(fact)});
  }
  records.sort((a,b)=>a.identity<b.identity?-1:a.identity>b.identity?1:0);
  const groups=new Map<string,SemanticAssociation>();
  for(const record of records){
    // Only explicit synset identity supports cross-record equivalence. All other
    // records remain unresolved, including identical Chinese and definitions.
    const id=record.sourceSynset ? canonicalEvidence([record.word.toLowerCase(),record.pos,record.sourceSynset]) : record.identity;
    const key=(record.sourceSynset?'confirmed:':'unresolved:')+id;
    const group=groups.get(key)??{status:record.sourceSynset?'confirmed':'unresolved',identity:key,records:[]};
    group.records.push(record.identity);groups.set(key,group);
  }
  return {sourceRecords:records,semanticAssociations:[...groups.values()].sort((a,b)=>a.identity<b.identity?-1:a.identity>b.identity?1:0)};
}
