/// <reference types="vite/client" />
import integrity from './asset-integrity.json';
export const WASM_MODULE_URL='/speech/runtime/ort-wasm-simd-threaded.jsep.mjs';
export const WASM_BINARY_URL='/speech/runtime/ort-wasm-simd-threaded.jsep.wasm';
// Vite only imports development modules from its module graph, not public/.
export function speechRuntimePaths(development:boolean){
 return {mjs:development?'/node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.jsep.mjs':WASM_MODULE_URL,wasm:WASM_BINARY_URL};
}
export const SPEECH_ASSET_CACHE='sentence-dock-speech-assets-v1';
export const SPEECH_ASSETS=Object.entries(integrity).map(([name,proof])=>({
 url:name.endsWith('.bin')?'/speech/voices/'+name:name.endsWith('.wasm')?WASM_BINARY_URL:WASM_MODULE_URL,...proof,
}));
export async function speechAssetsCached(){
 if(typeof caches==='undefined')return false;
 const cache=await caches.open(SPEECH_ASSET_CACHE);
 for(const file of SPEECH_ASSETS){const response=await cache.match(file.url);if(response?.headers.get('x-sentence-dock-sha256')!==file.sha256)return false;}
 return true;
}
export async function downloadSpeechAssets(signal?:AbortSignal){
 const cache=await caches.open(SPEECH_ASSET_CACHE);
 for(const file of SPEECH_ASSETS){
  if(signal?.aborted)throw new DOMException('Cancelled','AbortError');
  const old=await cache.match(file.url);if(old?.headers.get('x-sentence-dock-sha256')===file.sha256)continue;
  if(typeof navigator!=="undefined"&&navigator.onLine===false)throw Error("当前离线，联网后自动继续准备朗读文件。");
  const response=await fetch(file.url,{signal,credentials:'omit'});
  if(!response.ok)throw Error('朗读运行资源下载失败，请重试。');
  const bytes=await response.arrayBuffer();
  if(bytes.byteLength!==file.size)throw Error('朗读运行资源不完整，未缓存。');
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
  if(hash!==file.sha256)throw Error('朗读运行资源校验失败，未缓存。');
  await cache.put(file.url,new Response(bytes,{headers:{'Content-Type':response.headers.get('Content-Type')??'application/octet-stream','x-sentence-dock-sha256':hash}}));
  if((await cache.match(file.url))?.headers.get('x-sentence-dock-sha256')!==hash)throw Error('朗读缓存无法读取，请检查存储空间。');
 }
}
