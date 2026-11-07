import {expect,it} from 'vitest';
import {speechThreadCount} from '../src/speech/runtime';
it('preserves the single- and dual-thread tiers on smaller or non-isolated browsers',()=>{
 expect(speechThreadCount(true,10)).toBe(4);expect(speechThreadCount(true,4)).toBe(2);
 expect(speechThreadCount(false,10)).toBe(1);expect(speechThreadCount(true,2)).toBe(1);expect(speechThreadCount(true,undefined)).toBe(1);
});

it('allows four threads on an isolated browser reporting at least eight logical cores',()=>{
 expect(speechThreadCount(true,8)).toBe(4);
 expect(speechThreadCount(true,7)).toBe(2);
 expect(speechThreadCount(false,8)).toBe(1);
});
