import {expect,it,vi} from 'vitest';
import {LocalAIClient} from '../src/ai/client';
import {validateWordSuggestion,validateOCRSuggestion} from '../src/ai/protocol';
const word={word:'learned',sentence:'A learned teacher spoke.'};
const answer={word:'learned',lemma:'learned',pos:'adj',form:'base',meaning_zh:'博学的',explanation_zh:'此处修饰教师。',uncertain:false};
function service(){let chats=0;const fetcher=vi.fn(async(url:string,_init?:RequestInit)=>{if(url.endsWith('/api/version'))return Response.json({version:'test'});if(url.endsWith('/api/tags'))return Response.json({models:[{name:'qwen3:4b-instruct',digest:'abc'}]});if(url.endsWith('/api/show'))return Response.json({capabilities:['completion']});if(url.endsWith('/api/ps'))return Response.json({models:[]});if(url.endsWith('/api/generate'))return Response.json({done:true});chats++;return Response.json({done:true,message:{content:JSON.stringify(answer)}});});return{fetcher,count:()=>chats};}
it('is disabled by default across detection and every analysis entry point',async()=>{const s=service(),lexicon=vi.fn(),contextLexicon=vi.fn(),c=new LocalAIClient({fetch:s.fetcher,lexicon,contextLexicon});expect((await c.detect(true)).available).toBe(false);expect((await c.word(word)).status).toBe('disabled');expect((await c.context(word)).status).toBe('disabled');expect((await c.ocr({raw:'A cIear sentence.',doubtful:true,stable:true,manual:true})).status).toBe('disabled');expect(s.fetcher).not.toHaveBeenCalled();expect(lexicon).not.toHaveBeenCalled();expect(contextLexicon).not.toHaveBeenCalled();c.dispose();expect((await c.detect(true)).available).toBe(false);expect(s.fetcher).not.toHaveBeenCalled();});
it('validates source word, strict schema and rejects invented phonetics',()=>{expect(validateWordSuggestion(answer,word)).toEqual(answer);expect(()=>validateWordSuggestion({...answer,ipa:'/fake/'},word)).toThrow();expect(()=>validateWordSuggestion({...answer,word:'lead'},word)).toThrow();expect(()=>validateWordSuggestion({...answer,pos:'magic'},word)).toThrow();});
it('allows only conservative OCR suggestions, never unseen plot or changed numbers',()=>{expect(validateOCRSuggestion({decision:'suggest',suggestion:'I love English.',reason_zh:'字形混淆。'},'I l0ve EngIish.').suggestion).toBe('I love English.');for(const suggestion of ['I love English and married her.','I love French.','We meet in 2027.'])expect(()=>validateOCRSuggestion({decision:'suggest',suggestion,reason_zh:'猜测'},'We meet in 2026.')).toThrow();});
it('caches identical results by model digest and clears AI results when disabled',async()=>{const s=service(),c=new LocalAIClient({fetch:s.fetcher});c.enable(true);expect((await c.word(word)).status).toBe('ok');expect((await c.word(word)).cacheHit).toBe(true);expect(s.count()).toBe(1);c.enable(false);expect((await c.word(word)).status).toBe('disabled');expect(c.stats().entries).toBe(0);c.dispose();});
it('falls back when service/model is missing, without any pull or cloud requests',async()=>{const fetcher=vi.fn(async(_url:string)=>Response.json({models:[]})),c=new LocalAIClient({fetch:fetcher});c.enable(true);expect((await c.word(word)).status).toBe('unavailable');expect(fetcher.mock.calls.length).toBeLessThanOrEqual(3);expect(fetcher.mock.calls.every(([url])=>url.startsWith('http://127.0.0.1:11434/'))).toBe(true);c.dispose();});
it('defers AI while speech or slow OCR is active and ignores ordinary OCR frames',async()=>{const s=service(),c=new LocalAIClient({fetch:s.fetcher});c.enable(true);c.setActivity({speechBusy:true,ocrMs:0});expect((await c.word(word)).status).toBe('paused');c.setActivity({speechBusy:false,ocrMs:1400});expect((await c.word(word)).status).toBe('paused');c.setActivity({speechBusy:false,ocrMs:0});expect((await c.ocr({raw:'Good English.',doubtful:false,stable:true})).status).toBe('skipped');expect(s.count()).toBe(0);c.dispose();});
it('coalesces identical in-flight requests and rejects a second different task instead of growing a queue',async()=>{
 const s=service();let release!:(v:Response)=>void;const fetcher=vi.fn(async(url:string,init?:RequestInit)=>url.endsWith('/api/chat')?new Promise<Response>(r=>{release=r;}):s.fetcher(url,init));const c=new LocalAIClient({fetch:fetcher});c.enable(true);const one=c.word(word);await vi.waitFor(()=>expect(release).toBeTruthy());const same=c.word(word);expect((await c.word({...word,sentence:'A different context.'})).status).toBe('paused');release(Response.json({done:true,message:{content:JSON.stringify(answer)}}));expect((await one).status).toBe('ok');expect((await same).status).toBe('ok');expect(fetcher.mock.calls.filter(([url])=>url.endsWith('/api/chat'))).toHaveLength(1);c.dispose();
});
it('cancels a live AI task for speech without unloading an unconfirmed lease',async()=>{
 const s=service();let started=false;const fetcher=vi.fn(async(url:string,init?:RequestInit)=>{if(url.endsWith('/api/chat')){started=true;return new Promise<Response>((_resolve,reject)=>init?.signal?.addEventListener('abort',()=>reject(new DOMException('cancel','AbortError'))));}return s.fetcher(url,init);});const c=new LocalAIClient({fetch:fetcher});c.enable(true);const run=c.word(word);await vi.waitFor(()=>expect(started).toBe(true));c.setActivity({speechBusy:true});expect((await run).status).toBe('paused');expect(fetcher.mock.calls.some(([url])=>url.endsWith('/api/generate'))).toBe(false);c.dispose();
});
it('defers when runtime reports excessive model memory',async()=>{
 const s=service();const fetcher=vi.fn(async(url:string,init?:RequestInit)=>url.endsWith('/api/ps')?Response.json({models:[{name:'qwen3:4b-instruct',size:5*1024**3}]}):s.fetcher(url,init));const c=new LocalAIClient({fetch:fetcher});c.enable(true);expect((await c.word(word)).status).toBe('paused');expect(s.count()).toBe(0);expect(fetcher.mock.calls.some(([url])=>url.endsWith('/api/generate'))).toBe(false);c.dispose();
});
it('throttles distinct automatic OCR fragments but reuses a cached same fragment',async()=>{
 const s=service();const fetcher=vi.fn(async(url:string,init?:RequestInit)=>url.endsWith('/api/chat')?Response.json({done:true,message:{content:JSON.stringify({decision:'keep',suggestion:'',reason_zh:'拼写正确'})}}):s.fetcher(url,init));const c=new LocalAIClient({fetch:fetcher});c.enable(true);const input={raw:'A cIear sentence.',doubtful:true,stable:true};expect((await c.ocr(input)).status).toBe('ok');expect((await c.ocr(input)).cacheHit).toBe(true);expect((await c.ocr({...input,raw:'Another cIear sentence.'})).status).toBe('paused');c.dispose();
});
it('rejects remote model metadata instead of forwarding prompts to cloud',async()=>{
 const s=service();const fetcher=vi.fn(async(url:string,init?:RequestInit)=>url.endsWith('/api/show')?Response.json({capabilities:['completion'],remote_host:'https://example.com'}):s.fetcher(url,init));const c=new LocalAIClient({fetch:fetcher});c.enable(true);expect((await c.word(word)).status).toBe('unavailable');expect(s.count()).toBe(0);c.dispose();
});
it('invalidates a previously successful detection when model metadata changes to remote',async()=>{
 const s=service();let remote=false;const fetcher=vi.fn(async(url:string,init?:RequestInit)=>url.endsWith('/api/show')&&remote?Response.json({capabilities:['completion'],remote_host:'https://example.com'}):s.fetcher(url,init));const c=new LocalAIClient({fetch:fetcher});c.enable(true);expect((await c.detect()).available).toBe(true);remote=true;expect((await c.detect(true)).available).toBe(false);c.enable(true);expect((await c.word(word)).status).toBe('unavailable');expect(s.count()).toBe(0);c.dispose();
});
it('does not unload a model after this sessions finite lease has expired',async()=>{
 const s=service();let now=0,loaded=false;const fetcher=vi.fn(async(url:string,init?:RequestInit)=>{if(url.endsWith('/api/chat')){loaded=true;return s.fetcher(url,init);}if(url.endsWith('/api/ps'))return Response.json({models:loaded?[{name:'qwen3:4b-instruct',digest:'abc',size:100,expires_at:'2026-10-25T09:00:30Z'}]:[]});return s.fetcher(url,init);});const c=new LocalAIClient({fetch:fetcher,now:()=>now});c.enable(true);expect((await c.word(word)).status).toBe('ok');now=60000;c.enable(false);await Promise.resolve();expect(fetcher.mock.calls.some(([url])=>url.endsWith('/api/generate'))).toBe(false);c.dispose();
});
it('rejects the quality gate if even one word output is invalid despite high POS and meaning scores',async()=>{const {localAIQualityGate}=await import('../src/ai/quality-gate');const summary={words:{total:50,pos:49,sense:49,invalid:1,homographs:{total:20,correct:20}},ocr:{repair:{total:30,correct:28},clean:{total:10,wrongChanges:0},uncertain:{total:10,inventedChanges:0},invalid:0}};expect(localAIQualityGate(summary).passed).toBe(false);summary.words.invalid=0;expect(localAIQualityGate(summary).passed).toBe(true);});
it('shares one deadline across detection and inference, including a stalled metadata request',async()=>{const fetcher=vi.fn((_url:string,init?:RequestInit)=>new Promise<Response>((_resolve,reject)=>{if(init?.signal?.aborted)reject(new DOMException('timeout','AbortError'));else init?.signal?.addEventListener('abort',()=>reject(new DOMException('timeout','AbortError')));}));const c=new LocalAIClient({fetch:fetcher,timeoutMs:20});c.enable(true);expect((await c.word(word)).status).toBe('paused');expect(fetcher.mock.calls.some(([url])=>url.endsWith('/api/chat'))).toBe(false);c.dispose();});
it('closes without metadata or unload requests even with a confirmed live session lease',async()=>{
 const s=service();let loaded=false;const fetcher=vi.fn(async(url:string,init?:RequestInit)=>{if(url.endsWith('/api/chat')){loaded=true;return s.fetcher(url,init);}if(url.endsWith('/api/ps'))return Response.json({models:loaded?[{name:'qwen3:4b-instruct',digest:'abc',size:100,expires_at:'lease-1'}]:[]});return s.fetcher(url,init);});const c=new LocalAIClient({fetch:fetcher});c.enable(true);expect((await c.word(word)).status).toBe('ok');fetcher.mockClear();c.enable(false);c.setActivity({speechBusy:true});expect((await c.detect(true)).available).toBe(false);c.dispose();await new Promise(resolve=>setTimeout(resolve,0));expect(fetcher).not.toHaveBeenCalled();expect(c.stats().entries).toBe(0);
});
it('drops a late valid response after the user disables AI',async()=>{
 const s=service();let release!:(r:Response)=>void;const fetcher=vi.fn(async(url:string,init?:RequestInit)=>url.endsWith('/api/chat')?new Promise<Response>(resolve=>{release=resolve;}):s.fetcher(url,init));const c=new LocalAIClient({fetch:fetcher});c.enable(true);const job=c.word(word);await vi.waitFor(()=>expect(release).toBeTruthy());c.enable(false);release(Response.json({done:true,message:{content:JSON.stringify(answer)}}));expect((await job).status).toBe('disabled');expect(c.stats().entries).toBe(0);c.dispose();
});
it('aborts an active inference when live resource polling reports excessive memory',async()=>{
 const s=service();let started=false;const fetcher=vi.fn(async(url:string,init?:RequestInit)=>{if(url.endsWith('/api/chat')){started=true;return new Promise<Response>((_resolve,reject)=>init?.signal?.addEventListener('abort',()=>reject(new DOMException('memory','AbortError'))));}if(url.endsWith('/api/ps')&&started)return Response.json({models:[{name:'qwen3:4b-instruct',size:5*1024**3}]});return s.fetcher(url,init);});const c=new LocalAIClient({fetch:fetcher});c.enable(true);const job=c.word(word);await vi.waitFor(()=>expect(started).toBe(true));expect((await job).status).toBe('paused');expect(c.stats().pausedUntil).toBeGreaterThan(Date.now()+25000);c.dispose();
});
it('does not resume an old detection after closing and granting fresh page consent',async()=>{
 const s=service();let release!:(r:Response)=>void;
 const fetcher=vi.fn(async(url:string,init?:RequestInit)=>url.endsWith('/api/version')?new Promise<Response>(resolve=>{release=resolve;}):s.fetcher(url,init));
 const c=new LocalAIClient({fetch:fetcher});c.enable(true);const result=c.detect(true);
 expect(fetcher).toHaveBeenCalledTimes(2);c.enable(false);c.enable(true);
 release(Response.json({version:'test'}));expect((await result).available).toBe(false);
 expect(fetcher.mock.calls.some(([url])=>url.endsWith('/api/show'))).toBe(false);c.dispose();
});
it('never resumes a pending lease release after closing and re-enabling',async()=>{
 const s=service();let loaded=false,chatCount=0,releasing=false,release!:(r:Response)=>void;
 const row={name:'qwen3:4b-instruct',digest:'abc',size:100,expires_at:'lease-1'};
 const fetcher=vi.fn(async(url:string,init?:RequestInit)=>{
  if(url.endsWith('/api/ps'))return releasing?new Promise<Response>(resolve=>{release=resolve;}):Response.json({models:loaded?[row]:[]});
  if(url.endsWith('/api/chat')){if(++chatCount===1){loaded=true;return s.fetcher(url,init);}return new Promise<Response>((_resolve,reject)=>init?.signal?.addEventListener('abort',()=>reject(new DOMException('cancel','AbortError'))));}
  return s.fetcher(url,init);
 });
 const c=new LocalAIClient({fetch:fetcher});c.enable(true);await c.word(word);
 const second=c.word({...word,sentence:'The learned guest spoke.'});await vi.waitFor(()=>expect(chatCount).toBe(2));
 releasing=true;c.setActivity({speechBusy:true});expect((await second).status).toBe('paused');
 expect(release).toBeTruthy();c.enable(false);c.enable(true);release(Response.json({models:[row]}));
 await new Promise(resolve=>setTimeout(resolve,0));expect(fetcher.mock.calls.some(([url])=>url.endsWith('/api/generate'))).toBe(false);c.dispose();
});
it('does not revive an old resource polling loop when page consent is renewed',async()=>{
 vi.useFakeTimers();const s=service();let release!:(r:Response)=>void;
 const fetcher=vi.fn(async(url:string,init?:RequestInit)=>url.endsWith('/api/chat')?new Promise<Response>(resolve=>{release=resolve;}):s.fetcher(url,init));
 const c=new LocalAIClient({fetch:fetcher});
 try{c.enable(true);const job=c.word(word);await vi.waitFor(()=>expect(release).toBeTruthy());fetcher.mockClear();c.enable(false);c.enable(true);await vi.advanceTimersByTimeAsync(1000);expect(fetcher).not.toHaveBeenCalled();release(Response.json({done:true,message:{content:JSON.stringify(answer)}}));await job;}finally{c.dispose();vi.useRealTimers();}
});
