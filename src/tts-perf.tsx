import {DisclosureSummary} from './components/DisclosureSummary';
import {useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {SpeechSettings} from './components/SpeechSettings';
import {playSpeech,stopSpeech,useSpeech,speechCacheStats,prepareSpeech} from './speech/player';
import {VOICES,type VoiceId} from './speech/preferences';
import './styles.css';
export function TtsPerf(){
 const state=useSpeech(),[text,setText]=useState('beautiful'),[voice,setVoice]=useState<VoiceId>('am_michael'),[stats,setStats]=useState<unknown>(null);
 useEffect(()=>{if(state.phase==='playing')void speechCacheStats().then(setStats);},[state.phase]);
 return <main className="capture-test-page"><h1>本地发音计时</h1><p>只测生成、转换和播放器调度。没有录音、系统音频捕获或声学延迟测量；计时不代表人耳听到声音。</p><details><DisclosureSummary>本地模型与声音设置</DisclosureSummary><SpeechSettings/></details><label>测试文本<textarea aria-label="测试文本" value={text} onChange={e=>setText(e.target.value)}/></label><label>测试声线<select aria-label="测试声线" value={voice} onChange={e=>setVoice(e.target.value as VoiceId)}>{VOICES.map(v=><option key={v.id} value={v.id}>{v.name} · {v.id}</option>)}</select></label><div className="speech-actions"><button className="button primary" onClick={()=>void playSpeech(text,voice)}>播放并计时</button><button className="text-button" onClick={stopSpeech}>停止</button><button className="text-button" onClick={()=>void prepareSpeech([text],{bothAccents:true})}>空闲准备双口音</button></div><p role="status">{state.phase==='generating'?'准备中':state.phase==='playing'?'播放中':'已停止'} {state.message}</p><details><DisclosureSummary>分阶段计时（毫秒）</DisclosureSummary><pre aria-label="计时记录" style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{JSON.stringify({phase:state.phase,metrics:state.metrics,diagnostic:state.diagnostic,stats},null,2)}</pre></details></main>;
}
if(document.getElementById('root'))createRoot(document.getElementById('root')!).render(<TtsPerf/>);
