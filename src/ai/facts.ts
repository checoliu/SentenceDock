import type {LexicalFacts} from './usage.ts';
export async function loadLexicalFacts(word:string):Promise<LexicalFacts>{
 try{
  const [{lookupWordDetails},{lookupWord}]=await Promise.all([import('../word-details'),import('../dictionary')]);
  const [details,dictionary]=await Promise.all([lookupWordDetails(word),lookupWord(word)]);
  return{entries:details.entries.map(e=>({word:e.word,pos:e.pos,canonical:e.source==='ewn'||e.forms.some(f=>f.word.toLowerCase()===e.word.toLowerCase()&&f.tags.some(t=>['canonical','positive','Singular','singular'].includes(t))),forms:e.forms})),meanings:dictionary.entries.flatMap(e=>e.senses.filter(s=>!s.tags.includes('form-of')).map(s=>({pos:e.pos,gloss:s.gloss}))).slice(0,18),sources:['Existing Wiktionary / Simple Wiktionary / Open English Wordnet; see docs/DICTIONARY.md'],expansions:dictionary.expansions};
 }catch{return{entries:[],meanings:[],sources:[]};}
}
