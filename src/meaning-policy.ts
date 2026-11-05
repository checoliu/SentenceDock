import reviews from './meaning-reviews.json';
import type{DictionarySense}from'./dictionary';
import type{LearningMeaningGroup,LearningSense}from'./word-presentation';
import{semanticSenseGroups}from'./semantic-groups';
export type MeaningTier='core'|'common'|'special'|'review';
const grammar:Record<string,string>={'in-plural':'通常用复数',plural:'复数形式','usually-plural':'通常用复数',singular:'单数形式',countable:'可数',uncountable:'不可数',transitive:'及物',intransitive:'不及物',attributive:'作定语',predicative:'作表语','usually-attributive':'通常作定语'};
const style:Record<string,string>={figurative:'比喻',figuratively:'比喻',archaic:'古语',obsolete:'废用',rare:'罕用',uncommon:'不常见',dated:'旧用',historical:'历史用法',slang:'俚语',informal:'口语',formal:'正式',literary:'文学用语',poetic:'诗歌用语',offensive:'冒犯用语',vulgar:'粗俗用语',derogatory:'贬义',nonstandard:'非标准用法',humorous:'诙谐用法',technical:'专业用语','現棄用':'废用','棄用僅用於短語':'废用，仅见于短语','現在為古':'古语',literally:'字面义'};
const regions:Record<string,string>={regional:'地区用法',dialectal:'方言',US:'美式用法',UK:'英式用法',British:'英式用法',American:'美式用法',Australia:'澳洲用法',Canada:'加拿大用法',Hokkien:'闽南语表达',Cantonese:'粤语表达','Min-Nan':'闽南语表达',Hakka:'客家语表达',Wu:'吴语表达'};
const domains:Record<string,string>={Amish:'阿米什社群用语',computing:'计算机',computer:'计算机',programming:'编程',chemistry:'化学',physics:'物理',biology:'生物',mathematics:'数学',medicine:'医学',medical:'医学',printing:'印刷',billiards:'台球',bowling:'保龄球',finance:'金融',business:'商业',law:'法律',legal:'法律',music:'音乐',linguistics:'语言学',grammar:'语法',sports:'体育',sport:'体育',military:'军事',religion:'宗教',Christianity:'基督教',geography:'地理',nautical:'航海',aviation:'航空',engineering:'工程',architecture:'建筑',agriculture:'农业',astronomy:'天文学',botany:'植物学',zoology:'动物学',anatomy:'解剖学',geology:'地质学',economics:'经济学',statistics:'统计学',gaming:'游戏',chess:'国际象棋',baseball:'棒球',cricket:'板球',tennis:'网球'};
const pos=new Set(['noun','verb','adj','adv','pron','prep','det','conj','name','article','particle','intj','num']);
const sourceTags=new Set(['Wiktionary','WordNet','CC-BY-SA-4.0','CC-BY-4.0']);
export function tagMetadata(sense:{tags:string[];topics:string[]}){
 const out={pos:[]as string[],grammar:[]as string[],style:[]as string[],regions:[]as string[],domains:[]as string[],sources:[]as string[],unknown:[]as string[]};
 for(const t of new Set([...sense.tags,...sense.topics])){
  if(/^[;,:&\s]+$|^(?:or|and)$/.test(t))continue;
  if(pos.has(t))out.pos.push(t);else if(Object.hasOwn(grammar,t))out.grammar.push(grammar[t]);else if(Object.hasOwn(style,t))out.style.push(style[t]);else if(Object.hasOwn(regions,t))out.regions.push(regions[t]);else if(Object.hasOwn(domains,t))out.domains.push(domains[t]);else if(sourceTags.has(t))out.sources.push(t);else out.unknown.push(t);
 }
 return out;
}
export function learnerQualifiers(sense:DictionarySense){
 const m=tagMetadata(sense);return [...new Set([...m.grammar.filter(t=>t==='通常用复数'),...m.style,...m.regions,...m.domains])].join(' · ');
}
export interface DisplayConcept{associationStatus?:'confirmed'|'unresolved'|'mixed';id:string;text:string;label:string;definition?:string;senses:LearningSense[];tier:MeaningTier;reason:string;order:number}
export interface DisplayGroup{pos:string;label:string;word:string;concepts:DisplayConcept[];senses:LearningSense[]}
export interface MeaningPrecision{core:DisplayGroup[];common:DisplayGroup[];special:DisplayGroup[];review:DisplayConcept[]}
const reviewedWords=new Set(reviews.exhaustivelyReviewedWords);
const reviewed=new Map<string,typeof reviews.rows>();
for(const row of reviews.rows){const key=[row.word,row.sourcePOS,row.sourceId,row.gloss].join('|');reviewed.set(key,[...(reviewed.get(key)??[]),row]);}
const coreEvidence=new Set(reviews.coreConceptEvidence.map(r=>r.word+'|'+(r.concept.includes(':')?r.concept:'pwn3:'+r.concept)));
function consistentReview(row:typeof reviews.rows[number],sense:LearningSense){
 const sameList=(a:string[],b:string[])=>a.length===b.length&&[...a].sort().join('\0')===[...b].sort().join('\0');
 if(!sameList(row.sourceTags,sense.tags)||!sameList(row.sourceTopics,sense.topics))return false;
 const evidence=row.evidence as {sourceSense?:string;sourceRecord?:string;sourceSynset?:string}[];
 const matches=(actual:string|undefined,expected:string|null|undefined,field:'sourceSense'|'sourceRecord'|'sourceSynset')=>expected&&!actual?false:!actual||actual===expected||evidence.some(p=>p[field]===actual);
 return matches(sense.sourceSense,row.expectedSense,'sourceSense')&&matches(sense.sourceRecord,row.expectedRecord,'sourceRecord')&&matches(sense.sourceSynset,row.expectedSynset,'sourceSynset');
}
const historical=new Set(['archaic','obsolete','rare','dated','historical','nonstandard','dialectal','slang','vulgar','offensive','derogatory','poetic','literary','technical','現棄用','棄用僅用於短語','現在為古']);
function classify(word:string,group:LearningMeaningGroup,sense:LearningSense){
 if(sense.caseVariant)return{tier:'special' as MeaningTier,text:sense.gloss,id:undefined,pos:group.pos,label:'大写词条用法',reason:'独立大写来源与小写代词共存；不以句首大写判定专名，原记录保留',order:10};
 if(sense.usageDescription)return{tier:'review' as MeaningTier,text:sense.gloss,id:undefined,pos:group.pos,label:'语法用法',reason:'Reviewed source describes grammatical relationship, retained separately from translations',order:10};
 if(sense.historicalSource)return{tier:'special' as MeaningTier,text:sense.gloss,id:undefined,pos:group.pos,label:'旧用',reason:'Explicit original obsolete qualifier recovered for reviewed legacy record',order:10};
 if(sense.categoryHeading)return{tier:'review' as MeaningTier,text:sense.gloss,id:undefined,pos:group.pos,label:'语法分类',reason:'Reviewed source hierarchy category, retained as usage information',order:10};
 if(sense.sourceCorrection){const c=sense.sourceCorrection;return{tier:c.displayTier as MeaningTier,text:c.correctedMeaning,id:c.displayConcept,pos:group.pos,label:c.displayLabel,reason:c.correctionReason,order:10};}
 const key=word.toLowerCase(),r=reviewed.get([key,sense.sourcePos??group.pos,sense.sourceId,sense.gloss].join('|'))?.find(r=>consistentReview(r,sense));
 if(r&&sense.gloss.includes(r.display))return{tier:r.tier as MeaningTier,text:r.display,id:r.concept,pos:r.pos,label:r.label,reason:r.reason,order:r.order};
 const meta=tagMetadata(sense),g=sense.gloss;let tier:MeaningTier='core',reason='常规来源义，无专门范围限定';
 if(reviewedWords.has(key)){tier='review';reason='已审词出现来源或文本变化，需重新核对';}
 else if(/[\ufffd\u0000-\u0008]|Template:|\{\{|(?:place|person|thing)[12]\b/.test(g)){tier='review';reason='编码、模板或未展开占位疑点';}
 else if(group.pos==='unknown'){tier='common';reason='来源词性未确定，不强行推断';}
 else if(group.pos==='name'||sense.tags.some(t=>historical.has(t))||meta.domains.length||sense.topics.length){tier='special';reason='来源明确历史、专名或领域限定';}
 else if(sense.sourceChineseVariant==='zh-Hans'&&!sense.sourceSynset&&!sense.semanticGroup){tier='common';reason='双语反向对应候选，缺独立概念核实，保留而不挤占核心';}
 else if(sense.tags.includes('alt-of')||sense.tags.includes('form-of')||/^(?:[a-z][a-z’' -]*)(?:的|之)(?:另一种写法|过去|复数)/i.test(g)){tier='common';reason='词形或拼写参见，与独立词义分开';}
 // A qualified modern sense may be relevant with literal argument evidence;
 // this is a candidate, not a unique contextual conclusion or a history rewrite.
 if(tier==='special'&&sense.contextPreferred&&sense.sourceSynset&&!sense.tags.some(t=>historical.has(t))&&group.pos!=='name'){tier='core';reason='来源概念及原句参数支持的领域候选';}
 return{tier,text:g,id:undefined,pos:group.pos,label:learnerQualifiers(sense)||(group.pos==='name'?'专名':sense.topics.length?'特定领域（标签待核对）':''),reason,order:10};
}
export function precisionMeanings(query:string,groups:LearningMeaningGroup[]):MeaningPrecision{
 const output:MeaningPrecision={core:[],common:[],special:[],review:[]};
 const definitionKey=(pos:string,text:string)=>pos+'|'+text.trim().replace(/[.;]+$/,'').toLowerCase();
 const anchors=new Map<string,Set<string>>(),counts=new Map<string,number>(),measuredPOS=new Set<string>();
 for(const g of groups)for(const s of g.senses){
  const id=s.sourceSynset?'pwn3:'+s.sourceSynset:s.semanticGroup?.startsWith('pwn3:')?s.semanticGroup:undefined;
  if(id&&typeof s.taggedCount==='number'){counts.set(g.pos+'|'+id,Math.max(counts.get(g.pos+'|'+id)??0,s.taggedCount));measuredPOS.add(g.pos);}
  if(id&&s.sourceSense){const key=definitionKey(g.pos,s.sourceSense),ids=anchors.get(key)??new Set<string>();ids.add(g.pos+'|'+id);anchors.set(key,ids);}
 }
 const collected=new Map<string,{pos:string;label:string;word:string;concept:DisplayConcept}>();
 for(const group of groups)for(const concept of semanticSenseGroups([group]))for(const sense of concept.senses){
  const rule=classify(query,group,sense),ids=sense.sourceSense?anchors.get(definitionKey(group.pos,sense.sourceSense)):undefined,anchor=ids?.size===1?[...ids][0]:undefined;
  const id=rule.id??anchor??concept.id,count=counts.get(id),supported=coreEvidence.has(query.toLowerCase()+'|'+id.slice(id.indexOf('|')+1));
  const primary=sense.sourceId.startsWith('https://zh.wiktionary.org/ (')||sense.sourceOrder===0||sense.sourceOrder===1;
  if(!rule.id&&rule.tier==='core'&&!sense.basicLanguage&&!sense.contextPreferred&&!supported&&((count!==undefined&&count<2)||count===undefined&&measuredPOS.has(group.pos)&&!primary)){
   rule.tier='common';rule.reason='常用程度证据不足的其他来源义；不是罕用判定，完整保留';
  }
  const key=JSON.stringify([rule.tier,rule.pos,id,rule.label]);let item=collected.get(key);
  if(!item){item={pos:rule.pos,label:rule.pos===group.pos?group.label:({noun:'n.',verb:'v.',adj:'adj.',adv:'adv.',prep:'prep.',pron:'pron.',det:'det.',conj:'conj.'} as Record<string,string>)[rule.pos]??group.label,word:group.word,concept:{id,text:rule.text,label:rule.label,definition:concept.definition,senses:[],tier:rule.tier,reason:rule.reason,order:rule.order}};collected.set(key,item);}
  if(rule.order<item.concept.order){item.concept.text=rule.text;item.concept.label=rule.label;item.concept.order=rule.order;item.concept.reason=rule.reason;}
  item.concept.senses.push(sense);
 }
 for(const item of collected.values()){
  const {concept}=item;
  const identified=concept.senses.filter(s=>!!s.sourceSynset).length;concept.associationStatus=identified===concept.senses.length?'confirmed':identified?'mixed':'unresolved';
  if(!concept.id.startsWith('review:')){
   const precise=concept.senses.filter(s=>s.sourceSynset&&(s.sourceChineseVariant==='zh-Hans'||s.sourceTerms?.length)&&s.gloss.length>1).sort((a,b)=>Number(!!b.sourceTerms?.length)-Number(!!a.sourceTerms?.length)||Number(b.sourceChineseVariant==='zh-Hans')-Number(a.sourceChineseVariant==='zh-Hans')||a.sourceId.localeCompare(b.sourceId)||a.gloss.localeCompare(b.gloss));
   if(precise.length)concept.text=precise[0].gloss;
  }if(concept.tier==='review'){output.review.push(concept);continue;}
  const layer=output[concept.tier];let group=layer.find(g=>g.pos===item.pos&&g.label===item.label);
  if(!group){group={pos:item.pos,label:item.label,word:item.word,concepts:[],senses:[]};layer.push(group);}group.concepts.push(concept);group.senses.push(...concept.senses);
 }
 // Equal Chinese does not prove equal semantics. Avoid printing it twice in
 // core, but retain the second independent concept in the expandable layer.
 const printed=new Set<string>();
 for(const group of output.core){
  group.concepts.sort((a,b)=>Number(b.senses.some(s=>!!s.sourceSynset))-Number(a.senses.some(s=>!!s.sourceSynset)));
  group.concepts=group.concepts.filter(concept=>{
   const key=[group.pos,group.label,concept.label,concept.text.normalize('NFKC').replace(/\s|[。.!！]+$/g,'')].join('|');
   if(!printed.has(key)){printed.add(key);return true;}
   concept.tier='common';concept.reason+='；同译文独立来源义，收纳至展开层，不合并概念';concept.label||='其他来源，语境待核对';
   let more=output.common.find(g=>g.pos===group.pos&&g.label===group.label);
   if(!more){more={pos:group.pos,label:group.label,word:group.word,concepts:[],senses:[]};output.common.push(more);}more.concepts.push(concept);more.senses.push(...concept.senses);return false;
  });group.senses=group.concepts.flatMap(c=>c.senses);
 }
 output.core=output.core.filter(g=>g.concepts.length);
 for(const layer of[output.core,output.common,output.special])for(const group of layer)group.concepts.sort((a,b)=>a.order-b.order);
 return output;
}
