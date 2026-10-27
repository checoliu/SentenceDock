// UI contract only. The existing player owns model, cache, cancellation and audio.
export function speechAction(state:{preferences:{engine:string;consent:boolean};phase:string;cached:boolean},ready:boolean,active=false){
 if(state.phase==='downloading')return {action:'busy',label:'正在下载模型',hint:'模型下载完成后才能准备音频。'} as const;
 if(state.preferences.engine==='kokoro'&&!state.preferences.consent)return {action:'settings',label:'启用本地发音',hint:state.cached?'模型已缓存，请在声音设置中明确启用。':'前往声音设置查看约92.4 MB模型来源并选择是否下载。'} as const;
 if(active&&state.phase==='generating')return {action:'busy',label:'正在准备音频',hint:'首次准备包含模型初始化；尚未开始播放。'} as const;
 if(state.preferences.engine==='kokoro'&&!ready)return {action:'prepare',label:'准备朗读',hint:'先在本机准备音频，完成后再次点击播放。'} as const;
 return {action:'play',label:'朗读',hint:'播放；连续点播将停止前一个声音。'} as const;
}
export function openSpeechSettings(){window.dispatchEvent(new Event('sentence-dock:open-speech-settings'));}
