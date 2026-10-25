import type {WordInput,WordSuggestion} from './protocol.ts';
type Form=WordSuggestion['form'];
export interface LexicalFacts {entries:{word:string;pos:string;canonical?:boolean;forms:{word:string;tags:string[]}[]}[];meanings:{pos:string;gloss:string}[];sources:string[];expansions?:string[]}
export interface UsageMeta {state:'verified'|'uncertain'|'rejected';lexicalLemma:string;derivationalBase?:string;surfaceForms:Form[];posCandidates:string[];role:string;evidence:string[];corrections:string[]}
const norm=(s:string)=>s.toLowerCase().replace(/’/g,"'");
const modals=new Set('can could may might must shall should will would ought'.split(' '));
// Grammatical paradigms, not sentence/benchmark answers. Other irregulars come from the shipped lexical forms.
const auxiliaryForms:Record<string,{lemma:string;form:Form}>={am:{lemma:'be',form:'base'},is:{lemma:'be',form:'third_person'},are:{lemma:'be',form:'base'},was:{lemma:'be',form:'past'},were:{lemma:'be',form:'past'},been:{lemma:'be',form:'past_participle'},being:{lemma:'be',form:'present_participle'},has:{lemma:'have',form:'third_person'},does:{lemma:'do',form:'third_person'},did:{lemma:'do',form:'past'},done:{lemma:'do',form:'past_participle'}};
function posName(s:string){return ({name:'noun',proper_noun:'noun',article:'det',determiner:'det',adjective:'adj',adverb:'adv',preposition:'prep',pronoun:'pron',conjunction:'conj',interjection:'interj'} as Record<string,string>)[s]??s;}
function tagForm(tags:string[]):Form|undefined {const t=tags.map(norm);if(t.includes('comparative'))return'comparative';if(t.includes('superlative'))return'superlative';if(t.includes('plural'))return'plural';if(t.includes('participle'))return t.includes('past')?'past_participle':t.includes('present')?'present_participle':undefined;if(t.includes('past'))return'past';if(t.includes('third-person')||t.includes('third_person'))return'third_person';if(t.some(x=>['canonical','positive','singular','present'].includes(x)))return'base';}
function regularForms(word:string,lemma:string,pos:string):Form[]{
 if(word===lemma)return['base'];
 const consonantY=/[^aeiou]y$/.test(lemma),s=consonantY?lemma.slice(0,-1)+'ies':/(s|x|z|ch|sh)$/.test(lemma)?lemma+'es':lemma+'s';
 if(word===s&&(pos==='noun'||pos==='verb'))return[pos==='noun'?'plural':'third_person'];
 if(pos==='verb'){
  const past=consonantY?lemma.slice(0,-1)+'ied':lemma+(lemma.endsWith('e')?'d':'ed');
  if(word===past)return['past','past_participle'];
  const ing=lemma.endsWith('ie')?lemma.slice(0,-2)+'ying':/[^e]e$/.test(lemma)?lemma.slice(0,-1)+'ing':lemma+'ing';
  if(word===ing)return['present_participle'];
 }
 return[]; // Doubling/irregular/comparative exceptions require explicit lexical evidence.
}
export function dedupeChinese(value:string){return [...new Set(value.split(/[；;]/).map(x=>x.trim()).filter(Boolean))].join('；');}
export function checkUsage(input:WordInput,raw:WordSuggestion,facts:LexicalFacts):{value:WordSuggestion;meta:UsageMeta}{
 const word=norm(input.word),tokens=input.sentence.match(/[a-z]+(?:['’][a-z]+)*/gi)?.map(norm)??[],indices=tokens.flatMap((t,i)=>t===word?[i]:[]),i=indices[0]??-1;
 const left=i<0?'':tokens.slice(Math.max(0,i-5),i).join(' ').replace(/\b(?:can't|cannot)\b/g,'can not').replace(/\bwon't\b/g,'will not').replace(/\bshan't\b/g,'shall not').replace(/\b(has|have|had|is|are|was|were|do|does|did|can|could|will|would|should|must)n't\b/g,'$1 not'),right=i<0?'':tokens.slice(i+1).join(' '),before=tokens[i-1]??'';
 const all=facts.entries,matching=all.filter(e=>norm(e.word)===word||e.forms.some(f=>norm(f.word)===word));
 const possible=[...new Set(matching.map(e=>posName(e.pos)))];
 const value={...raw,meaning_zh:dedupeChinese(raw.meaning_zh)};
 const meta:UsageMeta={state:'verified',lexicalLemma:raw.lemma,surfaceForms:[],posCandidates:possible,role:'unknown',evidence:[],corrections:[]};
 const change=(key:'form'|'pos'|'lemma',next:string,why:string)=>{if(String(value[key])!==next){meta.corrections.push(`${key}: ${value[key]} → ${next} (${why})`);Object.assign(value,{[key]:next});}meta.evidence.push(why);};
 const unsure=(why:string)=>{value.uncertain=true;meta.state='uncertain';meta.evidence.push(why);};
 if(tokens.length===1&&possible.length>1){change('pos','unknown','裸词有多个词性，缺少句法依据');change('form','unknown','缺少上下文，不认证词形');unsure('请补充原始句子');value.meaning_zh='';value.explanation_zh='';return{value,meta};}
 if(indices.length>1&&['det','prep','conj','interj'].includes(value.pos)&&possible.length===1&&possible[0]===value.pos){change('form','base','重复的不屈折功能词，各词位词形一致');meta.role='function';change('lemma',word,'不屈折功能词词头');return{value,meta};}
 if(indices.length!==1){change('form','unknown','原句中未唯一定位所选词；不猜测重复出现的词位');unsure('请提供单一词位或缩短原句');return{value,meta};}
 const modal=modals.has(word),aux=auxiliaryForms[word],letExpansion=facts.expansions?.some(x=>/^let\s+us$/i.test(x));
 if(value.pos==='verb'&&(possible.includes('verb')||letExpansion)&&(modal||aux||letExpansion)){change('pos','verb','本地助动词/明确缩写语法表');if(aux){change('lemma',aux.lemma,'助动词范式');change('form',aux.form,'助动词范式');}else{change('lemma',letExpansion?'let':word,'情态词/明确缩写的当前词头，不保留无关联原形');change('form','base','情态词/祈使缩写的当前词形；不以构词历史代替当前语法');}meta.lexicalLemma=value.lemma;meta.role=modal?'modal':'auxiliary';meta.surfaceForms=[value.form];return{value,meta};}
 if(!possible.includes(value.pos)){change('pos','unknown','模型词性没有当前离线词条支持');change('form','unknown','词性未证实，不采纳词形推测');meta.state='rejected';value.uncertain=true;value.meaning_zh='';value.explanation_zh='';value.lemma=input.word;meta.lexicalLemma=input.word;return{value,meta};}
 const rows=matching.filter(e=>posName(e.pos)===value.pos),explicit=rows.flatMap(e=>e.forms.filter(f=>norm(f.word)===word).map(f=>({lemma:norm(e.word),form:tagForm(f.tags)}))).filter(x=>x.form) as {lemma:string;form:Form}[];
 const direct=rows.filter(e=>norm(e.word)===word),derived=rows.filter(e=>norm(e.word)!==word);
 let forms=[...new Set(explicit.map(x=>x.form))];if(value.pos==='verb'&&direct.some(e=>e.canonical)&&!forms.includes('base'))forms.push('base');
 // Lexical adjectives/nouns are base forms in that category; derivation is recorded separately.
 if((value.pos==='adj'||value.pos==='noun')&&direct.length&&!forms.some(f=>['comparative','superlative','plural'].includes(f)))forms=['base'];
 if(!forms.length&&direct.length)forms=['base'];
 if(!forms.length&&derived.length)forms=[...new Set(derived.flatMap(e=>regularForms(word,norm(e.word),value.pos)))];
 meta.surfaceForms=forms;meta.evidence.push('词性与词形候选来自既有离线词库；不是模型自证');
 const lexical=direct.length&&forms.includes('base')?word:(derived.find(e=>norm(e.word)===norm(raw.lemma))??derived[0])?.word??raw.lemma;
 meta.lexicalLemma=lexical;if(value.pos!=='verb'&&forms.includes('base')&&norm(raw.lemma)!==word&&all.some(e=>norm(e.word)===norm(raw.lemma)&&e.forms.some(f=>norm(f.word)===word)))meta.derivationalBase=raw.lemma;
 // Retain a valid derivational link in metadata, but expose the lexical category's headword as lemma.
 if(value.pos!=='verb'&&forms.includes('base'))change('lemma',lexical,'当前词性词头与派生来源分离');
 else if(!rows.some(e=>norm(e.word)===norm(value.lemma)))change('lemma',lexical,'模型原形须有离线关联支持');
 if(value.pos==='verb'){
  const contractedS=/\b[a-z]+'s$/.test(left),contractedD=/\b[a-z]+'d$/.test(left);
  const perfect=/\b(have|has|had)(?:\s+(?:not|never|already|just|ever|also|\w+ly))*$/.test(left);
  const be=/\b(am|is|are|was|were|be|been|being)(?:\s+(?:not|never|already|also|\w+ly))*$/.test(left);
  const baseCue=modals.has(before)||['to','do','does','did'].includes(before)||/\b(?:can|could|may|might|must|shall|should|will|would|do|does|did)(?:\s+not)?$/.test(left);
  let chosen:Form|undefined;
  if(contractedD){chosen='unknown';unsure('缩写可为had/would，不能猜测其展开');}
  else if(contractedS&&forms.includes('past_participle')){chosen='past_participle';meta.role='contracted-auxiliary';meta.evidence.push("'s 展开为is/has均仅支持该动词的分词候选");}
  else if(perfect&&forms.includes('past_participle')){chosen='past_participle';meta.role='perfect';meta.evidence.push('紧邻完成助动词');}
  else if(be&&forms.includes('present_participle')){chosen='present_participle';meta.role='progressive';meta.evidence.push('be + 现在分词');}
  else if(be&&forms.includes('past_participle')){chosen='past_participle';meta.role='passive';meta.evidence.push('be + 过去分词；不据此猜测读音');}
  else if(baseCue&&forms.includes('base')){chosen='base';meta.role='infinitive/modal';meta.evidence.push('助动词/to 后原形');}
  else if(forms.includes('base')&&forms.includes('past')){
   if(/\b(yesterday|ago)\b|\blast\s+(?:night|week|month|year|time)\b/.test(left+' '+right)){chosen='past';meta.role='finite';meta.evidence.push('明确过去时间线索');}
   else if(/\b(every|usually|often|always)\b/.test(left+' '+right)){chosen='base';meta.role='finite';meta.evidence.push('明确习惯性时间线索');}
   else{chosen='unknown';unsure('原形与过去式同形，缺少可靠时态线索；不推测异读');}
  }else if(forms.includes('past')&&forms.includes('past_participle')){
   if(/^(?:i|you|he|she|it|we|they)$/.test(before)&&!perfect&&!be){chosen='past';meta.role='finite';meta.evidence.push('紧邻人称主语且无分词助动词；不泛化到缩减从句');}
   else{chosen='unknown';unsure('裸露-ed片段不能确定过去式/分词');}
  }else if(forms.length===1)chosen=forms[0];
  else if(forms.includes('base')&&forms.includes('past_participle')&&!forms.includes('past')&&/^(?:i|you|he|she|it|we|they)$/.test(before)){chosen='base';meta.role='finite';}
  if(chosen){change('form',chosen,'独立词形候选与局部句法交叉校验');if(chosen!=='unknown'){const candidates=explicit.filter(x=>x.form===chosen),roots=[...new Set(candidates.map(x=>x.lemma))],preferred=roots.filter(x=>x!==word);const supported=preferred.includes(norm(value.lemma))?norm(value.lemma):preferred.length===1?preferred[0]:roots.length===1?roots[0]:undefined;if(supported){change('lemma',supported,'原形与所选屈折证据联合匹配，禁止跨同形词串用');meta.lexicalLemma=supported;}else if(roots.length>1){unsure('多个原形共同支持该拼写，不指定唯一词头');}}}else{change('form','unknown','词库不能证实屈折关系');unsure('缺少词形证据');}
 }else if(forms.length===1){change('form',forms[0],'当前词性的离线词形证据');meta.role=value.pos==='noun'?'nominal':value.pos==='adj'?'adjectival':'function';}
 else{change('form','unknown','多个词形候选无法排除');unsure('词形歧义保留');}
 if(!['base','unknown'].includes(value.form)){
  const roots=[...new Set(explicit.filter(x=>x.form===value.form).map(x=>x.lemma))];
  const canonical=roots.filter(root=>rows.some(e=>norm(e.word)===root&&e.forms.some(f=>norm(f.word)===root&&tagForm(f.tags)==='base')));
  const candidates=canonical.length?canonical:roots.filter(root=>root!==word);const supported=candidates.includes(norm(value.lemma))?norm(value.lemma):candidates.length===1?candidates[0]:roots.length===1?roots[0]:undefined;
  if(supported){change('lemma',supported,'屈折形式与有规范词头证据的同一词条联合匹配');meta.lexicalLemma=supported;}else if(roots.length>1)unsure('词头关联存在多个候选，不能认证唯一原形');
 }
 if(value.pos==='adj'&&/(ed|en)$/.test(word)&&possible.includes('verb')&&i>0&&!/^(?:a|an|the|this|that|these|those|my|your|his|her|our|their|very|quite|rather|more|most|highly)$/.test(before)&&!/\b(am|is|are|was|were|be|been)$/.test(left)){change('form','unknown','后置-ed形容词与缩减分词从句不能独立排除');unsure('不按模型选定词性猜测缩减从句');}
 if(['adj','verb'].includes(value.pos)&&(/\b(am|is|are|was|were|be|been)$/.test(left)||/\b[a-z]+'s$/.test(left))&&/(ed|en)$/.test(word)&&possible.includes('verb')&&possible.includes('adj')&&!right.startsWith('by ')&&!(/^[a-z]+(?:\s|$)/.test(right)&&! /^(?:in|of|with|to|at|for|about|on)\b/.test(right))){change('form','unknown','无法独立区分系表形容词与被动分词');unsure('两种词性假设都保留歧义，不认证模型选定的分支');}
 if(meta.state!=='verified')value.explanation_zh='';
 const chunks=raw.explanation_zh.split(/[，,；;。]/).map(x=>x.trim()).filter(x=>x.length>=2);if(chunks.some(x=>chunks.filter(y=>y===x).length>=4)){value.explanation_zh='';unsure('中文解释存在大量重复，已隔离，不作为可靠语境分析');}
 return{value,meta};
}
