// Playback only: keep original PCM/cache, every phoneme, internal pauses and ending.
// At most 250ms of < -80dB leading samples, with a 60ms attack guard.
export function speechPlaybackOffset(audio:Float32Array,sampleRate:number){
 if(!Number.isFinite(sampleRate)||sampleRate<=0)return 0;
 const first=audio.findIndex(sample=>Math.abs(sample)>.0001);
 if(first<0)return 0;
 return Math.max(0,Math.min(.25,first/sampleRate-.06));
}
