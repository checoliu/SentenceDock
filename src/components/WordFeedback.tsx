import {useEffect,useId,useState,type RefObject} from 'react';
import {appendFeedback,readFeedback,serializeFeedback,FEEDBACK_KEY,FEEDBACK_TYPES,type FeedbackContext,type FeedbackType} from '../local-feedback';
import {Icon} from './Icon';
import {DisclosureSummary} from './DisclosureSummary';

export function WordFeedback({context,sentence,dialogRef}:{context:FeedbackContext;sentence:string;dialogRef?:RefObject<HTMLDialogElement|null>}){
 const id=useId(),[type,setType]=useState<FeedbackType>('meaning'),[note,setNote]=useState(''),[include,setInclude]=useState(false),[error,setError]=useState(''),[saved,setSaved]=useState(false);
 function save(){
  try{appendFeedback({type,note,context,...(include&&sentence.trim()?{sentence}:{})});setError('');setSaved(true);}
  catch(e){setError(e instanceof Error?e.message:'反馈未保存，请重试。');}
 }
 const fields=<>
  <p className="knowledge-note">仅保存在本机，不会修改词典。可在「数据与设置」导出给维护者。</p>
  <label htmlFor={id+'-type'}>问题类型</label><select id={id+'-type'} value={type} onChange={e=>{setType(e.target.value as FeedbackType);setSaved(false);}}>{Object.entries(FEEDBACK_TYPES).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select>
  <label htmlFor={id+'-note'}>问题说明</label><textarea id={id+'-note'} rows={2} maxLength={2000} placeholder="哪里不合适？可选填。" value={note} onChange={e=>{setNote(e.target.value);setSaved(false);}}/>
  {sentence.trim()&&<label className="feedback-sentence"><input type="checkbox" checked={include} onChange={e=>{setInclude(e.target.checked);setSaved(false);}}/>附上当前句子（仅本地保存）</label>}
  {include&&<p className="feedback-selected-sentence" lang="en">{sentence}</p>}
  <button type="button" className="text-button" onClick={save} disabled={saved}>保存本地反馈</button>
  {saved&&<p role="status">已保存在本机，可在设置中导出。</p>}{error&&<p role="alert">{error}</p>}
 </>;
 if(!dialogRef)return <details className="word-feedback"><DisclosureSummary>反馈这个词的问题</DisclosureSummary>{fields}</details>;
 return <dialog ref={dialogRef} className="word-feedback-dialog" aria-labelledby={id+'-heading'}
  onKeyDown={event=>{if(event.key==='Escape')event.stopPropagation();if(event.key==='Enter'&&event.target instanceof HTMLInputElement)event.preventDefault();}}>
  <header><h3 id={id+'-heading'}>反馈这个词的问题</h3><button type="button" className="icon-button" aria-label="关闭反馈" autoFocus onClick={()=>dialogRef.current?.close()}><Icon name="close" size={18}/></button></header>
  {fields}
 </dialog>;
}
export function FeedbackSettings(){
 const[count,setCount]=useState(0),[error,setError]=useState('');
 useEffect(()=>{function refresh(){try{setCount(readFeedback().length);setError('');}catch(e){setError(e instanceof Error?e.message:'反馈读取失败。');}}
  const storage=(e:StorageEvent)=>{if(e.key===FEEDBACK_KEY||e.key===null)refresh();};refresh();window.addEventListener('sentence-dock-feedback-changed',refresh);window.addEventListener('storage',storage);
  return()=>{window.removeEventListener('sentence-dock-feedback-changed',refresh);window.removeEventListener('storage',storage);};
 },[]);
 function download(){try{const url=URL.createObjectURL(new Blob([serializeFeedback()],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=`sentence-dock-feedback-${new Date().toISOString().slice(0,10)}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}catch(e){setError(e instanceof Error?e.message:'反馈导出失败，请重试。');}}
 return <article className="data-card feedback-settings"><h2>问题反馈</h2><p>{count} 条本地反馈 · 不自动上传</p><p>在完整词卡中选择「反馈这个词的问题」。反馈独立保存，不包含在学习数据备份中；最多200条或2MiB，达到上限不会自动删除。</p><button type="button" className="button secondary" disabled={!count||!!error} onClick={download}>导出问题反馈 JSON</button>{error&&<p role="alert">{error}</p>}</article>;
}
