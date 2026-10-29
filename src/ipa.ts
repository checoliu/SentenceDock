import {normalizeWord} from './domain';
// Dictionary transcription only; never used to steer or replace the audio engine.
export interface RegionalPronunciation {
 word:string;pos:string;ipa:string;accent:'us'|'gb'|'unknown';source:string;tags:string[];
 sourceUrl?:string;license?:string;sourceRecord?:string;raw?:string;conversion?:string;reading?:string;originalIPA?:string;sourcePosOriginal?:string;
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
 if((text.startsWith('/')&&text.endsWith('/')||text.startsWith('[')&&text.endsWith(']'))&&/[~⁓]/.test(inside)&&!/[\[\]/]/.test(inside))return inside.split(/\s*[~⁓]\s*/).flatMap(part=>{const n=normalizeIPA(text[0]+part+text.at(-1));return n?[n]:[];});
 // A phoneme mentioned inside an explanatory qualifier is not another word reading.
 if(/\([^)]*[\[\]\/][^)]*\)/.test(value))return [];
 const parts=value.match(/\/[^/]+\/|\[[^\]]+\]/g)??[];
 const rest=value.replace(/\/[^/]+\/|\[[^\]]+\]/g,'').replace(/\([A-Za-z -]+\)/g,'');
 if(parts.length>1&&/^(?:\s|[,;~⁓]|or)*$/.test(rest))return parts.flatMap(p=>{const n=normalizeIPA(p);return n?[n]:[];});
 const single=normalizeIPA(value);return single?[single]:[];
}

export const US_TAGS=['US','General-American','General American','GA','Southern-US'];
export const GB_TAGS=['UK','GB','British','Received-Pronunciation','Received Pronunciation','RP','England','Scotland','Wales','Northern-England','Northern-Ireland','Northumbria','Midlands','Southern-England'];
const REGION_NAMES:Record<string,string>={'Southern-US':'美国南部',England:'英格兰',Scotland:'苏格兰',Wales:'威尔士','Northern-England':'北英格兰','Northern-Ireland':'北爱尔兰',Northumbria:'诺森布里亚',Midlands:'英格兰中部','Southern-England':'英格兰南部'};
export function declaredAccents(tags:string[]):('us'|'gb')[]{return [...(US_TAGS.some(t=>tags.includes(t))?['us' as const]:[]),...(GB_TAGS.some(t=>tags.includes(t))?['gb' as const]:[])];}
export function regionalAccentLabel(p:Pick<RegionalPronunciation,'accent'|'tags'>):string{
 const tags=p.tags??[];const general=p.accent==='us'?US_TAGS.slice(0,4):GB_TAGS.slice(0,6);
 if(general.some(t=>tags.includes(t)))return '';
 return tags.filter(t=>p.accent==='us'?t==='Southern-US':GB_TAGS.slice(6).includes(t)).map(t=>REGION_NAMES[t]).filter(Boolean).join(' / ');
}
