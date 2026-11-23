import {miniMeaningPreference,miniMeaningText} from '../mini-meanings';
import {canMatchContext} from '../contextual-match';
import {displayRows} from '../meaning-display';
import {sourceTranslation} from './WordKnowledge';
import {Icon} from './Icon';
import {DisclosureSummary} from './DisclosureSummary';
import {useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react';
import {dictionaryMeaning,lookupWord,type DictionaryResult} from '../dictionary';
import {normalizeWord,type WordCard} from '../domain';
import {lookupWordDetails,type WordDetails} from '../word-details';
import {AccentPronunciation} from './AccentPronunciation';
import {LocalSpeechDialog,useLocalSpeechDialog} from './LocalSpeechPreparation';
import {dictionaryCitation,formatLearningPOS,buildWordPresentation,inflectionLabels,suggestedLemma} from '../word-presentation';
import {useSpeechPreparation} from '../speech/use-preparation';
import type {Selection} from './Reader';
export function MiniWordCard({selection,existing,busy,onSave,onReturn,onClose,onSavingChange,lookup=lookupWord,detailsLookup=lookupWordDetails,variant="floating",compact=false,allowReturn=true}:{selection:Selection;existing?:WordCard;busy:boolean;onSave:(card:WordCard)=>Promise<boolean>;onReturn:(keyboard?:boolean)=>void;variant?:"floating"|"reading";compact?:boolean;allowReturn?:boolean;onClose?:()=>void;onSavingChange?:(saving:boolean)=>void;lookup?:typeof lookupWord;detailsLookup?:typeof lookupWordDetails}){
 const savingToken=useRef<symbol|null>(null),[saving,setSaving]=useState(false);
 const reading=variant==="reading";
 const speechDialog=useLocalSpeechDialog();
 useEffect(()=>{onSavingChange?.(saving);return()=>onSavingChange?.(false);},[saving,onSavingChange]);
 const candidateMore=useRef<HTMLButtonElement|null>(null);
 const [result,setResult]=useState<DictionaryResult|null>(null),[details,setDetails]=useState<WordDetails|null>(null),[error,setError]=useState(''),[detailsError,setDetailsError]=useState(false),[feedback,setFeedback]=useState(''),[candidatesOpen,setCandidatesOpen]=useState(false),[candidateLimit,setCandidateLimit]=useState(6);
 useSpeechPreparation([selection.word],selection.sentence,[],10);
 useLayoutEffect(()=>{
  const control=candidateMore.current;if(!control||control.ownerDocument.activeElement!==control)return;
  const area=control.closest<HTMLElement>('.mini-meaning-body');if(!area)return;
  const bounds=area.getBoundingClientRect(),button=control.getBoundingClientRect();
  if(button.bottom>bounds.bottom)area.scrollTop+=button.bottom-bounds.bottom;
  else if(button.top<bounds.top)area.scrollTop-=bounds.top-button.top;
 },[candidateLimit]);
 useEffect(()=>{
  let active=true;savingToken.current=null;setSaving(false);setResult(null);setDetails(null);setError('');setDetailsError(false);setFeedback('');setCandidatesOpen(false);setCandidateLimit(6);
  lookup(selection.word,selection.sentence).then(value=>{if(active)setResult(value);}).catch(()=>{if(active)setError(compact&&!allowReturn?'本地查词失败，请关闭释义后重试。':reading?'中文词典暂不可用，可展开后重试或手动补充。':'中文词典暂不可用，请返回主页面重试或手动补充。');});
  detailsLookup(selection.word).then(value=>{if(active)setDetails(value);}).catch(()=>{if(active)setDetailsError(true);});
  return()=>{active=false;savingToken.current=null;};
 },[selection.word,selection.sentence,selection.sourceTitle,lookup,detailsLookup,reading,compact,allowReturn]);
 async function collect(){
  if(existing||!result||savingToken.current||busy||awaitingContext)return;
  const token=Symbol();savingToken.current=token;setSaving(true);setFeedback('');
  const now=Date.now();
  try{
  const saved=await onSave({id:normalizeWord(selection.word),original:selection.word,lemma:suggestedLemma(buildWordPresentation(result,details,selection.sentence))??normalizeWord(selection.word),meaning:dictionaryMeaning(result,details,selection.sentence),meaningOrigin:'dictionary',dictionarySource:dictionaryCitation(result,details,selection.sentence),sentence:selection.sentence,sourceTitle:selection.sourceTitle,status:'new',createdAt:now,updatedAt:now,dueAt:now,reviews:0});
  if(savingToken.current===token)setFeedback(saved?(reading?'已收藏':'已收藏；主页面词库已同步'):'保存失败，请保留当前词卡并重试。');
  }catch{if(savingToken.current===token)setFeedback('保存失败，请重试。');}
  finally{if(savingToken.current===token){savingToken.current=null;setSaving(false);}}
 }
 const stored=existing?.meaning??'',longStored=stored.length>120||stored.split('\n').length>3;
 const storedPreview=compact?stored.split('\n')[0].slice(0,80):longStored?stored.split('\n').slice(0,3).join('\n').slice(0,120)+'…':stored;
 const model=useMemo(()=>buildWordPresentation(result,details,selection.sentence),[result,details,selection.sentence]),preference=miniMeaningPreference(model,selection.sentence),groups=preference.groups;
 const awaitingContext=!!selection.sentence.trim()&&!details&&!detailsError;
 const readingMatch=model.contextMatch?.reading;
 const speechContextPending=canMatchContext(selection.word,selection.sentence)&&(awaitingContext||!result&&!error);
 const showStored=!!stored&&(existing?.meaningOrigin!=='dictionary'||!groups.length);
 const forms=inflectionLabels(model.inflections);
 const knownGroups=groups.filter(g=>g.pos!=='unknown'),mainGroups=knownGroups.length?knownGroups:groups;
 const unknownSupplements=model.precision.common.filter(g=>g.pos==='unknown');
 const shownGroups=compact?mainGroups.slice(0,3).map(group=>({...group,concepts:displayRows(group.concepts).slice(0,mainGroups.length>1?1:3)})):reading?(preference.pos?mainGroups:mainGroups.slice(0,1)):mainGroups;
 // A compact preview is not the whole dictionary. Keep remaining legal rows
 // reachable in the child Document without changing semantic identities/order.
 // As in displayRows, identical text/label/POS is one UI row, not a sense join.
 const rowKey=(group:typeof groups[number],concept:ReturnType<typeof displayRows>[number])=>JSON.stringify([group.word,group.pos,concept.text,concept.label]);
 const shownKeys=new Set(shownGroups.flatMap(g=>displayRows(g.concepts).map(c=>rowKey(g,c))));
 const candidates=compact?(['core','common','special'] as const).flatMap(tier=>model.precision[tier].flatMap(group=>
  group.pos==='unknown'&&tier==='common'&&knownGroups.length?[]:displayRows(group.concepts).flatMap(concept=>{
   const key=rowKey(group,concept);if(shownKeys.has(key))return [];shownKeys.add(key);return [{key,group,concept,tier}];
  }))):[];
 const content=<>

  <header className="mini-word-heading"><h2>{selection.word}</h2>{compact&&<button type="button" className="icon-button mini-collect" aria-label={saving?'正在收藏…':existing?'已收藏':'收藏单词'} disabled={busy||saving||!!existing||!result||awaitingContext} aria-busy={saving} onClick={()=>void collect()}><Icon name={existing?'check':'star'} size={18}/></button>}{onClose&&<button type="button" className="text-button" aria-label="关闭悬浮窗词卡" onClick={onClose}>收起词卡</button>}</header>
  {!reading&&forms.length>0&&<p className="mini-lemma">{suggestedLemma(model)?"原形 ":"词形参考 "}{forms.map(f=>f.root+" · "+f.label).join("；")}</p>}
  {!compact&&<AccentPronunciation word={selection.word} details={details} compact={compact||reading} band={reading} showSources={!reading} stayInWindow={!allowReturn} loading={!details&&!detailsError} error={detailsError} preferredPOS={model.candidatePos} contextReading={readingMatch} contextPending={speechContextPending} onPrepareRequested={reading?speechDialog.open:undefined} unconfirmed/>}
  {!reading&&!compact&&(groups.length>0||existing?.meaning)&&<h3>中文释义</h3>}
  <div className="mini-meaning-body">
  {!showStored&&!model.precision.core.length&&!model.precision.common.length&&model.precision.special.length>0&&<p className="knowledge-note">仅有带用法限定的释义，请结合范围核对。</p>}

  {showStored?<><p className="mini-meaning">{storedPreview}</p>{(longStored||compact&&storedPreview!==stored)&&<details className="stored-meaning"><DisclosureSummary>展开已存释义</DisclosureSummary><p>{stored}</p></details>}</>:error?<p role="alert">{error}</p>:!result?<p role="status">正在查词…</p>:groups.length?shownGroups.map((group,i)=><div className="mini-meaning" key={i}><span className="pos-badge">{reading?formatLearningPOS(group.pos,group.senses[0]?.tags,group.label):group.label}</span>{normalizeWord(group.word)!==normalizeWord(selection.word)&&<strong>{group.word}</strong>}{compact?displayRows(group.concepts).map((concept,j)=><p key={j}>{concept.label&&<small>{concept.label} · </small>}{miniMeaningText(group,concept.text,!!preference.pos)}</p>):<p>{displayRows(group.concepts).slice(0,reading?1:2).map(c=>(c.label?'〔'+c.label+'〕':'')+miniMeaningText(group,c.text,!!preference.pos)).join('；')}</p>}</div>):<p>{reading?model.groups.length?'暂无已核实的常用释义，可展开查看。':'未收录可靠中文释义，可展开后补充。':compact&&!allowReturn?'暂无可靠中文释义':'未收录可靠中文释义，可返回主页面手动填写。'}</p>}
  {!showStored&&candidates.length>0&&<details key={selection.word+'|'+selection.sentence+'|'+selection.sourceTitle} className="stored-meaning mini-candidates" onToggle={event=>setCandidatesOpen(event.currentTarget.open)}><DisclosureSummary>其他词典候选</DisclosureSummary>{candidatesOpen&&<><ul>{candidates.slice(0,candidateLimit).map(({key,group,concept,tier})=><li className="mini-meaning" key={key}><span className="pos-badge">{group.label}</span><span>{tier==='special'&&<small>少见及专门义 · </small>}{concept.label&&<small>{concept.label} · </small>}{concept.text}</span></li>)}</ul>{candidates.length>6&&<button ref={candidateMore} type="button" className="text-button" onClick={()=>setCandidateLimit(n=>n>=candidates.length?6:Math.min(n+6,candidates.length))}>{candidateLimit>=candidates.length?'收起更多':'显示更多候选'}</button>}</>}</details>}
  {!showStored&&!reading&&knownGroups.length>0&&unknownSupplements.length>0&&<details className="stored-meaning"><DisclosureSummary>词性待核对的补充</DisclosureSummary>{unknownSupplements.flatMap(g=>g.concepts).map((c,i)=><p key={i}>{c.label&&<small>{c.label} · </small>}{c.text}</p>)}</details>}
  {!showStored&&stored&&<details className="stored-meaning"><DisclosureSummary>已存释义</DisclosureSummary><p>{stored}</p></details>}
  {compact&&<details className="mini-audio"><DisclosureSummary>发音</DisclosureSummary><AccentPronunciation word={selection.word} details={details} compact stayInWindow={!allowReturn} loading={!details&&!detailsError} error={detailsError} preferredPOS={model.candidatePos} contextReading={readingMatch} contextPending={speechContextPending} unconfirmed/></details>}
  {reading&&selection.sentence.trim()&&selection.sentence.trim().toLowerCase()!==selection.word.trim().toLowerCase()&&(selection.sentence.length>140?<details className="mini-current-example mini-example-long"><DisclosureSummary><span className="example-preview">{selection.sentence.slice(0,120).replace(/\s+\S*$/,'').trimEnd()}…</span><span className="example-expand">展开原句</span></DisclosureSummary><p lang="en">{selection.sentence}</p>{sourceTranslation(model.details,selection.sentence)&&<p lang="zh">{sourceTranslation(model.details,selection.sentence)}</p>}</details>:<div className="mini-current-example"><p lang="en">{selection.sentence}</p>{sourceTranslation(model.details,selection.sentence)&&<p lang="zh">{sourceTranslation(model.details,selection.sentence)}</p>}</div>)}
  </div>
 </>;
 return <section className={"mini-word-card"+(reading?" reading-mini-card":"")} aria-label={reading?"阅读简义词卡":"悬浮窗词卡"}>{reading?<div className="reading-mini-scroll">{content}</div>:content}
  {(!compact||allowReturn)&&<div className="pip-actions">{!compact&&<button type="button" className="button primary" disabled={busy||saving||!!existing||!result||awaitingContext} aria-busy={saving} onClick={()=>void collect()}>{saving?'正在收藏…':existing?'已收藏':'收藏单词'}</button>}{allowReturn&&<button type="button" className="text-button" disabled={saving} onClick={event=>{if(!savingToken.current)onReturn(event.detail===0);}}>{reading?'展开完整词卡':'在主页面编辑'}</button>}</div>}
  {reading&&<LocalSpeechDialog dialogRef={speechDialog.ref} word={selection.word} request={speechDialog.request} contextReading={readingMatch} contextPending={speechContextPending} lazy/>}
  {feedback&&<p className={(reading&&feedback==='已收藏'||compact&&!feedback.startsWith('保存失败'))?'sr-only':undefined} role={feedback.startsWith('保存失败')?'alert':'status'}>{feedback}</p>}
 </section>;
}
