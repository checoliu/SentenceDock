import {filterOcrLines} from './ocr-lines';
// Dedicated local, self-authored Canvas fixture. Never captures desktop/video or persists frames.
import {useEffect} from 'react';
import {playSpeech,stopSpeech,useSpeech,speechCacheStats} from './speech/player';
import {createRoot} from 'react-dom/client';
import App from './App';
import {CaptureSession} from './capture';
import {SubtitleHistory} from './sentence-history';
import './styles.css';import './product.css';import './experience.css';import './subtitle-reading.css';
const canvas=document.createElement('canvas');canvas.width=1280;canvas.height=720;
const ctx=canvas.getContext('2d')!;
const data={scenes:[] as {text:string;at:number}[],jobs:[] as {action:string;at:number;ms:number;text:string;timing?:{encodeMs:number;inferenceMs:number;transferMs?:number}}[],samples:[] as {at:number;text:string}[],longTasks:[] as number[],errors:[] as string[],assembly:[] as {at:number;ms:number;time:number;raw:string}[]};
function draw(text:string,y=610){ctx.fillStyle='#193e30';ctx.fillRect(0,0,1280,720);ctx.font='40px Arial';ctx.fillStyle='#fffefa';ctx.textAlign='center';const parts=text.split('\n');parts.forEach((s,i)=>ctx.fillText(s,640,y-(parts.length-1-i)*52));data.scenes.push({text,at:performance.now()});}
draw('We preserve the forest.');
const histories=new Set<SubtitleHistory>();
const sessions=new Set<CaptureSession>(),start=CaptureSession.prototype.start;
CaptureSession.prototype.start=function(){sessions.add(this);return start.call(this);};
const observe=SubtitleHistory.prototype.observe;
SubtitleHistory.prototype.observe=function(input){histories.add(this);const at=performance.now();const value=observe.call(this,input);data.assembly.push({at,ms:performance.now()-at,time:input.time,raw:input.raw});return value;};
let streams:MediaStream[]=[];
Object.defineProperty(navigator.mediaDevices,'getDisplayMedia',{configurable:true,value:async()=>{const stream=canvas.captureStream(5);streams.push(stream);return stream;}});
const hosts:Worker[]=[];const originalWorker=window.Worker;
window.Worker=class extends originalWorker{constructor(url:string|URL,options?:WorkerOptions){super(url,options);if(!String(url).includes('ocr-host'))return;hosts.push(this);const jobs=new Map<number,{at:number;action:string}>(),post=this.postMessage.bind(this);this.postMessage=((message:any,...rest:any[])=>{if(message.action)jobs.set(message.id,{at:performance.now(),action:message.action});return (post as any)(message,...rest);}) as typeof this.postMessage;this.addEventListener('message',event=>{const job=jobs.get(event.data.id);if(!job||event.data.progress)return;data.jobs.push({...job,ms:performance.now()-job.at,text:event.data.text??'',timing:event.data.timing});jobs.delete(event.data.id);});}};
new PerformanceObserver(list=>{data.longTasks.push(...list.getEntries().map(e=>e.duration));}).observe({type:'longtask',buffered:true});
const observed=new Set<string>();new MutationObserver(()=>{document.querySelectorAll<HTMLElement>('.dplus-text [data-sentence-id]').forEach(el=>{const text=el.querySelector('.history-main-text')?.textContent??'';const key=el.dataset.sentenceId+'|'+text;if(!observed.has(key)){observed.add(key);requestAnimationFrame(()=>data.samples.push({at:performance.now(),text}));}});}).observe(document.getElementById('root')!,{childList:true,subtree:true,characterData:true});
let refresh=setInterval(()=>ctx.drawImage(canvas,0,0),200);window.addEventListener('pagehide',()=>{clearInterval(refresh);streams.forEach(s=>s.getTracks().forEach(t=>t.stop()));},{once:true});
let speechSnapshot:ReturnType<typeof useSpeech>|undefined;
function SpeechProbe(){const state=useSpeech();useEffect(()=>{speechSnapshot=state;},[state]);return null;}
(window as any).__subtitleBench={filterLines:filterOcrLines,data,draw,speak:playSpeech,stopSpeech,speech:()=>speechSnapshot,speechCacheStats,frame:()=>canvas.toDataURL('image/png'),profiles:()=>[...sessions].map(s=>s.profile()),textProfiles:()=>[...histories].map(h=>({samples:h.profile(),trace:h.trace()})),states:()=>[...sessions].map(s=>s.state),crash:()=>{hosts.at(-1)?.terminate();hosts.at(-1)?.dispatchEvent(new Event('error'));},tracks:()=>streams.map(s=>s.getTracks().map(t=>t.readyState))};
createRoot(document.getElementById('root')!).render(<><App/><SpeechProbe/></>);

import "./brand.css";

import "./pip.css";

import './word-card.css';
