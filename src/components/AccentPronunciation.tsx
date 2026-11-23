import type {ContextualReading} from '../contextual-match';
import {regionalAccentLabel,pronunciationEvidence,hasContextualReadings,pronunciationFormLabel} from '../ipa';
import {useId,useState,type MouseEvent,type ReactNode} from 'react';
import {contextualPhonemes,hasContextualPhonemeBinding} from '../speech/contextual-phonemes';
import {DisclosureSummary} from './DisclosureSummary';
import {useOwnedPlayback} from '../speech/use-owned-playback';
import {accentIPA,dictionaryPronunciations,DETAIL_SOURCES,lexicalPOS,type WordDetails} from '../word-details';
import {voiceForAccent} from '../speech/preferences';
import {stopSpeech,setSpeechPreferences,useSpeech,useAudioReady} from '../speech/player';
import {useLongSpeechWait} from '../speech/use-wait';
import {SpeechNotice} from './SpeechNotice';
import {speechAction,openSpeechSettings} from '../speech-action';
import {Icon} from './Icon';
export function AccentPronunciation({word,details,loading=false,error=false,preferredPOS,contextReading,contextPending=false,unconfirmed=false,card=false,compact=false,band=false,showSources=true,stayInWindow=false,onPrepareRequested}:{word:string;details:WordDetails|null;loading?:boolean;error?:boolean;preferredPOS?:string;contextReading?:ContextualReading;contextPending?:boolean;unconfirmed?:boolean;card?:boolean;compact?:boolean;band?:boolean;showSources?:boolean;stayInWindow?:boolean;onPrepareRequested?:()=>void}){
 const [localNotice,setLocalNotice]=useState('');
 const pronunciationId=useId();
 const state=useSpeech(),us=voiceForAccent(state.preferences,'us'),gb=voiceForAccent(state.preferences,'gb');
 const useBindings=state.preferences.engine==='kokoro';
 // An already cached standalone buffer is unsafe until the selected
 // homograph's actual context has been resolved.
 const checkingContext=contextPending&&useBindings&&state.preferences.consent&&hasContextualPhonemeBinding(word);
 const phonemesUS=useBindings?contextualPhonemes(word,contextReading,'us'):undefined;
 const phonemesGB=useBindings?contextualPhonemes(word,contextReading,'gb'):undefined;
 const readyUS=useAudioReady(word,us,phonemesUS),readyGB=useAudioReady(word,gb,phonemesGB);
 const expectedActivePhonemes=state.activeVoice===us?phonemesUS:state.activeVoice===gb?phonemesGB:undefined;
 const active=state.activeText===word&&state.activePhonemes===expectedActivePhonemes;
 const longWait=useLongSpeechWait(!band&&active&&state.phase==='generating');
 const playSpeech=useOwnedPlayback(word);
 const owned=band&&active&&playSpeech.ownsCurrent();
 const sourceReadings=dictionaryPronunciations(details,word),conflicts=sourceReadings.filter(p=>pronunciationEvidence(p).status==='C');
 const unscoped=sourceReadings.filter(p=>p.accent==='unknown'&&pronunciationEvidence(p).status!=='C');
 const ambiguousIPA=contextReading
   ? contextReading.status==='uncertain'
   : conflicts.length>0||hasContextualReadings(sourceReadings,preferredPOS);
 const readingNotice=<>{contextReading?.status==='matched'&&<small className="knowledge-note">{contextReading.unscoped&&<>词典音标 {contextReading.unscoped.ipa}（未标英美） · </>}{phonemesUS&&phonemesGB?'按词典音素合成，听感待核对':phonemesUS||phonemesGB?'部分口音按词典音素合成，其余为单词试听':'单词试听，原句读音未验证'}</small>}
 {contextReading?.status==='uncertain'&&<small className="knowledge-note">原句读音待确认。可展开候选或单独试听单词。</small>}
 {!contextReading&&ambiguousIPA&&<small className="knowledge-note">{unconfirmed?"当前语境读音未确定。":"词典收录多种转写或读音。"}请展开核对词性与用法。</small>}</>;
 return <section className={'accent-pronunciation'+(band?' pronunciation-band':'')} aria-label="美音与英音"><div className="accent-pair">{(['gb','us'] as const).map(accent=>{
  const label=accent==='us'?'美音':'英音',voice=accent==='us'?us:gb,ready=accent==='us'?readyUS:readyGB;
  const phonemes=accent==='us'?phonemesUS:phonemesGB;
  const action=checkingContext
   ? {action:'busy',label:'正在核对原句读音',hint:'等待本地词典的读音证据。'} as const
   : speechAction(state,ready||phonemes!==undefined,active&&state.activeVoice===voice);
  const ownsAccent=owned&&state.activeVoice===voice;
  const generating=ownsAccent&&state.phase==='generating';
  const playing=ownsAccent&&state.phase==='playing';
  const stoppable=generating||playing;
  const downloading=band&&(state.phase==='downloading'||state.preferences.engine==='kokoro'&&!ready&&Boolean(state.modelPreparing));
  const opensPreparation=Boolean(onPrepareRequested)&&action.action==='settings';
  const message=ownsAccent?state.message:'';
  const modelError=band&&!ready&&state.preferences.engine==='kokoro'?state.modelError:'';
  const hasError=band&&state.phase==='idle'&&Boolean(message||modelError);
  const playbackHint=phonemes!==undefined?'按词典音素合成，听感待核对。':contextReading?'单词试听，原句读音未验证。':band&&action.action==='prepare'?'在本机生成并播放。':action.hint;
  function play(event:MouseEvent<HTMLButtonElement>){
   if(stoppable){playSpeech.stop();return;}
   if(downloading||checkingContext||!band&&action.action==='busy')return;
   if(action.action==='settings'){
    if(stayInWindow){setLocalNotice('本地发音未启用');return;}
    if(onPrepareRequested){event.currentTarget.focus({preventScroll:true});onPrepareRequested();}
    else openSpeechSettings();
    return;
   }
   setLocalNotice('');
   if(phonemes!==undefined)void playSpeech(word,voice,{phonemes});
   else if(!band&&action.action==='prepare')void playSpeech(word,voice,{prepareOnly:true});
   else void playSpeech(word,voice);
  }
  const candidates=accentIPA(details,word,accent);
  const general=candidates.filter(p=>!regionalAccentLabel(p)),preferred=general.length?general:candidates;
  const unknown=preferred.filter(p=>p.pos==='unknown'),fallback=new Set(unknown.map(p=>p.ipa)).size===1?unknown[0]:undefined;
  const citation=preferredPOS?(preferred.find(p=>p.pos===preferredPOS)??fallback??candidates.find(p=>p.pos===preferredPOS)):preferred[0];
  const form=citation&&pronunciationFormLabel(citation);
  // Prefer an explicit citation form only within the same source, POS and dialect tier.
  const strong=citation&&(form==='非重读'||form==='弱读'||form?.startsWith('弱读（'))?preferred.find(p=>
   p.source===citation.source&&p.pos===citation.pos&&regionalAccentLabel(p)===regionalAccentLabel(citation)&&
   ['强读','重读'].includes(pronunciationFormLabel(p))):undefined;
  const ipa=contextReading?contextReading[accent]:strong??citation;
  const formLabel=ipa&&pronunciationFormLabel(ipa);
  const longIPA=Boolean(ipa&&ipa.ipa.length>24);
  const waiting=band?checkingContext||downloading||generating:checkingContext||active&&state.activeVoice===voice&&state.phase==='generating';
  const labelNode=<span className="accent-label" title={[ipa&&regionalAccentLabel(ipa),formLabel].filter(Boolean).join(' · ')}>{accent==='gb'?'英':'美'}</span>;
  // Chromium adds a tab stop to overflowing scroll containers. The band button handles their arrow keys.
  const transcription=ipa?<span id={pronunciationId+accent} className={'ipa-reading'+(longIPA?' ipa-long':'')} tabIndex={longIPA?(band?-1:0):undefined} role={longIPA&&!band?'region':undefined} aria-label={longIPA&&!band?`${label}完整音标，可左右滚动查看`:undefined} title={ipa.ipa}>{ipa.ipa}</span>:<span id={pronunciationId+accent} className="ipa-missing">{loading?'正在读取音标…':error?'音标加载失败':contextReading?contextReading.status==='uncertain'?'读音待确认':'暂无语境音标':preferredPOS&&new Set(unknown.map(p=>p.ipa)).size>1?'多种读音，展开查看':preferredPOS&&candidates.length?'暂无对应词性音标':unscoped.length&&!card?'未标注此地区':'暂无音标'}</span>;
  const actionLabel=action.action==='play'||band&&!checkingContext&&action.action!=='settings'?'播放':action.action==='prepare'?'准备':action.label;
  const buttonLabel=stoppable?'停止发音':downloading?'正在下载模型':actionLabel;
  const title=message||modelError||(stoppable?'停止发音':opensPreparation?'在词卡内查看模型大小与下载授权。':playbackHint);
  const speakerProps={
   type:'button' as const,
   'aria-describedby':pronunciationId+accent,
   'aria-label':`${buttonLabel} ${word} 的${label}`,
   'aria-haspopup':opensPreparation?'dialog' as const:undefined,
   'aria-busy':waiting,
   'aria-disabled':downloading&&!stoppable||undefined,
   title,
   'data-playing':playing||undefined,
   'data-speech-error':hasError||undefined,
   'data-speech-mode':checkingContext?'pending':phonemes===undefined?'standalone':'contextual',
   'data-pronunciation-state':contextReading?.status??(unconfirmed?'unconfirmed':preferredPOS?'pos-filtered':'dictionary-entry'),
   'data-audio-ready':!checkingContext&&ready,
   disabled:band?!stoppable&&checkingContext:action.action==='busy',
   onClick:play,
  };
  const icon=<>{(!band||!waiting)&&<Icon name={hasError?'info':'volume'} size={16}/>}{waiting&&<span className="speech-spinner" aria-hidden="true"/>}</>;
  if(band)return <button key={accent} className="accent-play" {...speakerProps}
   aria-keyshortcuts={longIPA?'ArrowLeft ArrowRight':undefined}
   onKeyDown={longIPA?event=>{
    if(event.key!=='ArrowLeft'&&event.key!=='ArrowRight')return;
    const reading=event.currentTarget.querySelector<HTMLElement>('.ipa-long');
    if(!reading)return;
    event.preventDefault();
    reading.scrollLeft+=event.key==='ArrowRight'?32:-32;
   }:undefined}>
   <span className="accent-audio-icon" aria-hidden="true">{icon}</span>{labelNode}{transcription}
  </button>;
  return <div key={accent} className="accent-play">{labelNode}{transcription}<button className="accent-audio-button" {...speakerProps}>{icon}</button></div>;
 })}</div>{!card&&!band&&<div className="accent-tools">{!compact&&<label><span className="sr-only">语速</span><select aria-label="单词发音语速" value={state.preferences.speed} onChange={e=>setSpeechPreferences({speed:e.target.value as 'normal'|'slow'})}><option value="normal">正常</option><option value="slow">慢速</option></select></label>}{active&&state.phase!=='idle'&&<button type="button" className="text-button" onClick={stopSpeech}>停止发音</button>}</div>}
 {!band&&readingNotice}
 {showSources&&(band||!compact||ambiguousIPA||conflicts.length>0)&&<PronunciationSources word={word} details={details} preferredPOS={preferredPOS} contextReading={contextReading} notice={band?readingNotice:null}/>}
 {details?.unavailableSources?.length?<small role="status">部分音标资料暂不可用，保留已读取的记录。</small>:null}
 {localNotice&&<small role="status">{localNotice}</small>}
 {longWait&&<small role="status">仍在准备 <button type="button" className="text-button" onClick={stopSpeech}>取消</button></small>}{band?<span className="sr-only" role="status">{(owned&&state.message)||state.modelError||''}</span>:active&&state.message&&<SpeechNotice message={state.message} allowSettings={!stayInWindow}/>}
 </section>;
}

// Evidence stays available without keeping a diagnostic row between IPA and meaning.
// This component only reads dictionary data; it never initializes a voice or cache.
export function PronunciationSources({word,details,preferredPOS,contextReading,notice}:{word:string;details:WordDetails|null;preferredPOS?:string;contextReading?:ContextualReading;notice?:ReactNode}){
 const rows=dictionaryPronunciations(details,word),conflicts=rows.filter(p=>pronunciationEvidence(p).status==='C');
 const unscoped=rows.filter(p=>p.accent==='unknown'&&pronunciationEvidence(p).status!=='C');
 const ambiguousIPA=contextReading?contextReading.status==='uncertain':conflicts.length>0||hasContextualReadings(rows,preferredPOS);
 if(!rows.length)return null;
 return <details className="ipa-details"><DisclosureSummary>音标与异读来源</DisclosureSummary>{notice===undefined&&ambiguousIPA?<p className="knowledge-note">原句读音或来源转写需结合词性与用法核对。</p>:notice}<p className="knowledge-note">地区音标独立于模型声线；试听沿用已选美音／英音。</p>{ambiguousIPA&&<p className="knowledge-note">上方为词典记录，单词试听不用于判定当前句的读音；请结合词性与用法核对。</p>}{(['us','gb'] as const).map(accent=><div key={accent}>{accent==='us'?'美音':'英音'}{accentIPA(details,word,accent).map((p,i)=><small key={i}>{lexicalPOS(p.pos)} {p.ipa} {pronunciationFormLabel(p)} · {DETAIL_SOURCES[p.source as keyof typeof DETAIL_SOURCES]?.name??'词典'} {(p.tags??[]).join(' / ')} {p.reading??''}</small>)}</div>)}{conflicts.length>0&&<div><strong>待核对的来源音标</strong>{conflicts.map((p,i)=><small key={i}>{lexicalPOS(p.pos)} {p.ipa} {pronunciationFormLabel(p)} · {DETAIL_SOURCES[p.source as keyof typeof DETAIL_SOURCES]?.name??'词典'} · {pronunciationEvidence(p).reason} {(p.tags??[]).join(' / ')} {p.reading??''}</small>)}</div>}{unscoped.map((p,i)=><small key={i}>词典未标地区（不据此区分英美） {lexicalPOS(p.pos)} <span>{p.ipa}</span> {pronunciationFormLabel(p)} · {DETAIL_SOURCES[p.source as keyof typeof DETAIL_SOURCES]?.name??'词典'} {(p.tags??[]).join(' / ')} {p.reading??''}</small>)}</details>;
}
