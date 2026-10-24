// Test-page only. Bound both permission waiting and acquired mic lifetime; no recordings.
export class AcousticLease{
 private revision=0;private stream:MediaStream|null=null;private context:{close():Promise<void>}|null=null;private timer:ReturnType<typeof setTimeout>|undefined;private cancelPending:(()=>void)|null=null;
 acquire(request:()=>Promise<MediaStream>):Promise<MediaStream|undefined>{
  this.close();const token=this.revision;
  return new Promise((resolve,reject)=>{
   this.cancelPending=()=>resolve(undefined);this.timer=setTimeout(()=>this.close(),8000);
   let pending:Promise<MediaStream>;try{pending=request();}catch(error){this.cancelPending=null;this.close();reject(error);return;}
   void pending.then(stream=>{
    if(token!==this.revision){stream.getTracks().forEach(t=>t.stop());return;}
    clearTimeout(this.timer);this.cancelPending=null;this.stream=stream;this.timer=setTimeout(()=>this.close(),8000);resolve(stream);
   },error=>{if(token!==this.revision)return;this.cancelPending=null;this.close();reject(error);});
  });
 }
 attach(context:{close():Promise<void>}){if(!this.stream){void context.close().catch(()=>{});return;}this.context=context;}
 close(){this.revision++;clearTimeout(this.timer);this.timer=undefined;const cancel=this.cancelPending;this.cancelPending=null;cancel?.();this.stream?.getTracks().forEach(t=>t.stop());this.stream=null;const context=this.context;this.context=null;try{void context?.close().catch(()=>{});}catch{/* Already closed. */}}
}
