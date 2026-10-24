import {expect,it} from 'vitest';
import {PreparationBudget} from '../src/speech/preparation-budget';
it('bounds rolling background inference time while letting expired work age out',()=>{
 const b=new PreparationBudget(12000,60000);b.record(8000,1000);expect(b.canRun(1001)).toBe(true);b.record(5000,2000);expect(b.canRun(2001)).toBe(false);expect(b.spent(2001)).toBe(13000);expect(b.canRun(63000)).toBe(true);
});
it('uses a smaller allowance while OCR is active without affecting cached or foreground playback',()=>{
 const b=new PreparationBudget(12000,60000);b.record(6500,1000);expect(b.canRun(1001,6000)).toBe(false);expect(b.canRun(1001,12000)).toBe(true);
});
