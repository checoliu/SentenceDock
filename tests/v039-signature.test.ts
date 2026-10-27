import {expect,it} from 'vitest';
import {frameSignature} from '../src/capture-browser';
it('notices even a small character pixel change away from a sparse sample grid',()=>{const pixels=new Uint8ClampedArray(120*80*4);const first=frameSignature(pixels,120,80);pixels[(37*120+53)*4+1]=255;expect(frameSignature(pixels,120,80)).not.toBe(first);expect(frameSignature(pixels,80,120)).not.toBe(frameSignature(pixels,120,80));});
