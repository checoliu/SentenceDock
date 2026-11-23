import{dictionaryReferences}from'../dictionary-references';
import {useId,useRef,useState} from 'react';
import {Icon} from './Icon';
import {DisclosureSummary} from './DisclosureSummary';
import {cleanLearningDetails,validLearningText,buildWordPresentation,formatLearningPOS} from '../word-presentation';
import { PronounceButton } from "./PronounceButton";
import type {DictionaryEntry} from '../dictionary';
import { normalizeWord } from "../domain";
import {
  contextEvidence,
  DETAIL_SOURCES,
  type WordDetails,
  type LexicalEntry,
  type LexicalSense,
} from "../word-details";
const source = (entry: LexicalEntry) => DETAIL_SOURCES[entry.source].name;
function rows(details: WordDetails) {
  return cleanLearningDetails(details).entries.flatMap((entry) =>
    entry.senses.map((sense) => ({ entry, sense })),
  );
}
export function EnglishDefinitions({
  details, showProvenance=true, heading=true,
}: {
  heading?:boolean;
  showProvenance?:boolean;
  details: WordDetails | null;
}) {
  if (!details) return null;
  const all = rows(details);
  if (!all.length) return null;
  const concise = all.filter((x) => x.entry.source === "simple");
  const first = (concise.length ? concise : all).slice(0, 3);
  const rest = all.filter((x) => !first.includes(x));
  const render = ({
    entry,
    sense,
  }: {
    entry: LexicalEntry;
    sense: LexicalSense;
  }) => (
    <li key={sense.id}>
      <span className="pos-badge">{formatLearningPOS(entry.pos, sense.tags)}</span>
      <p>{sense.definition}</p>
      {showProvenance&&<small>{entry.word} · {source(entry)}</small>}
    </li>
  );
  return (
    <section className="knowledge-section" aria-label="英文释义">
      {heading&&<h3>英文释义</h3>}
      <ol className="english-definitions">{first.map(render)}</ol>
      {rest.length > 0 && (
        <details>
          <DisclosureSummary>更多英文义项（{rest.length}）</DisclosureSummary>
          <ol className="english-definitions">{rest.map(render)}</ol>
        </details>
      )}
    </section>
  );
}
export function ContextExplanation({
  details,
  sentence,
  note, showProvenance=true,
}: {
  showProvenance?:boolean;
  details: WordDetails | null;
  sentence: string;
  note?: string;
}) {
  const evidence = contextEvidence(details, sentence);
  if(evidence.kind==="uncertain"&&!note)return null;
  return (
    <section
      className="knowledge-section context-explanation"
      aria-label="当前语境"
    >
      <h3>当前语境</h3>
      <p>{evidence.note}</p>
      {evidence.candidates.slice(0, 3).map(({ entry, sense }) => (
        <div key={sense.id}>
          <span className="pos-badge">{formatLearningPOS(entry.pos, sense.tags)}</span>{" "}
          {sense.definition}
          {showProvenance&&<small>{source(entry)}</small>}
        </div>
      ))}
      {note && <p>{note}</p>}
    </section>
  );
}
export function sourceTranslation(
  details: WordDetails | null,
  sentence: string,
) {
  const normalize = (s: string) => s.trim().replace(/\s+/g, " ");
  return details?.entries
    .flatMap((e) => e.senses.flatMap((s) => s.examples))
    .find((x) => normalize(x.text) === normalize(sentence) && validLearningText(x.translation))
    ?.translation;
}
export function DictionaryExamples({
  details, showProvenance=true, excludeText="", excludeTexts=[], heading=true,
}: {
  heading?:boolean;
  showProvenance?:boolean;
  excludeText?:string;
  excludeTexts?:string[];
  details: WordDetails | null;
}) {
  if (!details) return null;
  const all = rows(details)
    .flatMap(({ entry, sense }) =>
      sense.examples.map((example) => ({ entry, sense, example })),
    )
    .filter(
      (x, i, a) => a.findIndex((v) => v.example.text === x.example.text) === i && ![excludeText,...excludeTexts].some(text=>text.trim()===x.example.text.trim()),
    );
  if (!all.length) return null;
  const render = ({ entry, sense, example }: (typeof all)[number]) => (
    <li key={example.text}>
      <blockquote>{example.text}</blockquote>
      <PronounceButton word={example.text} compact controls={false} quietPreparation label="朗读例句" />
      {example.translation && <p lang="zh">{example.translation}</p>}
      {showProvenance&&<small>词典例句 · {source(entry)} · {entry.word}<span className="example-sense">{sense.definition}</span></small>}
    </li>
  );
  return (
    <section className="knowledge-section" aria-label="词典例句">
      {heading&&<h3>词典例句</h3>}
      <ol className="dictionary-examples">{all.slice(0, 3).map(render)}</ol>
      {all.length > 3 && (
        <details>
          <DisclosureSummary>更多词典例句（{all.length - 3}）</DisclosureSummary>
          <ol className="dictionary-examples">{all.slice(3).map(render)}</ol>
        </details>
      )}
    </section>
  );
}
function ConnectionTabs({phrases,derived,onPhrase,showProvenance}:{phrases:{word:string;definition:string;source?:'simple'|'ewn';sourceLabel?:string}[];derived:ReturnType<typeof rows>;onPhrase?:(word:string)=>void;showProvenance:boolean}){
 const available=[...(phrases.length?[{id:'phrases',label:'词组搭配'}]:[]),...(derived.length?[{id:'derived',label:'派生词'}]:[])];
 const [chosen,setChosen]=useState('phrases'),id=useId(),buttons=useRef<(HTMLButtonElement|null)[]>([]);
 const active=available.some(t=>t.id===chosen)?chosen:available[0]?.id;
 if(!available.length)return null;
 return <section className="learning-connections" aria-label="词组与派生关联">{available.length===1?<h4 id={id+'-'+active} className="single-connection-label">{available[0].label}</h4>:<div role="tablist" aria-label="拓展资料分类" className="connection-tabs">{available.map((tab,i)=><button type="button" role="tab" id={id+'-'+tab.id} aria-controls={id+'-panel'} aria-selected={tab.id===active} tabIndex={tab.id===active?0:-1} key={tab.id} ref={node=>{buttons.current[i]=node;}} onClick={()=>setChosen(tab.id)} onKeyDown={event=>{
  const next=event.key==='ArrowRight'?(i+1)%available.length:event.key==='ArrowLeft'?(i+available.length-1)%available.length:event.key==='Home'?0:event.key==='End'?available.length-1:-1;
  if(next>=0){event.preventDefault();setChosen(available[next].id);buttons.current[next]?.focus();}
 }}>{tab.label}</button>)}</div>}<div role={available.length>1?"tabpanel":"region"} id={id+'-panel'} aria-labelledby={id+'-'+active} tabIndex={0} className="connection-content">
 {active==='phrases'?<ul className="connection-phrases">{phrases.map(p=><li key={p.word}><div><strong>{p.word}</strong>{onPhrase&&<button type="button" className="text-button" onClick={()=>onPhrase(p.word)}>收藏短语</button>}</div><p>{p.definition}</p>{showProvenance&&<small>{p.source?DETAIL_SOURCES[p.source].name:p.sourceLabel}</small>}</li>)}</ul>:<div>{derived.map(({entry,sense})=><div className="relation-sense" key={sense.id}><p>{sense.definition}</p><p className="derived-words">{sense.derived.join(' · ')}</p>{showProvenance&&<small>{entry.word} · {source(entry)}</small>}</div>)}</div>}
 </div></section>;
}
export function ExtendedLearning({ details,onPhrase,showProvenance=true,inline=false,chinesePhrases=[] }: { details: WordDetails | null;chinesePhrases?:DictionaryEntry[];onPhrase?:(word:string)=>void;showProvenance?:boolean;inline?:boolean }) {
  if (!details&&!chinesePhrases.length) return null;
  details=cleanLearningDetails(details??{query:chinesePhrases[0]?.word??'',entries:[],lemmas:[]});
  const all = rows(details);
  const relations = all.filter(
    ({ sense }) => sense.synonyms.length || sense.antonyms.length,
  );
  const forms = details.entries
    .flatMap((e) =>
      e.forms.map((f) => ({ ...f, headword: e.word, source: source(e) })),
    )
    .filter(
      (x, i, a) =>
        a.findIndex(
          (v) => v.word === x.word && v.tags.join() === x.tags.join(),
        ) === i,
    );
  const derived = all.filter(({ sense }) => sense.derived.length);
  const roots = [...new Set(details.entries.flatMap((e) => e.related))];
  const frames = all.filter(({ sense }) => sense.frames.length);
  const phraseKey=(word:string)=>word.split(' ').some(w=>/^[A-Z]{2,}$/.test(w))?word:normalizeWord(word);
  const groupedChinese=new Map<string,DictionaryEntry[]>();for(const e of chinesePhrases){const key=phraseKey(e.word),list=groupedChinese.get(key)??[];list.push(e);groupedChinese.set(key,list);}
  const chineseRows=[...groupedChinese.values()].map(entries=>{const word=entries[0].word,model=buildWordPresentation({query:word,entries,lemmas:[],expansions:[],contextMatched:false,contextNote:''},null,'');return {word,definition:model.groups.map(g=>(model.groups.length>1?g.label+' ':'')+g.senses.map(s=>s.gloss).join('；')).join('\n'),sourceLabel:[...new Set(entries.map(e=>e.source??'离线词典'))].join(' / ')};});
  const phrases = [...chineseRows,...details.entries.flatMap((e) => e.phrases ?? [])]
    .filter((x, i, a) => a.findIndex((v) => phraseKey(v.word) === phraseKey(x.word)) === i);
  if (
    !relations.length &&
    !forms.length &&
    !derived.length &&
    !roots.length &&
    !frames.length &&
    !phrases.length
  )
    return null;
  const tags: Record<string, string> = {
    canonical: "原形",
    plural: "复数",
    past: "过去式",
    participle: "分词",
    present: "现在",
    singular: "单数",
    "third-person": "第三人称",
    comparative: "比较级",
    superlative: "最高级",
    positive: "原级",
    Singular: "单数",
  };
  const Container=inline?"section":"details";
  return (
    <Container className="knowledge-section extended-learning">
      {inline?<h3>拓展学习</h3>:<DisclosureSummary>拓展学习</DisclosureSummary>}
      <ConnectionTabs key={details.query} phrases={phrases} derived={derived} onPhrase={onPhrase} showProvenance={showProvenance}/>
      {relations.length > 0 && (
        <details>
          <DisclosureSummary>近义词与反义词</DisclosureSummary>
          <p className="knowledge-note">
            按词典义项分别列出；近义词不表示可以在所有句子中互换。
          </p>
          {relations.map(({ entry, sense }) => (
            <div className="relation-sense" key={sense.id}>
              <p>{sense.definition}</p>
              {sense.synonyms.length > 0 && (
                <p>
                  <b>近义：</b>
                  {sense.synonyms.join(" · ")}
                </p>
              )}
              {sense.antonyms.length > 0 && (
                <p>
                  <b>反义：</b>
                  {sense.antonyms.join(" · ")}
                </p>
              )}
              {showProvenance&&<small>{entry.word} · {source(entry)}</small>}
            </div>
          ))}
        </details>
      )}
      {forms.length > 0 && (
        <section>
          <h4>词形变化</h4>
          <dl className="word-forms">
            {forms.map((f, i) => (
              <div key={i}>
                <dt>
                  {f.tags.map((t) => Object.hasOwn(tags,t)?tags[t]:undefined).filter(Boolean).join(" · ") || "词典词形"}
                </dt>
                <dd>
                  {f.word}
                  {normalizeWord(f.headword) !==
                    normalizeWord(details.query) && (
                    <small>词头：{f.headword}</small>
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}
      {roots.length>0&&<details><DisclosureSummary>词源关联</DisclosureSummary><p>{roots.join(' · ')}</p>{showProvenance&&<small>Wiktionary 词源链接；不作为词根拆解或构词解释。</small>}</details>}
      {frames.length > 0 && (
        <details>
          <DisclosureSummary>语法与常见用法</DisclosureSummary>
          <p className="knowledge-note">
            词典句型中的 ---- 代表动词位置，不是学习例句。
          </p>
          {frames.map(({ entry, sense }) => (
            <div className="relation-sense" key={sense.id}>
              <p>{sense.definition}</p>
              <ul>
                {sense.frames.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
              {showProvenance&&<small>{source(entry)}</small>}
            </div>
          ))}
        </details>
      )}
    </Container>
  );
}
export function DictionarySources({ word }: { word: string }) {
  const encoded = encodeURIComponent(word),references=dictionaryReferences(word);
  return (
    <details className="knowledge-section dictionary-sources">
      <DisclosureSummary>词典出处与版权</DisclosureSummary>
      <p>
        中文：维基词典贡献者 · CC BY-SA 4.0。英文：Simple / English
        Wiktionary（CC BY-SA 4.0）、Open English Wordnet / Princeton WordNet（CC
        BY 4.0 与原署名）。
      </p>
      <a href="/word-details/NOTICE.md" target="_blank" rel="noreferrer">
        扩展词库许可与来源
      </a>
      <a href="/dictionary/NOTICE.md" target="_blank" rel="noreferrer">
        中文词库许可与来源
      </a>
      <a href="/dictionary/reliable-zh-v0353.json" target="_blank" rel="noreferrer">原文中文补充、版本与逐条归属（CC BY-SA 4.0）</a>
      {word.trim()&&<div className="dictionary-links">
        <a
          href={`https://zh.wiktionary.org/wiki/Special:Search?search=${encoded}`}
          target="_blank"
          rel="noreferrer"
        >
          维基词典检索
        </a>
        <a
          href={`https://simple.wiktionary.org/wiki/Special:Search?search=${encoded}`}
          target="_blank"
          rel="noreferrer"
        >
          Simple Wiktionary 检索
        </a>
        <a
          href="https://www.oxfordlearnersdictionaries.com/"
          target="_blank"
          rel="noreferrer"
        >
          牛津查询首页（需联网） <Icon name="arrow" size={13}/>
        </a>
        <a
          href={references.cambridge.url}
          target="_blank"
          rel="noreferrer"
        >
          剑桥查询入口（需联网） <Icon name="arrow" size={13}/>
        </a>
        <a href={references.youdao.url} target="_blank" rel="noreferrer">有道查询首页（需联网） <Icon name="arrow" size={13}/></a>
      </div>}
      <p>IPA 地区与来源随各词条保存；相同音标不表示共用声线。外部入口仅在点击后联网。未核实具体词条时打开查询首页，需手动输入单词；不读取或缓存商业词典正文和音频。</p>
    </details>
  );
}
