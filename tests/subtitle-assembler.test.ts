import {expect,it} from 'vitest';
import {SubtitleHistory} from '../src/sentence-history';
const frame=(text:string,time:number,extra:Record<string,unknown>={})=>({text,raw:text,confidence:96,time,source:'Original D+ scene',...extra});
function stable(h:SubtitleHistory,text:string,time:number,extra:Record<string,unknown>={}){h.observe(frame(text,time,extra));h.observe(frame(text,time+500,extra));}
it('assembles the required three screens into exactly two complete sentences',()=>{
 const h=new SubtitleHistory();stable(h,'I never thought we would',1000);stable(h,'meet again.I really wanted to tell you',3000);stable(h,'the truth.',5000);h.flush('stop',6000);
 expect(h.list(6000).map(r=>r.text).reverse()).toEqual(['I never thought we would meet again.','I really wanted to tell you the truth.']);
 expect(h.list(6000).every(row=>row.fragments!.length>=2)).toBe(true);
});
it('splits three sentences in one frame without splitting abbreviations or decimals',()=>{
 const h=new SubtitleHistory();stable(h,'Dr. Smith met Mr. Lee in the U.S. They paid 3.14 dollars.Thanks!',1000);h.flush('stop',2000);
 expect(h.list(2000).map(r=>r.text).reverse()).toEqual(['Dr. Smith met Mr. Lee in the U.S.','They paid 3.14 dollars.','Thanks!']);
});
it('stitches three-plus screens and keeps rolling overlap only once',()=>{
 const h=new SubtitleHistory();stable(h,'We must preserve these',1000);stable(h,'preserve these historical documents',3000);stable(h,'for future generations',5000);stable(h,'and for our children.',7000);
 expect(h.list(8000).map(r=>r.text)).toEqual(['We must preserve these historical documents for future generations and for our children.']);
});
it('keeps speakers and scene changes separate, flushing incomplete text as editable fragments',()=>{
 const h=new SubtitleHistory();stable(h,'I thought we could',1000,{speaker:'A'});stable(h,'leave now',3000,{speaker:'B'});h.flush('scene',4000);
 expect(h.list(4000)).toHaveLength(2);expect(h.list(4000).every(r=>r.needsReview)).toBe(true);expect(h.list(4000).some(r=>r.text.includes('could leave'))).toBe(false);
});
it('handles fast one-frame subtitles, static repeats, missing frames and timeout without inventing words',()=>{
 const h=new SubtitleHistory();h.observe(frame('I never thought we would',1000));h.observe(frame('meet again.',2000));h.flush('stop',3000);expect(h.list(3000).map(r=>r.text)).toEqual(['I never thought we would meet again.']);
 const g=new SubtitleHistory();for(let t=0;t<10;t++)g.observe(frame('A quiet evening.',t*1000));expect(g.list(10000)).toHaveLength(1);
 const gap=new SubtitleHistory();stable(gap,'I really wanted to',1000);stable(gap,'The weather is fine.',30000);expect(gap.list(31000).some(r=>r.text.includes('to The'))).toBe(false);
});
it('supports manual splitting, merging, grouping and undo while preserving later new arrivals',()=>{
 const h=new SubtitleHistory();stable(h,'Hello there. We meet again.',1000);const rows=h.list(2000);h.merge(rows.map(r=>r.id));expect(h.list(2000)).toHaveLength(1);
 stable(h,'A later sentence.',3000);h.undo();expect(h.list(4000)).toHaveLength(3);
 const id=h.list(4000).find(r=>r.text==='We meet again.')!.id;h.edit(id,'We meet again.\nIt is nice.');h.split(id);expect(h.list(4000)).toHaveLength(4);h.undo();expect(h.list(4000).find(r=>r.id===id)?.text).toContain('\n');
});
it('removes standalone cue numbers/timecodes while preserving raw fragment provenance',()=>{
 const h=new SubtitleHistory();const text='12\n00:00:01,000 --> 00:00:03,000\nWe meet again.';stable(h,text,1000);expect(h.list(2000)[0].text).toBe('We meet again.');expect(h.list(2000)[0].fragments![0].raw).toContain('00:00:01');
});
it('retains distinct uppercase fragments without a reliable continuation or inventing punctuation',()=>{
 const h=new SubtitleHistory();stable(h,'A long quiet evening',1000);stable(h,'The next scene begins',3000);h.flush('stop',5000);expect(h.list(5000).map(r=>r.text).reverse()).toEqual(['A long quiet evening','The next scene begins']);expect(h.list(5000).every(r=>r.needsReview)).toBe(true);
});
it('manual punctuation split never discards an unfinished trailing fragment',()=>{
 const h=new SubtitleHistory();stable(h,'A starting sentence.',1000);const id=h.list(2000)[0].id;h.edit(id,'One complete sentence. Another complete sentence. unfinished tail');expect(h.split(id)).toBe(true);expect(h.list(2000).map(r=>r.text).reverse()).toEqual(['One complete sentence.','Another complete sentence.','unfinished tail']);
});
it('removes an already completed rolling prefix before extending the unfinished suffix',()=>{
 const h=new SubtitleHistory();stable(h,'We meet again. I wanted',1000);stable(h,'We meet again. I wanted to tell you.',3000);expect(h.list(4000).map(r=>r.text).reverse()).toEqual(['We meet again.','I wanted to tell you.']);
});
it('undo keeps observation times that arrived after the manual edit',()=>{
 const h=new SubtitleHistory({ttl:10000});stable(h,'We meet again.',1000);const id=h.list(2000)[0].id;h.edit(id,'My correction.');stable(h,'We meet again.',10000);h.undo();expect(h.list(15000)[0]).toMatchObject({id,text:'We meet again.',lastSeen:10500});
});
it('flushes a final high-confidence single frame on timeout even if no next frame arrives',()=>{
 const h=new SubtitleHistory();h.observe(frame('The last sentence.',1000));expect(h.list(15000).map(r=>r.text)).toEqual(['The last sentence.']);
});
