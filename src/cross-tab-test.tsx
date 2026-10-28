// Explicit local QA entry only. Production index.html keeps native getDisplayMedia unchanged.
import {createRoot} from 'react-dom/client';
import App from './App';
import './styles.css';import './product.css';import './experience.css';import './subtitle-reading.css';
import './brand.css';import './pip.css';import './word-card.css';
let source:Window|null=null;
const streams:MediaStream[]=[];
const events:{name:string;at:number;visibility:string;detail?:string}[]=[];
const record=(name:string,detail?:string)=>events.push({name,at:performance.now(),visibility:document.visibilityState,detail});
document.getElementById('test-source')!.onclick=()=>{
 source=window.open('/ocr-test.html','sentencedock-owned-source');
 document.getElementById('test-status')!.textContent=source?'已授权本次自制 Canvas 测试':'测试页打开失败';
};
Object.defineProperty(navigator.mediaDevices,'getDisplayMedia',{configurable:true,value:async()=>{
 if(!source||source.closed||source.location.origin!==location.origin)throw new DOMException('请先主动打开本地测试源','NotAllowedError');
 const canvas=source.document.querySelector<HTMLCanvasElement>('#scene');
 if(!canvas)throw new DOMException('自制测试画面尚未就绪','NotReadableError');
 const sourceWindow=source,stream=canvas.captureStream(5);
 const repaint=sourceWindow.setInterval(()=>canvas.getContext('2d')?.drawImage(canvas,0,0),200);
 const track=stream.getVideoTracks()[0],stop=track.stop.bind(track);
 const release=()=>{sourceWindow.clearInterval(repaint);sourceWindow.removeEventListener('pagehide',release);stop();};
 track.stop=release;track.addEventListener('ended',release,{once:true});sourceWindow.addEventListener('pagehide',release,{once:true});
 streams.push(stream);record('fixture-stream');return stream;
}});
const hosts:Worker[]=[];const originalWorker=window.Worker;
const jobs:{action:string;ms:number;text:string}[]=[];
window.Worker=class extends originalWorker{constructor(url:string|URL,options?:WorkerOptions){super(url,options);if(!String(url).includes('ocr-host'))return;hosts.push(this);
 const pending=new Map<number,{action:string;at:number}>(),post=this.postMessage.bind(this);
 this.postMessage=((message:any,...rest:any[])=>{if(message.action)pending.set(message.id,{action:message.action,at:performance.now()});return (post as any)(message,...rest);}) as typeof this.postMessage;
 this.addEventListener('message',event=>{const job=pending.get(event.data.id);if(!job||event.data.progress)return;jobs.push({action:job.action,ms:performance.now()-job.at,text:event.data.text??''});pending.delete(event.data.id);});
}};
const api=(window as any).documentPictureInPicture;
api?.addEventListener('enter',(event:any)=>{record('enter');event.window.addEventListener('pagehide',()=>record('child-pagehide'),{once:true});});
for(const name of ['visibilitychange','focus','blur','pagehide'])window.addEventListener(name,()=>record(name));
window.addEventListener('pagehide',()=>streams.forEach(s=>s.getTracks().forEach(t=>t.stop())),{once:true});
(window as any).__crossTab={events,jobs,crash:()=>{hosts.at(-1)?.terminate();hosts.at(-1)?.dispatchEvent(new Event('error'));},tracks:()=>streams.map(s=>s.getTracks().map(t=>t.readyState)),native:()=>({open:!!api?.window&&!api.window.closed,matches:!!api?.window?.document.querySelector('.pip-root')})};
createRoot(document.getElementById('root')!).render(<App/>);
