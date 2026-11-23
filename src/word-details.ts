import {allowedGrammarLemma} from './grammar-lemma-links';
import{indexedAsset}from'./lexicon-assets';
import {sourceNoteTags,pronunciationFormLabel,declaredAccents,pronunciationEvidence,regionalAccentLabel,sourceIPAVariants,validateRegionalPronunciations,type RegionalPronunciation} from './ipa';
import {spellingCandidates} from './dictionary-spelling';
import { normalizeDictionaryContent } from "./chinese";
import { normalizeWord } from "./domain";
import type { DictionaryEntry, DictionarySense } from "./dictionary";
export interface LexicalExample {
  text: string;
  translation?: string;
}
export interface LexicalSense {
  id: string;
  definition: string;
  tags: string[];
  examples: LexicalExample[];
  synonyms: string[];
  antonyms: string[];
  derived: string[];
  frames: string[];
}
export interface LexicalEntry {
  word: string;
  pos: string;
  source: "simple" | "ewn";
  pronunciations: {
    ipa: string;
    accent: "us" | "gb" | "unknown";
    source: string;
    tags: string[];
  }[];
  forms: { word: string; tags: string[] }[];
  related: string[];
  phrases?: { word: string; definition: string; source: "simple" | "ewn" }[];
  senses: LexicalSense[];
}
export interface WordDetails {
  query: string;
  entries: LexicalEntry[];
  lemmas: string[];
  pronunciations?:RegionalPronunciation[];
  unavailableSources?:string[];
}
export const DETAIL_SOURCES = {
  simple: { name: "Simple Wiktionary", license: "CC BY-SA 4.0" },
  ewn: { name: "Open English Wordnet", license: "CC BY 4.0" },
  "en-wikt": { name: "English Wiktionary", license: "CC BY-SA 4.0" },
  "zh-wikt": {name:"中文维基词典",license:"CC BY-SA 4.0"},
  cmudict: {name:"CMU Pronouncing Dictionary · 转换 IPA",license:"CMU BSD-style"},
};
function validate(entries: unknown): LexicalEntry[] {
  if (!Array.isArray(entries)) throw Error("扩展词条格式错误。");
  for (const e of entries) {
    if (
      !e ||
      typeof e.word !== "string" ||
      typeof e.pos !== "string" ||
      !(e.source === "simple" || e.source === "ewn") ||
      !Array.isArray(e.senses) ||
      !Array.isArray(e.pronunciations) ||
      !Array.isArray(e.forms) ||
      !Array.isArray(e.related)
    )
      throw Error("扩展词条损坏。");
    for (const s of e.senses)
      if (
        !s ||
        typeof s.id !== "string" ||
        typeof s.definition !== "string" ||
        ![
          s.tags,
          s.examples,
          s.synonyms,
          s.antonyms,
          s.derived,
          s.frames,
        ].every(Array.isArray) ||
        !s.examples.every(
          (x: LexicalExample) =>
            !!x &&
            typeof x.text === "string" &&
            x.text.trim().length > 0 &&
            (x.translation === undefined || typeof x.translation === "string"),
        ) ||
        ![
          ...s.tags,
          ...s.synonyms,
          ...s.antonyms,
          ...s.derived,
          ...s.frames,
        ].every((x) => typeof x === "string")
      )
        throw Error("扩展义项损坏。");
    if (
      !e.pronunciations.every(
        (p: LexicalEntry["pronunciations"][number]) =>
          !!p &&
          typeof p.ipa === "string" &&
          ["us", "gb", "unknown"].includes(p.accent) &&
          typeof p.source === "string" &&
          Array.isArray(p.tags) &&
          p.tags.every((x: unknown) => typeof x === "string"),
      ) ||
      !e.forms.every(
        (f: LexicalEntry["forms"][number]) =>
          !!f &&
          typeof f.word === "string" &&
          Array.isArray(f.tags) &&
          f.tags.every((x: unknown) => typeof x === "string"),
      ) ||
      !e.related.every((x: unknown) => typeof x === "string") ||
      (e.phrases !== undefined &&
        (!Array.isArray(e.phrases) ||
          !e.phrases.every(
            (p: NonNullable<LexicalEntry["phrases"]>[number]) =>
              !!p &&
              typeof p.word === "string" &&
              typeof p.definition === "string" &&
              ["simple", "ewn"].includes(p.source),
          )))
    )
      throw Error("扩展音标或词形损坏。");
  }
  return normalizeDictionaryContent(entries as LexicalEntry[]);
}
export function createWordDetails(load: (name: string,word?:string) => Promise<unknown>,options:{pronunciations?:(name:string,word?:string)=>Promise<unknown>;assetLimit?:number;scoped?:boolean}={}) {
  const cache = new Map<string, Promise<unknown>>();
  function asset(name: string, word?:string) {
    const cacheKey=options.scoped&&word?name+'|'+word:name;
    let value = cache.get(cacheKey);
    if (!value) {
      value = (name.startsWith('v0314-')?options.pronunciations!(name,word):load(name,word)).catch((e) => {
        cache.delete(cacheKey);
        throw e;
      });
      cache.set(cacheKey, value);
      if(cache.size>(options.assetLimit??32))cache.delete(cache.keys().next().value!);
    }
    else{cache.delete(cacheKey);cache.set(cacheKey,value);}
    return value;
  }
  async function entries(word: string) {
    const w = normalizeWord(word);
    const bucket = /^[a-z]/.test(w) ? w[0] : "_";
    const shard = await asset(bucket + ".json.gz",w);
    if (!shard || typeof shard !== "object" || Array.isArray(shard))
      throw Error("扩展词库格式错误。");
    return validate(
      Object.hasOwn(shard, w) ? (shard as Record<string, unknown>)[w] : [],
    );
  }
  const core={
    async lexical(query: string, roots: string[] = []): Promise<WordDetails> {
      const key = normalizeWord(query);
      if (!/^[a-z][a-z.' -]{0,99}$/.test(key))
        return { query, entries: [], lemmas: [] };
      const [direct, index] = await Promise.all([
        entries(key),
        asset("forms.json.gz",key),
      ]);
      if (!index || typeof index !== "object" || Array.isArray(index))
        throw Error("扩展词形索引损坏。");
      const forms = Object.hasOwn(index, key)
        ? (index as Record<string, unknown>)[key]
        : [];
      if (!Array.isArray(forms) || !forms.every((x) => typeof x === "string"))
        throw Error("扩展词形索引损坏。");
      const candidates = [...new Set([...roots, ...forms])]
        .filter((x) => normalizeWord(x) !== key && allowedGrammarLemma(key,x))
        .slice(0, 8);
      const loaded = await Promise.all(candidates.map(entries));
      // Reject a reverse relation only when the candidate itself is explicitly an
      // inflection of this query. A homograph's own POS must not exclude other roots.
      const valid = candidates.map((candidate, i) => {
        const declared = declaredLemmas(loaded[i]).map(normalizeWord);
        return !declared.includes(key) || declared.includes(normalizeWord(candidate));
      });
      const lemmas = candidates.filter((_, i) => valid[i]);
      const restored = loaded.filter((_, i) => valid[i]).flat();
      const rows = [...direct, ...restored];
      return {
        query,
        lemmas,
        entries: spellingCandidates(rows,query),
      };
    },
  };
  return {async lookup(query:string,roots:string[]=[]):Promise<WordDetails>{
   if(!options.pronunciations)return core.lexical(query,roots);
   const key=normalizeWord(query);if(!/^[a-z][a-z.' -]{0,99}$/.test(key))return {query,entries:[],lemmas:[]};
   const [lexical,regional]=await Promise.allSettled([core.lexical(query,roots),(async()=>{const shard=await asset('v0314-'+key[0]+'.json.gz',key);if(!shard||typeof shard!=='object'||Array.isArray(shard))throw Error('地区音标索引格式错误');const values=Object.hasOwn(shard,key)?(shard as Record<string,unknown>)[key]:[];if(!Array.isArray(values))throw Error('地区音标记录格式错误');
    let invalid=false;const rows:RegionalPronunciation[]=[];for(const value of values){try{rows.push(...validateRegionalPronunciations([value],query));}catch{invalid=true;}}return {rows,invalid};})()]);
   if(lexical.status==='rejected'&&regional.status==='rejected')throw Error('本地词典和地区音标均不可用，已保存记录不受影响。'+(lexical.reason instanceof Error?lexical.reason.message:''));
   return {...(lexical.status==='fulfilled'?lexical.value:{query,entries:[],lemmas:[]}),pronunciations:regional.status==='fulfilled'?spellingCandidates(regional.value.rows,query):[],...((lexical.status==='rejected'||regional.status==='rejected'||regional.status==='fulfilled'&&regional.value.invalid)?{unavailableSources:[...(lexical.status==='rejected'?['lexical-details']:[]),...(regional.status==='rejected'||regional.status==='fulfilled'&&regional.value.invalid?['regional-ipa']:[])]}:{})};
  }};
}
async function loadDetailsAsset(name:string){
  const response = await fetch("/word-details/" + name, {
    credentials: "omit",
    referrerPolicy: "no-referrer",
  });
  if (!response.ok || !response.body) throw Error("扩展词库不可用。");
  // Content-Encoding can make fetch transparently decode .gz responses. Detect the actual bytes, not the file extension.
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (bytes[0] !== 0x1f || bytes[1] !== 0x8b)
    return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
  if (typeof DecompressionStream === "undefined")
    throw Error(
      "浏览器不支持词库解压，请更新 Chrome；已有笔记与手动编辑仍可使用。",
    );
  const stream = new Blob([bytes])
    .stream()
    .pipeThrough(new DecompressionStream("gzip"));
  return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(await new Response(stream).arrayBuffer()));
}
const scopedDetails=(name:string,word?:string)=>word?indexedAsset('details',name,word).catch(()=>loadDetailsAsset(name)):loadDetailsAsset(name);
const local=createWordDetails(scopedDetails,{pronunciations:scopedDetails,scoped:true});
export const lookupWordDetails = (word: string, lemmas: string[] = []) =>
  local.lookup(word, lemmas);
export function dictionaryPronunciations(detail:Pick<WordDetails,'entries'|'pronunciations'>|null,word:string):RegionalPronunciation[]{
 const direct=spellingCandidates(detail?.entries??[],word).filter(e=>normalizeWord(e.word)===normalizeWord(word));
 const supplement=spellingCandidates(detail?.pronunciations??[],word).filter(p=>normalizeWord(p.word)===normalizeWord(word)&&!(/^[A-Z]{2,}$/.test(word)&&p.source==='cmudict'));
 const annotated=supplement.map(p=>{const note=sourceNoteTags(p.sourceNote);return note.length&&['pron','det','prep','conj','article','particle'].includes(p.pos)?{...p,originalTags:p.tags,tags:[...new Set([...p.tags,...note])]}:p;});
 const regionalSupplement=annotated.flatMap(p=>p.accent==='unknown'&&declaredAccents(p.tags??[]).length?declaredAccents(p.tags??[]).map(accent=>({...p,accent})):[p]);
 const rows=[...regionalSupplement.filter(p=>p.source!=='cmudict'),...direct.flatMap(e=>e.pronunciations.flatMap(p=>{const ipas=sourceIPAVariants(p.ipa);const regions=p.accent==='unknown'?declaredAccents(p.tags??[]):[];return ipas.flatMap(ipa=>regions.length?regions.map(accent=>({...p,ipa,accent,word:e.word,pos:e.pos})):[{...p,ipa,word:e.word,pos:e.pos}]);})),...regionalSupplement.filter(p=>p.source==='cmudict')];
 rows.sort((a,b)=>Number(a.source==='cmudict')-Number(b.source==='cmudict')||Number(!!regionalAccentLabel(a))-Number(!!regionalAccentLabel(b)));
 const shown=new Set<string>();
 return rows.filter(p=>{
  // The same transcription can be attested in more than one usage form.
  const key=JSON.stringify([p.ipa,p.pos,p.accent,(p.tags??[]).join(),pronunciationFormLabel(p)]);
  if(shown.has(key))return false;
  shown.add(key);return true;
 });
}
export function accentIPA(detail:Pick<WordDetails,'entries'|'pronunciations'>|null,word:string,accent:'us'|'gb'){
 return dictionaryPronunciations(detail,word).filter(p=>p.accent===accent&&pronunciationEvidence(p).status!=='C');
}
const POS: Record<string, string> = {
  unknown:"词性未标注",
  noun: "n. 名词",
  verb: "v. 动词",
  adj: "adj. 形容词",
  adv: "adv. 副词",
  pron: "pron. 代词",
  prep: "prep. 介词",
  conj: "conj. 连词",
  det: "det. 限定词",
  intj: "interj. 感叹词",
  num: "num. 数词",
  phrase: "phr. 短语",
  name: "专有名词",
  article: "冠词",
  contraction: "缩约形式",
  abbrev: "缩写",
};
export function lexicalPOS(pos: string, tags: string[] = []) {
  if (pos === "verb") {
    const all = tags.join(" ").toLowerCase();
    const trans = /(^|\s|&)transitive(?:\s|$|&)/.test(all);
    const intr = all.includes("intransitive");
    if (trans && intr) return "vt./vi. 及物 / 不及物动词";
    if (trans) return "vt. 及物动词";
    if (intr) return "vi. 不及物动词";
  }
  return POS[pos] ?? pos;
}
// Presentation-only identity: punctuation/spacing variants, never fuzzy semantic deletion.
export const chineseSenseKey=(text:string)=>text.normalize('NFKC').replace(/[；;、]/g,';').replace(/[，,]/g,',').replace(/\s+/g,'').replace(/[。.!！;；]+$/g,'');
export function groupChineseSenses(entries: DictionaryEntry[]) {
  const groups: { word: string; label: string; senses: DictionarySense[] }[] =
    [];
  for (const entry of entries)
    for (const sense of entry.senses) {
      const label = lexicalPOS(entry.pos, sense.tags);
      let group = groups.find(
        (g) => g.word === entry.word && g.label === label,
      );
      if (!group) {
        group = { word: entry.word, label, senses: [] };
        groups.push(group);
      }
      if (group.senses.some((s) => chineseSenseKey(s.gloss) === chineseSenseKey(sense.gloss)))continue;
      const alias=sense.sourceSense?group.senses.findIndex(s=>s.sourceSense===sense.sourceSense&&s.tags.join()===sense.tags.join()&&s.topics.join()===sense.topics.join()):-1;
      if(alias>=0)group.senses[alias]={...group.senses[alias],gloss:group.senses[alias].gloss+'；'+sense.gloss};
      else group.senses.push(sense);
    }
  return groups;
}
const comparable = (s: string) =>
  s
    .toLowerCase()
    .replace(/[’]/g, "'")
    .replace(/[^a-z0-9' ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
export function contextEvidence(detail: WordDetails | null, sentence: string) {
  const exact =
    detail?.entries.flatMap((entry) =>
      entry.senses
        .filter((s) =>
          s.examples.some((e) => comparable(e.text) === comparable(sentence)),
        )
        .map((s) => ({ entry, sense: s })),
    ) ?? [];
  if (exact.length)
    return {
      kind: "exact" as const,
      candidates: exact,
      note: "原句与下列词典例句一致，可据此核对义项；不同来源仍分别列出。",
    };
  const text = comparable(sentence);
  const query = normalizeWord(detail?.query ?? "");
  const grammar = text.includes(query + " that ")
    ? (detail?.entries.flatMap((entry) =>
        entry.senses
          .filter((s) => s.frames.some((f) => /\bthat\b/i.test(f)))
          .map((s) => ({ entry, sense: s })),
      ) ?? [])
    : [];
  if (grammar.length)
    return {
      kind: "grammar" as const,
      candidates: grammar,
      note: "检测到 that 从句，与下列词典句型相符。这是语法线索，不能单独确定具体词义。",
    };
  return {
    kind: "uncertain" as const,
    candidates: [],
    note: "当前原句不足以可靠确定具体词义，请结合下面的词典义项核对。",
  };
}

export function declaredLemmas(entries: LexicalEntry[]) {
  return [
    ...new Set(
      entries.flatMap((e) =>
        e.forms
          .filter(
            (f) =>
              f.tags.includes("canonical") ||
              (e.pos === "noun" &&
                f.tags.some((t) => t.toLowerCase() === "singular")),
          )
          .map((f) => f.word),
      ),
    ),
  ];
}

// Exact source form/POS evidence; a noun homograph must not label a verb inflection.
export function lemmaPartsOfSpeech(details: WordDetails, query: string, lemma: string) {
  return [...new Set(details.entries.filter(entry => normalizeWord(entry.word) === normalizeWord(lemma) && entry.forms.some(form => normalizeWord(form.word) === normalizeWord(query) && !form.tags.includes('canonical'))).map(entry => entry.pos))];
}
