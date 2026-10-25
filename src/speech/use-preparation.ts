import {useEffect} from 'react';
import {prepareSpeech,warmSpeechModel,useSpeech} from './player';
// One bounded plan; changing material cancels pending jobs, never a foreground click.
export function useSpeechPreparation(texts:string[],sentence?:string,adjacent:string[]=[]){
 const {preferences}=useSpeech();
 const key=JSON.stringify(texts.slice(0,2));
 const neighbors=JSON.stringify(adjacent.slice(0,1));
 useEffect(()=>{
  if(!preferences.consent||!preferences.preload||preferences.engine!=='kokoro'||(!texts.length&&!sentence&&!adjacent.length))return;
  const controller=new AbortController();
  const run=async()=>{if(controller.signal.aborted)return;await prepareSpeech(JSON.parse(key),{sentence,bothAccents:true,sentenceAccents:true,adjacentSentences:JSON.parse(neighbors),signal:controller.signal}).catch(()=>{});if(!controller.signal.aborted)await warmSpeechModel();};
  const idle=window as Window & {requestIdleCallback?:(cb:()=>void,options:{timeout:number})=>number;cancelIdleCallback?:(id:number)=>void};
  const id=idle.requestIdleCallback?idle.requestIdleCallback(run,{timeout:500}):window.setTimeout(run,250);
  const retry=window.setInterval(()=>void run(),15000);
  return()=>{clearInterval(retry);controller.abort();if(idle.cancelIdleCallback)idle.cancelIdleCallback(id);else clearTimeout(id);};
 },[key,sentence,neighbors,preferences]);
}
