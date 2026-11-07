// Keep a bounded WASM pool and retain single-threaded playback without isolation.
export function speechThreadCount(isolated:boolean,cores?:number):1|2|4 {
 if(!isolated||!cores||cores<4)return 1;
 return cores>=8?4:2;
}
