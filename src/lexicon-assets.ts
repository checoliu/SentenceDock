import{normalizeWord}from'./domain';
type Bundle={reviewIPA?:Record<string,unknown[]>;reviewLinks?:Record<string,unknown[]>;version:number;dictionary:Record<string,Record<string,unknown>>;details:Record<string,Record<string,unknown>>};
export function wordBucket(word:string){let hash=2166136261;for(const byte of new TextEncoder().encode(normalizeWord(word)))hash=Math.imul(hash^byte,16777619)>>>0;return(hash%512).toString(16).padStart(3,'0');}
export function createIndexedLoader(fetcher:(name:string)=>Promise<unknown>,limit=8){
 const cache=new Map<string,Promise<Bundle>>();
 const load=async(namespace:'dictionary'|'details',name:string,word:string):Promise<unknown>=>{
  const key=normalizeWord(word),bucket=wordBucket(key);let job=cache.get(bucket);
  if(!job){job=fetcher(bucket+'.json.gz').then(value=>{const b=value as Bundle;if(!b||b.version!==1||!b.dictionary||!b.details)throw Error('词典索引格式损坏');return b;}).catch(error=>{if(cache.get(bucket)===job)cache.delete(bucket);throw error;});cache.set(bucket,job);if(cache.size>limit)cache.delete(cache.keys().next().value!);}
  cache.delete(bucket);cache.set(bucket,job);const bundle=await job,source=Object.hasOwn(bundle[namespace],name)?bundle[namespace][name]:{};
  const project=(value:unknown)=>value&&typeof value==='object'&&Object.hasOwn(value,key)?{[key]:(value as Record<string,unknown>)[key]}:{};
  if(namespace==='dictionary'&&/^v031[34]-/.test(name)){const out:Record<string,unknown>={entries:{},forms:{},phrases:{}};for(const[field,value]of Object.entries(source))out[field]=project(value);if(name.startsWith('v0314-')&&bundle.reviewLinks&&Object.hasOwn(bundle.reviewLinks,key)){const old=(out.senseLinks as Record<string,unknown[]>|undefined)?.[key]??[];out.senseLinks={[key]:[...old,...bundle.reviewLinks[key]]};}return out;}
  if(namespace==='details'&&name.startsWith('v0314-')&&bundle.reviewIPA&&Object.hasOwn(bundle.reviewIPA,key)){const old=Object.hasOwn(source,key)?source[key]:[];if(!Array.isArray(old))throw Error('音标索引格式损坏');return{[key]:[...old,...bundle.reviewIPA[key]]};}
  return project(source);
 };
 return Object.assign(load,{stats:()=>({entries:cache.size,maxEntries:limit}),clear:()=>cache.clear()});
}
export const indexedAsset=createIndexedLoader(async name=>{
 const r=await fetch('/lexicon-v0315/'+name,{credentials:'omit',referrerPolicy:'no-referrer'});if(!r.ok)throw Error('本地分片不可用');let b=new Uint8Array(await r.arrayBuffer());
 if(b[0]===0x1f&&b[1]===0x8b){if(typeof DecompressionStream==='undefined')throw Error('请更新Chrome以读取本地词库');b=new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());}
 return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(b));
});
