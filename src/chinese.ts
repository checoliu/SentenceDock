import { Converter } from "opencc-js/t2cn";

// Phrase conversion uses OpenCC's Mainland vocabulary, never a character replacement table.
const mainland = Converter({ from: "twp", to: "cn" });
const conversionCache=new Map<string,{value:string;bytes:number}>();
let conversionBytes=0;
export function dictionaryChinese(text: string): string {
  if (!/\p{Script=Han}/u.test(text)) return text;
  const cached=conversionCache.get(text);if(cached){conversionCache.delete(text);conversionCache.set(text,cached);return cached.value;}
  // Preserve quoted code verbatim. English, IPA, headwords, source identifiers and user notes are not conversion targets.
  const converted = text
    .split(/(`{1,3}[\s\S]*?`{1,3})/g)
    .map((part) => (part.startsWith("`") ? part : mainland(part).replace(/([\p{Script=Han}]+)\s*\/\s*\1(?=[，,;；、\s]|$)/gu,"$1")))
    .join("");
  const variants = converted.split(/\s*\/\s*/);
  const value=variants.length === 2 && variants[0] === variants[1] ? variants[0] : converted;
  const bytes=(text.length+value.length)*2;
  if(bytes<=32768){conversionCache.set(text,{value,bytes});conversionBytes+=bytes;while(conversionCache.size>512||conversionBytes>512*1024){const oldest=conversionCache.keys().next().value!;conversionBytes-=conversionCache.get(oldest)!.bytes;conversionCache.delete(oldest);}}
  return value;
}
// Normalize only known translation/gloss fields on copies at the dictionary boundary.
// Do not run this on persisted WordCard/Document objects or on the document DOM.
export function normalizeDictionaryContent<T>(value: T): T {
  if (Array.isArray(value)) return value.map(normalizeDictionaryContent) as T;
  if (value && typeof value === "object") {
    // An explicitly verified zh-Hans source is already Mainland Chinese. Regional
    // conversion can change real senses (e.g. journey 行程 -> computing 进程).
    const literalSimplified = (value as Record<string, unknown>).sourceChineseVariant === 'zh-Hans';
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [
        key,
        (key === "gloss" || key === "translation" || key === "sourceInlineExample") && typeof item === "string"
          ? literalSimplified && key === 'gloss' ? item : dictionaryChinese(item)
          : normalizeDictionaryContent(item),
      ]),
    ) as T;
  }
  return value;
}
