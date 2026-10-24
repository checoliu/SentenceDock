import {expect,it} from 'vitest';
import {normalizeOcrPolarity} from '../src/ocr-contrast';
it('turns bright subtitles on a predominantly dark crop into dark text on light without changing geometry',()=>{
 const data=new Uint8ClampedArray(Array.from({length:100},(_,i)=>i<90?[20,30,20,255]:[240,240,240,255]).flat());const size=data.length;expect(normalizeOcrPolarity(data)).toBe(true);expect(data.length).toBe(size);expect([...data.slice(0,4)]).toEqual([235,225,235,255]);expect([...data.slice(-4)]).toEqual([15,15,15,255]);
});
it('does not invert normal white documents or sparse black frames',()=>{
 const white=new Uint8ClampedArray([255,255,255,255,10,10,10,255]);expect(normalizeOcrPolarity(white)).toBe(false);const black=new Uint8ClampedArray(400);expect(normalizeOcrPolarity(black)).toBe(false);
});
