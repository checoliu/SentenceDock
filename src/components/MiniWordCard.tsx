import {DisclosureSummary} from './DisclosureSummary';
import {useEffect,useState} from 'react';
import {dictionaryMeaning,lookupWord,type DictionaryResult} from '../dictionary';
import {normalizeWord,type WordCard} from '../domain';
import {lookupWordDetails,type WordDetails} from '../word-details';
import {AccentPronunciation} from './AccentPronunciation';
import {dictionaryCitation,buildWordPresentation} from '../word-presentation';
import {useSpeechPreparation} from '../speech/use-preparation';
import type {Selection} from './Reader';
export function MiniWordCard({selection,existing,busy,onSave,onReturn,onClose,lookup=lookupWord,detailsLookup=lookupWordDetails}:{selection:Selection;existing?:WordCard;busy:boolean;onSave:(card:WordCard)=>Promise<boolean>;onReturn:()=>void;onClose?:()=>void;lookup?:typeof lookupWord;detailsLookup?:typeof lookupWordDetails}){
 const [result,setResult]=useState<DictionaryResult|null>(null),[details,setDetails]=useState<WordDetails|null>(null),[error,setError]=useState(''),[detailsError,setDetailsError]=useState(false),[feedback,setFeedback]=useState('');
 useSpeechPreparation([selection.word],selection.sentence,[],10);
 useEffect(()=>{
  let active=true;setResult(null);setDetails(null);setError('');setDetailsError(false);setFeedback('');
  lookup(selection.word,selection.sentence).then(value=>{if(active)setResult(value);}).catch(()=>{if(active)setError('中文词典暂不可用，请返回主页面重试或手动补充。');});
  detailsLookup(selection.word).then(value=>{if(active)setDetails(value);}).catch(()=>{if(active)setDetailsError(true);});
  return()=>{active=false;};
 },[selection.word,selection.sentence,lookup,detailsLookup]);
 async function collect(){
  if(existing||!result)return;
  const now=Date.now();
  const saved=await onSave({id:normalizeWord(selection.word),original:selection.word,lemma:result.expansions.length===1?result.expansions[0]:result.lemmas.length===1?result.lemmas[0]:normalizeWord(selection.word),meaning:dictionaryMeaning(result,details,selection.sentence),meaningOrigin:'dictionary',dictionarySource:dictionaryCitation(result,details,selection.sentence),sentence:selection.sentence,sourceTitle:selection.sourceTitle,status:'new',createdAt:now,updatedAt:now,dueAt:now,reviews:0});
  setFeedback(saved?'已收藏；主页面词库已同步':'保存失败，尚未确认收藏，请返回主页面检查。');
 }
 const stored=existing?.meaning??'',longStored=stored.length>120||stored.split('\n').length>3;
 const storedPreview=longStored?stored.split('\n').slice(0,3).join('\n').slice(0,120)+'…':stored;
 const groups=buildWordPresentation(result,details,selection.sentence).groups;
 return <section className="mini-word-card" aria-label="悬浮窗词卡">
  <header className="mini-word-heading"><h2>{selection.word}</h2>{onClose&&<button type="button" className="text-button" aria-label="关闭悬浮窗词卡" onClick={onClose}>收起词卡</button>}</header>
  <AccentPronunciation word={selection.word} details={details} loading={!details&&!detailsError} error={detailsError} unconfirmed/>
  {(groups.length>0||existing?.meaning)&&<h3>中文释义</h3>}
  {!existing&&groups.reduce((n,g)=>n+g.senses.length,0)>1&&<p role="status">词典候选，当前句义尚未确定。</p>}
  {existing?.meaning?<><p className="mini-meaning">{storedPreview}</p>{longStored&&<details className="stored-meaning"><DisclosureSummary>展开已存释义</DisclosureSummary><p>{stored}</p></details>}</>:error?<p role="alert">{error}</p>:!result?<p role="status">正在查词…</p>:groups.length?groups.map((group,i)=><div className="mini-meaning" key={i}><span className="pos-badge">{group.label}</span>{normalizeWord(group.word)!==normalizeWord(selection.word)&&<strong>{group.word}</strong>}<p>{group.senses.slice(0,2).map(s=>s.gloss).join('；')}</p></div>):<p>未收录可靠中文释义，可返回主页面手动填写。</p>}
  <div className="pip-actions"><button type="button" className="button primary" disabled={busy||!!existing||!result} onClick={()=>void collect()}>{existing?'已收藏':'收藏单词'}</button><button type="button" className="text-button" onClick={onReturn}>在主页面编辑</button></div>
  {feedback&&<p role="status">{feedback}</p>}
 </section>;
}
