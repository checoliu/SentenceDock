import {useEffect} from 'react';
import {prepareSpeech,useSpeech} from './player';
// At most two selected/nearby words; cancelling this effect never plays sound.
export function useSpeechPreparation(texts:string[]){
 const {preferences}=useSpeech();
 const key=JSON.stringify(texts.slice(0,2));
 useEffect(()=>{
  if(!preferences.consent||!preferences.preload||preferences.engine!=='kokoro')return;
  let cancelled=false;
  const run=()=>{if(!cancelled)void prepareSpeech(JSON.parse(key)).catch(()=>{});};
  const idle=window as Window & {requestIdleCallback?:(cb:()=>void,options:{timeout:number})=>number;cancelIdleCallback?:(id:number)=>void};
  const id=idle.requestIdleCallback?idle.requestIdleCallback(run,{timeout:2500}):window.setTimeout(run,1200);
  return()=>{cancelled=true;if(idle.cancelIdleCallback)idle.cancelIdleCallback(id);else clearTimeout(id);};
 },[key,preferences]);
}
