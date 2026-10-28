import {reliableChinese} from './reliable-dictionary';
import {buildWordPresentation} from './word-presentation';
import { normalizeDictionaryContent } from "./chinese";
import { normalizeWord, tokenize } from "./domain";
import { lookupWordDetails, lemmaPartsOfSpeech, type WordDetails } from "./word-details";
export interface DictionarySense {
  gloss: string;
  tags: string[];
  topics: string[];
  contextPreferred?: boolean;
  sourceSense?:string;
}
export interface DictionaryEntry {
  source?: string;
  sourceUrl?: string;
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
}
type AssetLoader = (name: string) => Promise<unknown>;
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
  if (contractions[word]) return contractions[word];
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
    return normalizeDictionaryContent({ ...row, senses: row.senses.filter((sense: DictionarySense) => usableChinese(sense.gloss)) } as DictionaryEntry);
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
  lemmas?: (word: string) => Promise<string[]>;
  partsOfSpeech?: (word: string, lemma: string) => Promise<string[]>;
} = {}) {
  const assets = new Map<string, Promise<unknown>>();
  function asset(name: string, loader: AssetLoader = loadAsset) {
    let pending = assets.get(name);
    if (!pending) {
      pending = loader(name).catch((error) => {
        assets.delete(name);
        throw error;
      });
      assets.set(name, pending);
    }
    return pending;
  }
  async function entries(word: string) {
    const key = normalizeWord(word);
    const bucket = /^[a-z]/.test(key) ? key[0] : "_";
    const [base, supplement, reviewed] = await Promise.all([
      asset(bucket + ".json"),
      options.supplement ? asset("v03-" + bucket + ".json", options.supplement) : {},
      options.reviewed ? asset("v0311-" + bucket + ".json", options.reviewed) : {},
    ]);
    const primary = entriesFrom(base, key);
    const supplemental = entriesFrom(supplement, key);
    const quality = entriesFrom(reviewed, key);
    // Preserve primary senses; source-distinct additions do not overwrite them.
    return [...primary, ...supplemental, ...quality].filter((entry, i, all) => all.findIndex(row => JSON.stringify(row) === JSON.stringify(entry)) === i);
  }
  return {
    async lookup(query: string, sentence = ""): Promise<DictionaryResult> {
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
        entries(word),
        asset("inflections.json"),
      ]);
      if (!index || typeof index !== "object" || Array.isArray(index))
        throw new Error("本地词形索引损坏。");
      const formIndex = index as Record<string, string[]>;
      const lexicalRoots = options.lemmas ? await options.lemmas(word).catch(() => []) : [];
      const roots = new Set<string>([...(irregular.get(word) ?? []), ...lexicalRoots]
        .filter(root => normalizeWord(root) !== word));
      if (["news", "physics", "mathematics", "economics", "politics", "measles", "diabetes"].includes(word)) roots.clear();
      const visit = async (form: string, depth = 0): Promise<void> => {
        if (depth > 3) return;
        // Lexical invariants must not be mistaken for third-person forms from a reverse table.
        if (
          new Set([
            "news", "physics", "mathematics", "economics", "politics", "measles", "diabetes",
          ]).has(form)
        ) return;
        const own = depth === 0 ? direct : await entries(form);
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
          if (normalizeWord(root) !== word && !roots.has(root)) {
            roots.add(root);
            await visit(normalizeWord(root), depth + 1);
          }
      };
      await visit(word);
      const restored = (
        await Promise.all(
          [...roots].map(async (root) => {
            const allowed = options.partsOfSpeech ? await options.partsOfSpeech(word, root).catch(() => []) : [];
            const rows = await entries(root);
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
            const rows = await entries(part);
            if (rows.length) return rows;
            return (
              await Promise.all(
                (irregular.get(normalizeWord(part)) ?? []).map((root) =>
                  entries(root),
                ),
              )
            ).flat();
          }),
        )
      ).flat();
      const combined = [
        ...direct,
        ...terminal.flatMap((r) => r.rows),
        ...expandedEntries,
      ].filter(
        (row, i, all) =>
          all.findIndex(
            (r) =>
              r.word === row.word &&
              r.pos === row.pos &&
              JSON.stringify(r.senses) === JSON.stringify(row.senses),
          ) === i,
      );
      // Respect spelling where a capitalization distinction exists (US vs us), while allowing sentence-initial capitals.
      const exact = combined.filter((e) => e.word === query);
      const filtered = exact.length
        ? combined.filter(
            (e) => normalizeWord(e.word) !== word || e.word === query,
          )
        : combined;
      const ranked = rankContext(filtered, sentence);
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
        contextMatched: ranked.matched,
        contextNote: ranked.matched
          ? "依据原句中的领域词将相关义项靠前，仅供参考；其他义项仍保留。"
          : "上下文不足以可靠区分具体词义，以下列出词典候选，请结合原句核对。",
      };
    },
  };
}
const loadDictionaryAsset: AssetLoader = async (name) => {
  const response = await fetch("/dictionary/" + name, {
    credentials: "omit",
    referrerPolicy: "no-referrer",
  });
  if (!response.ok)
    throw new Error("本地词典资源无法读取，请确认本地服务器仍在运行。");
  return response.json() as Promise<unknown>;
};
const localDictionary = createDictionary(loadDictionaryAsset, {
  supplement: loadDictionaryAsset,
  reviewed: loadDictionaryAsset,
  lemmas: async word => (await lookupWordDetails(word)).lemmas,
  partsOfSpeech: async (word, root) => lemmaPartsOfSpeech(await lookupWordDetails(word), word, root),
});
export const lookupWord = async (word: string, sentence = "") => {
  const result=await localDictionary.lookup(word,sentence);
  const extra=await reliableChinese([word,...result.lemmas]);
  return {...result,entries:[...result.entries,...extra]};
};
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
export function dictionaryMeaning(result: DictionaryResult, details:WordDetails|null=null, sentence=""): string {
  const lines:string[]=[];
  for(const group of buildWordPresentation(result,details,sentence).groups)for(const sense of group.senses){const line=`${POS_LABELS[group.pos]??group.pos}：${sense.gloss}`;if([...lines,line].join("\n").length<=2000)lines.push(line);}
  return lines.join("\n");
}
