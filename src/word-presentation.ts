import {contextPhrasePreference} from './context-phrase-preference';
import {allowedGrammarLemma} from './grammar-lemma-links';
import {reviewChineseMeaning,scopeReviewedChineseMeanings} from './chinese-meaning-review';
import {sourceContextPreference,type TranslationProjection} from './source-context-preference';
import{contextSelection}from'./context-selection';
import {senseProvenance} from './sense-provenance';
import {contextualMatch} from './contextual-match';
import{classifySourceCategory}from'./source-category';
import{rankReviewedContext}from'./context-ranking';
import {correctedSourceSense,type SenseCorrection} from './sense-corrections';
import {sourceEvidence,sourceRecordIdentity} from './semantic-evidence';
import{precisionMeanings,learnerQualifiers,tagMetadata}from'./meaning-policy';
import {semanticSenseGroups,contextualSenseEvidence} from './semantic-groups';
import type {DictionaryEntry,DictionaryResult,DictionarySense} from './dictionary';
import type {WordDetails} from './word-details';
import {chineseSenseKey,contextEvidence} from './word-details';
import {dictionaryChinese} from './chinese';
import {normalizeWord} from './domain';
import {languageSense,grammaticalCandidate,rankMeanings} from './meaning-ranking';
export function validLearningText(text:unknown):text is string{return typeof text==='string'&&Boolean(text.trim())&&!/Template:|模板:|\{\{|\}\}|====|\n\s*\*|-[{]/i.test(text);}
const POS:Record<string,string>={particle:'小品词',prefix:'前缀',suffix:'后缀',noun:'n.',verb:'v.',adj:'adj.',adv:'adv.',prep:'prep.',pron:'pron.',conj:'conj.',det:'det.',intj:'interj.',num:'num.',name:'专名',phrase:'phr.',article:'art.',prep_phrase:'介词短语',adv_phrase:'副词短语',adj_phrase:'形容词短语',contraction:'缩约',abbrev:'缩写',unknown:'未注'};
export function normalizePartOfSpeech(value:string,tags:string[]=[]){
 const alias:Record<string,string>={'n.':'noun',n:'noun','v.':'verb',v:'verb','vt.':'verb',vt:'verb','vi.':'verb',vi:'verb',adjective:'adj','adj.':'adj',adverb:'adv','adv.':'adv','prep.':'prep','pron.':'pron','conj.':'conj','det.':'det','interj.':'intj',interj:'intj'};
 const pos=alias[value.toLowerCase()]??value.toLowerCase();const trans=/^(vt\.?)$/.test(value)||tags.includes('transitive'),intr=/^(vi\.?)$/.test(value)||tags.includes('intransitive');
 return {pos,label:pos==='verb'?(trans&&intr?'vt./vi.':trans?'vt.':intr?'vi.':'v.'):(POS[pos]??POS.unknown)};
}
// Learner-facing labels only. Source POS and semantic grouping keep their original values.
export function formatLearningPOS(pos: string, tags: string[] = [], displayLabel?: string) {
 const key = pos.trim().toLowerCase();
 if (['modal', 'modal-verb', 'modal verb', 'modal v.'].includes(key) ||
     key === 'verb' && tags.some(tag => ['modal', 'modal-verb', 'modal verb'].includes(tag.toLowerCase()))) return 'modal v.';
 if (['vt.', 'vi.', 'vt./vi.'].includes(displayLabel ?? '')) return displayLabel!;
 const aliases: Record<string, string> = {'art.':'article','num.':'num','感叹词':'intj','数词':'num','冠词':'article'};
 return normalizePartOfSpeech(aliases[key] ?? key, tags).label;
}
export function cleanLearningDetails(details:WordDetails):WordDetails{
 const texts=(list:string[])=>[...new Set(list.filter(validLearningText).map(s=>s.trim()))];
 return {...details,lemmas:texts(details.lemmas),entries:details.entries.filter(e=>validLearningText(e.word)).map(e=>({...e,forms:e.forms.filter(f=>validLearningText(f.word)),related:texts(e.related),phrases:e.phrases?.filter(p=>validLearningText(p.word)&&validLearningText(p.definition)),senses:e.senses.filter(s=>validLearningText(s.definition)).map(s=>({...s,examples:s.examples.filter(x=>validLearningText(x.text)).map(x=>({...x,translation:validLearningText(x.translation)?x.translation:undefined})),synonyms:texts(s.synonyms),antonyms:texts(s.antonyms),derived:texts(s.derived),frames:texts(s.frames)}))}))};
}
export interface SenseProvenance{sourceId:string;license:string;word:string;pos:string;sourceSense?:string;sourceSynset?:string;sourceRecord?:string}
export interface LearningSense extends DictionarySense{provenance?:SenseProvenance[];sourceAlias?:boolean;basicLanguage?:boolean;sourcePos?:string;sourceCorrection?:SenseCorrection;categoryHeading?:boolean;usageNote?:string;usageDescription?:boolean;historicalSource?:boolean;usageTags?:string[];caseVariant?:boolean;sourceIdentity?:string;sourceDisplayOrder?:number;sourceId:string;sourceLicense?:string;reliability:'current'|'verified-inflection'|'lemma-reference'}
function usageNoteText(sense:LearningSense){
 const tagged={...sense,tags:sense.usageTags??sense.tags},meta=tagMetadata(tagged);
 // Keep known source restrictions even on legacy copies that lost their tags.
 const extra=meta.unknown.map(t=>/[\u3400-\u9fff]/.test(t)?dictionaryChinese(t):'来源另有限定（详见资料）');
 const qualifiers=[...new Set([learnerQualifiers(tagged),...extra].filter(Boolean))].join(' · ');
 return sense.usageNote!+(qualifiers?'（'+qualifiers+'）':'');
}
export interface LearningMeaningGroup{pos:string;label:string;word:string;mappedFrom?:string;lemma?:string;senses:LearningSense[]}
function compatibleSenseEvidence(current:LearningSense,incoming:DictionarySense){
 const proof=current.provenance??[];
 if(incoming.sourceSynset&&proof.some(p=>p.sourceSynset&&p.sourceSynset!==incoming.sourceSynset))return false;
 if(incoming.sourceSynset&&proof.some(p=>p.sourceSynset===incoming.sourceSynset))return true;
 return !incoming.sourceSense||!proof.some(p=>p.sourceSense&&p.sourceSense.trim()!==incoming.sourceSense!.trim());
}
export function buildWordPresentation(result:DictionaryResult|null,details:WordDetails|null,sentence:string,manual=''){
 const query=result?.query??details?.query??'',key=normalizeWord(query),groups:LearningMeaningGroup[]=[],evidenceGroups:LearningMeaningGroup[]=[];
 const sourceFacts=sourceEvidence(result);
 const directEvidenceGroups=new Set<LearningMeaningGroup>();
 const lexicalEntries=details?.entries??[];
 const simplePresent=(tags:string[])=>tags.length===1&&tags[0]==='present';
 const directPresent=new Set(lexicalEntries.filter(e=>e.source==='simple'&&normalizeWord(e.word)===key&&
  e.forms.some(f=>normalizeWord(f.word)===key&&simplePresent(f.tags))).map(e=>e.pos));
 const reversedRoots=new Set<string>();
 const inflections=lexicalEntries.flatMap(e=>{
  const canonical=e.forms.find(f=>f.tags.includes('canonical')||f.tags.includes('positive')||e.pos==='noun'&&f.tags.some(t=>t.toLowerCase()==='singular'))?.word;
  const root=canonical??e.word;if(normalizeWord(root)===key||!allowedGrammarLemma(key,root))return [];
  // Some Simple entries repeat the entire paradigm under a past or negative
  // headword. A documented present headword must not restore one of those
  // other forms as its root just because the same table is copied there.
  const reversed=!canonical&&e.source==='simple'&&directPresent.has(e.pos)&&
   e.forms.some(f=>normalizeWord(f.word)===normalizeWord(e.word)&&f.tags.some(t=>t==='past'||t==='negative'));
  const forms=e.forms.filter(f=>normalizeWord(f.word)===key&&!f.tags.includes('canonical'));
  if(reversed&&forms.some(f=>simplePresent(f.tags)))reversedRoots.add(normalizeWord(root));
  return forms.filter(f=>!(reversed&&simplePresent(f.tags))).map(f=>({root,pos:normalizePartOfSpeech(e.pos).pos,tags:f.tags}));
 }).filter((f,i,all)=>all.findIndex(x=>x.root===f.root&&x.pos===f.pos&&x.tags.join()===f.tags.join())===i);
 for(const f of result?.inflections??[])if(allowedGrammarLemma(key,f.root)&&!inflections.some(v=>v.root===f.root&&v.pos===f.pos))inflections.push(f);
 if(key==='could')for(const [i,form] of inflections.entries())if(normalizeWord(form.root)==='can')inflections[i]={...form,tags:[...form.tags,'modal-variant']};
 const valid=(result?.entries??[]).map(e=>({...e,senses:e.senses.filter(s=>!s.tags.includes('form-of')&&validLearningText(s.gloss)&&/\p{Script=Han}/u.test(s.gloss))})).filter(e=>e.senses.length);
 // A lowercase pronoun and a distinct capitalized entry are not one lexical
 // identity. Sentence-initial/all-caps input alone is not evidence of a name.
 const pronounCaseCollision=valid.some(e=>e.word===key&&normalizePartOfSpeech(e.pos).pos==='pron')&&!valid.some(e=>e.word===query&&/^[A-Z]{2,}$/.test(query));
 const direct=valid.filter(e=>normalizeWord(e.word)===key);
 const mapped=valid.filter(e=>normalizeWord(e.word)!==key&&inflections.some(f=>normalizeWord(f.root)===normalizeWord(e.word)&&f.pos===normalizePartOfSpeech(e.pos).pos));
 // With no lexical evidence, the dictionary's already validated lemma candidates remain references.
 const chosen=direct.length?[...direct,...mapped]:valid;
 for(const entry of chosen)for(const sense of entry.senses){
  const basicLanguage=languageSense(entry,sense,details,valid);
  const caseVariant=pronounCaseCollision&&normalizeWord(entry.word)===key&&entry.word!==key;
  let {pos,label}=normalizePartOfSpeech(basicLanguage?'noun':entry.pos,sense.tags);
  if(pos==='unknown'){
   const equivalent=valid.filter(e=>normalizeWord(e.word)===normalizeWord(entry.word)&&e.pos!=='unknown'&&e.senses.some(s=>chineseSenseKey(dictionaryChinese(s.gloss))===chineseSenseKey(dictionaryChinese(sense.gloss))));
   const types=[...new Set(equivalent.map(e=>normalizePartOfSpeech(e.pos).pos))];
   if(types.length===1)({pos,label}=normalizePartOfSpeech(types[0],sense.tags));
  }
  let group=groups.find(g=>g.pos===pos&&g.label===label);
  if(!group){group={pos,label,word:query,...(normalizeWord(entry.word)!==key?{mappedFrom:entry.word}:{}),senses:[]};groups.push(group);}
  if(normalizeWord(entry.word)!==key&&mapped.includes(entry))group.lemma??=entry.word;
  const extended=entry as DictionaryEntry&{source?:string;sourceUrl?:string};const sourceId=extended.sourceUrl??extended.source??'https://zh.wiktionary.org/ (CC BY-SA 4.0; Kaikki 2026-10-01)';
  const proof:SenseProvenance={sourceId,license:entry.license??'CC-BY-SA-4.0',word:entry.word,pos:entry.sourcePosOriginal??entry.pos,...(sense.sourceSense?{sourceSense:sense.sourceSense}:{}),...(sense.sourceSynset?{sourceSynset:sense.sourceSynset}:{}),...(sense.sourceRecord?{sourceRecord:sense.sourceRecord}:{})};
  const gloss=sense.sourceChineseVariant==='zh-Hans'?sense.gloss.trim():dictionaryChinese(sense.gloss.trim());
  let factGroup=evidenceGroups.find(g=>g.pos===pos&&g.label===label);
  if(!factGroup){factGroup={pos,label,word:query,...(normalizeWord(entry.word)!==key?{mappedFrom:entry.word}:{}),senses:[]};evidenceGroups.push(factGroup);}
  // A shared POS can have several lemma references. This representative is
  // for deterministic ranking only, not a claim of a unique grammatical root.
  if(normalizeWord(entry.word)===key){directEvidenceGroups.add(factGroup);delete factGroup.mappedFrom;}
  else if(!directEvidenceGroups.has(factGroup)&&(!factGroup.mappedFrom||entry.word<factGroup.mappedFrom))factGroup.mappedFrom=entry.word;
  const sourceIdentity=sourceRecordIdentity({...sense,tags:[...sense.tags],topics:[...sense.topics],sourceId,license:entry.license??'CC-BY-SA-4.0',word:entry.word,pos:entry.sourcePosOriginal??entry.pos});
  factGroup.senses.push(classifySourceCategory(entry.word,entry.sourcePosOriginal??entry.pos,sourceId,correctedSourceSense(entry.word,{...sense,gloss,...(caseVariant?{caseVariant:true}:{}),sourceDisplayOrder:entry.senses.indexOf(sense),sourceIdentity,sourceId,sourcePos:entry.sourcePosOriginal??entry.pos,sourceLicense:entry.license??'CC-BY-SA-4.0',provenance:[proof],basicLanguage,reliability:normalizeWord(entry.word)===key?'current':mapped.includes(entry)?'verified-inflection':'lemma-reference'},sense.gloss),sourceIdentity));
  const duplicate=group.senses.find(s=>compatibleSenseEvidence(s,sense)&&(chineseSenseKey(s.gloss)===chineseSenseKey(gloss)||s.gloss.split("；").some(alias=>chineseSenseKey(alias)===chineseSenseKey(gloss))));if(duplicate){duplicate.provenance??=[];if(!duplicate.provenance.some(p=>JSON.stringify(p)===JSON.stringify(proof)))duplicate.provenance.push(proof);duplicate.sourceSynset??=sense.sourceSynset;duplicate.semanticGroup??=sense.semanticGroup;duplicate.contextCues=[...new Set([...(duplicate.contextCues??[]),...(sense.contextCues??[])])];duplicate.taggedCount??=sense.taggedCount;duplicate.sourceOrder??=sense.sourceOrder;duplicate.basicLanguage ||= basicLanguage;if(duplicate.sourceId===sourceId){duplicate.tags=[...new Set([...duplicate.tags,...sense.tags])];duplicate.topics=[...new Set([...duplicate.topics,...sense.topics])];}if(duplicate.sourceId===sourceId&&!duplicate.sourceSense&&sense.sourceSense)duplicate.sourceSense=sense.sourceSense;else if(sense.sourceSense)duplicate.sourceAlias=true;continue;}
  const reliability=normalizeWord(entry.word)===key?'current':mapped.includes(entry)?'verified-inflection':'lemma-reference';
  const normalized={...sense,gloss,provenance:[proof],sourceId,sourceLicense:entry.license??'CC-BY-SA-4.0',reliability,basicLanguage,sourcePos:entry.sourcePosOriginal??entry.pos} as LearningSense;
  const same=sense.sourceSense&&!sense.semanticGroup?group.senses.find(s=>s.sourceSense===sense.sourceSense&&(!s.sourceRecord||!sense.sourceRecord||s.sourceRecord===sense.sourceRecord)&&s.sourceId===sourceId&&(!s.sourceSynset||!sense.sourceSynset||s.sourceSynset===sense.sourceSynset)&&s.tags.join()===sense.tags.join()&&s.topics.join()===sense.topics.join()):undefined;
  if(same){same.gloss+='；'+gloss;same.provenance?.push(proof);}else group.senses.push(normalized);
 }
 const cleaned=details?cleanLearningDetails(details):null;
 if(cleaned)cleaned.lemmas=cleaned.lemmas.filter(root=>allowedGrammarLemma(key,root));
 if(cleaned&&reversedRoots.size){
  const verifiedRoots=new Set(inflections.map(f=>normalizeWord(f.root)));
  cleaned.lemmas=cleaned.lemmas.filter(root=>!reversedRoots.has(normalizeWord(root))||verifiedRoots.has(normalizeWord(root)));
 }
 const evidence=contextEvidence(cleaned,sentence);
 // These are visible grammar candidates, never a unique inferred meaning or deletion of other POS.
 const escaped=key.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 const perfect=new RegExp('\\b(?:have|has|had)\\s+'+escaped+'\\b','i').test(sentence)&&inflections.some(f=>f.pos==='verb'&&f.tags.includes('participle'));
 const progressive=new RegExp('\\b(?:am|is|are|was|were)\\s+'+escaped+'\\b','i').test(sentence)&&inflections.some(f=>f.pos==='verb'&&f.tags.includes('present'))&&!groups.some(g=>g.pos==='adj');
 const repeatedQuery=(sentence.match(new RegExp('\\b'+escaped+'\\b','gi'))??[]).length>1;
 const candidatePos=repeatedQuery?undefined:perfect||progressive?'verb':new RegExp('\\b(?:a|an|the)\\s+'+escaped+'\\s+[a-z]+','i').test(sentence)&&groups.some(g=>g.pos==='adj')&&!groups.some(g=>g.pos==='noun')?'adj':new RegExp('\\b'+escaped+'\\s+that\\b','i').test(sentence)&&evidence.kind==='grammar'?'verb':grammaticalCandidate(query,sentence,groups);

 for(const group of groups)for(const sense of group.senses)if(contextualSenseEvidence(key,sentence,sense).length)sense.contextPreferred=true;
 rankMeanings(groups,cleaned,candidatePos);
 // Compatibility groups remain learner display aliases; facts never inherit
 // a neighbour's identity. Stable source ordering precedes evidence ranking.
 const posOrder=['noun','verb','adj','adv','pron','det','prep','conj','name','unknown'];
 evidenceGroups.sort((a,b)=>posOrder.indexOf(a.pos)-posOrder.indexOf(b.pos)||a.label.localeCompare(b.label));
 for(const g of evidenceGroups){g.senses.sort((a,b)=>Number(!a.sourceId.startsWith('https://zh.wiktionary.org/ ('))-Number(!b.sourceId.startsWith('https://zh.wiktionary.org/ ('))||(a.sourceOrder??a.sourceDisplayOrder??999)-(b.sourceOrder??b.sourceDisplayOrder??999)||(a.sourceIdentity!<b.sourceIdentity!?-1:a.sourceIdentity!>b.sourceIdentity!?1:0));for(const s of g.senses)if(contextualSenseEvidence(key,sentence,s).length)s.contextPreferred=true;}
 rankMeanings(evidenceGroups,cleaned,candidatePos);
 const evidenceSemanticGroups=semanticSenseGroups(evidenceGroups);
 const semanticGroups=semanticSenseGroups(groups);
 const neutralPrecision=precisionMeanings(query,evidenceGroups);
 const reviewed=rankReviewedContext(neutralPrecision,query,sentence,sourceFacts.sourceRecords,cleaned,inflections);
 const baselinePrecision=reviewed?.precision??neutralPrecision;
 // With attested lowercase pronoun + capitalized collision, do not let a
 // nominal use or chemical/name entry displace the ordinary pronoun.
 if(pronounCaseCollision&&valid.some(e=>normalizeWord(e.word)===key&&e.word!==key))baselinePrecision.core.sort((a,b)=>Number(b.pos==='pron')-Number(a.pos==='pron'));
 const match=contextualMatch(baselinePrecision,query,sentence,cleaned,inflections,result?.phrases,reviewed?.confirmed);
 const preference:ReturnType<typeof sourceContextPreference>=match?.senseMatched?undefined:sourceContextPreference(match?.precision??baselinePrecision,query,sentence,cleaned,inflections,(entry):TranslationProjection|undefined=>{
  const donor=buildWordPresentation({query:entry.word,entries:[entry],lemmas:[],expansions:[],contextMatched:false,contextNote:''},null,'');const group=donor.precision.core[0]??donor.precision.common[0];return group?{group,evidence:donor.senseEvidence}:undefined;
 },match?.pos);
 const unreviewedPrecision=preference?.precision??match?.precision??baselinePrecision;
 const meaningReview=match?.senseMatched||preference?undefined:reviewChineseMeaning(unreviewedPrecision,query,sentence,cleaned,inflections);
 const ordered=meaningReview?.precision??unreviewedPrecision;
 const phraseEntry=match?.senseMatched||reviewed?.confirmed||preference||meaningReview?.contextual
  ?undefined:contextPhrasePreference(query,sentence,inflections);
 const phraseModel=phraseEntry?projectPhrase(phraseEntry):undefined;
 const phraseGroup=phraseModel?.precision.core[0]??phraseModel?.precision.common[0];
 const same=phraseGroup&&ordered.core.find(g=>g.pos===phraseGroup.pos&&g.label===phraseGroup.label);
 const withPhrase=phraseGroup?{...ordered,core:[
  {...phraseGroup,word:query,concepts:[...phraseGroup.concepts,...(same?.concepts??[])],senses:[...phraseGroup.senses,...(same?.senses??[])]},
  ...ordered.core.filter(g=>g!==same),
 ]}:ordered;
 const precision=scopeReviewedChineseMeanings(withPhrase,query);
 const preferredMeaningPOS=phraseGroup?.pos??(meaningReview?.contextual?meaningReview.pos:undefined);
 const contextMatch=preference?{pos:preference.pos,reading:match?.reading,senseMatched:false,evidence:preference.evidence}:match?{pos:match.pos,reading:match.reading,senseMatched:match.senseMatched,...('evidence' in match?{evidence:match.evidence}:{})}:
  reviewed?.confirmed?{pos:reviewed.pos,reading:undefined,senseMatched:true}:undefined;
 const senseEvidence:ReturnType<typeof senseProvenance>=[...senseProvenance(sourceFacts.sourceRecords,query,evidenceGroups),...(preference?.additionalEvidence??[]),...(phraseModel?.senseEvidence??[])];
 const selectionEvidence=contextSelection({query,sentence,precision,evidence:senseEvidence,match:preferredMeaningPOS?{pos:preferredMeaningPOS,senseMatched:false}:contextMatch,candidatePOS:match?.pos??candidatePos});
 const meaningContextNote=key&&sentence.trim()&&normalizeWord(sentence)!==key?selectionEvidence?.status==='confirmed'?'首项已匹配本句':'词典常见义 · 当前句义尚未确定':'';
 const grammarNotes=[...new Set(evidenceGroups.flatMap(g=>g.senses.filter(s=>s.categoryHeading||s.usageDescription).map(usageNoteText)))];
 return {meaningContextNote,preferredMeaningPOS,grammarNotes,senseEvidence,contextSelection:selectionEvidence,
  ...(phraseModel?{
   sourceRecords:[...sourceFacts.sourceRecords,...phraseModel.sourceRecords],
   semanticAssociations:[...sourceFacts.semanticAssociations,...phraseModel.semanticAssociations],
  }:sourceFacts),evidenceGroups,evidenceSemanticGroups,query,headword:query.trim(),groups,semanticGroups,precision,inflections,manual,missingChinese:!groups.length&&!manual.trim(),details:cleaned,repeatedQuery,contextMatch,context:evidence.kind==='uncertain'?null:evidence,candidatePos:match?.pos??candidatePos};
}
function projectPhrase(entry:DictionaryEntry):ReturnType<typeof sourceEvidence>&{
 precision:ReturnType<typeof precisionMeanings>;
 senseEvidence:ReturnType<typeof senseProvenance>;
}{
 return buildWordPresentation({
  query:entry.word,entries:[entry],lemmas:[],expansions:[],contextMatched:false,contextNote:'',
 },null,'');
}
export function hasExtendedLearning(details:WordDetails|null){return !!details?.entries.some(e=>e.forms.length||e.related.length||e.phrases?.length||e.senses.some(s=>s.synonyms.length||s.antonyms.length||s.derived.length||s.frames.length));}

export const senseQualifiers=learnerQualifiers;

export function inflectionLabels(forms:ReturnType<typeof buildWordPresentation>['inflections']){
 const groups=new Map<string,string[]>();for(const form of forms){const t=form.tags;const label=t.includes('modal-variant')?'情态用法':t.includes('alt-of')||t.includes('alternative')?'拼写变体':t.includes('participle')?(t.includes('past')?'过去分词':t.includes('present')?'现在分词':'分词'):t.includes('past')?'过去式':t.includes('plural')?'复数':t.includes('third-person')?'第三人称单数':t.includes('comparative')?'比较级':t.includes('superlative')?'最高级':t.includes('inflection')?'词典词形':'';if(!label)continue;const labels=groups.get(form.root)??[];if(!labels.includes(label))labels.push(label);groups.set(form.root,labels);}return [...groups].map(([root,labels])=>({root,label:labels.join(' / ')}));
}

export function dictionaryCitation(result:DictionaryResult,details:WordDetails|null,sentence=""):string{
 const model=buildWordPresentation(result,details,sentence);
 const senses=[...model.groups.flatMap(g=>g.senses),...model.precision.core.flatMap(g=>g.senses)];
 const citations=[...new Set(senses.flatMap(s=>(s.provenance??[{sourceId:s.sourceId,license:s.sourceLicense??'CC-BY-SA-4.0'}]).map(p=>p.sourceId+' ('+p.license+')')))].join('; ');
 return citations.length<=470?citations:'Wiktionary contributors (CC-BY-SA-4.0); COW (Francis Bond/Shan Wang) / Princeton University (WordNet); koreader-dicts compilation (CC-BY-SA-4.0); CC-CEDICT contributors/MDBG (CC-BY-SA-4.0); /dictionary/NOTICE.md; /dictionary/v0313-manifest.json';
}

// Only source-verified inflections may suggest a stored lemma. A direct lexical
// noun/adjective can coexist with a verb form; do not silently rewrite it.
export function suggestedLemma(model:ReturnType<typeof buildWordPresentation>){
 if(model.repeatedQuery)return undefined;
 // A grammar-only POS preference cannot choose between a current canonical
 // verb (wound/saw/etc.) and a different verb's inflection with that spelling.
 if(model.contextMatch?.evidence?.kind==='bounded-syntax'&&model.contextMatch.pos==='verb'&&!model.contextMatch.senseMatched
  &&model.details?.entries.some(e=>e.source==='ewn'&&e.pos==='verb'&&normalizeWord(e.word)===normalizeWord(model.query))
  &&model.inflections.some(f=>f.pos==='verb'&&normalizeWord(f.root)!==normalizeWord(model.query)))return undefined;
 const references=[...new Set(model.groups.map(g=>g.mappedFrom).filter((root):root is string=>!!root))];
 if(!model.inflections.length&&model.groups.length&&model.groups.every(g=>g.mappedFrom)&&references.length===1)return references[0];
 const forms=model.inflections.filter(f=>!f.tags.includes('alt-of')&&!f.tags.includes('alternative')&&(!model.candidatePos||f.pos===model.candidatePos));
 if(!model.candidatePos&&model.groups.some(g=>!g.mappedFrom&&!forms.some(f=>f.pos===g.pos)))return undefined;
 const roots=[...new Set(forms.map(f=>f.root))];return roots.length===1?roots[0]:undefined;
}
