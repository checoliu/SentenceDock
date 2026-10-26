// Presentation only: no timers delay React updates, persistence, or audio cleanup.
const ease='cubic-bezier(0.23, 1, 0.32, 1)';
const snapshots=new Set<HTMLElement>();
function reduced(){return typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;}
function clearSnapshots(){const interrupted=snapshots.size>0;for(const node of snapshots)node.remove();snapshots.clear();return interrupted;}
function watch(animation:Animation,done:()=>void=()=>{}){
 let ended=false;
 const media=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):null;
 function clean(){if(ended)return;ended=true;media?.removeEventListener?.('change',change);window.removeEventListener('pagehide',cancel);done();}
 function cancel(){animation.cancel();clean();}
 function change(){if(media?.matches)cancel();}
 media?.addEventListener?.('change',change);window.addEventListener('pagehide',cancel,{once:true});
 void animation.finished.then(clean,clean);
 return cancel;
}
export function enterSurface(node:HTMLElement,keyboard=false,fromMini=false){
 const reversing=clearSnapshots();
 if(keyboard||reduced()||reversing||typeof node.animate!=='function')return()=>{};
 node.dataset.surfaceMotion='enter';
 const vertical=window.innerWidth<=1100||fromMini;
 return watch(node.animate([{opacity:.65,transform:vertical?'translateY(8px) scale(.99)':'translateX(8px) scale(.99)'},{opacity:1,transform:'none'}],{duration:160,easing:getComputedStyle(node).getPropertyValue('--ease-out').trim()||ease}),()=>{delete node.dataset.surfaceMotion;});
}
export function exitSurface(node:HTMLElement|null,keyboard=false){
 clearSnapshots();
 if(!node||keyboard||reduced()||typeof node.animate!=='function')return;
 // Only an inert DOM image fades out. The real React tree unmounts immediately,
 // so AccentPronunciation / PronounceButton still run stopSpeech at the same time.
 const rect=node.getBoundingClientRect(),opacity=getComputedStyle(node).opacity;
 const scrollSelector='.word-card-scroll,textarea';
 const scrollOffsets=[...node.querySelectorAll<HTMLElement>(scrollSelector)].map(el=>({top:el.scrollTop,left:el.scrollLeft}));
 const fields=node.querySelectorAll<HTMLInputElement|HTMLTextAreaElement|HTMLSelectElement>('input,textarea,select');
 const image=node.cloneNode(true) as HTMLElement;
 image.classList.add('surface-exit');image.setAttribute('aria-hidden','true');image.inert=true;image.removeAttribute('id');
 for(const child of image.querySelectorAll('[id]'))child.removeAttribute('id');
 for(const child of image.querySelectorAll('audio,video'))child.remove();
 const fieldImages=image.querySelectorAll<HTMLInputElement|HTMLTextAreaElement|HTMLSelectElement>('input,textarea,select');
 fields.forEach((field,index)=>{const copy=fieldImages[index];if(!copy)return;copy.value=field.value;if(field.tagName==='INPUT')(copy as HTMLInputElement).checked=(field as HTMLInputElement).checked;});
 const frozen={position:'fixed',left:rect.left+'px',top:rect.top+'px',right:'auto',bottom:'auto',width:rect.width+'px',height:rect.height+'px',margin:'0',transform:'none','pointer-events':'none','z-index':'60'};
 for(const [property,value]of Object.entries(frozen))image.style.setProperty(property,value,'important');
 (node.closest('.app-shell')??document.body).append(image);snapshots.add(image);
 // Scroll offsets only apply after insertion and sizing; cloning alone resets them.
 image.querySelectorAll<HTMLElement>(scrollSelector).forEach((el,index)=>{const offset=scrollOffsets[index];if(offset){el.scrollTop=offset.top;el.scrollLeft=offset.left;}});
 image.style.setProperty('transform','none');
 const animation=image.animate([{opacity,transform:'none'},{opacity:0,transform:window.innerWidth<=1100?'translateY(6px)':'translateX(6px)'}],{duration:120,easing:getComputedStyle(node).getPropertyValue('--ease-out').trim()||ease});
 watch(animation,()=>{image.remove();snapshots.delete(image);});
}
