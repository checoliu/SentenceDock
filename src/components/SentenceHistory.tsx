import {DisclosureSummary} from './DisclosureSummary';
import {Fragment,useState,useEffect,useRef,useMemo} from 'react';
import type {HistorySentence} from '../sentence-history';
import {groupHistory,type HistoryGroup} from '../history-groups';
import {tokenize} from '../domain';
import type {Selection} from './Reader';
import {useSpeechPreparation} from "../speech/use-preparation";
import {WordButton} from './WordButton';
import {PronounceButton} from './PronounceButton';
export interface HistoryActions {capacity?:{limit:number;blocked:boolean;latestUnstored:string};rows:HistorySentence[];selectedId:string|null;draftText?:string;onPick:(id:string|null)=>void;onEdit:(id:string,text:string)=>void;onDelete:(id:string)=>void;onClear:()=>void;onSave:(row:HistorySentence)=>Promise<boolean>;onSelect:(selection:Selection)=>void;onSplit?:(id:string)=>boolean;onMerge?:(ids:string[])=>boolean;onGroup?:(ids:string[],groupId?:string)=>void;onUndo?:()=>boolean;onBoundary?:()=>void}
function initialMode(){try{return localStorage.getItem('sentence-dock.dplus-mode.v1')==='continuous'?'continuous':'segments';}catch{return 'segments';}}
export function SentenceHistory(props:HistoryActions){
 const [page,setPage]=useState(0);
 const [query,setQuery]=useState(''),[editing,setEditing]=useState<string|null>(null),[draft,setDraft]=useState(''),[message,setMessage]=useState(''),[confirmClear,setConfirmClear]=useState(false),[mode,setMode]=useState(initialMode);
 const target=props.rows.find(r=>r.id===props.selectedId)??props.rows.find(r=>r.quality!=="fragment");
 const prepareText=target?.text??props.draftText??"";
 const keywords=tokenize(props.draftText&&!props.selectedId?props.draftText:prepareText).filter(t=>t.word&&t.text.length>=4).slice(0,2).map(t=>t.text);
 useSpeechPreparation(keywords,target?.text);
 const matching=useMemo(()=>[...props.rows].sort((a,b)=>a.capturedAt-b.capturedAt||(a.order??0)-(b.order??0)).filter(row=>(row.text+' '+row.source).toLowerCase().includes(query.toLowerCase())),[props.rows,query]);
 const pageCount=Math.max(1,Math.ceil(matching.length/50)),activePage=Math.min(page,pageCount-1),visible=matching.slice(activePage*50,(activePage+1)*50);
 const priorGroups=useRef<HistoryGroup[]>([]);
 const usedKeys=new Set<string>();
 const stabilize=(rows:HistorySentence[])=>groupHistory(rows).map(group=>{
  const old=priorGroups.current.find(old=>!usedKeys.has(old.id)&&old.sentences.some(row=>group.sentences.some(next=>next.id===row.id)));
  let id=old?.id??group.id;while(usedKeys.has(id))id+='-split';usedKeys.add(id);return {...group,id};
 });
 const groups=stabilize(visible.filter(row=>row.quality!=='fragment'));
 const pending=stabilize(visible.filter(row=>row.quality==='fragment'));
 useEffect(()=>{priorGroups.current=[...groups,...pending];});

 function copy(text:string){if(!navigator.clipboard){setMessage('复制未获允许，可选择文本复制。');return;}void navigator.clipboard.writeText(text).then(()=>setMessage('已复制句子')).catch(()=>setMessage('复制未获允许，可选择文本复制。'));}
 const renderGroups=(items:HistoryGroup[])=>items.map((group,groupIndex)=><section className="history-paragraph" key={group.id} aria-label={'学习片段 '+(groupIndex+1)}>
   {mode==='segments'&&<span className="paragraph-index">片段 {groupIndex+1}</span>}
   {group.sentences.map(row=>{const selected=props.selectedId===row.id;const ordered=items.flatMap(g=>g.sentences),at=ordered.findIndex(r=>r.id===row.id),previous=ordered[at-1];return <div data-sentence-id={row.id} className={'sentence-wrapper '+(selected?'history-selected':'')} key={row.id}>    {selected?<span className="history-text history-main-text">{tokenize(row.text).map((token,i)=>token.word?<WordButton key={i} className="word-token" word={token.text} sentence={row.text} aria-label={'学习字幕单词 '+token.text} onClick={()=>props.onSelect({word:token.text,sentence:row.text,sourceTitle:row.source})}>{token.text}</WordButton>:<Fragment key={i}>{token.text}</Fragment>)}</span>:<button className="history-text history-main-text" onClick={()=>props.onPick(row.id)}>{row.text}</button>}{row.needsReview&&<span className="quality-mark">待核对</span>}{' '}
    {selected&&<div className="sentence-tools"><PronounceButton word={row.text} compact label="朗读" controls={false}/>
     {editing===row.id&&<label>校正英文（换行可人工拆句）<textarea aria-label="校正历史句子" value={draft} maxLength={600} onChange={e=>setDraft(e.target.value)}/><button type="button" className="text-button" disabled={!draft.trim()} onClick={()=>{props.onEdit(row.id,draft);setEditing(null);}}>保存校正</button></label>}
     <div className="pip-actions"><button type="button" className="text-button" aria-label="开始点词学习" onClick={e=>e.currentTarget.closest('[data-sentence-id]')?.querySelector<HTMLButtonElement>('.word-token')?.focus()}>点词</button><button className="text-button" onClick={()=>void props.onSave(row).then(ok=>setMessage(ok?'句子已收藏到我的句子':'收藏失败，请检查本地存储。'))}>收藏句子</button><button className="text-button" onClick={()=>{setDraft(row.text);setEditing(row.id);}}>校正</button><button className="text-button" onClick={()=>copy(row.text)}>复制</button></div>
     <details className="sentence-detail"><DisclosureSummary aria-label="整理与识别详情">更多</DisclosureSummary><div className="pip-actions"><button className="text-button" onClick={()=>props.onDelete(row.id)}>移除临时句子</button>{props.onSplit&&<button className="text-button" onClick={()=>setMessage(props.onSplit!(row.id)?'已拆句':'无法拆句：请检查换行、标点及暂存容量')}>按换行或标点拆句</button>}{previous&&props.onMerge&&<button className="text-button" onClick={()=>setMessage(props.onMerge!([previous.id,row.id])?'已合并句子':'不同来源/说话者或长度超限，未合并')}>与上句合句</button>}{previous&&props.onGroup&&<button className="text-button" onClick={()=>props.onGroup!([previous.id,row.id],previous.groupId??'g-'+previous.id)}>与上句合段</button>}{props.onGroup&&<button className="text-button" onClick={()=>props.onGroup!([row.id])}>单独成段</button>}</div>
      <p>{new Date(row.capturedAt).toLocaleTimeString('zh-CN')} · {Math.round(row.confidence)}% · {row.source}</p><p>{row.mergeReason??'原始识别'}</p><pre>{row.original}</pre>{row.fragments?.map(fragment=><small key={fragment.id}>{new Date(fragment.firstSeen).toLocaleTimeString('zh-CN')}–{new Date(fragment.lastSeen).toLocaleTimeString('zh-CN')} · {fragment.raw}</small>)}
     </details>
    </div>}</div>;})}
  </section>);
 return <section className="capture-card history-panel dplus-history" aria-label="识别历史" onKeyDown={e=>{if(e.key==="Escape"&&!e.nativeEvent.isComposing&&e.keyCode!==229&&!e.defaultPrevented){const open=[...e.currentTarget.querySelectorAll<HTMLDetailsElement>("details[open]")];const summary=open.find(d=>d.contains(document.activeElement))?.querySelector<HTMLElement>("summary");setEditing(null);open.forEach(d=>d.removeAttribute("open"));summary?.focus({preventScroll:true});}}}>
  <div className="capture-title"><h2>字幕摘录</h2><span className="temporary-history-label">本次暂存 · {props.rows.length}条</span></div>
  <div className="dplus-toolbar"><label>阅读模式<select aria-label="字幕阅读模式" value={mode} onChange={event=>{const value=event.target.value;setMode(value);try{localStorage.setItem('sentence-dock.dplus-mode.v1',value);}catch{setMessage('阅读偏好未能保存，本次切换仍有效。');}}}><option value="segments">智能分段</option><option value="continuous">连续阅读</option></select></label><input type="search" aria-label="搜索识别历史" placeholder="搜索本次句子" value={query} onChange={e=>{setQuery(e.target.value);setPage(0);}}/></div>
  {props.capacity?.blocked&&<div role="alert"><p>暂存已达{props.capacity.limit}条，后续字幕未暂存。请先导出留存，再清理后继续；旧记录未被容量淘汰。</p>{props.capacity.latestUnstored&&<details><DisclosureSummary>最近未暂存字幕</DisclosureSummary><p>{props.capacity.latestUnstored}</p></details>}</div>}
  {props.rows.length>0&&<div className="history-pagination" aria-label="字幕历史分页">
   <button type="button" className="text-button" disabled={activePage===0} onClick={()=>setPage(activePage-1)}>上一页</button>
   <span>{activePage+1} / {pageCount} · {matching.length}条</span>
   <button type="button" className="text-button" disabled={activePage>=pageCount-1} onClick={()=>setPage(activePage+1)}>下一页</button>
   <button type="button" className="text-button" onClick={()=>setPage(pageCount-1)}>最新</button>
   <button type="button" className="text-button" onClick={()=>{
    try{const url=URL.createObjectURL(new Blob([JSON.stringify({format:'sentence-dock-session-subtitles',exportedAt:new Date().toISOString(),rows:props.rows})],{type:'application/json'}));
    const a=document.createElement('a');a.href=url;a.download='sentence-dock-session-subtitles.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
    catch{setMessage('导出失败，请检查浏览器下载权限。');}
   }}>导出本次字幕</button>
  </div>}
  <div className="pip-actions history-organize"><button className="text-button" onClick={()=>props.onPick(null)}>学习当前字幕</button>{props.onBoundary&&<button className="text-button" onClick={props.onBoundary}>开始新片段</button>}{props.onUndo&&<button className="text-button" onClick={()=>setMessage(props.onUndo!()?'已撤销修改':'没有可撤销的修改')}>撤销修改</button>}<button className="text-button" disabled={!props.rows.length} onClick={()=>setConfirmClear(true)}>清空本次历史</button></div>
  {confirmClear&&<div role="alert"><p>仅清除临时识别历史，已收藏句子保留。</p><button className="text-button" onClick={()=>{props.onClear();setConfirmClear(false);}}>确认清空本次历史</button><button className="text-button" onClick={()=>setConfirmClear(false)}>取消</button></div>}
  {!groups.length&&<p>暂无完整句子</p>}
  {props.draftText&&<details className="pending-fragment"><DisclosureSummary>正在拼接未完成片段</DisclosureSummary><p>{props.draftText}</p></details>}
  <div className={'dplus-text '+(mode==='continuous'?'continuous-text':'segmented-text')}>{renderGroups(groups)}</div>
  {pending.length>0&&<details className="pending-records"><DisclosureSummary>待确认片段 · {pending.reduce((n,g)=>n+g.sentences.length,0)}</DisclosureSummary><div className={'dplus-pending '+(mode==='continuous'?'continuous-text':'segmented-text')}>{renderGroups(pending)}</div></details>}
  <details className="history-privacy"><DisclosureSummary>历史保留与权限</DisclosureSummary><p>本次内存最多5000条 / 30分钟，刷新清除；只有主动收藏才保存到句子本。不保存或上传画面，不建立完整影视字幕库。</p></details>
  {message&&<p role="status">{message}</p>}
 </section>;
}
