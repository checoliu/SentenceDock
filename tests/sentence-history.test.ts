import {expect,it} from 'vitest';
import {SubtitleHistory} from '../src/sentence-history';
const input=(text:string,time:number,confidence=95)=>({raw:text,text,confidence,time,source:'Original test'});
it('stabilizes results, keeps timestamps/raw text and filters small OCR variations',()=>{
 const h=new SubtitleHistory();h.observe(input('We love learning English.',1000));expect(h.list(1000)).toHaveLength(0);
 h.observe(input('We love learning English.',3000));expect(h.list(3000)).toHaveLength(1);
 h.observe(input('We love learnlng English.',5000));expect(h.list(5000)).toHaveLength(1);expect(h.list(5000)[0].capturedAt).toBe(1000);
 h.observe(input('We do not love learning English.',7000));h.observe(input('We do not love learning English.',9000));expect(h.list(9000)).toHaveLength(2);
});
it('joins only short-window literal overlaps and never unrelated sentences',()=>{
 const h=new SubtitleHistory();h.observe(input('I realized that learning',1000));h.observe(input('I realized that learning',2000));
 h.observe(input('that learning English could be interesting.',3000));h.observe(input('that learning English could be interesting.',4000));
 expect(h.list(4000)).toHaveLength(1);expect(h.list(4000)[0].text).toBe('I realized that learning English could be interesting.');
 h.observe(input('We preserve historical documents.',6000));h.observe(input('We preserve historical documents.',8000));expect(h.list(8000)).toHaveLength(2);
});
it('bounds history, expires it and keeps manual corrections without persisting frames',()=>{
 const h=new SubtitleHistory({limit:2,ttl:10000});for(let i=0;i<3;i++){h.observe(input(`This is sentence number ${i}.`,i*2000));h.observe(input(`This is sentence number ${i}.`,i*2000+1000));}
 expect(h.list(5000)).toHaveLength(2);const id=h.list(5000)[0].id;h.edit(id,'My corrected sentence.');expect(h.list(5000)[0]).toMatchObject({text:'My corrected sentence.',edited:true});
 h.remove(id);expect(h.list(5000)).toHaveLength(1);expect(h.list(30000)).toHaveLength(0);h.clear();
});
it('flags stable high-confidence text with obvious OCR pipe artifacts for correction',()=>{
 const h=new SubtitleHistory();h.observe(input('| realized that learning is interesting.',1000));h.observe(input('| realized that learning is interesting.',3000));expect(h.list(3000)[0].needsReview).toBe(true);expect(h.list(3000)[0].original.startsWith('|')).toBe(true);
});
it('does not archive the tail again after stitching rolling subtitles',()=>{
 const h=new SubtitleHistory();for(const t of [1000,2000])h.observe(input('I realized that learning',t));for(const t of [3000,4000,5000])h.observe(input('that learning English could be interesting.',t));expect(h.list(5000)).toHaveLength(1);
});
it('does not fill automatic history with repeated low-confidence transition-frame noise',()=>{
 const h=new SubtitleHistory();for(const time of [1000,3000,5000])h.observe(input('1 1cdlliLU lal icdallliilly English could be interesting.',time,62));expect(h.list(5000)).toEqual([]);
});
