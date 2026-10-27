import {DisclosureSummary} from './DisclosureSummary';
import {useRef,useState} from 'react';
import {validateSentences,type SavedSentence} from '../sentence-store';
import {SubtitleSentence} from './SubtitleSentence';
import {PronounceButton} from './PronounceButton';
import type {Selection} from './Reader';
export function SentenceBook({rows,onSave,onDelete,onSelect,onImport}:{rows:SavedSentence[];onSave:(row:SavedSentence)=>Promise<boolean>;onDelete:(id:string)=>Promise<boolean>;onSelect:(s:Selection)=>void;onImport:(value:unknown)=>Promise<boolean>}){
 const [query,setQuery]=useState(''),[draft,setDraft]=useState<SavedSentence|null>(null),[remove,setRemove]=useState<string|null>(null),[message,setMessage]=useState(''),[preview,setPreview]=useState<unknown>(null);const file=useRef<HTMLInputElement>(null);
 function backup(){const url=URL.createObjectURL(new Blob([JSON.stringify({version:1,sentences:rows})],{type:'application/json'}));const link=document.createElement('a');link.href=url;link.download='sentence-dock-sentences.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 return <section className="wide-view sentence-book"><div className="view-title"><h1>我的句子</h1><span>{rows.length}/1000</span></div>
 <input aria-label="搜索我的句子" placeholder="搜索英文、中文或来源" value={query} onChange={e=>setQuery(e.target.value)}/>
 <div className="pip-actions"><button className="text-button" onClick={backup}>导出句子本</button><button className="text-button" onClick={()=>file.current?.click()}>导入句子本</button><input ref={file} type="file" hidden accept=".json" onChange={async e=>{const value=e.target.files?.[0];try{if(!value)return;if(value.size>2*1024*1024)throw Error('文件超过2MiB');const parsed=JSON.parse(await value.text());const rows=validateSentences(parsed);setPreview({version:1,sentences:rows});setMessage('已校验 '+rows.length+' 条句子，确认后合并。');}catch(error){setMessage(error instanceof Error?error.message:'备份读取失败。');}finally{e.target.value='';}}}/></div>
 {preview!==null&&<div className="import-preview"><button className="button primary" onClick={()=>void onImport(preview).then(ok=>{if(ok){setPreview(null);setMessage('句子已合并，已有较新修改保留');}else setMessage('句子备份未导入。');})}>确认合并句子</button><button className="text-button" onClick={()=>setPreview(null)}>取消导入句子</button></div>}
 {!rows.length&&<p className="large-empty">还没有收藏句子。可在阅读空间摘句，或从字幕识别历史中挑选。</p>}
 {rows.filter(row=>(row.text+' '+row.translation+' '+row.source).toLowerCase().includes(query.toLowerCase())).map(row=><article className="capture-card saved-sentence" key={row.id}>
  <SubtitleSentence subtitle={{text:row.text,frozen:true,sourceTitle:row.source}} onSelect={onSelect}/>{row.translation&&<p lang="zh">{row.translation}</p>}<PronounceButton word={row.text} compact/>
  <div className="history-meta"><span>{row.status==='mastered'?'已掌握':row.status==='learning'?'学习中':'待学习'}</span><time>{new Date(row.createdAt).toLocaleDateString('zh-CN')}</time></div>
  {row.words.length>0&&<p>关联生词：{row.words.join(' · ')}</p>}
  <div className="pip-actions"><button className="text-button" onClick={()=>setDraft({...row})}>编辑句子</button><button className="text-button" onClick={()=>setRemove(row.id)}>删除收藏句子</button></div>
  {remove===row.id&&<div role="alert">删除此句不会删除关联生词。<button className="text-button" onClick={()=>void onDelete(row.id).then(ok=>{if(ok)setRemove(null);})}>确认删除句子</button><button className="text-button" onClick={()=>setRemove(null)}>取消</button></div>}
  <details><DisclosureSummary>原始英文</DisclosureSummary><p>{row.original}</p></details>
 </article>)}
 {draft&&<form className="capture-card" onSubmit={e=>{e.preventDefault();void onSave({...draft,updatedAt:Date.now()}).then(ok=>{if(ok)setDraft(null);});}}><h2>编辑收藏句子</h2><label>正确英文<textarea aria-label="正确英文" maxLength={600} required value={draft.text} onChange={e=>setDraft({...draft,text:e.target.value})}/></label><label>中文翻译（手动填写）<textarea aria-label="句子中文翻译" maxLength={2000} value={draft.translation} onChange={e=>setDraft({...draft,translation:e.target.value})}/></label><label>来源<input maxLength={200} value={draft.source} onChange={e=>setDraft({...draft,source:e.target.value})}/></label><label>掌握状态<select aria-label="句子掌握状态" value={draft.status} onChange={e=>setDraft({...draft,status:e.target.value as SavedSentence['status']})}><option value="new">待学习</option><option value="learning">学习中</option><option value="mastered">已掌握</option></select></label><div className="pip-actions"><button className="button primary">保存句子</button><button type="button" className="text-button" onClick={()=>setDraft(null)}>取消编辑</button></div></form>}
 {message&&<p role="status">{message}</p>}
 </section>;
}
