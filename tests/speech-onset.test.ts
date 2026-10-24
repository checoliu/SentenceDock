import {expect,it} from 'vitest';
import {speechPlaybackOffset} from '../src/speech/onset';
it('skips bounded leading near-silence while keeping 60ms before the earliest faint onset',()=>{
 const a=new Float32Array(24000);a.fill(.02,9600);expect(speechPlaybackOffset(a,24000)).toBeCloseTo(.25);
 const b=new Float32Array(12000);b.fill(.0002,2400);b.fill(.1,6000);expect(speechPlaybackOffset(b,24000)).toBeCloseTo(.04);
});
it('never trims an already-starting, silent or invalid audio buffer, and leaves internal silence untouched',()=>{
 const a=new Float32Array(24000);a[0]=.001;a[20000]=.2;expect(speechPlaybackOffset(a,24000)).toBe(0);
 expect(speechPlaybackOffset(new Float32Array(2400),24000)).toBe(0);expect(speechPlaybackOffset(a,0)).toBe(0);
});
