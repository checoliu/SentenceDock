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
