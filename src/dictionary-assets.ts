// Local assets only. Vite/static hosts may already decompress Content-Encoding:gzip.
export async function loadLocalDictionaryAsset(name:string):Promise<unknown>{
 const response=await fetch('/dictionary/'+name,{credentials:'omit',referrerPolicy:'no-referrer'});
 if(!response.ok)throw Error('本地词典资源无法读取，请确认本地服务器仍在运行。');
 if(!name.endsWith('.gz'))return response.json();
 const bytes=new Uint8Array(await response.arrayBuffer());
 if(bytes[0]!==0x1f||bytes[1]!==0x8b)return JSON.parse(new TextDecoder().decode(bytes));
 if(typeof DecompressionStream==='undefined')throw Error('浏览器不支持词库解压，请更新 Chrome；已有笔记仍可使用。');
 return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
}
