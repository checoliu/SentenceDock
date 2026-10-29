// Same-origin, text-free resource signals. No model, capture or audio work here.
const CHANNEL='sentence-dock.learning-priority.v1';
export function publishLearningActivity(current:()=>boolean){
 if(typeof BroadcastChannel==='undefined')return()=>{};const channel=new BroadcastChannel(CHANNEL),id=crypto.randomUUID();const send=()=>channel.postMessage({type:'activity',id,busy:current()});channel.onmessage=e=>{if(e.data?.type==='probe')send();};send();const tick=setInterval(()=>{if(current())send();},1000);return Object.assign(()=>{channel.postMessage({type:'activity',id,busy:false});clearInterval(tick);channel.close();},{notify:send});
}
export function watchLearningActivity(update:(busy:boolean)=>void){
 if(typeof BroadcastChannel==='undefined'){update(false);return()=>{};}const channel=new BroadcastChannel(CHANNEL),leases=new Map<string,number>();const refresh=()=>{const now=Date.now();for(const[id,until]of leases)if(until<now)leases.delete(id);update(leases.size>0);};channel.onmessage=e=>{const x=e.data;if(x?.type!=='activity'||typeof x.id!=='string'||x.id.length>80||typeof x.busy!=='boolean')return;if(x.busy){if(leases.size<16||leases.has(x.id))leases.set(x.id,Date.now()+3500);}else leases.delete(x.id);refresh();};channel.postMessage({type:'probe'});const timer=setInterval(refresh,1000);return()=>{clearInterval(timer);channel.close();};
}
