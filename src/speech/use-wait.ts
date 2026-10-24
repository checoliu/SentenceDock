import {useEffect,useState} from 'react';
export function useLongSpeechWait(waiting:boolean){
 const [long,setLong]=useState(false);
 useEffect(()=>{setLong(false);if(!waiting)return;const timer=setTimeout(()=>setLong(true),1500);return()=>clearTimeout(timer);},[waiting]);
 return waiting&&long;
}
