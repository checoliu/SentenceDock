import {useState} from 'react';
import type {HistorySentence} from '../sentence-history';
import type {Selection} from './Reader';
import {SubtitleSentence} from './SubtitleSentence';
import {PronounceButton} from './PronounceButton';
export interface HistoryActions {rows:HistorySentence[];selectedId:string|null;onPick:(id:string|null)=>void;onEdit:(id:string,text:string)=>void;onDelete:(id:string)=>void;onClear:()=>void;onSave:(row:HistorySentence)=>Promise<boolean>;onSelect:(selection:Selection)=>void}
export function SentenceHistory(props:HistoryActions){
 const [query,setQuery]=useState(''),[editing,setEditing]=useState<string|null>(null),[draft,setDraft]=useState(''),[message,setMessage]=useState(''),[confirmClear,setConfirmClear]=useState(false);
 const rows=props.rows.filter(row=>(row.text+' '+row.source).toLowerCase().includes(query.toLowerCase()));
 return <section className="capture-card history-panel" aria-label="识别历史"><div className="capture-title"><h2>识别历史</h2><span>{props.rows.length}/60</span></div>
  <p className="capture-help">本次页面内存 · 最多60条短句 / 30分钟；刷新即清除。只摘录有权使用的学习资料，收藏才进入句子本。</p>
  <label className="sr-only" htmlFor="history-search">搜索识别历史</label><input id="history-search" placeholder="搜索本次句子" value={query} onChange={e=>setQuery(e.target.value)}/>
  <div className="pip-actions"><button className="text-button" onClick={()=>props.onPick(null)}>学习当前字幕</button><button className="text-button" disabled={!props.rows.length} onClick={()=>setConfirmClear(true)}>清空本次历史</button></div>
  {confirmClear&&<div role="alert"><p>仅清除临时识别历史，已收藏句子保留。</p><button className="text-button" onClick={()=>{props.onClear();setConfirmClear(false);}}>确认清空本次历史</button><button className="text-button" onClick={()=>setConfirmClear(false)}>取消</button></div>}
  {!rows.length&&<p>暂无可靠识别句子；共享后会保留稳定结果。</p>}
  <ol className="history-list">{rows.map(row=><li key={row.id} className={props.selectedId===row.id?'history-selected':''}>
   <div className="history-meta"><time>{new Date(row.capturedAt).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',second:'2-digit'})}</time><span>{row.needsReview?'待核对':'已稳定'} · {Math.round(row.confidence)}%</span></div>
   <button className="history-text" onClick={()=>props.onPick(row.id)}>{row.text}</button>
   {props.selectedId===row.id&&<><SubtitleSentence subtitle={{text:row.text,frozen:true,sourceTitle:row.source}} onSelect={props.onSelect}/><PronounceButton word={row.text} compact/></>}
   {editing===row.id&&<label>校正英文<textarea aria-label="校正历史句子" value={draft} maxLength={600} onChange={e=>setDraft(e.target.value)}/><button type="button" className="text-button" disabled={!draft.trim()} onClick={()=>{props.onEdit(row.id,draft);setEditing(null);}}>保存校正</button></label>}
   <div className="pip-actions"><button className="text-button" onClick={()=>void props.onSave(row).then(ok=>setMessage(ok?'句子已收藏到我的句子':'收藏失败，请检查本地存储。'))}>收藏句子</button><button className="text-button" onClick={()=>{setDraft(row.text);setEditing(row.id);}}>校正</button><button className="text-button" onClick={()=>{if(!navigator.clipboard){setMessage('复制未获允许，可选择文本复制。');return;}void navigator.clipboard.writeText(row.text).then(()=>setMessage('已复制句子')).catch(()=>setMessage('复制未获允许，可选择文本复制。'));}}>复制</button><button className="text-button" onClick={()=>props.onDelete(row.id)}>移除临时句子</button></div>
   <details><summary>原始识别与来源</summary><p>{row.original}</p><small>{row.source}</small></details>
  </li>)}</ol>{message&&<p role="status">{message}</p>}
 </section>;
}
