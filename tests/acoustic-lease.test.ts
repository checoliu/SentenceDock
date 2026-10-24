import {expect,it,vi} from 'vitest';
import {AcousticLease} from '../src/speech/acoustic-lease';
it('releases an acquired mic even if subsequent AudioContext setup fails, and enforces eight seconds',async()=>{
 vi.useFakeTimers();const stop=vi.fn(),stream={getTracks:()=>[{stop}]} as unknown as MediaStream;const lease=new AcousticLease();await lease.acquire(async()=>stream);lease.close();expect(stop).toHaveBeenCalledOnce();await lease.acquire(async()=>stream);await vi.advanceTimersByTimeAsync(8000);expect(stop).toHaveBeenCalledTimes(2);vi.useRealTimers();
});
it('stops late permission results after page close instead of adopting the stream',async()=>{
 let resolve!:(s:MediaStream)=>void;const stop=vi.fn(),lease=new AcousticLease(),pending=lease.acquire(()=>new Promise(r=>{resolve=r;}));lease.close();resolve({getTracks:()=>[{stop}]} as unknown as MediaStream);expect(await pending).toBeUndefined();expect(stop).toHaveBeenCalledOnce();
});
it('cancels a permission request that never settles after eight seconds',async()=>{
 vi.useFakeTimers();const lease=new AcousticLease(),pending=lease.acquire(()=>new Promise(()=>{}));await vi.advanceTimersByTimeAsync(8000);expect(await pending).toBeUndefined();vi.useRealTimers();
});
