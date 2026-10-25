import {expect,it} from 'vitest';
import {containRect,moveCrop,SubtitleLocator} from '../src/crop-geometry';
it('maps contain letterboxes to the actual displayed video',()=>{
 expect(containRect(400,400,1920,1080)).toEqual({x:0,y:87.5,width:400,height:225});
 expect(containRect(400,200,100,100)).toEqual({x:100,y:0,width:200,height:200});
});
it('moves and resizes all edges inside video bounds using normalized coordinates',()=>{
 const r={x:10,y:70,width:80,height:20};
 expect(moveCrop(r,'move',50,40)).toEqual({x:20,y:80,width:80,height:20});
 expect(moveCrop(r,'nw',-30,-90)).toEqual({x:0,y:0,width:90,height:90});
 expect(moveCrop(r,'se',100,100)).toEqual({x:10,y:70,width:90,height:30});
 expect(moveCrop(r,'e',-100,0).width).toBe(5);
});
it('locks only stable bottom English lines, tracks jitter and retains lock over missing frames',()=>{
 const tracker=new SubtitleLocator();const line={text:'We preserve the forest.',confidence:94,x:18,y:80,width:62,height:8};
 expect(tracker.update([line])).toBeNull();const locked=tracker.update([line]);expect(locked?.y).toBeLessThan(80);
 const moved=tracker.update([{...line,y:82}]);expect(moved!.y).toBeGreaterThan(locked!.y);expect(moved!.y).toBeLessThan(82);
 expect(tracker.update([])).toEqual(moved);expect(tracker.update([{...line,text:'Play Settings Subscribe',y:93}])).toEqual(moved);
});
it('keeps both aligned lines of a two-line subtitle inside the automatically locked crop',()=>{
 const locator=new SubtitleLocator(),lines=[{text:'I realized that learning',confidence:94,x:20,y:78,width:60,height:5},{text:'English could be interesting.',confidence:94,x:20,y:85,width:60,height:5}];
 locator.update(lines);const region=locator.update(lines)!;expect(region.y).toBeLessThanOrEqual(78);expect(region.y+region.height).toBeGreaterThanOrEqual(90);
});
it('reports an unconfirmed lock after misses instead of calling a stale region locked',()=>{
 const locator=new SubtitleLocator(),line={text:'We preserve the forest.',confidence:95,x:20,y:80,width:60,height:6};locator.update([line]);locator.update([line]);expect(locator.status().locked).toBe(true);locator.update([]);expect(locator.status().locked).toBe(false);expect(locator.status().retained).toBe(true);
});
it('rejects test-page controls and off-center button text rather than locking above the subtitle',()=>{
 const locator=new SubtitleLocator();const lines=[{text:'Run local OCR test',confidence:99,x:10,y:76,width:40,height:5},{text:'Click next sentence',confidence:99,x:1,y:90,width:25,height:4},{text:'We preserve these documents.',confidence:90,x:18,y:84,width:64,height:5}];locator.update(lines);const region=locator.update(lines)!;expect(region.y).toBeGreaterThan(79);expect(region.width).toBeGreaterThan(60);
 const empty=new SubtitleLocator();empty.update(lines.slice(0,2));expect(empty.update(lines.slice(0,2))).toBeNull();expect(empty.status().locked).toBe(false);
});
it('expands a locked single line immediately to contain a reliable second subtitle line',()=>{
 const locator=new SubtitleLocator(),line={text:'We must preserve',confidence:95,x:25,y:80,width:50,height:5};locator.update([line]);locator.update([line]);const expanded=locator.update([line,{...line,text:'these documents for the future.',y:88,width:55}])!;expect(expanded.y+expanded.height).toBeGreaterThanOrEqual(93);
});
it('uses a safe wider provisional region before confirming a suddenly longer caption',()=>{
 const tracker=new SubtitleLocator(),short={text:'We would meet',confidence:95,x:35,y:80,width:30,height:5};tracker.update([short]);tracker.update([short]);const wider=tracker.update([{...short,text:'meet again I really wanted to tell you',x:15,width:70}])!;expect(wider.x).toBeLessThanOrEqual(15);expect(wider.x+wider.width).toBeGreaterThanOrEqual(85);expect(tracker.status().locked).toBe(false);
});
