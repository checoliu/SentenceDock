import {useEffect} from 'react';
import {prepareSpeech,useSpeech} from './player';
// One bounded plan; changing material cancels pending jobs, never a foreground click.
export function useSpeechPreparation(texts:string[],sentence?:string){
 const {preferences}=useSpeech();
 const key=JSON.stringify(texts.slice(0,2));
 useEffect(()=>{
  if(!preferences.consent||!preferences.preload||preferences.engine!=='kokoro')return;
  const controller=new AbortController();
  const run=()=>{if(!controller.signal.aborted)void prepareSpeech(JSON.parse(key),{sentence,bothAccents:true,signal:controller.signal}).catch(()=>{});};
  const idle=window as Window & {requestIdleCallback?:(cb:()=>void,options:{timeout:number})=>number;cancelIdleCallback?:(id:number)=>void};
  const id=idle.requestIdleCallback?idle.requestIdleCallback(run,{timeout:2000}):window.setTimeout(run,800);
  return()=>{controller.abort();if(idle.cancelIdleCallback)idle.cancelIdleCallback(id);else clearTimeout(id);};
 },[key,sentence,preferences]);
}
