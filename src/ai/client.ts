import {checkUsage,type LexicalFacts,type UsageMeta} from './usage.ts';
import {loadLexicalFacts} from './facts.ts';
import {ocrDoubt,reviewOCR,spacingCandidates,type OCRReview} from './ocr-review.ts';
import {AI_MODEL,AI_ORIGIN,AI_PROTOCOL,requestBody,validateWordInput,validateWordSuggestion,validateOCRSuggestion,type WordInput,type OCRInput,type WordSuggestion,type OCRSuggestion} from './protocol.ts';
export interface AIResult<T>{status:'ok'|'disabled'|'unavailable'|'invalid'|'paused'|'skipped';value?:T;message:string;cacheHit?:boolean;elapsedMs?:number;model?:string;digest?:string;source?:'local-qwen'|'local-rules';usage?:UsageMeta;dictionaryFacts?:LexicalFacts;ocrReview?:OCRReview;metrics?:{totalMs:number;loadMs:number;evalCount:number}}
export interface Detection{available:boolean;message:string;version?:string;digest?:string}
interface Options{fetch?:(url:string,init?:RequestInit)=>Promise<Response>;now?:()=>number;timeoutMs?:number;lexicon?:(word:string)=>Promise<LexicalFacts>}
const MiB=1024*1024;
export class LocalAIClient{
 private fetcher:(url:string,init?:RequestInit)=>Promise<Response>;
 private now:()=>number;private timeout:number;private enabled=false;private disposed=false;private revision=0;
 private detection?:Detection;private detectedAt=0;private pending?:{key:string;job:Promise<AIResult<unknown>>;controller:AbortController};
 private cache=new Map<string,{value:AIResult<unknown>;time:number;bytes:number}>();private bytes=0;private owned=false;private ownedUntil=0;private ownedExpires="";private unloading?:Promise<void>;private controllers=new Set<AbortController>();private pauseUntil=0;private lastOCR=-Infinity;
 private lexicon:(word:string)=>Promise<LexicalFacts>;
 private activity={speechBusy:false,ocrMs:0,hidden:false};
 constructor(options:Options={}){this.fetcher=options.fetch??((url,init)=>fetch(url,init));this.now=options.now??Date.now;this.timeout=options.timeoutMs??15000;this.lexicon=options.lexicon??loadLexicalFacts;}
 enable(value:boolean){if(this.disposed)return;this.enabled=value;if(!value){this.revision++;this.controllers.forEach(c=>c.abort());this.cache.clear();this.bytes=0;void this.unloadOwned();}}
 stats(){return{enabled:this.enabled,entries:this.cache.size,bytes:this.bytes,maxEntries:80,maxBytes:512*1024,pending:!!this.pending,pausedUntil:this.pauseUntil,ownedModel:this.owned&&this.ownedUntil>this.now(),disposed:this.disposed};}
 setActivity(value:Partial<typeof this.activity>){this.activity={...this.activity,...value};if(this.blocked()&&this.controllers.size){this.controllers.forEach(c=>c.abort());this.pauseUntil=this.now()+1500;void this.unloadOwned();}}
 private blocked(){return this.activity.speechBusy||this.activity.ocrMs>1000||this.activity.hidden;}
 private async http(path:string,body?:unknown,signal?:AbortSignal,timeout=this.timeout):Promise<Record<string,unknown>>{
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),timeout),abort=()=>controller.abort();signal?.addEventListener('abort',abort,{once:true});if(signal?.aborted)controller.abort();
  try{const response=await this.fetcher(AI_ORIGIN+path,{method:body===undefined?'GET':'POST',body:body===undefined?undefined:JSON.stringify(body),headers:body===undefined?undefined:{'Content-Type':'application/json'},credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal:controller.signal});if(!response.ok)throw Error('本地服务返回 '+response.status);const reader=response.body?.getReader();if(!reader)throw Error('本地服务没有响应');const parts:Uint8Array[]=[];let length=0;while(true){const {done,value}=await reader.read();if(done)break;length+=value.byteLength;if(length>65536){await reader.cancel();throw Error('本地AI响应超过64KiB');}parts.push(value);}const buffer=new Uint8Array(length);let at=0;for(const part of parts){buffer.set(part,at);at+=part.length;}const parsed=JSON.parse(new TextDecoder().decode(buffer));if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))throw Error('本地服务格式错误');return parsed;
  }finally{clearTimeout(timer);signal?.removeEventListener('abort',abort);}
 }
 async detect(force=false,signal?:AbortSignal):Promise<Detection>{
  if(!force&&this.detection&&this.now()-this.detectedAt<60000)return this.detection;
  try{const [version,tags]=await Promise.all([this.http('/api/version',undefined,signal,3000),this.http('/api/tags',undefined,signal,3000)]);const models=tags.models;if(!Array.isArray(models))throw Error('模型清单格式错误');const model=models.find(m=>m?.name===AI_MODEL);if(!model||typeof model.digest!=='string'){this.detection=undefined;return{available:false,message:'本机未安装 '+AI_MODEL+'；原有学习功能可继续使用。'};}const show=await this.http('/api/show',{model:AI_MODEL},signal,3000);if(show.remote_model||show.remote_host)throw Error('拒绝云端模型');if(!Array.isArray(show.capabilities)||!show.capabilities.includes('completion'))throw Error('模型不支持文本生成');this.detection={available:true,message:'本地模型可用',version:String(version.version),digest:model.digest};this.detectedAt=this.now();return this.detection;
  }catch{this.detection=undefined;return{available:false,message:'Ollama未运行、模型不可用或浏览器拒绝本地访问；原有功能不受影响。'};}
 }
 private async unloadOwned(){
  if(this.unloading)return this.unloading;
  const valid=this.owned&&this.ownedUntil>this.now(),expires=this.ownedExpires,digest=this.detection?.digest;this.owned=false;this.ownedExpires="";
  if(!valid||!expires)return; // Ownership cannot be proved across Ollama clients; prefer pause + TTL.
  this.unloading=(async()=>{try{const ps=await this.http('/api/ps',undefined,undefined,2000),row=Array.isArray(ps.models)?ps.models.find(m=>m.name===AI_MODEL):undefined;if(row&&row.expires_at===expires&&(!row.digest||row.digest===digest))await this.http('/api/generate',{model:AI_MODEL,keep_alive:0},undefined,2500);}catch{/* Unknown ownership/resources: pause, never unload an unconfirmed external lease. */}})().finally(()=>{this.unloading=undefined;});return this.unloading;
 }

 async word(input:WordInput):Promise<AIResult<WordSuggestion>>{try{validateWordInput(input);}catch(e){return{status:'invalid',message:String(e)};}return this.run('word',input) as Promise<AIResult<WordSuggestion>>;}
 async ocr(input:OCRInput):Promise<AIResult<OCRSuggestion>>{
  if(!input.raw.trim()||input.raw.length>800)return{status:'invalid',message:'OCR片段应为1–800字符'};
  if(!input.stable||(!input.manual&&!input.doubtful))return{status:'skipped',message:'只处理稳定的疑难片段，不按帧调用AI'};
  return this.run('ocr',input) as Promise<AIResult<OCRSuggestion>>;
 }
 private async run(kind:'word'|'ocr',input:WordInput|OCRInput):Promise<AIResult<unknown>>{
  const controller=new AbortController(),started=this.now(),timer=setTimeout(()=>controller.abort(),this.timeout);this.controllers.add(controller);
  try{return await this.runRequest(kind,input,controller,started);}finally{clearTimeout(timer);this.controllers.delete(controller);}
 }
 private async runRequest(kind:'word'|'ocr',input:WordInput|OCRInput,controller:AbortController,started:number):Promise<AIResult<unknown>>{
  if(!this.enabled||this.disposed)return{status:'disabled',message:'本地AI已关闭'};
  if(this.blocked()||this.pauseUntil>this.now())return{status:'paused',message:'优先保障发音和字幕识别，AI暂缓'};
  const token=this.revision;await this.unloading;const detection=await this.detect(true,controller.signal);if(controller.signal.aborted)return{status:this.enabled?"paused":"disabled",message:"AI已取消或超过总等待上限",elapsedMs:this.now()-started};if(!this.enabled||token!==this.revision)return{status:'disabled',message:'本地AI已关闭'};if(!detection.available)return{status:'unavailable',message:detection.message};
  const payload=kind==='word'?input:{raw:(input as OCRInput).raw};const key=JSON.stringify([AI_PROTOCOL,detection.digest,kind,payload]);const cached=this.cache.get(key);
  if(cached&&this.now()-cached.time<30*60000){this.cache.delete(key);this.cache.set(key,cached);return{...cached.value,cacheHit:true,elapsedMs:this.now()-started};}if(cached){this.bytes-=cached.bytes;this.cache.delete(key);}
  if(this.pending)return this.pending.key===key?this.pending.job:{status:'paused',message:'已有一个本地AI任务，未新增排队'};
  if(kind==='ocr'&&!(input as OCRInput).manual&&this.now()-this.lastOCR<20000)return{status:'paused',message:'疑难片段冷却中，避免逐帧重复推理'};
  let monitor:ReturnType<typeof setInterval>|undefined;let monitoring=true,probing=false,probeFailures=0;
  const job=(async():Promise<AIResult<unknown>>=>{try{
   let facts:LexicalFacts|undefined,localOCR:OCRSuggestion|undefined;const spacingHints:number[]=[];
   const empty:LexicalFacts={entries:[],meanings:[],sources:[]};
   const lookup=async(word:string)=>{let abort:()=>void=()=>{};try{return await Promise.race([this.lexicon(word).catch(()=>empty),new Promise<LexicalFacts>(resolve=>{abort=()=>resolve(empty);controller.signal.addEventListener('abort',abort,{once:true});if(controller.signal.aborted)abort();})]);}finally{controller.signal.removeEventListener('abort',abort);}};
   if(kind==='word')facts=await lookup((input as WordInput).word);
   else{
    const raw=(input as OCRInput).raw,doubt=ocrDoubt(raw);
    if(doubt.kind==='incomplete')localOCR={decision:'uncertain',suggestion:'',reason_zh:doubt.reason};
    else{
     let spacing=raw;const normalized=raw.replace(/(?<=\p{L}) {2,}(?=\p{L})/gu,' ');
     for(const boundary of spacingCandidates(raw)){const [left,right]=await Promise.all([lookup(boundary.left),lookup(boundary.right)]);if(left.entries.some(e=>['noun','verb','adj','adv'].includes(e.pos))&&right.entries.some(e=>['pron','det','article','adv','conj','interj'].includes(e.pos)))spacingHints.push(boundary.offset);}
     for(const at of spacingHints.slice().sort((a,b)=>b-a))spacing=spacing.slice(0,at)+' '+spacing.slice(at);
     if(doubt.kind==='protected')localOCR={decision:'keep',suggestion:'',reason_zh:doubt.reason};
     else if(normalized!==raw)localOCR={decision:'suggest',suggestion:normalized,reason_zh:'仅规范字母之间的重复空格，不改变字词。'};
     else if(spacing!==raw)localOCR={decision:'suggest',suggestion:spacing,reason_zh:'独立离线词性与句界空格规则；不增加字词。'};
     else if(doubt.kind==='clean'){
      const tokens=[...new Set(raw.match(/[a-z]+(?:['’][a-z]+)*/gi)??[])].slice(0,80);let unknown=false;
      for(const token of tokens){if(token.length<2)continue;const f=await lookup(token);if((token===token.toLowerCase()&&f.entries.every(e=>e.word!==token&&e.word.toLowerCase()===token))||!f.entries.some(e=>['noun','verb','adj','adv','pron','det','article','prep','conj','interj','name','contraction'].includes(e.pos))){unknown=true;break;}}
      if(!unknown)localOCR={decision:'keep',suggestion:'',reason_zh:doubt.reason};
     }
    }
   }
   if(controller.signal.aborted||this.blocked()||!this.enabled||token!==this.revision)return{status:'paused',message:'已取消本地AI，优先发音/OCR'};
   if(localOCR){const value=validateOCRSuggestion(localOCR,(input as OCRInput).raw);return{status:'ok',value,source:'local-rules',message:'本地可验证规则；未请求Qwen。',elapsedMs:this.now()-started,ocrReview:reviewOCR((input as OCRInput).raw,value)};}
   const ps=await this.http('/api/ps',undefined,controller.signal,3000);const models=Array.isArray(ps.models)?ps.models:[];const own=models.find(m=>(m as {name?:string}).name===AI_MODEL) as {size?:number}|undefined;
   if(this.owned&&(this.ownedUntil<=this.now()||(own&&this.ownedExpires&&String((own as {expires_at?:string}).expires_at)!==this.ownedExpires)))this.owned=false;
   const total=models.reduce((sum:number,m)=>sum+(Number((m as {size?:number}).size)||0),0);if((own?.size??0)>4096*MiB||total>6144*MiB){this.pauseUntil=this.now()+30000;await this.unloadOwned();return{status:'paused',message:'本地模型占用过高，暂停AI任务'};}
   if(!this.enabled||token!==this.revision||controller.signal.aborted||this.blocked())return{status:'paused',message:'已取消本地AI，优先发音/OCR'};
   if(!own){this.owned=true;this.ownedUntil=this.now()+this.timeout+5000;this.ownedExpires="";}monitor=setInterval(()=>{if(probing||!monitoring)return;probing=true;void this.http('/api/ps',undefined,undefined,2000).then(status=>{if(!monitoring)return;probeFailures=0;const rows=Array.isArray(status.models)?status.models:[];const selected=rows.find(m=>m.name===AI_MODEL);if(this.owned&&!this.ownedExpires&&selected?.expires_at)this.ownedExpires=String(selected.expires_at);const bytes=rows.reduce((sum:number,m)=>sum+(Number(m.size)||0),0);if((Number(selected?.size)||0)>4096*MiB||bytes>6144*MiB){this.pauseUntil=this.now()+30000;controller.abort();void this.unloadOwned();}}).catch(()=>{if(monitoring&&++probeFailures>=2){this.pauseUntil=this.now()+30000;controller.abort();void this.unloadOwned();}}).finally(()=>{probing=false;});},1000);if(kind==='ocr')this.lastOCR=this.now();
   const wire=await this.http('/api/chat',requestBody(kind,input,facts?{entries:facts.entries.slice(0,12).map(e=>({word:e.word,pos:e.pos,forms:e.forms.filter(f=>f.word.toLowerCase()===(input as WordInput).word.toLowerCase()).slice(0,8)})),meanings:facts.meanings.slice(0,10),expansions:facts.expansions}:undefined),controller.signal);if(!this.enabled||token!==this.revision||controller.signal.aborted)return{status:'disabled',message:'本地AI已关闭或取消'};
   if(wire.done!==true||wire.done_reason==='length')throw Error('本地AI输出不完整');const message=wire.message as {content?:string};if(typeof message?.content!=='string')throw Error('本地AI没有结构化结果');const parsed=JSON.parse(message.content);const structured=kind==='word'?validateWordSuggestion(parsed,input as WordInput):validateOCRSuggestion(parsed,(input as OCRInput).raw);const usage=kind==='word'?checkUsage(input as WordInput,structured as WordSuggestion,facts!):undefined;const value=usage?.value??structured;
   if(this.owned){try{const status=await this.http('/api/ps',undefined,controller.signal,2000),row=Array.isArray(status.models)?status.models.find(m=>m.name===AI_MODEL):undefined;this.ownedExpires=typeof row?.expires_at==='string'?row.expires_at:'';this.ownedUntil=this.now()+30000;}catch{this.owned=false;}}
   if(!this.enabled||token!==this.revision||controller.signal.aborted)return{status:'paused',message:'AI已取消，结果未采纳'};
   const result:AIResult<unknown>={status:'ok',value,usage:usage?.meta,dictionaryFacts:facts,ocrReview:kind==='ocr'?reviewOCR((input as OCRInput).raw,value as OCRSuggestion):undefined,message:'本地Qwen生成，仅供参考；不替代词典或原文。',cacheHit:false,elapsedMs:this.now()-started,source:'local-qwen',model:AI_MODEL,digest:detection.digest,metrics:{totalMs:Number(wire.total_duration??0)/1e6,loadMs:Number(wire.load_duration??0)/1e6,evalCount:Number(wire.eval_count??0)}};
   const bytes=new TextEncoder().encode(JSON.stringify(result)).length;if(bytes<=512*1024){this.cache.set(key,{value:result,time:this.now(),bytes});this.bytes+=bytes;while(this.cache.size>80||this.bytes>512*1024){const oldKey=this.cache.keys().next().value!;this.bytes-=this.cache.get(oldKey)!.bytes;this.cache.delete(oldKey);}}return result;
  }catch(e){const aborted=controller.signal.aborted||(e instanceof Error&&e.name==='AbortError');if(aborted){this.pauseUntil=Math.max(this.pauseUntil,this.now()+1500);void this.unloadOwned();}return{status:aborted?'paused':'invalid',message:aborted?'AI超时或已取消，原文与词典保留。':(e instanceof Error?e.message:'AI结果无效'),elapsedMs:this.now()-started};}
  })().finally(()=>{monitoring=false;clearInterval(monitor);if(this.pending?.controller===controller)this.pending=undefined;});this.pending={key,job,controller};return job;
 }
 dispose(){this.enable(false);this.disposed=true;}
}
