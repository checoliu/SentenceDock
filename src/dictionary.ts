import {allowedGrammarLemma} from './grammar-lemma-links';
import {grammarMeaningEntries} from './grammar-meaning';
import {reviewedChineseEntries} from './chinese-meaning-review';
import highFrequencyChinese from './high-frequency-chinese.json';
import{grammaticalReferenceEntries}from'./function-word-references';
import{indexedAsset}from'./lexicon-assets';
import {cleanDictionarySense} from './dictionary-text';
import {spellingCandidates} from './dictionary-spelling';
import {loadLocalDictionaryAsset} from './dictionary-assets';
import {verifiedChineseEntries} from './reliable-dictionary';
import {buildWordPresentation} from './word-presentation';
import { normalizeDictionaryContent,dictionaryChinese } from "./chinese";
import { normalizeWord, tokenize } from "./domain";
import { lookupWordDetails, lemmaPartsOfSpeech, type WordDetails } from "./word-details";
export interface DictionarySense {
  sourceDerivation?:{kind:string;root:string;references:{url:string;sha256:string;license:string;original:string}[]};
  sourceTerms?:string[];
  gloss: string;
  tags: string[];
  topics: string[];
  contextPreferred?: boolean;
  sourceSense?:string;
  semanticGroup?:string;
  contextCues?:string[];
  sourceBilingualGloss?:string;
  sourceChineseVariant?:'zh-Hans';
  sourceOriginalGloss?:string;
  sourceInlineExample?:string;
  sourceReviewNote?:string;
  sourceSynset?:string;
  sourceRecord?:string;
  sourceOrder?:number;
  taggedCount?:number;
  rankingBasis?:string;
  reviewStatus?:string;
  isPhrase?:boolean;
}
export interface DictionaryEntry {
  source?: string;
  sourceUrl?: string;
  license?: string;
  sourcePosOriginal?:string;
  word: string;
  pos: string;
  phonetics: string[];
  senses: DictionarySense[];
}
export interface DictionaryResult {
  query: string;
  entries: DictionaryEntry[];
  lemmas: string[];
  expansions: string[];
  contextMatched: boolean;
  contextNote: string;
  unavailableSources?:string[];
  inflections?:{root:string;pos:string;tags:string[]}[];
  phrases?:DictionaryEntry[];
}
const frequencySupplements: Readonly<Record<string, DictionaryEntry[]>> = highFrequencyChinese;

type AssetLoader = (name: string, word?:string) => Promise<unknown>;
const contractions: Record<string, string[]> = {
  "don't": ["do not"],
  "doesn't": ["does not"],
  "didn't": ["did not"],
  "can't": ["cannot"],
  "won't": ["will not"],
  "shan't": ["shall not"],
  "isn't": ["is not"],
  "aren't": ["are not"],
  "wasn't": ["was not"],
  "weren't": ["were not"],
  "haven't": ["have not"],
  "hasn't": ["has not"],
  "hadn't": ["had not"],
  "wouldn't": ["would not"],
  "shouldn't": ["should not"],
  "couldn't": ["could not"],
  "mustn't": ["must not"],
  "i'm": ["I am"],
  "you're": ["you are"],
  "we're": ["we are"],
  "they're": ["they are"],
  "i've": ["I have"],
  "we've": ["we have"],
  "they've": ["they have"],
  "you've": ["you have"],
  "let's": ["let us"],
};
const irregularGroups: Record<string, string> = {
  be: "am is are was were been being",
  have: "has had",
  do: "did done does",
  go: "went gone goes",
  make: "made",
  see: "saw seen",
  run: "ran",
  write: "wrote written",
  take: "took taken",
  get: "got gotten",
  come: "came",
  know: "knew known",
  think: "thought",
  buy: "bought",
  bring: "brought",
  catch: "caught",
  teach: "taught",
  tell: "told",
  give: "gave given",
  say: "said",
  find: "found",
  feel: "felt",
  leave: "left",
  keep: "kept",
  meet: "met",
  pay: "paid",
  hold: "held",
  hear: "heard",
  win: "won",
  lose: "lost",
  eat: "ate eaten",
  drink: "drank drunk",
  sleep: "slept",
  drive: "drove driven",
  fly: "flew flown",
  choose: "chose chosen",
  break: "broke broken",
  wear: "wore worn",
  child: "children",
  man: "men",
  woman: "women",
  person: "people",
  mouse: "mice",
  foot: "feet",
  tooth: "teeth",
  goose: "geese",
  ox: "oxen",
};
const irregular = new Map<string, string[]>();
for (const [root, forms] of Object.entries(irregularGroups))
  for (const form of forms.split(" "))
    irregular.set(form, [...(irregular.get(form) ?? []), root]);
function expansionsFor(word: string) {
  if (Object.hasOwn(contractions,word)) return contractions[word];
  const m = word.match(
    /^(i|you|he|she|it|we|they|that|there|who|what)(['’](?:s|d|ll))$/,
  );
  if (!m) return [];
  const subject = m[1] === "i" ? "I" : m[1];
  return m[2] === "'s"
    ? [subject + " is", subject + " has"]
    : m[2] === "'d"
      ? [subject + " had", subject + " would"]
      : [subject + " will"];
}
function exampleInGloss(word:string,pos:string,gloss:string){
 const prefix=gloss.slice(0,gloss.search(/\p{Script=Han}/u));
 return !word.includes(' ')&&!pos.includes('phrase')&&/^[A-Z]/.test(prefix)&&/[?!]\s*$/.test(prefix)&&(prefix.match(/[A-Za-z]+/g)??[]).length>=4;
}
function entriesFrom(value: unknown, word: string): DictionaryEntry[] {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new Error("本地词典文件格式不正确。");
  const rows = Object.hasOwn(value, word)
    ? (value as Record<string, unknown>)[word]
    : [];
  if (!Array.isArray(rows)) throw new Error("本地词条格式不正确。");
  return rows.map((row) => {
    if (
      !row ||
      typeof row.word !== "string" ||
      typeof row.pos !== "string" ||
      !Array.isArray(row.phonetics) ||
      !row.phonetics.every((p: unknown) => typeof p === "string") ||
      !Array.isArray(row.senses) ||
      !row.senses.every(
        (s: DictionarySense) =>
          s &&
          typeof s.gloss === "string" &&
          Array.isArray(s.tags) &&
          Array.isArray(s.topics),
      )
    )
      throw new Error("本地词条字段损坏。");
    return normalizeDictionaryContent({ ...row, senses: row.senses.filter((sense: DictionarySense) => usableChinese(sense.gloss)&&!exampleInGloss(row.word,row.pos,sense.gloss)).map(cleanDictionarySense) } as DictionaryEntry);
  }).filter(row => row.senses.length > 0);
}
const contextDomains = [
  {
    words: new Set([
      "money",
      "account",
      "deposit",
      "loan",
      "cash",
      "credit",
      "funds",
    ]),
    meaning: /銀行|银行|金融|貸款|贷款|存款/,
  },
  {
    words: new Set(["river", "stream", "shore", "water", "flood", "lake"]),
    meaning: /河岸|河畔|堤岸|河堤/,
  },
  {
    words: new Set([
      "computer",
      "software",
      "program",
      "code",
      "memory",
      "data",
    ]),
    meaning: /電腦|电脑|計算機|计算机|程式|程序|軟件|软件|記憶體|内存/,
  },
];
function rankContext(
  entries: DictionaryEntry[],
  sentence: string,
): { entries: DictionaryEntry[]; matched: boolean } {
  const context = new Set(
    tokenize(sentence)
      .filter((t) => t.word)
      .map((t) => normalizeWord(t.text)),
  );
  const scored = entries.map((entry) => ({
    ...entry,
    senses: entry.senses.map((sense) => {
      const score = Math.max(
        0,
        ...contextDomains.map((domain) =>
          domain.meaning.test(sense.gloss)
            ? [...context].filter((w) => domain.words.has(w)).length
            : 0,
        ),
      );
      return { ...sense, contextPreferred: score >= 2 };
    }),
  }));
  const matched = scored.some((e) => e.senses.some((s) => s.contextPreferred));
  return {
    entries: scored
      .map((e) => ({
        ...e,
        senses: [...e.senses].sort(
          (a, b) => Number(b.contextPreferred) - Number(a.contextPreferred),
        ),
      }))
      .sort(
        (a, b) =>
          Number(b.senses.some((s) => s.contextPreferred)) -
          Number(a.senses.some((s) => s.contextPreferred)),
      ),
    matched,
  };
}
export function usableChinese(gloss: string) {
  return /[\u3400-\u9fff]/.test(gloss) && !/Template:|模板:|\{\{|\}\}|====|\n\s*\*|-[{]/i.test(gloss);
}
export function createDictionary(loadAsset: AssetLoader, options: {
  supplement?: AssetLoader;
  reviewed?: AssetLoader;
  enrichment?: AssetLoader;
  reliable?: AssetLoader;
  deep?: AssetLoader;
  cacheEntries?:number;
  scoped?:boolean;
  lemmas?: (word: string) => Promise<string[]>;
  partsOfSpeech?: (word: string, lemma: string) => Promise<string[]>;
} = {}) {
  const assets = new Map<string, Promise<unknown>>();
  function asset(name: string, loader: AssetLoader = loadAsset, word?:string) {
    const cacheKey=options.scoped&&word?name+'|'+word:name;
    let pending = assets.get(cacheKey);
    if (!pending) {
      pending = loader(name,word).catch((error) => {
        if(assets.get(cacheKey)===pending)assets.delete(cacheKey);
        throw error;
      });
      assets.set(cacheKey, pending);
      if(assets.size>16)assets.delete(assets.keys().next().value!);
    }
    assets.delete(cacheKey);assets.set(cacheKey,pending);return pending;
  }
  type SourceAudit={foreignGlosses:{gloss:string;language:string}[];conflictingPOS:boolean;evidenceRevision?:string};
  type Extra={unavailable?:boolean;sourceAudit?:Record<string,SourceAudit>;entries:Record<string,unknown>;forms:Record<string,{root:string;pos:string;evidence:string;tags?:string[]}[]>;phrases:Record<string,string[]>};
  async function extra(word:string,warnings:Set<string>):Promise<Extra>{
    if(!options.enrichment)return {entries:{},forms:{},phrases:{}};
    try{const value=await asset('v0313-'+word[0]+'.json.gz',options.enrichment,word) as Extra;if(!value||typeof value!=='object'||[value.entries,value.forms,value.phrases].some(v=>!v||typeof v!=='object'||Array.isArray(v)))throw Error('补充词典格式损坏');
      const forms=Object.hasOwn(value.forms,word)?value.forms[word]:[],phrases=Object.hasOwn(value.phrases,word)?value.phrases[word]:[];
      if(!Array.isArray(forms)||!forms.every(f=>f&&typeof f.root==='string'&&/^[a-z][a-z.' -]{0,99}$/.test(f.root)&&typeof f.pos==='string'&&(!f.tags||Array.isArray(f.tags)&&f.tags.every(t=>typeof t==='string')))||!Array.isArray(phrases)||!phrases.every(p=>typeof p==='string'&&/^[a-z][a-z.' -]{0,99}$/.test(p)))throw Error('补充词形/短语格式损坏');
      if(value.sourceAudit&&(typeof value.sourceAudit!=='object'||Array.isArray(value.sourceAudit)))throw Error('补充审校索引损坏');
      const audit=value.sourceAudit&&Object.hasOwn(value.sourceAudit,word)?value.sourceAudit[word]:undefined;if(audit&&(!Array.isArray(audit.foreignGlosses)||!audit.foreignGlosses.every(f=>f&&typeof f.gloss==='string')||typeof audit.conflictingPOS!=='boolean'))throw Error('补充审校字段损坏');
      return value;}
    catch{warnings.add('sense-linked');return {entries:{},forms:{},phrases:{},unavailable:true};}
  }
  async function deep(word:string,warnings:Set<string>){
   if(!options.deep)return null;
   try{const value=await asset('v0314-'+word[0]+'.json.gz',options.deep,word) as {entries:Record<string,unknown>;annotations?:Record<string,{sourceSynset:string;contextCues:string[];sourceTags?:string[];sourceQualifier?:string}[]>;phrases?:Record<string,string[]>;senseLinks?:Record<string,{pos:string;sourceSense:string;semanticGroup:string;evidence:string}[]>;senseExclusions?:Record<string,{sourceSynset:string;definition:string;term:string;reason:string}[]>};
    if(!value||typeof value.entries!=='object'||Array.isArray(value.entries))throw Error('语义补充格式错误');
    const notes=value.annotations&&Object.hasOwn(value.annotations,word)?value.annotations[word]:[];
    if(!Array.isArray(notes)||!notes.every(n=>n&&typeof n.sourceSynset==='string'&&Array.isArray(n.contextCues)&&n.contextCues.every(c=>typeof c==='string')&&(n.sourceTags===undefined||Array.isArray(n.sourceTags)&&n.sourceTags.every(t=>typeof t==='string'))))throw Error('语境补充格式错误');
    const phraseValues=value.phrases&&Object.hasOwn(value.phrases,word)?value.phrases[word]:[];
    if(!Array.isArray(phraseValues)||!phraseValues.every(p=>typeof p==='string'&&/^[a-z][a-z.' -]{0,99}$/i.test(p)))throw Error('词组索引格式错误');
    const excluded=value.senseExclusions&&Object.hasOwn(value.senseExclusions,word)?value.senseExclusions[word]:[];
    if(!Array.isArray(excluded)||!excluded.every(e=>e&&['sourceSynset','definition','term','reason'].every(k=>typeof (e as unknown as Record<string,unknown>)[k]==='string')))throw Error('义项审校格式错误');
    const links=value.senseLinks&&Object.hasOwn(value.senseLinks,word)?value.senseLinks[word]:[];
    if(!Array.isArray(links)||!links.every(l=>l&&['pos','sourceSense','semanticGroup','evidence'].every(k=>typeof (l as unknown as Record<string,unknown>)[k]==='string')))throw Error('语义关联格式错误');
    return value;
   }catch{warnings.add('semantic-supplement');return null;}
  }
  async function entries(word:string,warnings:Set<string>){
    const key=normalizeWord(word),bucket=/^[a-z]/.test(key)?key[0]:'_';
    const sources:[string,Promise<DictionaryEntry[]>][]=[['primary',asset(bucket+'.json',loadAsset,key).then(v=>entriesFrom(v,key))]];
    if(options.supplement)sources.push(['supplement',asset('v03-'+bucket+'.json',options.supplement,key).then(v=>entriesFrom(v,key))]);
    if(options.reviewed)sources.push(['reviewed',asset('v0311-'+bucket+'.json',options.reviewed,key).then(v=>entriesFrom(v,key))]);
    if(options.enrichment)sources.push(['sense-linked',extra(key,warnings).then(v=>{if(v.unavailable)throw Error('补充词典不可用');return entriesFrom(v.entries,key);})]);
    if(options.deep)sources.push(['semantic-supplement',deep(key,warnings).then(v=>{if(!v)throw Error('语义补充不可用');return entriesFrom(v.entries,key);})]);
    if(options.reliable)sources.push(['reliable',asset('reliable-zh-v0353.json',async name=>{
      const value=await options.reliable!(name) as {sources?:unknown[];entries?:{word?:unknown}[]};
      if(!value||!Array.isArray(value.sources)||!Array.isArray(value.entries))throw Error('可靠补源格式损坏');
      const rows=verifiedChineseEntries(value,value.entries.flatMap(e=>e&&typeof e.word==='string'?[e.word]:[]));
      if(value.entries.length&&!rows.length)throw Error('补源没有可验证归属');
      return rows;
    }).then(value=>(value as DictionaryEntry[]).filter(e=>normalizeWord(e.word)===key))]);
    const result=await Promise.allSettled(sources.map(s=>s[1]));const auditData=await extra(key,warnings),audit=Object.hasOwn(auditData.sourceAudit??{},key)?auditData.sourceAudit![key]:undefined;let available=0;const rows:DictionaryEntry[]=[];
    result.forEach((r,i)=>{if(r.status==='fulfilled'){available++;rows.push(...r.value.map(e=>{if(i!==0||!audit)return e;return {...e,...(audit.conflictingPOS?{pos:'unknown',sourcePosOriginal:e.pos}:{}),senses:e.senses.filter(s=>!audit.foreignGlosses.some(f=>dictionaryChinese(f.gloss)===s.gloss))};}).filter(e=>e.senses.length));}else warnings.add(sources[i][0]);});
    rows.push(...grammaticalReferenceEntries(key));
    if(!available&&!rows.length)throw Error('本地中文词典均不可用，请检查本地资源；已有学习记录仍可使用。');
    if(audit)for(let i=0;i<rows.length;i++)if(rows[i].source==='Chinese Wiktionary contributors / Kaikki English subset')rows[i]={...rows[i],...(audit.conflictingPOS?{pos:'unknown',sourcePosOriginal:rows[i].pos}:{}),senses:rows[i].senses.filter(s=>!audit.foreignGlosses.some(f=>dictionaryChinese(f.gloss)===s.gloss))};
    const extraSemantic=await deep(key,warnings);const annotations=extraSemantic?.annotations&&Object.hasOwn(extraSemantic.annotations,key)?extraSemantic.annotations[key]:[];
    const exclusions=extraSemantic?.senseExclusions&&Object.hasOwn(extraSemantic.senseExclusions,key)?extraSemantic.senseExclusions[key]:[];
    const links=extraSemantic?.senseLinks&&Object.hasOwn(extraSemantic.senseLinks,key)?extraSemantic.senseLinks[key]:[];
    const annotated=rows.map(entry=>({...entry,senses:entry.senses.map(s=>{
      const note=annotations.find(a=>a.sourceSynset===s.sourceSynset);let result=note?{...s,contextCues:note.contextCues,tags:[...new Set([...s.tags,...(note.sourceTags??[])])]}:s;
      for(const excluded of exclusions)if(s.sourceSynset===excluded.sourceSynset||s.sourceSense===excluded.definition){
        const labels=result.gloss.split(/[；;，,]/).map(g=>g.trim());const retained=labels.filter(g=>dictionaryChinese(g)!==dictionaryChinese(excluded.term));
        if(retained.length!==labels.length)result={...result,gloss:retained.join('；'),sourceOriginalGloss:s.gloss,sourceReviewNote:excluded.reason};
      }
      const link=links.find(l=>l.pos===entry.pos&&l.sourceSense.trim().toLowerCase()===s.sourceSense?.trim().toLowerCase());
      if(link){const note=annotations.find(a=>'pwn3:'+a.sourceSynset===link.semanticGroup);result={...result,semanticGroup:link.semanticGroup,...(note?{contextCues:note.contextCues,tags:[...new Set([...result.tags,...(note.sourceTags??[])])]}:{})};}
      return result;
    }).filter(s=>s.gloss.trim())}));
    return annotated.filter((entry,i,all)=>all.findIndex(row=>JSON.stringify(row)===JSON.stringify(entry))===i);
  }
  const cache=new Map<string,Promise<DictionaryResult>>();
  async function queryUncached(query:string,sentence:string):Promise<DictionaryResult>{
      const warnings=new Set<string>();const getEntries=(word:string)=>entries(word,warnings);
      const word = normalizeWord(query);
      if (!/^[a-z][a-z.' -]{0,99}$/.test(word))
        return {
          query,
          entries: [],
          lemmas: [],
          expansions: [],
          contextMatched: false,
          contextNote: "未收录该词。",
        };
      const [direct, index] = await Promise.all([
        getEntries(word),
        asset("inflections.json",loadAsset,word).catch(()=>{warnings.add("inflections");return {}; }),
      ]);
      if (!index || typeof index !== "object" || Array.isArray(index))
        throw new Error("本地词形索引损坏。");
      const formIndex = index as Record<string, string[]>;
      const additional=await extra(word,warnings);
      const declaredForms=Object.hasOwn(additional.forms,word)?additional.forms[word]:[];
      const lexicalRoots = options.lemmas ? await options.lemmas(word).catch(() => []) : [];
      const roots = new Set<string>([...(irregular.get(word) ?? []), ...lexicalRoots,...declaredForms.map(f=>f.root)]
        .filter(root => normalizeWord(root) !== word && allowedGrammarLemma(word,root)));
      if (["news", "physics", "mathematics", "economics", "politics", "measles", "diabetes"].includes(word)) roots.clear();
      const visit = async (form: string, depth = 0): Promise<void> => {
        if (depth > 3) return;
        // Lexical invariants must not be mistaken for third-person forms from a reverse table.
        if (
          new Set([
            "news", "physics", "mathematics", "economics", "politics", "measles", "diabetes",
          ]).has(form)
        ) return;
        const own = depth === 0 ? direct : await getEntries(form);
        if (
          own.some((e) => e.senses.some((s) => !s.tags.includes("form-of"))) &&
          !(
            depth === 0 &&
            own.some((e) => e.senses.some((s) => s.tags.includes("form-of"))) &&
            Object.hasOwn(formIndex, form)
          )
        )
          return;
        const values = Object.hasOwn(formIndex, form) ? formIndex[form] : [];
        if (
          !Array.isArray(values) ||
          !values.every((v) => typeof v === "string")
        )
          throw new Error("本地词形索引损坏。");
        for (const root of values)
          if (normalizeWord(root) !== word && !roots.has(root) && allowedGrammarLemma(word,root)) {
            roots.add(root);
            await visit(normalizeWord(root), depth + 1);
          }
      };
      await visit(word);
      const restored = (
        await Promise.all(
          [...roots].map(async (root) => {
            const allowed = [...new Set([...(options.partsOfSpeech?await options.partsOfSpeech(word,root).catch(()=>{warnings.add("lexical-pos");return [];}):[]),...declaredForms.filter(f=>f.root===root).map(f=>f.pos)])];
            const rows = await getEntries(root);
            return { root, rows: allowed.length ? rows.filter(row => allowed.includes(row.pos)) : rows };
          }),
        )
      ).filter((item) => item.rows.length);
      const restoredRoots = new Set(restored.map((r) => normalizeWord(r.root)));
      const terminal = restored.filter(
        (item) =>
          item.rows.some((e) =>
            e.senses.some((s) => !s.tags.includes("form-of")),
          ) ||
          !(formIndex[normalizeWord(item.root)] ?? []).some((next) =>
            restoredRoots.has(normalizeWord(next)),
          ),
      );
      const expansions = expansionsFor(word);
      const expandedWords = [
        ...new Set(
          expansions.flatMap((phrase) =>
            phrase.split(" ").flatMap((part) => part === "cannot" ? ["can", "not"] : part),
          ),
        ),
      ];
      const expandedEntries = (
        await Promise.all(
          expandedWords.map(async (part) => {
            const rows = await getEntries(part);
            if (rows.length) return rows;
            return (
              await Promise.all(
                (irregular.get(normalizeWord(part)) ?? []).map((root) =>
                  getEntries(root),
                ),
              )
            ).flat();
          }),
        )
      ).flat();
      const combined = [
        ...direct,
        // A reviewed translation is tied to this surface form. Do not use it
        // to expand new lemma edges or suppress existing form restoration.
        ...reviewedChineseEntries(word),
        ...grammarMeaningEntries(word,sentence),
        ...(Object.hasOwn(frequencySupplements, word) ? frequencySupplements[word] : []),
        ...terminal.flatMap((r) => r.rows),
        ...expandedEntries,
      ].filter(
        (row, i, all) =>
          all.findIndex(r=>JSON.stringify(r)===JSON.stringify(row)) === i,
      );
      // Respect spelling where a capitalization distinction exists (US vs us), while allowing sentence-initial capitals.
      const filtered=spellingCandidates(combined,query);
      const ranked = rankContext(filtered, sentence);
      const semanticData=await deep(word,warnings);const deepPhrases=semanticData?.phrases&&Object.hasOwn(semanticData.phrases,word)?semanticData.phrases[word]:[];
      const related=[...new Set([...(Object.hasOwn(additional.phrases,word)?additional.phrases[word]:[]),...deepPhrases])];
      // A compact related-phrase list is not the base meaning store. Bound
      // cross-letter reads while retaining exact lookup for every source phrase.
      const cross=related.filter(p=>p.split(' ')[0]!==word).slice(0,2);
      const phraseWords=[...related.filter(p=>p.split(' ')[0]===word).slice(0,12-cross.length),...cross];
      const phraseResults=await Promise.allSettled(phraseWords.map(async phrase=>{
        const [old,semantic]=await Promise.all([extra(phrase,warnings),deep(phrase,warnings)]);return [...entriesFrom(old.entries,phrase),...(semantic?entriesFrom(semantic.entries,phrase):[])];
      }));
      const phrases=phraseResults.flatMap(result=>{if(result.status==='fulfilled')return result.value;warnings.add('phrase-supplement');return [];});
      return {
        query,
        entries: ranked.entries,
        lemmas: [
          ...new Set([
            ...(terminal.length &&
            direct.some((e) =>
              e.senses.some((s) => !s.tags.includes("form-of")),
            )
              ? [query]
              : []),
            ...terminal.map((r) => r.root),
          ]),
        ],
        expansions,
        ...(warnings.size?{unavailableSources:[...warnings]}:{}),
        ...(declaredForms.length?{inflections:declaredForms.filter(f=>allowedGrammarLemma(word,f.root)).map(f=>({root:f.root,pos:f.pos,tags:f.tags?.length?f.tags:['inflection']}))}:{}),
        ...(phrases.length?{phrases}:{}),
        contextMatched: ranked.matched,
        contextNote: ranked.matched
          ? "依据原句中的领域词将相关义项靠前，仅供参考；其他义项仍保留。"
          : "上下文不足以可靠区分具体词义，以下列出词典候选，请结合原句核对。",
      };
  }
  return {async lookup(query:string,sentence=''):Promise<DictionaryResult>{
    const key=JSON.stringify([query,sentence]);let pending=cache.get(key);
    if(!pending){pending=queryUncached(query,sentence);if(sentence.length<=3000){cache.set(key,pending);if(cache.size>(options.cacheEntries??128))cache.delete(cache.keys().next().value!);}
      pending.catch(()=>{if(cache.get(key)===pending)cache.delete(key);});}
    else{cache.delete(key);cache.set(key,pending);}
    const result=await pending;if(result.unavailableSources?.length)cache.delete(key);
    return structuredClone(result);
  }};
}
let globalInflections:Promise<unknown>|undefined;
const loadDictionaryAsset:AssetLoader=(name,word)=>{
 // This small graph is intentionally shared in full: visit() follows other keys.
 if(name==='inflections.json')return globalInflections??=(loadLocalDictionaryAsset(name).catch(error=>{globalInflections=undefined;throw error;}));
 return word?indexedAsset('dictionary',name,word).catch(()=>loadLocalDictionaryAsset(name)):loadLocalDictionaryAsset(name);
};
const localDictionary = createDictionary(loadDictionaryAsset, {
  scoped:true,
  supplement: loadDictionaryAsset,
  reviewed: loadDictionaryAsset,
  enrichment: loadDictionaryAsset,
  reliable: loadDictionaryAsset,
  deep:loadDictionaryAsset,
  lemmas: async word => (await lookupWordDetails(word)).lemmas,
  partsOfSpeech: async (word, root) => lemmaPartsOfSpeech(await lookupWordDetails(word), word, root),
});
export const lookupWord = (word:string,sentence='') => localDictionary.lookup(word,sentence);
export const POS_LABELS: Record<string, string> = {
  noun: "名词",
  verb: "动词",
  adj: "形容词",
  adv: "副词",
  pron: "代词",
  prep: "介词",
  conj: "连词",
  det: "限定词",
  intj: "感叹词",
  abbrev: "缩写",
  particle: "小品词",
  prefix: "前缀",
  suffix: "后缀",
  contraction: "缩约形式",
  name: "专有名词",
  num: "数词",
  article: "冠词",
  phrase: "短语",
  prep_phrase: "介词短语",
  adv_phrase: "副词短语",
  adj_phrase: "形容词短语",
  unknown: "词性未标注",
};
// Preserve current lexical meanings; roots remain available separately as references.
export function primaryChineseEntries(result:DictionaryResult):DictionaryEntry[]{
 const usable=result.entries.map(e=>({...e,senses:e.senses.filter(s=>!s.tags.includes("form-of")&&!/Template:|模板:|\{\{/i.test(s.gloss))})).filter(e=>e.senses.length);
 const direct=usable.filter(e=>normalizeWord(e.word)===normalizeWord(result.query));
 return direct.length?direct:usable;
}
export function dictionaryMeaning(result:DictionaryResult,details:WordDetails|null=null,sentence=""):string{
 const lines:string[]=[];const note='…（完整义项见词典）';
 const layers=buildWordPresentation(result,details,sentence).precision;
 for(const group of layers.core.length?layers.core:layers.common.length?layers.common:layers.special)for(const concept of group.concepts){
  const line=`${POS_LABELS[group.pos]??group.pos}：${concept.tier==='special'&&concept.label?'〔'+concept.label+'〕':''}${concept.text}`;
  if([...lines,line].join('\n').length<=2000)lines.push(line);
  else if(!lines.length)lines.push(line.slice(0,2000-note.length)+note);
 }
 return lines.join('\n');
}
