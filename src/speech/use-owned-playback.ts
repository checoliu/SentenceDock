import{useEffect,useRef}from'react';
import{playSpeech,speechRevision,stopSpeech}from'./player';
// A passive copy of a control (e.g. in PiP) must never stop another owner's audio.
// Revision also distinguishes two requests for the same text/voice.
export function useOwnedPlayback(word:string){
 const owned=useRef<{word:string;revision:number}|null>(null);
 useEffect(()=>()=>{if(owned.current?.word!==word)return;const revision=owned.current.revision;owned.current=null;if(speechRevision()===revision)stopSpeech();},[word]);
 function ownsCurrent(){return owned.current?.word===word&&owned.current.revision===speechRevision();}
 function stop(){
  if(!ownsCurrent())return;
  owned.current=null;
  stopSpeech();
 }
 function play(...args:Parameters<typeof playSpeech>){
  const task=playSpeech(...args);
  owned.current={word,revision:speechRevision()};
  return task;
 }
 return Object.assign(play,{ownsCurrent,stop});
}
