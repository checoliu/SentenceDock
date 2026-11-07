import {useEffect} from 'react';
import {prepareSpeech,warmSpeechModel,useSpeech} from './player';
// One bounded plan; changing material cancels pending jobs, never a foreground click.
export function useSpeechPreparation(texts:string[],sentence?:string,adjacent:string[]=[],priority=0,sentenceFirst=false){
 const {preferences,cached,modelPreparing}=useSpeech();
 const key=JSON.stringify(texts.slice(0,2));
 const neighbors=JSON.stringify(adjacent.slice(0,1));
 useEffect(()=>{
  if(!preferences.consent||!preferences.preload||preferences.engine!=='kokoro')return;
  const controller=new AbortController();
  let running=false;
  const run=async()=>{
   if(controller.signal.aborted||running)return;running=true;
   try{await warmSpeechModel();if(!controller.signal.aborted&&(texts.length||sentence||adjacent.length))await prepareSpeech(JSON.parse(key),{sentence,bothAccents:true,sentenceAccents:true,adjacentSentences:JSON.parse(neighbors),signal:controller.signal,priority,sentenceFirst});}
   catch{/* Optional idle work never interrupts learning or a foreground click. */}finally{running=false;}
  };
  const idle=window as Window & {requestIdleCallback?:(cb:()=>void,options:{timeout:number})=>number;cancelIdleCallback?:(id:number)=>void};
  const id=idle.requestIdleCallback?idle.requestIdleCallback(run,{timeout:500}):window.setTimeout(run,250);
  const retry=window.setInterval(()=>void run(),15000);
  return()=>{clearInterval(retry);controller.abort();if(idle.cancelIdleCallback)idle.cancelIdleCallback(id);else clearTimeout(id);};
 },[key,sentence,neighbors,preferences,cached,modelPreparing,priority,sentenceFirst]);
}
