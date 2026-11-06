import ipaReviews from './ipa-reviews.json';
import {normalizeWord} from './domain';
// Dictionary transcription only; never used to steer or replace the audio engine.
export interface RegionalPronunciation {
 word:string;pos:string;ipa:string;accent:'us'|'gb'|'unknown';source:string;tags:string[];
 sourceNote?:string;originalTags?:string[];sourceUrl?:string;license?:string;sourceRecord?:string;raw?:string;conversion?:string;reading?:string;originalIPA?:string;sourcePosOriginal?:string;
}
export function normalizeIPA(value:string):string|null{
 const text=value.normalize('NFC').trim();
 // Reject ARPAbet, URLs, labels, markup and empty/slash-only strings. Broad IPA
 // may use ordinary Latin letters; do not demand a non-ASCII symbol.
 if(!text||text.length>180||/[0-9<>:{}]|https?:|\b[A-Z]{2,}\b/.test(text.normalize('NFD')))return null;
 const bare=text.replace(/^[/\[]|[/\]]$/g,'').trim();
 if(!bare||/^[-–—]|[-–—]$/.test(bare)||!/[\p{Ll}ʔǀǁǂǃ]/u.test(bare)||!/^[/\[\]a-zθχβǀǁǂǃ\u00e6\u00f0\u00f8\u00fe\u014b\u0153\u0250-\u02ff\u0300-\u036f\u1d00-\u1dbf\s.()\-‿ⁿˡ]+$/u.test(text.normalize('NFD')))return null;
 return text.startsWith('/')&&text.endsWith('/')||text.startsWith('[')&&text.endsWith(']')?text:'/'+text+'/';
}
export function validateRegionalPronunciations(value:unknown,word:string):RegionalPronunciation[]{
 if(!Array.isArray(value))throw Error('地区音标记录格式错误');
 return value.flatMap(raw=>{
  const p=raw as RegionalPronunciation,ipas=typeof p?.ipa==='string'?sourceIPAVariants(p.ipa):[];
  if(!p||typeof p.word!=='string'||normalizeWord(p.word)!==normalizeWord(word)||typeof p.pos!=='string'||!['us','gb','unknown'].includes(p.accent)||!ipas.length||typeof p.source!=='string'||!Array.isArray(p.tags)||!p.tags.every(t=>typeof t==='string')||typeof p.sourceUrl!=='string'||!p.sourceUrl.startsWith('https://')||typeof p.license!=='string'||!p.license.trim())throw Error('地区音标缺少有效转写或来源');
  const sourceTags=new Set(p.tags);
  const us=US_TAGS.some(t=>sourceTags.has(t)),gb=GB_TAGS.some(t=>sourceTags.has(t));
  if(p.source==='cmudict'&&p.accent!=='us'||['en-wikt','zh-wikt'].includes(p.source)&&(p.accent==='us'&&!us||p.accent==='gb'&&!gb))throw Error('音标地区与原始证据不符');
  return ipas.map(ipa=>({...p,ipa,...(ipa!==p.ipa?{originalIPA:p.originalIPA??p.ipa}:{})}));
 });
}

// Split only explicitly delimited complete source alternatives. Never expand a
// missing prefix/suffix or invent unstated phonemes from a tilde inside a form.
export function sourceIPAVariants(value:string):string[]{
 const text=value.trim(),inside=text.slice(1,-1);
 // Source/build formatting can leave one unmatched slash or duplicate the
 // delimiter. Repair only that wrapper around a single validated transcription;
 // phonemes, region, optional IPA segments and original source stay unchanged.
 if((text.startsWith('/')||text.endsWith('/'))&&/^\/{0,2}[^/\[\]]+\/{0,2}$/.test(text)){
  const bare=text.replace(/^\/+|\/+$/g,'');const single=normalizeIPA('/'+bare+'/');
  if(single)return[single];
 }

 if((text.startsWith('/')&&text.endsWith('/')||text.startsWith('[')&&text.endsWith(']'))&&/[~⁓]/.test(inside)&&!/[\[\]/]/.test(inside))return inside.split(/\s*[~⁓]\s*/).flatMap(part=>{const n=normalizeIPA(text[0]+part+text.at(-1));return n?[n]:[];});
 // Tokenize complete transcriptions before interpreting external qualifiers.
 // A slash inside "(/æ/ raising)" describes a sound; it is not a word reading.
 const parts:string[]=[];let rest='';let i=0;
 while(i<text.length){const c=text[i];if(c==='/'||c==='['){const close=text.indexOf(c==='/'?'/':']',i+1);if(close<0){rest+='invalid';break;}parts.push(text.slice(i,close+1));i=close+1;}
  else if(c==='('&&parts.length){let depth=1,j=i+1;for(;j<text.length&&depth;j++){if(text[j]==='(')depth++;if(text[j]===')')depth--;}if(depth||j-i>100){rest+='invalid';break;}i=j;}
  else{rest+=c;i++;}}
 if(parts.length)return /^(?:\s|[,;~⁓]|or)*$/.test(rest)?parts.flatMap(p=>{const n=normalizeIPA(p);return n?[n]:[];}):[];
 const single=normalizeIPA(value);return single?[single]:[];
}

// Parse only complete, literal source notes. No substring region guessing.
export function sourceNoteTags(note:string|undefined):string[]{
 if(!note||!/^(?:strong form|weak form), (?:UK|US)(?:, (?:UK|US))*$/.test(note))return [];
 const [form,...regions]=note.split(', ');return [form==='strong form'?'strong-form':'weak-form',...regions];
}
export function pronunciationFormLabel(p:Pick<RegionalPronunciation,'tags'|'sourceNote'>&{pos?:string}){
 const noteTags=sourceNoteTags(p.sourceNote);
 // Longer source notes may describe a form without establishing any region.
 const clauses=p.sourceNote?.split(/[,;]\s*/)??[];
 const weak=clauses.find(note=>/^(?:weak form(?: before (?:consonants|vowels))?|unstressed)$/.test(note));
 const formPOS=['pron','det','prep','conj','article','particle','verb','adv'];
 if(p.pos&&!formPOS.includes(p.pos)&&(weak||noteTags.includes('weak-form')))return '弱读词性关联待核对';
 const tags=[...(p.tags??[]),...noteTags];
 if(tags.includes('strong-form')||clauses.includes('strong form'))return '强读';
 if(weak==='weak form before consonants')return '弱读（辅音前）';
 if(weak==='weak form before vowels')return '弱读（元音前）';
 if(tags.includes('weak-form')||weak==='weak form')return '弱读';
 if(tags.includes('stressed')||clauses.includes('stressed form'))return '重读';
 return tags.includes('unstressed')||weak==='unstressed'?'非重读':'';
}
export const US_TAGS=['US','General-American','General American','GA','Southern-US'];
export const GB_TAGS=['UK','GB','British','Received-Pronunciation','Received Pronunciation','RP','England','Scotland','Wales','Northern-England','Northern-Ireland','Northumbria','Midlands','Southern-England'];
const REGION_NAMES:Record<string,string>={'Southern-US':'美国南部',England:'英格兰',Scotland:'苏格兰',Wales:'威尔士','Northern-England':'北英格兰','Northern-Ireland':'北爱尔兰',Northumbria:'诺森布里亚',Midlands:'英格兰中部','Southern-England':'英格兰南部'};
const regionTokens:Record<string,string[]>={en:[],'標準英音':['Received-Pronunciation'],'通用美式':['General-American'],'標準南英音':['British'],'英音':['UK'],'英式':['UK'],'正統英式':['Received-Pronunciation'],'英國':['UK'],'美國':['US'],'美式':['US'],'美式發音':['US'],'加拿大':['Canada'],'澳大利亞':['Australia'],'新西蘭':['New-Zealand'],'通用澳式':['Australia'],'通用南非':['South-Africa'],'愛爾蘭':['Ireland'],'新英格蘭':['New-England'],'蘇格蘭':['Scotland'],'北英格蘭':['Northern-England']};
function expandedRegionTags(tags:string[]):string[]{
 return tags.flatMap(tag=>{const parts=tag.split(/[，,]/).map(t=>t.trim());return parts.every(t=>Object.hasOwn(regionTokens,t))?parts.flatMap(t=>regionTokens[t]):[tag];});
}
export function declaredAccents(tags:string[]):('us'|'gb')[]{const expanded=expandedRegionTags(tags);return [...(US_TAGS.some(t=>expanded.includes(t))?['us' as const]:[]),...(GB_TAGS.some(t=>expanded.includes(t))?['gb' as const]:[])];}
const pronunciationKey=(p:Pick<RegionalPronunciation,'word'|'pos'|'source'|'accent'|'ipa'|'tags'|'sourceRecord'>&{originalTags?:string[]})=>JSON.stringify([normalizeWord(p.word),p.pos,p.source,p.accent,p.ipa,[...(p.originalTags??p.tags??[])].sort(),p.sourceRecord??null]);
const reviewedIPA=new Map(ipaReviews.rows.map(r=>[pronunciationKey({...r,accent:r.accent as RegionalPronunciation['accent'],sourceRecord:r.sourceRecord??undefined}),r]));
export function regionalAccentLabel(p:Pick<RegionalPronunciation,'accent'|'tags'>):string{
 const tags=expandedRegionTags(p.tags??[]);if(p.accent==='us'&&tags.includes('Northwestern'))return '美国西北部';const general=p.accent==='us'?US_TAGS.slice(0,4):GB_TAGS.slice(0,6);
 if(general.some(t=>tags.includes(t)))return '';
 return tags.filter(t=>p.accent==='us'?t==='Southern-US':GB_TAGS.slice(6).includes(t)).map(t=>REGION_NAMES[t]).filter(Boolean).join(' / ');
}

// A display assessment, never an edit to the licensed source or the TTS input.
export function pronunciationEvidence(p:RegionalPronunciation|null){
 if(!p||!normalizeIPA(p.ipa))return{status:'D' as const,reason:'缺少有效词典音标'};
 const reviewed=reviewedIPA.get(pronunciationKey(p));
 if(reviewed)return{status:'C' as const,reason:reviewed.reason};
 if((p.tags??[]).includes('POS-uncertain'))return{status:'C' as const,reason:'来源词性关联冲突，保留原记录待核对'};
 const regions=declaredAccents(p.tags??[]);
 if(p.source==='cmudict'&&p.accent!=='us')return{status:'C' as const,reason:'CMU来源不支持此地区'};
 if(p.accent!=='unknown'&&regions.length>0&&!regions.includes(p.accent)&&p.source!=='cmudict')return{status:'C' as const,reason:'地区标签缺少原始证据'};
 return p.accent!=='unknown'&&p.pos!=='unknown'&&regions.includes(p.accent)?{status:'A' as const,reason:'明确地区与词性来源（不等于专家认证）'}:{status:'B' as const,reason:p.accent==='unknown'?'来源未明确地区':p.pos==='unknown'?'来源未明确词性':'地区标记缺少可核对标签'};
}

// Only incompatible *lexically conditioned* source readings require a context
// warning. Different dialects, weak forms or transcription systems are not by
// themselves evidence of homography; all alternatives remain available.
export function hasContextualReadings(rows:RegionalPronunciation[],preferredPOS?:string){
 const groups=new Map<string,Set<string>>();
 for(const p of rows){
  const grammar=(p.tags??[]).filter(t=>['past','present','participle','infinitive','plural','singular'].includes(t)).sort().join(',');
  if(p.source!=='en-wikt'||!p.reading&&!grammar||p.pos==='unknown'||preferredPOS&&p.pos!==preferredPOS||!p.ipa.startsWith('/')||pronunciationEvidence(p).status==='C')continue;
  if((p.tags??[]).some(t=>['unstressed','weak','weak-form','Early','Modern'].includes(t)))continue;
  const key=p.pos+'|'+(p.reading??grammar),forms=groups.get(key)??new Set<string>();
  forms.add(p.ipa.replace(/[\/\s.]/g,''));groups.set(key,forms);
 }
 const variants=[...groups.values()];return variants.some((a,i)=>variants.slice(i+1).some(b=>![...a].some(ipa=>b.has(ipa))));
}
