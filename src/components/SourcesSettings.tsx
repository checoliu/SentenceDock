import{sourceReferenceURL}from'../dictionary-references';
import {DisclosureSummary} from './DisclosureSummary';
import {DictionarySources} from './WordKnowledge';
import {DETAIL_SOURCES,lexicalPOS} from '../word-details';
import type {SenseCorrection} from '../sense-corrections';
import type {LearningSourcesContext} from '../learning-sources';
export function SourcesSettings({context}:{context:LearningSourcesContext|null}){
 const precision=context?.dictionaryReview?.precision;
 const firstIdentities=new Set([...(precision?.core??[]),...(precision?.common??[]),...(precision?.special??[])].find(g=>g.concepts.length)?.concepts[0].senses.map(s=>s.sourceIdentity));
 const firstEvidence=context?.dictionaryReview?.evidence?.filter(e=>firstIdentities.has(e.sourceRecordIdentity))??[];
 const statusLabel={verified:'已核验',partiallyVerified:'部分核验',unverified:'未核验',conflicting:'来源冲突',unresolved:'关联待核对',notLicensed:'未获授权'};
 const corrections=new Map<string,Extract<SenseCorrection,{reviewMethod:string}>>();
 if(precision)for(const group of [...precision.core,...precision.common,...precision.special])for(const sense of group.senses){
  const correction=sense.sourceCorrection;
  if(correction&&'reviewMethod' in correction)corrections.set(correction.id,correction);
 }
 return <article id="learning-sources" tabIndex={-1} className="data-card learning-sources" aria-label="资料与来源">
  <h2>资料与来源</h2>
  <p>中文、英文释义和音标使用本机词库，手动笔记独立保存。商业词典仅提供官方查询入口。</p>
  {context&&<section aria-label="当前词条来源"><h3>{context.selection.word}</h3><dl><dt>来源标题</dt><dd>{context.selection.sourceTitle||'未填写'}</dd><dt>来源句子</dt><dd>{context.selection.sentence||'未填写'}</dd>{context.savedSentence!==undefined&&(context.savedSentence!==context.selection.sentence||context.savedTitle!==context.selection.sourceTitle)&&<><dt>收藏关联</dt><dd>{context.savedTitle}<blockquote>{context.savedSentence}</blockquote></dd></>}<dt>中文词典记录</dt><dd>{context.citation}</dd></dl>
   {context.dictionaryReview&&<details className="source-meaning-records"><DisclosureSummary>中文源义与审核记录</DisclosureSummary><p>以下为查询来源资料，不等同已确认的常用释义。未核实部分不进入默认释义；原始标签仅供核对。</p>
    {context.dictionaryReview.selection&&<p>本句选义：{({confirmed:'来源支持的确认',candidate:'候选，未确定唯一义',insufficientEvidence:'证据不足',sourceConflict:'来源冲突，待核对',missingSense:'暂无可用中文候选'})[context.dictionaryReview.selection.status]}</p>}
    {firstEvidence.length>0&&<section aria-label="当前首项证据"><h4>当前首项证据</h4><p>内容来源与项目核验分别记录；英美音标须分别核对。默认首义不等于已确认本句词义。</p><ul>{firstEvidence.map(e=><li key={e.sourceRecordIdentity}><p>内容来源：<>{sourceReferenceURL(e.contentProvenance.source)?<a href={sourceReferenceURL(e.contentProvenance.source)!} target="_blank" rel="noreferrer">内容来源资料</a>:<span>{e.contentProvenance.source}</span>}</> · {e.contentProvenance.license}</p><p>中文：{e.displayMeaning} · {statusLabel[e.verificationStatus.translation]}</p>{e.englishDefinition&&<p lang="en">{e.englishDefinition}</p>}{e.senseKey.kind==='synset'&&<small>PWN3 概念：{e.senseKey.value}（不是外部词典细义 ID）</small>}{e.editorialDerivation&&<p>项目定义校对：{e.editorialDerivation.reason}</p>}{e.verificationReference.length>0&&<p>核验参考：{e.verificationReference.map((r,i)=><a key={r.url+String(i)} href={r.url} target="_blank" rel="noreferrer">原定义核对{String(i+1)} </a>)}（仅对应本条范围，不代表整词认证）</p>}</li>)}</ul></section>}
    {context.dictionaryReview.precision.review.length>0&&<section aria-label="待核对词义"><h4>待核对（不作为确认释义）</h4>{context.dictionaryReview.precision.review.map(c=><div key={c.id}><p>{c.text}</p><small>{c.reason}</small></div>)}</section>}
    {corrections.size>0&&<section aria-label="项目校对译文"><h4>项目校对译文</h4><p>译文依据下列英文定义。原始中文和数据许可仍可核对。</p>
      <ul>{[...corrections.values()].map(c=><li key={c.id}><p>{c.correctedMeaning}</p><p lang="en">{c.sourceDefinition}</p><p>原译 {c.originalMeaning} · <a href={c.sourceId} target="_blank" rel="noreferrer">词义来源</a></p></li>)}</ul>
    </section>}
    <details><DisclosureSummary>全部中文查询记录（含来源）</DisclosureSummary><pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{JSON.stringify(context.dictionaryReview.result.entries,null,2)}</pre></details>
   </details>}
   {Boolean(context.unscopedIPA?.length)&&<p>原词库未标地区：{context.unscopedIPA!.join(" / ")}（不据此区分英美）</p>}
   {context.details?.pronunciations?.length?<details><DisclosureSummary>地区音标补充 · 当前词形</DisclosureSummary>{context.details.pronunciations.map((p,i)=><p key={i}>{p.accent==='us'?'美音':p.accent==='gb'?'英音':'未标地区'} {p.ipa} · {lexicalPOS(p.pos)} · {DETAIL_SOURCES[p.source as keyof typeof DETAIL_SOURCES]?.name??p.source} {p.tags.join(' / ')} {p.reading}<br/><a href={p.sourceUrl} target="_blank" rel="noreferrer">原始来源</a> · {p.license}{p.raw&&<> · 原始音素：{p.raw}</>}</p>)}</details>:null}
   {context.details?.entries.map((entry,i)=><details key={i}><DisclosureSummary>{entry.word} · {lexicalPOS(entry.pos)} · {DETAIL_SOURCES[entry.source].name}</DisclosureSummary>
    {entry.pronunciations.map((p,j)=><p key={j}>{p.accent==='us'?'美音':p.accent==='gb'?'英音':'未标地区'} {p.ipa} · {DETAIL_SOURCES[p.source as keyof typeof DETAIL_SOURCES]?.name??DETAIL_SOURCES[entry.source].name} {(p.tags??[]).join(' / ')}</p>)}
    {entry.senses.map(s=><div key={s.id}><p>{s.definition}</p>{s.examples.map((example,j)=><div key={j}><blockquote>{example.text}</blockquote>{example.translation&&<p lang="zh">{example.translation}</p>}</div>)}</div>)}
    <details><DisclosureSummary>原始词条记录</DisclosureSummary><pre style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{JSON.stringify(entry,null,2)}</pre></details>
   </details>)}
  </section>}
  <DictionarySources word={context?.selection.word??''}/>
  <p><a href="/dictionary/manifest.json" target="_blank" rel="noreferrer">中文索引版本</a> · <a href="/word-details/manifest.json" target="_blank" rel="noreferrer">扩展索引版本</a></p>
  <p>界面图标：Hugeicons Free Stroke Rounded · MIT · <a href="/licenses/hugeicons-react-MIT.txt" target="_blank" rel="noreferrer">React 许可</a> · <a href="/licenses/hugeicons-core-free-icons-MIT.txt" target="_blank" rel="noreferrer">图标许可</a></p>
 </article>;
}
