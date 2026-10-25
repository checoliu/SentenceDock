import {useEffect,useRef,useState} from 'react';
import {AcousticLease} from './speech/acoustic-lease';
import {createRoot} from 'react-dom/client';
import {playSpeech,prepareSpeech,warmSpeechModel,wakeSpeechOutput,useAudioReady,useSpeech,stopSpeech} from './speech/player';
import {voiceForAccent,type VoiceId} from './speech/preferences';
import './styles.css';
const sentence='I realized that learning English could be interesting.';
export function SpeechLab(){
 const state=useSpeech(),[status,setStatus]=useState('麦克风未启用'),[results,setResults]=useState<string[]>([]),[armed,setArmed]=useState(false),[message,setMessage]=useState('');
 const resources=useRef<{stream:MediaStream;context:AudioContext;analyser:AnalyserNode;timer:ReturnType<typeof setInterval>;timeout:ReturnType<typeof setTimeout>}|null>(null),measurement=useRef<{start:number;label:string}|null>(null);
 const lease=useRef(new AcousticLease());
 const baseline=useRef(0),hits=useRef(0),revision=useRef(0);
 const us=voiceForAccent(state.preferences,'us'),gb=voiceForAccent(state.preferences,'gb');
 const readyUS=useAudioReady('beautiful',us),readyGB=useAudioReady('beautiful',gb),readySentence=useAudioReady(sentence,us);
 function close(){lease.current.close();revision.current++;const value=resources.current;resources.current=null;if(value){clearInterval(value.timer);clearTimeout(value.timeout);}setArmed(false);measurement.current=null;}
 useEffect(()=>{const hide=()=>{close();stopSpeech();};const visibility=()=>{if(document.visibilityState==="hidden")hide();};window.addEventListener("pagehide",hide);document.addEventListener("visibilitychange",visibility);return()=>{window.removeEventListener("pagehide",hide);document.removeEventListener("visibilitychange",visibility);hide();};},[]);
 async function microphone(){
  close();const token=revision.current;setStatus('请求本地麦克风，仅分析音量，不录音、不上传。');
  try{
   const stream=await lease.current.acquire(()=>navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false},video:false}));
   if(!stream){setStatus("麦克风授权超时或已取消；没有开始采样。");return;}
   if(token!==revision.current){stream.getTracks().forEach(t=>t.stop());return;}
   const context=new AudioContext({latencyHint:'interactive'});lease.current.attach(context);void context.resume().catch(()=>{close();setStatus('音频上下文未获允许，麦克风已关闭。');});const analyser=context.createAnalyser();analyser.fftSize=1024;context.createMediaStreamSource(stream).connect(analyser);
   const data=new Float32Array(analyser.fftSize),started=performance.now();baseline.current=0;hits.current=0;
   const timer=setInterval(()=>{
    if(context.state!=="running")return;
    analyser.getFloatTimeDomainData(data);const rms=Math.sqrt(data.reduce((sum,n)=>sum+n*n,0)/data.length);
    if(performance.now()-started<600){baseline.current=Math.max(baseline.current,rms);return;}
    if(!measurement.current){setArmed(true);setStatus('校准完成，请点击一项测量；8秒内自动关闭。');return;}
    const sample=measurement.current;hits.current=rms>Math.max(.002,baseline.current*4)?hits.current+1:0;
    if(hits.current>=2){const ms=performance.now()-sample.start;setResults(old=>[...old,`${sample.label} · 麦克风能量上升 ${ms.toFixed(1)} ms · 环境RMS ${baseline.current.toFixed(5)} · 阈值 ${Math.max(.002,baseline.current*4).toFixed(5)}`]);setStatus('测量结束，麦克风已关闭；请排除环境声误触发。');close();}
   },10);
   const timeout=setTimeout(()=>{const pending=measurement.current;if(pending)setResults(old=>[...old,pending.label+' · 未检测到可确认声音（不是0ms）']);setStatus('8秒到期，麦克风已关闭。');close();},8000);
   resources.current={stream,context,analyser,timer,timeout};
  }catch(error){close();setStatus(error instanceof Error?error.name+'：'+error.message:'麦克风不可用');}
 }
 function measure(text:string,voice:VoiceId,label:string){if(!armed)return;hits.current=0;measurement.current={start:performance.now(),label};setStatus('正在测量，保持安静。');void playSpeech(text,voice);}
 return <main className="capture-test-page"><h1>本地声学验收</h1><p>需扬声器可被麦克风听到；耳机、环境声、自动增益与音量均影响结果。仅内存分析音量，不保留原始采样，不上传。8秒强制释放。检测窗与设备延迟包含在结果中，不能把环境噪声当发音。</p><button className="button primary" onClick={()=>void (async()=>{await wakeSpeechOutput();await warmSpeechModel();await prepareSpeech(['beautiful'],{sentence,bothAccents:true,sentenceAccents:true});setMessage('本轮准备完成；以各按钮实际就绪状态为准。');})()}>准备本轮发音</button><p>{message}</p><p>美音 {us}：{readyUS?'就绪':'未就绪'} · 英音 {gb}：{readyGB?'就绪':'未就绪'} · 句子：{readySentence?'就绪':'未就绪'}</p><div className="pip-actions"><button className="button secondary" onClick={()=>void microphone()}>开始8秒麦克风校准</button><button className="text-button" onClick={()=>{close();stopSpeech();setStatus('已停止并释放麦克风');}}>停止并释放麦克风</button></div><div className="pip-actions"><button disabled={!readyUS} onClick={()=>void playSpeech("beautiful",us)}>播放就绪美音</button><button disabled={!readyGB} onClick={()=>void playSpeech("beautiful",gb)}>播放就绪英音</button><button disabled={!readySentence} onClick={()=>void playSpeech(sentence,us)}>播放就绪整句</button></div><p role="status">{status}</p><div className="pip-actions"><button disabled={!armed||!readyUS} onClick={()=>measure('beautiful',us,'美音beautiful')}>测量美音</button><button disabled={!armed||!readyGB} onClick={()=>measure('beautiful',gb,'英音beautiful')}>测量英音</button><button disabled={!armed||!readySentence} onClick={()=>measure(sentence,us,'美音完整句')}>测量整句</button></div><ol aria-label="声学测量结果">{results.map((line,i)=><li key={i}>{line}</li>)}</ol>{state.message&&<p role="alert">{state.message}</p>}<p>播放器：{state.metrics?.cacheTier??'未播放'} · 生成{state.metrics?.generateMs??0}ms · 调度{Math.round(state.metrics?.clickToAudioMs??0)}ms · 预计信号{Math.round(state.metrics?.estimatedSignalMs??0)}ms（非声学指标）</p></main>;
}
const labRoot=document.getElementById('root');if(labRoot)createRoot(labRoot).render(<SpeechLab/>);
