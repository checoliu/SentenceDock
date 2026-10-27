import {DisclosureSummary} from './DisclosureSummary';
import type {AIResult} from '../ai/client';
import type {WordSuggestion} from '../ai/protocol';
export function ContextExplanation({result}:{result:AIResult<WordSuggestion>}){
 const context=result.context;if(!context)return <>{result.value&&<><p>{result.value.pos} · {result.value.form} · 原形 {result.value.lemma}</p><p>{result.value.meaning_zh}</p><p>{result.value.explanation_zh}</p>{result.value.uncertain&&<p>语义不确定，保留候选。</p>}</>}</>;
 const groups=new Map<string,string[]>();for(const c of context.candidates.filter(c=>c.glossZh&&!c.span)){const senses=groups.get(c.pos)??[];if(!senses.includes(c.glossZh))senses.push(c.glossZh);groups.set(c.pos,senses);}
 return <>{groups.size>0&&<div aria-label="离线中文词义"><h3>离线中文释义</h3>{[...groups].map(([pos,meanings])=><div key={pos}><strong>{pos}</strong><p>{meanings.slice(0,3).join('；')}</p>{meanings.length>3&&<details><DisclosureSummary>其余 {meanings.length-3} 项</DisclosureSummary>{meanings.slice(3).map((g,i)=><p key={i}>{g}</p>)}</details>}</div>)}</div>}
 {context.truncated&&<p role="status">来源共有 {context.sourceCount} 项，本页按词性保留256项；未穷尽来源，不作确定选义，原词典未改变。</p>}<h3>当前句中的意思</h3>{context.uncertain?<p role="status">无法可靠确定，保留候选。{context.reason}</p>:<><p>{result.value?.meaning_zh}</p><small>{context.translationSource==='dictionary'?'AI 从真实词典义项选取，语境仍需核对':'AI 译文 · 基于英文词典义项，非词典中文'}</small>{context.selected.some(c=>c.span)&&<p>词组：{context.selected.filter(c=>c.span).map(c=>c.lemma).join(' / ')}</p>}</>}
 {result.usage?.state!=='verified'&&<p>词形或句法仍不确定；不据此推测读音。</p>}
 {context.quote&&<details><DisclosureSummary>上下文证据</DisclosureSummary><blockquote>{context.quote}</blockquote></details>}
 {context.selected.some(c=>c.examples.length)&&<details><DisclosureSummary>来源例句</DisclosureSummary>{context.selected.flatMap(c=>c.examples.slice(0,1)).map((s,i)=><p key={i}>{s}</p>)}</details>}
 <details><DisclosureSummary>候选与来源（{context.candidates.length} 项）</DisclosureSummary>{context.omitted>0&&<p>本次模型提示未包含 {context.omitted} 项；以下保留可供核对的候选，原词典不变。</p>}{context.candidates.map(c=><p key={c.id}><code>{c.id}</code> · {c.lemma} · {c.pos} · {c.glossZh||c.definition} <a href={c.sources[0]?.url} target="_blank" rel="noreferrer">来源</a> · {c.sources[0]?.license}</p>)}</details></>;
}
