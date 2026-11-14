// Official index checks are link references, not licenses or definition content.
// Direct commercial entries are used only for these actually checked spellings.
const indexedCambridge:Record<string,string>={flat:'https://dictionary.cambridge.org/dictionary/english/flat',atmosphere:'https://dictionary.cambridge.org/dictionary/english/atmosphere'};
export function dictionaryReferences(word:string){
 const key=word.trim().toLowerCase(),direct=Object.hasOwn(indexedCambridge,key)?indexedCambridge[key]:undefined;
 return{cambridge:{url:direct??'https://dictionary.cambridge.org/zhs/',kind:direct?'official-index-checked-entry':'official-search-home',checkedAt:'2026-11-14'},youdao:{url:'https://dict.youdao.com/index.jsp',kind:'official-search-home',checkedAt:'2026-11-14'}};
}

// Some source identifiers are citations, not navigable URLs. Preserve their
// text instead of turning metadata suffixes into a nonexistent remote path.
export function sourceReferenceURL(reference:string):string|null{
 if(/\s/.test(reference))return null;
 try{const url=new URL(reference);return url.protocol==='https:'?url.href:null;}catch{return null;}
}
