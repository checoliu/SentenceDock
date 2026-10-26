// No new model/backend: only bound the existing WASM thread pool.
export function speechThreadCount(isolated:boolean,cores?:number):1|2 {
 return isolated&&cores!==undefined&&cores>=4?2:1;
}
