import type {ContextualReading} from '../contextual-match';
import {contextualPhonemes,hasContextualPhonemeBinding} from '../speech/contextual-phonemes';
import {useEffect,useId,useRef,useState,type RefObject} from 'react';
import {cancelModelDownload,enableKokoro,refreshModelCache,setSpeechPreferences,useAudioReady,useSpeech} from '../speech/player';
import {setPreparationPermission,usePreparationPermission} from '../speech/automatic-preparation';
import {voiceForAccent} from '../speech/preferences';
import {Icon} from './Icon';
import {DisclosureSummary} from './DisclosureSummary';
export function LocalSpeechPreparation({word,request=0,contextReading,contextPending=false}:{word:string;request?:number;contextReading?:ContextualReading;contextPending?:boolean}){
 const state=useSpeech(),permission=usePreparationPermission();
 const us=state.preferences.engine==='kokoro'?contextualPhonemes(word,contextReading,'us'):undefined;
 const gb=state.preferences.engine==='kokoro'?contextualPhonemes(word,contextReading,'gb'):undefined;
 const contextual=us!==undefined||gb!==undefined;
 const readyUS=useAudioReady(word,voiceForAccent(state.preferences,'us'),us);
 const readyGB=useAudioReady(word,voiceForAccent(state.preferences,'gb'),gb);
 const [checked,setChecked]=useState(false),[online,setOnline]=useState(()=>navigator.onLine);
 const [prompt,setPrompt]=useState(false);
 useEffect(()=>{let active=true;void refreshModelCache().finally(()=>{if(active)setChecked(true);});return()=>{active=false;};},[]);
 useEffect(()=>{const change=()=>setOnline(navigator.onLine);window.addEventListener('online',change);window.addEventListener('offline',change);return()=>{window.removeEventListener('online',change);window.removeEventListener('offline',change);};},[]);
 useEffect(()=>{if(request)setPrompt(true);},[request]);
 useEffect(()=>{
  if(checked&&online&&permission==='allow'&&state.preferences.preload&&state.preferences.consent&&state.preferences.engine==='kokoro'&&!state.cached&&!state.modelPreparing&&!state.modelError)void enableKokoro({background:true});
 },[checked,online,permission,state.cached,state.modelPreparing,state.modelError,state.preferences.consent,state.preferences.engine,state.preferences.preload]);
 function allow(){setPreparationPermission('allow');setPrompt(false);void enableKokoro();}
 function pause(){setPreparationPermission('deny');cancelModelDownload();setPrompt(false);}
 const active=state.modelPreparing||state.phase==='downloading';
 const enabled=state.preferences.consent&&state.preferences.engine==='kokoro';
 const checkingContext=enabled&&contextPending&&hasContextualPhonemeBinding(word);
 const needsConsent=!enabled||!state.cached;
 return <div className="local-speech-preparation" aria-label="本地发音准备">
  {active?<><div className="preparation-line"><span role="status">正在准备本地发音</span><span>{Math.max(0,Math.min(100,state.progress))}%</span><button type="button" className="text-button" onClick={pause}>暂停</button></div><progress max={100} value={state.progress} aria-label="模型下载进度"/></>:
   state.modelError?<div className="preparation-line"><span role="status">{state.modelError}</span>{online&&<button type="button" className="text-button" onClick={allow}>重试</button>}</div>:
   enabled&&state.cached?<div className="preparation-line" role="status">{checkingContext?'正在核对原句读音':readyUS&&readyGB?<><Icon name="check" size={14}/>本地发音已就绪</>:contextual?'点击喇叭生成或播放语境发音':<><span className="speech-spinner"/>{state.preferences.preload?'正在准备本地发音':'点击喇叭准备发音'}</>}</div>:
   permission==='deny'&&!prompt?<button type="button" className="text-button" onClick={()=>setPrompt(true)}>启用本地发音</button>:
   needsConsent?<div className="preparation-consent"><p>{state.cached?'已有本地模型，启用后在本机准备发音。':'本地发音需联网从 Hugging Face 下载约 92.4 MB 模型及 28 MB 运行文件；文字不上传。'}</p>{!online&&!state.cached?<span role="status">当前离线，联网后可准备发音。</span>:<button type="button" className="text-button" onClick={()=>{setSpeechPreferences({preload:true});allow();}}>{state.cached?'启用已有模型':'允许下载并自动准备'}</button>}<button type="button" className="text-button" onClick={pause}>暂不启用</button>{!state.cached&&<details className="preparation-details"><DisclosureSummary>离线与缓存说明</DisclosureSummary><p>缓存后可离线使用；浏览器清理缓存后可能需要重新下载。</p></details>}</div>:null}
 </div>;
}

export function useLocalSpeechDialog(){
 const ref=useRef<HTMLDialogElement>(null);
 const [request,setRequest]=useState(0);
 function open(){
  if(!ref.current||ref.current.open)return;
  setRequest(n=>n+1);
  ref.current.showModal();
 }
 return {ref,request,open};
}

export function LocalSpeechDialog({dialogRef,lazy=false,...preparation}:Parameters<typeof LocalSpeechPreparation>[0]&{dialogRef:RefObject<HTMLDialogElement|null>;lazy?:boolean}){
 const heading=useId();
 return <dialog ref={dialogRef} className="word-audio-preparation speech-preparation-dialog" aria-labelledby={heading}
  onKeyDown={event=>{if(event.key==='Escape')event.stopPropagation();}}>
  <header><h3 id={heading}>本地发音</h3><button type="button" className="icon-button" aria-label="关闭发音设置" onClick={()=>dialogRef.current?.close()}><Icon name="close" size={18}/></button></header>
  {(!lazy||preparation.request!==0)&&<LocalSpeechPreparation {...preparation}/>}
 </dialog>;
}
