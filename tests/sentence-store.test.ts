import {expect,it} from 'vitest';
import {IDBFactory} from 'fake-indexeddb';
import {SentenceStore} from '../src/sentence-store';
it('saves explicit excerpts, edits and persists in a separate database with bounded input',async()=>{
 const factory=new IDBFactory(),store=new SentenceStore(factory,'test-sentences');
 const card={id:'a',original:'We love learning.',text:'We love learning.',translation:'我们热爱学习。',source:'Original scene',createdAt:1000,updatedAt:1000,words:['learning'],status:'new' as const};
 await store.save(card);expect(await new SentenceStore(factory,'test-sentences').all()).toEqual([card]);
 await store.save({...card,text:'We enjoy learning.',updatedAt:2000});expect((await store.all())[0].original).toBe(card.original);
 await expect(store.save({...card,text:'x'.repeat(601)})).rejects.toThrow();await store.remove('a');expect(await store.all()).toEqual([]);
});
it('validates an entire sentence backup before merging and preserves newer local edits',async()=>{
 const store=new SentenceStore(new IDBFactory(),'test-merge');const card={id:'a',original:'Hello there.',text:'Hello there.',translation:'',source:'Test',createdAt:1000,updatedAt:2000,words:[],status:'learning' as const};await store.save(card);
 await store.merge({version:1,sentences:[{...card,text:'Old text.',updatedAt:1000}]});expect((await store.all())[0].text).toBe('Hello there.');
 await expect(store.merge({version:1,sentences:[{...card,id:'b'},{...card,id:'bad',status:'invalid'}]})).rejects.toThrow();expect(await store.all()).toHaveLength(1);
});
it('preserves optional fragment provenance for new saved excerpts without requiring it on old cards',async()=>{
 const store=new SentenceStore(new IDBFactory(),'provenance');const row={id:'p',text:'We meet again.',original:'We meet\nagain.',source:'Original',translation:'',createdAt:1000,updatedAt:2000,words:[],status:'new' as const,capture:{capturedAt:1000,quality:'stitched',mergeReason:'continuation',fragments:[{id:'f1',raw:'We meet',text:'We meet',firstSeen:1000,lastSeen:1100,confidence:96}]}};await store.save(row);expect((await store.all())[0]).toMatchObject({capture:row.capture});await expect(store.save({...row,capture:{...row.capture,fragments:[{...row.capture.fragments[0],raw:'x'.repeat(601)}]}})).rejects.toThrow();
});
