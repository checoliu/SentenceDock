import lexicon from './contextual-lexicon.json';
import {normalizeWord} from './domain';
import {quotedContext} from './contextual-frame';
import type {DictionaryEntry} from './dictionary';
import type {MeaningPrecision} from './meaning-policy';
import type {WordDetails} from './word-details';
const rows=lexicon.rows as Record<string,number>;
const N=1,A=4,R=8,BASE=16,PAST=32,THIRD=256,PLURAL=512;
const pronouns=new Set('i you he she it we they'.split(' '));
const objects=new Set('me you him her it us them'.split(' '));
const determiners=new Set('a an the this that these those my your his her its our their some any no each every which what whose'.split(' '));
const modals=new Set('will would can could must shall should may might'.split(' '));
const be=new Set('am is are was were be been being'.split(' '));
const have=new Set('have has had'.split(' '));
const negatives=new Set('not never'.split(' '));
const preps=new Set('in on at by for from with of into onto through past beside between near under over around until toward'.split(' '));
const frontPreps=new Set('at during before after on in by for'.split(' '));
const clauseWords=new Set('that which who whom whose when while since because although if unless whether'.split(' '));
const countWords=new Set('one two three four five six seven eight nine ten hundred thousand both all several'.split(' '));
const fact=(w:string)=>rows[normalizeWord(w)]??0;
const tokens=(s:string)=>s.match(/[a-z]+(?:['’-][a-z]+)*|\d+(?:\.\d+)?/gi)??[];
const finite=(w:string)=>be.has(w)||have.has(w)||modals.has(w)||['do','does','did'].includes(w)||(fact(w)&(PAST|THIRD))!==0;
const adverb=(w:string)=>negatives.has(w)||(fact(w)&R)!==0;
const atom=(w:string)=>/^\d/.test(w)||countWords.has(w);

export function licensedBaseVerb(word:string){return (fact(word)&BASE)!==0;}

export function licensedAdjectiveModifiers(words:string[]){return words.length<=2&&words.every(w=>(fact(w)&A)!==0);}

export function safeSyntaxContext(prefix:string,suffix:string){
 const text=prefix+suffix;
 return !quotedContext(text)&&!/[;:\n]/.test(prefix)&&!/[.!?]\s*\S/.test(suffix.replace(/[.!?]\s*$/,''))
  &&!/[.]{2}|…/.test(text)
  &&!(/\b(?:words?|phrases?|terms?|labels?|titles?|headings?|headlines?|instructions?|names?)\b/i.test(prefix)
   ||/\b(?:is|was|are|were|becomes?|became|called|named)\s+(?:(?:the|a|an|my|his|her|our)\s+)?(?:words?|phrases?|terms?|labels?|titles?|headings?|headlines?|instructions?|names?)\b/i.test(suffix));
}
// This is a finite grammar sketch, not a general parser. Unknown vocabulary,
// subordinate clauses and competing shapes must not create sense/IPA certainty.
function nounPhrase(ws:string[],allowUnknown=false){
 if(!ws.length||ws.length>6)return false;
 if(ws.length===1&&pronouns.has(ws[0]))return true;
 let body=ws;if(determiners.has(body[0]))body=body.slice(1);
 if(!body.length||body.some(w=>modals.has(w)||be.has(w)||have.has(w)||clauseWords.has(w)||preps.has(w)||['and','or','but','to'].includes(w)))return false;
 const head=body.at(-1)!;
 if(!(fact(head)&N)&&!(allowUnknown&&!fact(head)))return false;
 return body.slice(0,-1).every(w=>atom(w)||(fact(w)&A)!==0||((fact(w)&N)!==0&&(fact(w)&PLURAL)===0));
}
// Source POS bits support finite predicates; unknown lexical verbs are not guessed.
function finiteClause(ws:string[]){
 if(ws.length<2||ws.length>16)return false;
 for(let i=1;i<Math.min(ws.length,7);i++){
  const subject=ws.slice(0,i);
  // One opaque modifier may sit between an explicit determiner and a known noun
  // before finite be; its spelling/POS is not rewritten or inferred.
  const opaqueModifier=be.has(ws[i])&&subject.length===3&&determiners.has(subject[0])&&!fact(subject[1])&&/^[a-z-]+$/.test(subject[1])&&(fact(subject[2])&N)!==0;
  if(!(nounPhrase(subject,true)||opaqueModifier)||!finite(ws[i]))continue;
  const v=ws[i],rest=ws.slice(i+1);while(rest.length&&adverb(rest[0]))rest.shift();
  if(be.has(v))return rest.length>0&&((fact(rest[0])&(A|64|128))!==0||!fact(rest[0])&&/^[a-z-]+$/.test(rest[0])||nounPhrase(rest,true));
  if(modals.has(v))return rest.length>1&&(fact(rest[0])&BASE)!==0;
  if(have.has(v))return rest.length>0&&(fact(rest[0])&64)!==0;
  if(['do','does','did'].includes(v))return rest.length>0&&(fact(rest[0])&BASE)!==0;
  return !rest.length||verbRemainder(rest);
 }
 return false;
}
function localPrefix(prefix:string){
 const parts=prefix.split(',');
 if(parts.length===1)return tokens(prefix).map(normalizeWord);
 if(parts.length!==2)return null;
 const front=tokens(parts[0]).map(normalizeWord),rest=tokens(parts[1]).map(normalizeWord);
 const simplePP=front.length<=6&&frontPreps.has(front[0])&&front.length>1&&!front.slice(1).some(w=>be.has(w)||have.has(w)||modals.has(w)||(fact(w)&(PAST|THIRD))!==0);
 const temporal=front.length===1&&(fact(front[0])&R)!==0;
 return simplePP||temporal?rest:null;
}
function verbRemainder(ws:string[]){
 if(!ws.length)return false;
 const stop=ws.findIndex(w=>['when','while','before','after','because','as','until','if'].includes(w));
 const body=stop<0?ws:ws.slice(0,stop);
 if(!body.length)return false;
 // A second finite predicate before a clause boundary suggests an NP/mention,
 // rather than the simple predicate role being considered here.
 if(body.some(w=>be.has(w)||have.has(w)||modals.has(w)))return false;
 const rest=[...body];while(rest.length&&adverb(rest[0]))rest.shift();
 return !!rest.length&&(determiners.has(rest[0])||objects.has(rest[0])||atom(rest[0])||preps.has(rest[0])||rest[0]==='to');
}
export function boundedSyntax(word:string,prefix:string,suffix:string,forms:{root:string;pos:string;tags:string[]}[]){
 if(!safeSyntaxContext(prefix,suffix))return undefined;
 const after=tokens(suffix).map(normalizeWord),key=normalizeWord(word),bits=fact(key);
 const form=(tag:string)=>forms.some(f=>f.pos==='verb'&&f.tags.includes(tag)&&!f.tags.includes('alternative')&&!f.tags.includes('alt-of'));
 const proof=(pos:string,slot:string)=>({pos,evidence:{kind:'bounded-syntax' as const,slot,lexicon:lexicon.sourceManifestSHA256,limitation:'POS preference only; sense and pronunciation remain unconfirmed'}});
 // A finite do auxiliary with its own subject licenses a dictionary-attested
 // base form. This is POS evidence only, even after a clause boundary.
 if((bits&BASE)!==0&&(verbRemainder(after)||((fact(after[0]??'')&PLURAL)!==0&&!after.some(finite)))){
  const auxiliary=/^(.*?)\s+(?:does|do|did)(?:\s+not)?\s*$/i.exec(prefix.slice(prefix.lastIndexOf(',')+1).trim());
  if(auxiliary&&nounPhrase(tokens(auxiliary[1]).map(normalizeWord)))return proof('verb','finite-do-support');
 }
 const before=localPrefix(prefix);if(!before||before.length>12)return undefined;
 const clauses=suffix.split(',');
 if(!before.length&&clauseWords.has(key)&&clauses.length===2&&!/[;:\n]/.test(suffix)
  &&clauses.every(c=>finiteClause(tokens(c).map(normalizeWord))))return proof('conj','initial-finite-subordinate-clause');
 // A nominal head requires an actual grammatical right boundary, not simply
 // an article somewhere to the left. Modifiers use licensed POS metadata.
 let d=-1;for(let i=0;i<before.length;i++)if(determiners.has(before[i])||countWords.has(before[i]))d=i;
 const competingPredicate=((bits&(PAST|THIRD))!==0||form('past')||form('third-person'))&&d>=0&&nounPhrase(before.slice(d),true);
 // An inflected noun/verb homograph can be the following predicate when
 // it has a bounded PP complement. A second predicate keeps noun-compound
 // readings (record stores sell...) unresolved. A comma alone is not an NP end.
 const boundedPP=after.length>=3&&after.length<=8&&preps.has(after[1])
  &&nounPhrase(after.slice(2),true)&&!after.slice(2).some(finite);
 const followingPredicate=after.length>0&&finite(after[0])&&((fact(after[0])&N)===0||boundedPP);
 const commaPredicate=after.findIndex(finite);
 const commaClause=/^\s*,/.test(suffix)&&determiners.has(after[0])&&commaPredicate>0&&nounPhrase(after.slice(0,commaPredicate),true);
 const relativeClause=['that','which','who'].includes(after[0])&&be.has(after[1])&&after.length>2&&(fact(after[2])&(A|64|128))!==0;
 const rightNominal=!after.length||relativeClause||commaClause||/^\s*[.;!?]/.test(suffix)||['of','for','in','on','with','by','toward','through','until'].includes(after[0])||['do','does','did'].includes(after[0])||followingPredicate;
 if(d>=0&&!competingPredicate&&rightNominal&&nounPhrase([...before.slice(d),key],true))return proof('noun','determiner-and-modifiers-head');
 // Unknown OCR/name modifiers are not rewritten. An attested noun followed
 // by an unambiguous finite predicate still supports an NP head preference.
 if(before.length===1&&!fact(before[0])&&/^\s*[A-Z][a-zA-Z]+\s+$/.test(prefix)
  &&(bits&N)!==0&&followingPredicate&&(fact(after[0])&N)===0)return proof('noun','unknown-modifier-finite-head');
 // A modal target followed by an attested base form is grammatical evidence,
 // not a choice between permission, ability and probability senses.
 const lastSubject=before.at(-1)??'',reportVerb=before.at(-2)??'';
 const embeddedSubject=before.length>=2&&(fact(lastSubject)&PLURAL)!==0&&(fact(reportVerb)&(BASE|PAST|THIRD))!==0;
 if(modals.has(key)&&after.length>0&&(fact(after[0])&BASE)!==0
  &&(nounPhrase(before,true)||embeddedSubject))return proof('verb','modal-target-base-complement');

 // Auxiliaries can follow a complete NP, including intervening adverbs.
 let start=before.length;while(start>0&&adverb(before[start-1]))start--;
 const aux=before[start-1],subject=before.slice(0,start-1);
 if(aux&&nounPhrase(subject,true)){
  if(have.has(aux)&&form('participle'))return proof('verb','attested-perfect');
  if(modals.has(aux)&&((bits&BASE)!==0||forms.length===0))return proof('verb','modal-predicate');
 }
 // be + base adjective is distinct from be + ambiguous participle.
 const last=before.at(-1);
 if(last&&be.has(last)&&!form('participle')){
  let subject=before.slice(0,-1);if(modals.has(subject.at(-1)??''))subject=subject.slice(0,-1);
  const politeCopular=last==='be'&&subject.length===1&&subject[0]==='please'&&(bits&A)!==0&&!/[;:\n]/.test(suffix);
  const tail=after[0];if((nounPhrase(subject,true)||politeCopular)&&(!tail||preps.has(tail)||['when','while','that'].includes(tail)))return proof('adj',politeCopular?'polite-copular-adjective':'copular-predicate');
 }
 // A bare command needs its object; bare fragments remain untouched.
 const negativeCommand=['do not','please do not'].includes(before.join(' '))&&!/[;:\n]/.test(suffix);
 if((!before.length||before.length===1&&before[0]==='please'&&!/[;:\n]/.test(suffix)||negativeCommand)&&((bits&BASE)!==0||forms.length===0)&&verbRemainder(after)&&after.length>0&&(determiners.has(after[0])||objects.has(after[0])||atom(after[0]))&&!modals.has(key))return proof('verb',negativeCommand?'negative-object-command':before.length?'polite-object-command':'bare-object-command');
 // A plural NP licenses an attested base predicate; a contracted do-negative
 // licenses the same form. Possessives must resolve to an attested noun.
 const contractedNegative=/^(?:don['’]t|doesn['’]t|didn['’]t)$/.test(before.at(-1)??'');
 const finiteSubject=(contractedNegative?before.slice(0,-1):before).map(w=>{
  const possessive=w.match(/^([a-z]+)['’]s$/);return possessive&&(fact(possessive[1])&N)!==0?possessive[1]:w;
 });
 if((bits&BASE)!==0&&verbRemainder(after)&&nounPhrase(finiteSubject)
  &&(contractedNegative||(fact(finiteSubject.at(-1)??'')&PLURAL)!==0))return proof('verb','attested-base-NP-predicate');
 // Only explicitly attested finite forms may follow a lexical NP subject.
 if(nounPhrase(before,true)&&verbRemainder(after)&&((bits&(PAST|THIRD))!==0||form('past')||form('third-person')))return proof('verb','attested-finite-NP-predicate');
 return undefined;
}

export function attestedNounPhrase(precision:MeaningPrecision,word:string,prefix:string,suffix:string,phrases:DictionaryEntry[],details:WordDetails,forms:{root:string;pos:string;tags:string[]}[]){
 if(!safeSyntaxContext(prefix,suffix)||/\b(?:named|called|titled|dubbed)\b/i.test(prefix))return undefined;
 const key=normalizeWord(word),roots=new Set([key,...forms.filter(f=>f.pos==='noun'&&f.tags.includes('plural')).map(f=>normalizeWord(f.root))]);
 // Only phrase heads, never an arbitrary substring such as record in record store.
 const next=tokens(suffix).map(normalizeWord)[0];if(next&&!/^\s*[,.;!?]/.test(suffix)&&!(finite(next)&&(fact(next)&N)===0)&&!['of','for','in','on','with','by'].includes(next))return undefined;
 const hits=[];
 for(const phrase of phrases){
  const ws=tokens(phrase.word).map(normalizeWord);if(phrase.pos!=='noun'||ws.length<2||ws.length>5||!roots.has(ws.at(-1)!))continue;
  // A literal contiguous phrase cannot cross punctuation erased by tokenization.
  const preceding=tokens(prefix.slice(-150));
  if(preceding.slice(-(ws.length-1)).map(normalizeWord).join(' ')!==ws.slice(0,-1).join(' '))continue;
  const literal=new RegExp('(?:^|\\s)'+ws.slice(0,-1).join('\\s+')+'\\s+$','i');
  if(!literal.test(prefix))continue;
  for(const sense of phrase.senses){
   if(!sense.sourceSynset||!/^\d{8}-n$/.test(sense.sourceSynset)||!sense.sourceSense||!phrase.license?.includes('WordNet'))continue;
   const sourceDefinition=sense.sourceSense.trim();
   const lexical=details.entries.some(e=>e.source==='ewn'&&e.pos==='noun'&&roots.has(normalizeWord(e.word))&&e.senses.some(s=>s.definition===sourceDefinition&&s.synonyms.some(syn=>normalizeWord(syn)===normalizeWord(phrase.word))));
   if(!lexical)continue;
   for(const group of [...precision.core,...precision.common])if(group.pos==='noun')for(const concept of group.concepts){
    const source=concept.senses.find(s=>s.sourceSynset===sense.sourceSynset&&s.sourceSense===sourceDefinition&&s.sourceLicense?.includes('WordNet'));
    if(source)hits.push({group,concept,source,synset:sense.sourceSynset,phrase:phrase.word});
   }
  }
 }
 if(new Set(hits.map(h=>h.synset)).size!==1)return undefined;
 const h=hits[0];return h&&{...h,evidence:{kind:'attested-noun-phrase' as const,phrase:h.phrase,sourceSynset:h.synset,sourceIdentity:h.source.sourceIdentity,definition:h.source.sourceSense}};
}

// Preview preference only: an attested adjective before an attested NP head.
// Noun adjuncts can share this slot; never turn this into sense/IPA certainty.
export function previewAdjectiveModifier(word:string,sentence:string){
 const matches=[...sentence.matchAll(/[a-z]+(?:['’-][a-z]+)*/gi)];
 const target=matches.filter(t=>normalizeWord(t[0])===normalizeWord(word));
 if(target.length!==1||(fact(word)&A)===0)return false;
 const t=target[0],prefix=sentence.slice(0,t.index),suffix=sentence.slice(t.index!+t[0].length);
 if(!safeSyntaxContext(prefix,suffix)||!/(?:^|\s)(?:a|an|the|this|that|my|your|his|her|our|their)\s+$/i.test(prefix))return false;
 const next=/^\s+([a-z]+)\b/i.exec(suffix)?.[1];
 return !!next&&!finite(next)&&(fact(next)&N)!==0;
}
