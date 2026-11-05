import data from './function-word-references.json';
import type{DictionaryEntry}from'./dictionary';
import{normalizeWord}from'./domain';
// Small, audited source-backed derivations; never resolve arbitrary references,
// infer a translation from English, or borrow the lemma's IPA.
export function grammaticalReferenceEntries(word:string):DictionaryEntry[]{
 return data.rows.filter(row=>row.word===normalizeWord(word)).map(row=>({word:row.word,pos:row.pos,phonetics:[],license:'CC-BY-SA-4.0',source:'Wiktionary + CC-CEDICT · 已核对宾格派生',sourceUrl:row.references[0].url,senses:[{gloss:row.chinese+'（'+row.root+' 的宾格）',tags:[],topics:[],sourceRecord:row.record,sourceSense:row.references[0].original,sourceOrder:0,reviewStatus:'developer-verified-grammatical-derivation-not-independent-certification',sourceDerivation:{kind:'objective-reference',root:row.root,references:structuredClone(row.references)}}]}));
}
