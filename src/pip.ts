export interface DocumentPipAPI { requestWindow(options:{width:number;height:number}):Promise<Window> }
export function documentPipAPI(owner:Window):DocumentPipAPI|undefined {
 return (owner as Window & {documentPictureInPicture?:DocumentPipAPI}).documentPictureInPicture;
}
function copyStyles(owner:Document,target:Document){
 // about:blank inherits the opener's base URL. Do not insert <base>: production CSP forbids it.
 const viewport=target.createElement('meta');viewport.name='viewport';viewport.content='width=device-width, initial-scale=1';target.head.append(viewport);
 for(const icon of owner.querySelectorAll<HTMLLinkElement>('link[rel="icon"]')){
  if(new URL(icon.href,owner.baseURI).origin!==new URL(owner.baseURI).origin)continue;
  const link=target.createElement('link');link.rel='icon';link.type=icon.type;link.href=icon.href;target.head.append(link);
 }
 for(const sheet of Array.from(owner.styleSheets)){
  try{const style=target.createElement('style');style.textContent=Array.from(sheet.cssRules).map(rule=>rule.cssText).join('\n');target.head.append(style);}
  catch{if(sheet.href&&new URL(sheet.href,owner.baseURI).origin===new URL(owner.baseURI).origin){const link=target.createElement('link');link.rel='stylesheet';link.href=sheet.href;target.head.append(link);}}
 }
 target.documentElement.lang='zh-CN';target.title='SentenceDock · 字幕学习窗';target.body.className='pip-document';
}
// Owns only the document window. It never requests media/OCR or starts speech.
export class PictureInPictureSession {
 private child:Window|null=null;
 private childHide:(()=>void)|undefined;
 private pending:Promise<Window>|undefined;
 private revision=0;
 private disposed=false;
 private compactSize:{width:number;height:number;outerWidth:number;outerHeight:number}|undefined;
 private opener:HTMLElement|null=null;
 private exit='未打开';
 status(){return {reason:this.exit,open:!!this.child&&!this.child.closed,pending:!!this.pending};}
 private hide=()=>this.close('宿主页pagehide');
 constructor(private owner:Window,private changed:(child:Window|null)=>void,private api=documentPipAPI(owner)){owner.addEventListener('pagehide',this.hide);}
 private detach(){if(this.child&&this.childHide)this.child.removeEventListener('pagehide',this.childHide);this.childHide=undefined;this.child=null;}
 private restoreFocus(child?:Window){
  // Focus the document control only; never activate an unrelated native window.
  if(this.owner.document.visibilityState==='hidden')return;
  const active=this.owner.document.activeElement;
  if(active&&active!==this.owner.document.body&&active!==this.opener&&active!==child?.frameElement)return;
  const target=this.opener?.isConnected?this.opener:this.owner.document.querySelector<HTMLElement>('[data-pip-launch]');
  target?.focus({preventScroll:true});
 }
 open():Promise<Window>{
  if(this.disposed)return Promise.reject(new Error('悬浮窗会话已关闭。'));
  if(this.child&&!this.child.closed){this.child.focus();return Promise.resolve(this.child);}
  if(this.child){this.detach();this.changed(null);}
  if(this.pending)return this.pending;
  if(!this.api)return Promise.reject(new Error('此浏览器不支持独立悬浮窗，已保留网页内学习面板。请在桌面 Chrome 中使用。'));
  this.opener=this.owner.document.activeElement===this.owner.document.body?null:this.owner.document.activeElement as HTMLElement|null;
  const revision=this.revision;
  // requestWindow must run before any await, directly in the click activation.
  let request:Promise<Window>;
  try{request=this.api.requestWindow({width:360,height:300});}
  catch(error){return Promise.reject(this.error(error));}
  const pending=request.then(child=>{
   if(this.disposed||revision!==this.revision){if(child!==this.child&&!child.closed)child.close();throw new Error('悬浮窗请求已关闭。');}
   if(child.closed){this.exit='浏览器返回的窗口已关闭';throw new Error('浏览器返回的独立窗口已关闭；可继续使用网页内学习面板。');}
   try{copyStyles(this.owner.document,child.document);}
   catch{child.close();throw new Error('悬浮窗样式初始化失败，网页内学习面板仍可使用。');}
   this.exit='已打开';this.child=child;this.compactSize={width:child.innerWidth,height:child.innerHeight,outerWidth:child.outerWidth,outerHeight:child.outerHeight};
   this.childHide=()=>{if(this.child!==child)return;this.exit='独立窗口文档pagehide';this.detach();this.changed(null);this.restoreFocus(child);};
   child.addEventListener('pagehide',this.childHide,{once:true});this.changed(child);
   return child;
  }).catch(error=>{throw this.error(error);}).finally(()=>{if(this.pending===pending)this.pending=undefined;});
  this.pending=pending;return pending;
 }
 resize(expanded:boolean){
  // Native PiP limits scale oversized requests. Keep the outer aspect ratio so
  // expanding on a constrained screen cannot turn into a narrower portrait window.
  const child=this.child;if(!child)return null;
  const frameWidth=Math.max(0,child.outerWidth-child.innerWidth),frameHeight=Math.max(0,child.outerHeight-child.innerHeight);
  const compact=this.compactSize!;
  const outer=expanded?{width:Math.round(child.outerWidth*1.4),height:Math.round(child.outerHeight*1.4)}:{width:compact.outerWidth,height:compact.outerHeight};
  const requested=expanded?{width:outer.width-frameWidth,height:outer.height-frameHeight}:{width:compact.width,height:compact.height};
  let constrained=false;
  try{child.resizeTo(outer.width,outer.height);}catch{constrained=true;}
  // Completion is asynchronous; the view observes resize rather than retrying without a gesture.
  return {requested,actual:{width:child.innerWidth,height:child.innerHeight},constrained};
 }
 private error(error:unknown){
  if(error && typeof error==='object' && 'name' in error && error.name==='NotAllowedError')return new Error('悬浮窗被拒绝，请在主页面主动点击并允许此操作；网页内学习面板仍可使用。');
  return error instanceof Error?error:new Error('无法打开独立悬浮窗，网页内学习面板仍可使用。');
 }
 close(reason='主动关闭'){
  this.exit=reason;this.revision++;this.pending=undefined;const child=this.child;this.detach();
  if(child){if(!child.closed)child.close();this.changed(null);if(reason==='主动关闭')this.restoreFocus(child);}
 }
 dispose(){if(this.disposed)return;this.disposed=true;this.close('React卸载');this.owner.removeEventListener('pagehide',this.hide);}
}
