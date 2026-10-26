import {expect,it} from 'vitest';
import {speechThreadCount} from '../src/speech/runtime';
it('uses at most two WASM threads only with browser isolation and adequate cores',()=>{
 expect(speechThreadCount(true,10)).toBe(2);expect(speechThreadCount(true,4)).toBe(2);
 expect(speechThreadCount(false,10)).toBe(1);expect(speechThreadCount(true,2)).toBe(1);expect(speechThreadCount(true,undefined)).toBe(1);
});
