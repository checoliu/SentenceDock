import {DisclosureSummary} from './DisclosureSummary';
import {useEffect,useRef,useState} from 'react';
import {dictionaryMeaning,lookupWord,type DictionaryResult} from '../dictionary';
import {normalizeWord,type WordCard} from '../domain';
import {lookupWordDetails,type WordDetails} from '../word-details';
import {AccentPronunciation} from './AccentPronunciation';
import {dictionaryCitation,buildWordPresentation} from '../word-presentation';
import {useSpeechPreparation} from '../speech/use-preparation';
import type {Selection} from './Reader';
export function MiniWordCard({selection,existing,busy,onSave,onReturn,onClose,lookup=lookupWord,detailsLookup=lookupWordDetails,variant="floating",compact=false}:{selection:Selection;existing?:WordCard;busy:boolean;onSave:(card:WordCard)=>Promise<boolean>;onReturn:(keyboard?:boolean)=>void;variant?:"floating"|"reading";compact?:boolean;onClose?:()=>void;lookup?:typeof lookupWord;detailsLookup?:typeof lookupWordDetails}){
 const savingToken=useRef<symbol|null>(null),[saving,setSaving]=useState(false);
 const reading=variant==="reading";
 const [result,setResult]=useState<DictionaryResult|null>(null),[details,setDetails]=useState<WordDetails|null>(null),[error,setError]=useState(''),[detailsError,setDetailsError]=useState(false),[feedback,setFeedback]=useState('');
 useSpeechPreparation([selection.word],selection.sentence,[],10);
 useEffect(()=>{
  let active=true;savingToken.current=null;setSaving(false);setResult(null);setDetails(null);setError('');setDetailsError(false);setFeedback('');
  lookup(selection.word,selection.sentence).then(value=>{if(active)setResult(value);}).catch(()=>{if(active)setError(reading?'中文词典暂不可用，可展开后重试或手动补充。':'中文词典暂不可用，请返回主页面重试或手动补充。');});
  detailsLookup(selection.word).then(value=>{if(active)setDetails(value);}).catch(()=>{if(active)setDetailsError(true);});
  return()=>{active=false;savingToken.current=null;};
 },[selection.word,selection.sentence,selection.sourceTitle,lookup,detailsLookup,reading]);
 async function collect(){
  if(existing||!result||savingToken.current||busy)return;
  const token=Symbol();savingToken.current=token;setSaving(true);setFeedback('');
  const now=Date.now();
  try{
  const saved=await onSave({id:normalizeWord(selection.word),original:selection.word,lemma:result.expansions.length===1?result.expansions[0]:result.lemmas.length===1?result.lemmas[0]:normalizeWord(selection.word),meaning:dictionaryMeaning(result,details,selection.sentence),meaningOrigin:'dictionary',dictionarySource:dictionaryCitation(result,details,selection.sentence),sentence:selection.sentence,sourceTitle:selection.sourceTitle,status:'new',createdAt:now,updatedAt:now,dueAt:now,reviews:0});
  if(savingToken.current===token)setFeedback(saved?(reading?'已收藏':'已收藏；主页面词库已同步'):'保存失败，请保留当前词卡并重试。');
  }catch{if(savingToken.current===token)setFeedback('保存失败，请重试。');}
  finally{if(savingToken.current===token){savingToken.current=null;setSaving(false);}}
 }
 const stored=existing?.meaning??'',longStored=stored.length>120||stored.split('\n').length>3;
 const storedPreview=compact?stored.split('\n')[0].slice(0,80):longStored?stored.split('\n').slice(0,3).join('\n').slice(0,120)+'…':stored;
 const groups=buildWordPresentation(result,details,selection.sentence).groups;
 return <section className={"mini-word-card"+(reading?" reading-mini-card":"")} aria-label={reading?"阅读简义词卡":"悬浮窗词卡"}>
  <header className="mini-word-heading"><h2>{selection.word}</h2>{onClose&&<button type="button" className="text-button" aria-label="关闭悬浮窗词卡" onClick={onClose}>收起词卡</button>}</header>
  {!reading&&<AccentPronunciation word={selection.word} details={details} compact={compact} loading={!details&&!detailsError} error={detailsError} unconfirmed/>}
  {!reading&&!compact&&(groups.length>0||existing?.meaning)&&<h3>中文释义</h3>}
  <div className="mini-meaning-body">
  {!existing&&!reading&&!compact&&groups.reduce((n,g)=>n+g.senses.length,0)>1&&<p role="status">{compact?'词典候选':'词典候选，当前句义尚未确定。'}</p>}
  {existing?.meaning?<><p className="mini-meaning">{storedPreview}</p>{longStored&&!compact&&<details className="stored-meaning"><DisclosureSummary>展开已存释义</DisclosureSummary><p>{stored}</p></details>}</>:error?<p role="alert">{error}</p>:!result?<p role="status">正在查词…</p>:groups.length?(compact?groups.slice(0,1):reading?groups.slice(0,2):groups).map((group,i)=><div className="mini-meaning" key={i}><span className="pos-badge">{group.label}</span>{normalizeWord(group.word)!==normalizeWord(selection.word)&&<strong>{group.word}</strong>}<p>{compact&&<span className="candidate-label">候选 · </span>}{group.senses.slice(0,reading||compact?1:2).map(s=>s.gloss).join('；')}</p></div>):<p>{reading?'未收录可靠中文释义，可展开后补充。':'未收录可靠中文释义，可返回主页面手动填写。'}</p>}
  </div>
  <div className="pip-actions"><button type="button" className="button primary" disabled={busy||saving||!!existing||!result} aria-busy={saving} onClick={()=>void collect()}>{saving?'正在收藏…':existing?'已收藏':'收藏单词'}</button><button type="button" className="text-button" disabled={saving} onClick={event=>{if(!savingToken.current)onReturn(event.detail===0);}}>{reading?'展开完整词卡':'在主页面编辑'}</button></div>
  {feedback&&<p className={(reading&&feedback==='已收藏'||compact&&!feedback.startsWith('保存失败'))?'sr-only':undefined} role={feedback.startsWith('保存失败')?'alert':'status'}>{feedback}</p>}
 </section>;
}
