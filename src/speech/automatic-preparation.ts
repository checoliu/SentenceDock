import {useSyncExternalStore} from 'react';
export const PREPARATION_PERMISSION_KEY='sentence-dock.speech-auto.v1';
export type PreparationPermission='ask'|'allow'|'deny';
const listeners=new Set<()=>void>();
export function readPreparationPermission():PreparationPermission{
 try{const value=localStorage.getItem(PREPARATION_PERMISSION_KEY);return value==='allow'||value==='deny'?value:'ask';}catch{return 'ask';}
}
let transient:PreparationPermission|undefined;
export function setPreparationPermission(value:PreparationPermission){
 transient=value;
 try{localStorage.setItem(PREPARATION_PERMISSION_KEY,value);transient=undefined;}catch{/* Permission remains usable in this tab without weakening download consent. */}
 listeners.forEach(fn=>fn());
}
export function usePreparationPermission(){
 return useSyncExternalStore(fn=>{listeners.add(fn);return()=>{listeners.delete(fn);};},()=>transient??readPreparationPermission(),()=> 'ask' as const);
}
