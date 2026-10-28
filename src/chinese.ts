import { Converter } from "opencc-js/t2cn";

// Phrase conversion uses OpenCC's Mainland vocabulary, never a character replacement table.
const mainland = Converter({ from: "twp", to: "cn" });
export function dictionaryChinese(text: string): string {
  if (!/\p{Script=Han}/u.test(text)) return text;
  // Preserve quoted code verbatim. English, IPA, headwords, source identifiers and user notes are not conversion targets.
  const converted = text
    .split(/(`{1,3}[\s\S]*?`{1,3})/g)
    .map((part) => (part.startsWith("`") ? part : mainland(part).replace(/([\p{Script=Han}]+)\s*\/\s*\1(?=[，,;；、\s]|$)/gu,"$1")))
    .join("");
  const variants = converted.split(/\s*\/\s*/);
  return variants.length === 2 && variants[0] === variants[1] ? variants[0] : converted;
}
// Normalize only known translation/gloss fields on copies at the dictionary boundary.
// Do not run this on persisted WordCard/Document objects or on the document DOM.
export function normalizeDictionaryContent<T>(value: T): T {
  if (Array.isArray(value)) return value.map(normalizeDictionaryContent) as T;
  if (value && typeof value === "object")
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [
        key,
        (key === "gloss" || key === "translation") && typeof item === "string"
          ? dictionaryChinese(item)
          : normalizeDictionaryContent(item),
      ]),
    ) as T;
  return value;
}
