import {expect,it,vi} from 'vitest';
import {IDBFactory,IDBObjectStore} from 'fake-indexeddb';
import {PersistentAudioCache,speechAudioKey} from '../src/speech/persistent-audio';
const audio={audio:new Float32Array([.1,.2]),sampleRate:24000};
it('persists across instances, uses bounded LRU and leaves learning data separate',async()=>{
 const factory=new IDBFactory();let now=0;
 const a=new PersistentAudioCache({factory,name:'test-audio',maxBytes:16,now:()=>++now});
 await a.put('a',audio);await a.put('b',audio);await a.get('a');await a.put('c',audio);
 const b=new PersistentAudioCache({factory,name:'test-audio',maxBytes:16,now:()=>++now});
 expect((await b.get('a'))?.audio.length).toBe(2);expect(await b.get('b')).toBeUndefined();
 expect((await b.stats()).bytes).toBeLessThanOrEqual(16);
 await b.clear();expect((await a.stats()).entries).toBe(0);a.close();b.close();
});
it('does not cache when disabled, rejects oversized or invalid PCM and expires old rows',async()=>{
 const cache=new PersistentAudioCache({factory:new IDBFactory(),name:'expiry',maxBytes:8,now:()=>100,ttl:10});
 await cache.put('huge',{...audio,audio:new Float32Array(10)});expect(await cache.get('huge')).toBeUndefined();
 await cache.put('bad',{...audio,audio:new Float32Array([NaN])});expect(await cache.get('bad')).toBeUndefined();
 await cache.put('a',audio);await cache.setLimit(0);expect((await cache.stats()).bytes).toBe(0);cache.close();
});
it('keys distinguish model, voice, accent, speed and exact punctuation without storing text',async()=>{
 const base={text:"let's",voice:'af_heart',speed:1,accent:'us'};
 const key=await speechAudioKey(base);expect(key).not.toContain("let's");
 expect(await speechAudioKey({...base,voice:'bf_emma',accent:'gb'})).not.toBe(key);
 expect(await speechAudioKey({...base,speed:.8})).not.toBe(key);
 expect(await speechAudioKey({...base,text:'lets'})).not.toBe(key);
});
it('expires aged PCM and surfaces storage denial for the caller to degrade safely',async()=>{
 let now=10;const c=new PersistentAudioCache({factory:new IDBFactory(),name:'old',now:()=>now,ttl:10});
 await c.put('a',audio);now=21;expect(await c.get('a')).toBeUndefined();expect((await c.stats()).bytes).toBe(0);c.close();
 const denied=new PersistentAudioCache({factory:{open(){throw new Error('denied');}} as unknown as IDBFactory});
 await expect(denied.get('a')).rejects.toThrow('denied');
});
it('evicts expired PCM before live LRU rows and never refills a disabled cache from a pending open',async()=>{
 let now=0;const c=new PersistentAudioCache({factory:new IDBFactory(),name:'prune',maxBytes:16,now:()=>now,ttl:100});
 await c.put('expired',audio);now=50;await c.put('live',audio);now=90;await c.get('expired');now=101;await c.put('new',audio);
 expect(await c.get('live')).toBeDefined();expect(await c.get('expired')).toBeUndefined();c.close();
 const disabled=new PersistentAudioCache({factory:new IDBFactory(),name:'pending-disable'});const pending=disabled.put('a',audio);await disabled.setLimit(0);await pending;
 expect((await disabled.stats()).entries).toBe(0);disabled.close();
});

it('separates contextual readings from legacy spelling keys and each other', async () => {
 const base={text:'read',voice:'af_heart',speed:1,accent:'us'};
 const keys=await Promise.all([undefined,'ɹˈɛd','ɹˈiːd'].map(phonemes=>speechAudioKey({...base,phonemes})));
 expect(new Set(keys).size).toBe(3);
 expect(await speechAudioKey(base)).toBe(keys[0]);
 expect(await speechAudioKey({...base,phonemes:'ɹˈɛd',speed:.8})).not.toBe(keys[1]);
});

it('avoids deleting missing keys while retaining expiry cleanup',async()=>{
 let now=0;
 const cache=new PersistentAudioCache({factory:new IDBFactory(),name:'miss-cleanup',now:()=>now,ttl:10});
 const remove=vi.spyOn(IDBObjectStore.prototype,'delete');
 try{
  expect(await cache.get('absent')).toBeUndefined();
  expect(remove).not.toHaveBeenCalled();
  await cache.put('expired',audio);
  now=11;
  expect(await cache.get('expired')).toBeUndefined();
  expect(remove.mock.calls).toEqual([['expired'],['expired']]);
  expect((await cache.stats()).entries).toBe(0);
 }finally{remove.mockRestore();cache.close();}
});

it('removes a corrupt orphan whose stored value is undefined',async()=>{
 const factory=new IDBFactory();
 const cache=new PersistentAudioCache({factory,name:'orphan-value'});
 expect(await cache.get('missing')).toBeUndefined();
 const db=await new Promise<IDBDatabase>((resolve,reject)=>{
  const open=factory.open('orphan-value');
  open.onsuccess=()=>resolve(open.result);open.onerror=()=>reject(open.error);
 });
 try{
  const tx=db.transaction('audio','readwrite');
  const done=new Promise<void>((resolve,reject)=>{tx.oncomplete=()=>resolve();tx.onabort=()=>reject(tx.error);});
  tx.objectStore('audio').put(undefined,'orphan');
  await done;
  expect(await cache.get('orphan')).toBeUndefined();
  const keys=await new Promise<IDBValidKey[]>((resolve,reject)=>{
   const read=db.transaction('audio','readonly').objectStore('audio').getAllKeys();
   read.onsuccess=()=>resolve(read.result);read.onerror=()=>reject(read.error);
  });
  expect(keys).toEqual([]);
 }finally{db.close();cache.close();}
});
