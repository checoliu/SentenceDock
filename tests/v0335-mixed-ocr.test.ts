import {afterEach, expect, it, vi} from 'vitest';
import records from '../docs/v0335/probe-lines.json';
import caps from '../docs/v0335/capitals-line.json';
import {CaptureSession,type CaptureDependencies} from '../src/capture';
const createWorker=vi.hoisted(()=>vi.fn());
vi.mock('tesseract.js',()=>({createWorker,PSM:{SINGLE_BLOCK:6,AUTO:3}}));
afterEach(()=>{vi.useRealTimers();vi.resetModules();vi.unstubAllGlobals();createWorker.mockReset();});
async function recognize(data:unknown){
 vi.resetModules();
 const scope={location:{origin:'http://127.0.0.1'},postMessage:vi.fn(),onmessage:null as any};
 vi.stubGlobal('self',scope);
 createWorker.mockResolvedValue({worker:{addEventListener:vi.fn()},setParameters:vi.fn(),recognize:async()=>({data})});
 await import('../src/ocr-host');
 await scope.onmessage({data:{id:1,action:'init'}});
 await scope.onmessage({data:{id:2,action:'recognize',image:new ArrayBuffer(4),width:1280,height:160}});
 return scope.postMessage.mock.calls.at(-1)![0];
}
function raw(){
 return records[0];
}
it('keeps English and preserves evidence for low-confidence square-script line misreads',async()=>{
 const row=raw();
 const actual=await recognize({text:row.text,confidence:row.confidence,blocks:[{paragraphs:[{lines:row.lines}]}]});
 expect(actual.text.trim()).toBe('We are leaving after lunch.');
 expect(actual.rawText).toBe(row.text);
 expect(actual.excludedLines).toHaveLength(1);
 expect(actual.confidence).toBe(96);
});
it('does not discard difficult Latin English solely because line confidence is low',async()=>{
 const row=raw(),english={...row.lines[0],confidence:20};
 const result=await recognize({text:english.text,confidence:20,blocks:[{paragraphs:[{lines:[english]}]}]});
 expect(result.text).toBe(english.text);
 expect(result.excludedLines??[]).toEqual([]);
});
it('retains high-confidence capitals and handles missing layout without inventing text',async()=>{
 const row=raw(),capitals={...row.lines[1],confidence:96};
 const result=await recognize({text:capitals.text,confidence:96,blocks:[{paragraphs:[{lines:[capitals]}]}]});
 expect(result.text).toBe(capitals.text);
 const plain=await recognize({text:'An intact sentence.',confidence:96});
 expect(plain.text).toBe('An intact sentence.');
});

it('keeps a real all-capitals English line even with a low OCR confidence',async()=>{
 const line={...caps,confidence:20};
 const result=await recognize({text:line.text,confidence:20,blocks:[{paragraphs:[{lines:[line]}]}]});
 expect(result.text).toBe(line.text);
 expect(result.excludedLines??[]).toEqual([]);
});

async function captureResult(result:{text:string;confidence:number;rawText:string;excludedLines:string[]}){
 vi.useFakeTimers();
 const worker={recognize:async()=>result,terminate:vi.fn(async()=>{})};
 const deps:CaptureDependencies={request:async()=>({getTracks:()=>[],getVideoTracks:()=>[]}) as unknown as MediaStream,attach:async()=>{},detach:()=>{},createOcr:async()=>worker,isSelf:()=>false,frame:()=>({image:{width:1,height:1} as HTMLCanvasElement,black:false})};
 const session=new CaptureSession(deps,()=>{});
 await session.start();await vi.advanceTimersByTimeAsync(0);
 return session;
}
it('keeps rejected-frame evidence outside confirmed sentence history',async()=>{
 const session=await captureResult({text:'',confidence:0,rawText:'FEXESRT MIE.',excludedLines:['FEXESRT MIE.']});
 expect((session.state as any).recognitionEvidence?.raw).toBe('FEXESRT MIE.');
 expect(session.state.observation).toBeUndefined();
 expect(session.state.text).toBe('');
 await session.stop();vi.useRealTimers();
});
it('checks the original capture marker even if a line is excluded',async()=>{
 const session=await captureResult({text:'A readable sentence.',confidence:96,rawText:'SENTENCEDOCK_CAPTURE_GUARD\nA readable sentence.',excludedLines:['SENTENCEDOCK_CAPTURE_GUARD']});
 expect(session.state.phase).toBe('idle');
 expect(session.state.error).toMatch(/自身网页/);
 await session.stop();vi.useRealTimers();
});

it('keeps the located English glyphs without cutting into a separate neighboring text line',async()=>{
 const {SubtitleLocator}=await import('../src/crop-geometry');
 const locator=new SubtitleLocator();
 const line={text:'We are leaving after lunch.',confidence:96,x:31.5,y:73.333333,width:36.8125,height:5.333333};
 const neighbor={...line,text:'BMNFRELR.',confidence:22,y:80,height:5.5};
 const region=locator.update([line,neighbor])??locator.provisional()!;
 expect(region.y).toBeLessThan(line.y);
 expect(region.y+region.height).toBeGreaterThanOrEqual(line.y+line.height);
 expect(region.y+region.height).toBeLessThan(80); // Next line's glyphs start at 80% of this real Canvas frame.
});

it('does not keep the old vertical crop when a locked line moves above a new neighboring line',async()=>{
 const {SubtitleLocator}=await import('../src/crop-geometry');
 const locator=new SubtitleLocator();
 const old={text:'We are leaving after lunch.',confidence:96,x:31.5,y:80.555555,width:36.8125,height:5.333333};
 locator.update([old]);locator.update([old]);
 const moved={...old,y:73.333333};
 for(let i=0;i<3;i++){
  const crop=locator.update([moved,{...moved,text:'BMNFRELR.',confidence:22,y:80,height:5.5}])!;
  expect(crop.y+crop.height).toBeLessThan(80);
  expect(crop.y+crop.height).toBeGreaterThanOrEqual(moved.y+moved.height);
 }
 const far={...old,y:35};
 const farCrop=locator.update([far])!;
 expect(farCrop.y+farCrop.height).toBeLessThan(50);
});

it('keeps the established generous padding when no adjacent text boundary is known',async()=>{
 const {SubtitleLocator}=await import('../src/crop-geometry');
 const locator=new SubtitleLocator(),line={text:'Children are running beside the river.',confidence:96,x:20,y:75,width:60,height:5};
 const crop=locator.update([line])??locator.provisional()!;
 expect(crop.y+crop.height).toBeGreaterThan(line.y+line.height+2);
});
