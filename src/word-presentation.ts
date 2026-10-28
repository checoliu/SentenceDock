import type {DictionaryEntry,DictionaryResult,DictionarySense} from './dictionary';
import type {WordDetails} from './word-details';
import {chineseSenseKey,contextEvidence} from './word-details';
import {dictionaryChinese} from './chinese';
import {normalizeWord} from './domain';
import {languageSense,grammaticalCandidate,rankMeanings} from './meaning-ranking';
export function validLearningText(text:unknown):text is string{return typeof text==='string'&&Boolean(text.trim())&&!/Template:|模板:|\{\{|\}\}|====|\n\s*\*|-[{]/i.test(text);}
const POS:Record<string,string>={noun:'n.',verb:'v.',adj:'adj.',adv:'adv.',prep:'prep.',pron:'pron.',conj:'conj.',det:'det.',intj:'interj.',num:'num.',name:'专名',phrase:'phr.',article:'art.',prep_phrase:'介词短语',adv_phrase:'副词短语',adj_phrase:'形容词短语',contraction:'缩约',abbrev:'缩写',unknown:'未注'};
export function normalizePartOfSpeech(value:string,tags:string[]=[]){
 const alias:Record<string,string>={'n.':'noun',n:'noun','v.':'verb',v:'verb','vt.':'verb',vt:'verb','vi.':'verb',vi:'verb',adjective:'adj','adj.':'adj',adverb:'adv','adv.':'adv','prep.':'prep','pron.':'pron','conj.':'conj','det.':'det','interj.':'intj',interj:'intj'};
 const pos=alias[value.toLowerCase()]??value.toLowerCase();const trans=/^(vt\.?)$/.test(value)||tags.includes('transitive'),intr=/^(vi\.?)$/.test(value)||tags.includes('intransitive');
 return {pos,label:pos==='verb'?(trans&&intr?'vt./vi.':trans?'vt.':intr?'vi.':'v.'):(POS[pos]??POS.unknown)};
}
export function cleanLearningDetails(details:WordDetails):WordDetails{
 const texts=(list:string[])=>[...new Set(list.filter(validLearningText).map(s=>s.trim()))];
 return {...details,lemmas:texts(details.lemmas),entries:details.entries.filter(e=>validLearningText(e.word)).map(e=>({...e,forms:e.forms.filter(f=>validLearningText(f.word)),related:texts(e.related),phrases:e.phrases?.filter(p=>validLearningText(p.word)&&validLearningText(p.definition)),senses:e.senses.filter(s=>validLearningText(s.definition)).map(s=>({...s,examples:s.examples.filter(x=>validLearningText(x.text)).map(x=>({...x,translation:validLearningText(x.translation)?x.translation:undefined})),synonyms:texts(s.synonyms),antonyms:texts(s.antonyms),derived:texts(s.derived),frames:texts(s.frames)}))}))};
}
export interface LearningSense extends DictionarySense{sourceAlias?:boolean;basicLanguage?:boolean;sourcePos?:string;sourceId:string;reliability:'current'|'verified-inflection'|'lemma-reference'}
export interface LearningMeaningGroup{pos:string;label:string;word:string;mappedFrom?:string;lemma?:string;senses:LearningSense[]}
export function buildWordPresentation(result:DictionaryResult|null,details:WordDetails|null,sentence:string,manual=''){
 const query=result?.query??details?.query??'',key=normalizeWord(query),groups:LearningMeaningGroup[]=[];
 const inflections=(details?.entries??[]).flatMap(e=>{
  const canonical=e.forms.find(f=>f.tags.includes('canonical')||f.tags.includes('positive')||e.pos==='noun'&&f.tags.some(t=>t.toLowerCase()==='singular'))?.word;
  const root=canonical??e.word;if(normalizeWord(root)===key)return [];
  return e.forms.filter(f=>normalizeWord(f.word)===key&&!f.tags.includes('canonical')).map(f=>({root,pos:normalizePartOfSpeech(e.pos).pos,tags:f.tags}));
 }).filter((f,i,all)=>all.findIndex(x=>x.root===f.root&&x.pos===f.pos&&x.tags.join()===f.tags.join())===i);
 const valid=(result?.entries??[]).map(e=>({...e,senses:e.senses.filter(s=>!s.tags.includes('form-of')&&validLearningText(s.gloss)&&/\p{Script=Han}/u.test(s.gloss))})).filter(e=>e.senses.length);
 const direct=valid.filter(e=>normalizeWord(e.word)===key);
 const mapped=valid.filter(e=>normalizeWord(e.word)!==key&&inflections.some(f=>normalizeWord(f.root)===normalizeWord(e.word)&&f.pos===normalizePartOfSpeech(e.pos).pos));
 // With no lexical evidence, the dictionary's already validated lemma candidates remain references.
 const chosen=direct.length?[...direct,...mapped]:valid;
 for(const entry of chosen)for(const sense of entry.senses){
  const basicLanguage=languageSense(entry,sense,details,valid);
  const {pos,label}=normalizePartOfSpeech(basicLanguage?'noun':entry.pos,sense.tags);let group=groups.find(g=>g.pos===pos&&g.label===label);
  if(!group){group={pos,label,word:query,...(normalizeWord(entry.word)!==key?{mappedFrom:entry.word}:{}),senses:[]};groups.push(group);}
  if(normalizeWord(entry.word)!==key&&mapped.includes(entry))group.lemma??=entry.word;
  const extended=entry as DictionaryEntry&{source?:string;sourceUrl?:string};const sourceId=extended.sourceUrl??extended.source??'https://zh.wiktionary.org/ (CC BY-SA 4.0; Kaikki 2026-10-01)';
  const gloss=dictionaryChinese(sense.gloss.trim());const duplicate=group.senses.find(s=>chineseSenseKey(s.gloss)===chineseSenseKey(gloss)||s.gloss.split("；").some(alias=>chineseSenseKey(alias)===chineseSenseKey(gloss)));if(duplicate){duplicate.basicLanguage ||= basicLanguage;if(duplicate.sourceId===sourceId){duplicate.tags=[...new Set([...duplicate.tags,...sense.tags])];duplicate.topics=[...new Set([...duplicate.topics,...sense.topics])];}if(duplicate.sourceId===sourceId&&!duplicate.sourceSense&&sense.sourceSense)duplicate.sourceSense=sense.sourceSense;else if(sense.sourceSense)duplicate.sourceAlias=true;continue;}
  const reliability=normalizeWord(entry.word)===key?'current':mapped.includes(entry)?'verified-inflection':'lemma-reference';
  const normalized={...sense,gloss,sourceId,reliability,basicLanguage,sourcePos:entry.pos} as LearningSense;
  const same=sense.sourceSense?group.senses.find(s=>s.sourceSense===sense.sourceSense&&s.sourceId===sourceId&&s.tags.join()===sense.tags.join()&&s.topics.join()===sense.topics.join()):undefined;
  if(same)same.gloss+='；'+gloss;else group.senses.push(normalized);
 }
 const cleaned=details?cleanLearningDetails(details):null;
 const evidence=contextEvidence(cleaned,sentence);
 // These are visible grammar candidates, never a unique inferred meaning or deletion of other POS.
 const escaped=key.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 const perfect=new RegExp('\\b(?:have|has|had)\\s+'+escaped+'\\b','i').test(sentence)&&inflections.some(f=>f.pos==='verb'&&f.tags.includes('participle'));
 const progressive=new RegExp('\\b(?:am|is|are|was|were)\\s+'+escaped+'\\b','i').test(sentence)&&inflections.some(f=>f.pos==='verb'&&f.tags.includes('present'))&&!groups.some(g=>g.pos==='adj');
 const repeatedQuery=(sentence.match(new RegExp('\\b'+escaped+'\\b','gi'))??[]).length>1;
 const candidatePos=repeatedQuery?undefined:perfect||progressive?'verb':new RegExp('\\b(?:a|an|the)\\s+'+escaped+'\\s+[a-z]+','i').test(sentence)&&groups.some(g=>g.pos==='adj')?'adj':new RegExp('\\b'+escaped+'\\s+that\\b','i').test(sentence)&&evidence.kind==='grammar'?'verb':grammaticalCandidate(query,sentence,groups);

 rankMeanings(groups,cleaned,candidatePos);
 return {query,headword:query.trim(),groups,inflections,manual,missingChinese:!groups.length&&!manual.trim(),details:cleaned,repeatedQuery,context:evidence.kind==='uncertain'?null:evidence,candidatePos};
}
export function hasExtendedLearning(details:WordDetails|null){return !!details?.entries.some(e=>e.forms.length||e.related.length||e.phrases?.length||e.senses.some(s=>s.synonyms.length||s.antonyms.length||s.derived.length||s.frames.length));}

export function inflectionLabels(forms:ReturnType<typeof buildWordPresentation>['inflections']){
 const groups=new Map<string,string[]>();for(const form of forms){const t=form.tags;const label=t.includes('participle')?(t.includes('past')?'过去分词':t.includes('present')?'现在分词':'分词'):t.includes('past')?'过去式':t.includes('plural')?'复数':t.includes('third-person')?'第三人称单数':t.includes('comparative')?'比较级':t.includes('superlative')?'最高级':'';if(!label)continue;const labels=groups.get(form.root)??[];if(!labels.includes(label))labels.push(label);groups.set(form.root,labels);}return [...groups].map(([root,labels])=>({root,label:labels.join(' / ')}));
}

export function dictionaryCitation(result:DictionaryResult,details:WordDetails|null,sentence:string){
  const sources=[...new Set(buildWordPresentation(result,details,sentence).groups.flatMap(g=>g.senses.map(s=>s.sourceId)))].join("; ");
  return sources.length<=470?sources+"; CC BY-SA 4.0":"Wiktionary contributors; CC BY-SA 4.0; /dictionary/NOTICE.md; /dictionary/reliable-zh-v0353.json";
}

// Only source-verified inflections may suggest a stored lemma. A direct lexical
// noun/adjective can coexist with a verb form; do not silently rewrite it.
export function suggestedLemma(model:ReturnType<typeof buildWordPresentation>){
 if(model.repeatedQuery)return undefined;
 const references=[...new Set(model.groups.map(g=>g.mappedFrom).filter((root):root is string=>!!root))];
 if(!model.inflections.length&&model.groups.length&&model.groups.every(g=>g.mappedFrom)&&references.length===1)return references[0];
 const forms=model.inflections.filter(f=>!model.candidatePos||f.pos===model.candidatePos);
 if(!model.candidatePos&&model.groups.some(g=>!g.mappedFrom&&!forms.some(f=>f.pos===g.pos)))return undefined;
 const roots=[...new Set(forms.map(f=>f.root))];return roots.length===1?roots[0]:undefined;
}
