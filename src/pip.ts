export interface DocumentPipAPI { requestWindow(options:{width:number;height:number}):Promise<Window> }
export function documentPipAPI(owner:Window):DocumentPipAPI|undefined {
 return (owner as Window & {documentPictureInPicture?:DocumentPipAPI}).documentPictureInPicture;
}
function copyStyles(owner:Document,target:Document){
 for(const sheet of Array.from(owner.styleSheets)){
  try{const style=target.createElement('style');style.textContent=Array.from(sheet.cssRules).map(rule=>rule.cssText).join('\n');target.head.append(style);}
  catch{if(sheet.href&&new URL(sheet.href,owner.baseURI).origin===new URL(owner.baseURI).origin){const link=target.createElement('link');link.rel='stylesheet';link.href=sheet.href;target.head.append(link);}}
 }
 target.documentElement.lang='zh-CN';target.title='SentenceDock · 字幕学习窗';target.body.className='pip-document';
}
// Owns only the document window. It never requests media/OCR or starts speech.
export class PictureInPictureSession {
 private child:Window|null=null;
 private pending:Promise<Window>|undefined;
 private revision=0;
 private resizeTimer:number|undefined;
 private disposed=false;
 private exit="未打开";
 status(){return {reason:this.exit,open:!!this.child,pending:!!this.pending};}
 private hide=()=>this.close("宿主页pagehide");
 private childHide=()=>{this.owner.clearTimeout(this.resizeTimer);this.exit="独立窗口文档pagehide";this.child=null;this.changed(null);};
 constructor(private owner:Window,private changed:(child:Window|null)=>void,private api=documentPipAPI(owner)){owner.addEventListener('pagehide',this.hide);}
 open():Promise<Window>{
  if(this.disposed)return Promise.reject(new Error('悬浮窗会话已关闭。'));
  if(this.child){this.child.focus();return Promise.resolve(this.child);}
  if(this.pending)return this.pending;
  if(!this.api)return Promise.reject(new Error('此浏览器不支持独立悬浮窗，已保留阅读空间词卡。请在桌面 Chrome 中使用。'));
  const revision=this.revision;
  // requestWindow must run before any await, directly in the click activation.
  let request:Promise<Window>;
  try{request=this.api.requestWindow({width:248,height:110});}
  catch(error){return Promise.reject(this.error(error));}
  this.pending=request.then(child=>{
   if(this.disposed||revision!==this.revision){child.close();throw new Error('悬浮窗请求已关闭。');}
   if(child.closed){this.exit="浏览器返回的窗口已关闭";throw new Error("浏览器返回的独立窗口已关闭；可继续使用阅读空间词卡。");}
   try{copyStyles(this.owner.document,child.document);}
   catch{child.close();throw new Error('悬浮窗样式初始化失败，阅读空间仍可使用。');}
   try{child.resizeTo(248,110);}catch{/* Native window limits may override the requested size. */}
   this.exit="已打开";this.child=child;child.addEventListener('pagehide',this.childHide,{once:true});this.changed(child);
   // Chrome can ignore resizeTo before its native first layout. One bounded retry; never reopen.
   this.resizeTimer=this.owner.setTimeout(()=>{if(this.child===child&&!child.closed)this.resize(false);},120);
   return child;
  }).catch(error=>{throw this.error(error);}).finally(()=>{this.pending=undefined;});
  return this.pending;
 }
 resize(expanded:boolean){
  this.owner.clearTimeout(this.resizeTimer);
  const target=expanded?{width:336,height:300}:{width:248,height:110};
  try{this.child?.resizeTo(target.width,target.height);}catch{/* Chrome may deny native resizing; responsive contents remain usable. */}
  return this.child?{requested:target,actual:{width:this.child.innerWidth,height:this.child.innerHeight}}:null;
 }
 private error(error:unknown){
  if(error && typeof error === 'object' && 'name' in error && error.name==='NotAllowedError')return new Error('悬浮窗被拒绝，请在主页面主动点击并允许此操作；阅读空间仍可使用。');
  return error instanceof Error?error:new Error('无法打开独立悬浮窗，阅读空间仍可使用。');
 }
 close(reason="主动关闭"){this.owner.clearTimeout(this.resizeTimer);this.exit=reason;this.revision++;const child=this.child;this.child=null;if(child){child.removeEventListener('pagehide',this.childHide);child.close();this.changed(null);}}
 dispose(){if(this.disposed)return;this.disposed=true;this.close("React卸载");this.owner.removeEventListener('pagehide',this.hide);}
}
