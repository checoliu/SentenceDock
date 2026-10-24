// Test-page only resource ownership. No samples/recordings or network.
export class AcousticLease{
 private revision=0;private stream:MediaStream|null=null;private context:{close():Promise<void>}|null=null;private timer:ReturnType<typeof setTimeout>|undefined;
 async acquire(request:()=>Promise<MediaStream>){
  this.close();const token=this.revision,stream=await request();
  if(token!==this.revision){stream.getTracks().forEach(t=>t.stop());return;}
  this.stream=stream;this.timer=setTimeout(()=>this.close(),8000);return stream;
 }
 attach(context:{close():Promise<void>}){if(!this.stream){void context.close().catch(()=>{});return;}this.context=context;}
 close(){this.revision++;clearTimeout(this.timer);this.timer=undefined;this.stream?.getTracks().forEach(t=>t.stop());this.stream=null;const context=this.context;this.context=null;try{void context?.close().catch(()=>{});}catch{/* Already closed. */}}
}
