import {useEffect,useState} from 'react';
import {dictionaryMeaning,lookupWord,primaryChineseEntries,type DictionaryResult} from '../dictionary';
import {normalizeWord,type WordCard} from '../domain';
import {groupChineseSenses,lookupWordDetails,type WordDetails} from '../word-details';
import {AccentPronunciation} from './AccentPronunciation';
import {EnglishDefinitions,ExtendedLearning} from './WordKnowledge';
import {useSpeechPreparation} from '../speech/use-preparation';
import type {Selection} from './Reader';
export function MiniWordCard({selection,existing,busy,onSave,onReturn,lookup=lookupWord,detailsLookup=lookupWordDetails}:{selection:Selection;existing?:WordCard;busy:boolean;onSave:(card:WordCard)=>Promise<boolean>;onReturn:()=>void;lookup?:typeof lookupWord;detailsLookup?:typeof lookupWordDetails}){
 const [result,setResult]=useState<DictionaryResult|null>(null),[details,setDetails]=useState<WordDetails|null>(null),[error,setError]=useState(''),[detailsError,setDetailsError]=useState(false),[feedback,setFeedback]=useState('');
 useSpeechPreparation([selection.word],selection.sentence);
 useEffect(()=>{
  let active=true;setResult(null);setDetails(null);setError('');setDetailsError(false);setFeedback('');
  lookup(selection.word,selection.sentence).then(value=>{if(active)setResult(value);}).catch(()=>{if(active)setError('中文词典暂不可用，请返回主页面重试或手动补充。');});
  detailsLookup(selection.word).then(value=>{if(active)setDetails(value);}).catch(()=>{if(active)setDetailsError(true);});
  return()=>{active=false;};
 },[selection.word,selection.sentence,lookup,detailsLookup]);
 async function collect(){
  if(existing||!result)return;
  const now=Date.now();
  const saved=await onSave({id:normalizeWord(selection.word),original:selection.word,lemma:result.expansions.length===1?result.expansions[0]:result.lemmas.length===1?result.lemmas[0]:normalizeWord(selection.word),meaning:dictionaryMeaning(result),meaningOrigin:'dictionary',dictionarySource:'Wiktionary contributors; CC BY-SA 4.0; /dictionary/v03-manifest.json',sentence:selection.sentence,sourceTitle:selection.sourceTitle,status:'new',createdAt:now,updatedAt:now,dueAt:now,reviews:0});
  setFeedback(saved?'已收藏；主页面词库已同步':'保存失败，尚未确认收藏，请返回主页面检查。');
 }
 const groups=groupChineseSenses(result?primaryChineseEntries(result):[]);
 return <section className="mini-word-card" aria-label="悬浮窗词卡">
  <h2>{selection.word}</h2>
  {result?.lemmas.length?<small>原形候选：{result.lemmas.join(' / ')}</small>:null}
  <AccentPronunciation word={selection.word} details={details} loading={!details&&!detailsError} error={detailsError}/>
  <h3>中文释义</h3>
  {existing?.meaning?<p className="mini-meaning">{existing.meaning}</p>:error?<p role="alert">{error}</p>:!result?<p role="status">正在查词…</p>:groups.length?groups.map((group,i)=><div className="mini-meaning" key={i}><span className="pos-badge">{group.label}</span>{normalizeWord(group.word)!==normalizeWord(selection.word)&&<strong>{group.word}</strong>}<p>{group.senses.slice(0,2).map(s=>s.gloss).join('；')}</p></div>):<p>未收录可靠中文释义，可返回主页面手动填写。</p>}
  <div className="pip-actions"><button type="button" className="button primary" disabled={busy||!!existing||!result} onClick={()=>void collect()}>{existing?'已收藏':'收藏单词'}</button><button type="button" className="text-button" onClick={onReturn}>在主页面编辑</button></div>
  {feedback&&<p role="status">{feedback}</p>}
  <details><summary>更多释义与拓展</summary>{groups.map((group,i)=><p key={i}>{group.label} · {group.word}：{group.senses.map(s=>s.gloss).join('；')}</p>)}<EnglishDefinitions details={details}/><ExtendedLearning details={details}/><small>Wiktionary · CC BY-SA 4.0；详细来源见主页面。</small></details>
 </section>;
}
