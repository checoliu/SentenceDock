import {useEffect} from 'react';
import {enableKokoro,useSpeech} from './player';
// Cache files only. Never instantiate a worker, infer audio or grant consent.
export function useStartupDownload(initialized:boolean){
 const {preferences}=useSpeech();
 useEffect(()=>{
  if(!initialized||!preferences.consent||preferences.engine!=='kokoro')return;
  let cancelled=false,attempts=0,timer:ReturnType<typeof setTimeout>|undefined;
  const run=async()=>{
   if(cancelled)return;
   attempts++;
   const ok=await enableKokoro({background:true});
   if(ok===false&&!cancelled&&attempts<3&&navigator.onLine)timer=setTimeout(()=>void run(),attempts*1500);
  };
  const online=()=>{if(timer)clearTimeout(timer);attempts=0;void run();};
  void run();window.addEventListener('online',online);
  return()=>{cancelled=true;if(timer)clearTimeout(timer);window.removeEventListener('online',online);};
 },[initialized,preferences.consent,preferences.engine]);
}
