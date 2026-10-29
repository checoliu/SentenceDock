// Dictionary-source copies only. Never run on user notes/documents or guess lost bytes.
import type{DictionarySense}from'./dictionary';
export function inspectDictionaryText(text:string):string[]{
 const flags:string[]=[];
 if(text.includes('\ufffd'))flags.push('unicode-replacement');
 if(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(text))flags.push('control-character');
 if(/Ã.|Â.|â[€™œž]|锟斤拷|烫烫烫|屯屯屯/.test(text))flags.push('possible-mojibake');
 if(/&(?:[a-zA-Z]+|#\d+|#x[0-9a-fA-F]+);/.test(text))flags.push('html-entity');
 if(/<\/?[a-z][^>]*>/i.test(text))flags.push('html-markup');
 return flags;
}
function sourceText(text:string){
 const entities:Record<string,string>={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' '};
 return text.replace(/&([a-zA-Z]+|#\d+|#x[0-9a-fA-F]+);/g,(all,key:string)=>{
  if(Object.hasOwn(entities,key))return entities[key];
  if(!key.startsWith('#'))return all;
  const n=key.startsWith('#x')?parseInt(key.slice(2),16):Number(key.slice(1));
  return n>=32&&n<=0x10ffff&&!(n>=0xd800&&n<=0xdfff)&&n!==0xfffd?String.fromCodePoint(n):all;
 });
}
export function cleanDictionarySense<T extends DictionarySense>(sense:T):T&{sourceInlineExample?:string;sourceOriginalGloss?:string}{
 const clean=sourceText(sense.gloss),match=/^([^\n]{1,100}?)\s+例句[：:]\s*([\s\S]+)$/.exec(clean);
 const separated=match&&/[\p{Script=Han}]/u.test(match[1])&&!/[a-z]{4}/i.test(match[1]);
 const gloss=separated?match[1].trim():clean;
 return gloss!==sense.gloss?{...sense,gloss,sourceOriginalGloss:sense.sourceOriginalGloss??sense.gloss,sourceReviewNote:'Source markup decoded once; explicitly labelled example separated without semantic rewriting.',...(separated?{sourceInlineExample:match[2].replace(/<\/?(?:u|b|i|em|strong|span|sup|sub)>/gi,'').replace(/<br\s*\/?>/gi,'\n')}:{})}:{...sense};
}
