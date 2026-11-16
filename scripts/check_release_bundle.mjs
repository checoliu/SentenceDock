import {readdir,readFile,mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const root='dist',out='.test-tools/vercel-release';
async function walk(dir){const files=[];for(const entry of await readdir(dir,{withFileTypes:true})){const path=dir+'/'+entry.name;if(entry.isDirectory())files.push(...await walk(path));else{assert.ok(entry.isFile(),'Unexpected symlink/special output: '+path);files.push(path);}}return files;}
const files=[];const hashes=new Map(),suspicious=[];
for(const path of (await walk(root)).sort()){
 const bytes=await readFile(path),size=bytes.length,sha256=createHash('sha256').update(bytes).digest('hex');
 files.push({path:path.slice(root.length+1),bytes:size,sha256});
 hashes.set(sha256,[...(hashes.get(sha256)||[]),path]);
 if(/(?:^|\/)(?:artifacts|\.test-tools|\.git|\.env[^/]*)(?:\/|$)|\.(?:log|map)$/i.test(path))suspicious.push({path,reason:'Unexpected private/debug path'});
 if(/\.(?:js|json|html|css)$/i.test(path)&&/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|\bsk-proj-[A-Za-z0-9_-]{30,}/.test(bytes.toString()))suspicious.push({path,reason:'Potential secret signature; needs review'});
}
const html=files.filter(f=>f.path.endsWith('.html')).map(f=>f.path);
assert.deepEqual(html,['index.html']);assert.equal(suspicious.length,0);
const sum=predicate=>files.filter(predicate).reduce((n,f)=>n+f.bytes,0);
const old='.test-tools/use04/after-dist/assets/kokoro.worker-C0XVDBZl.js';
const worker=files.find(f=>/^assets\/kokoro\.worker-.*\.js$/.test(f.path));
let unchangedWorker=null;try{unchangedWorker=createHash('sha256').update(await readFile(old)).digest('hex')===worker?.sha256;}catch{}
const report={files:files.length,totalBytes:sum(()=>true),html,testPagesRemaining:0,sourceMaps:files.filter(f=>f.path.endsWith('.map')).length,suspicious,secretCheckScope:'Deterministic path and private-key signatures only; not a guarantee for all possible sensitive content',largest20:[...files].sort((a,b)=>b.bytes-a.bytes).slice(0,20),groups:{js:sum(f=>f.path.endsWith('.js')||f.path.endsWith('.mjs')),css:sum(f=>f.path.endsWith('.css')),wasm:sum(f=>f.path.endsWith('.wasm')),speech:sum(f=>f.path.startsWith('speech/')),voices:sum(f=>f.path.startsWith('speech/voices/')),ocr:sum(f=>f.path.startsWith('ocr/')),onnxWeights:sum(f=>f.path.endsWith('.onnx'))},duplicateGroups:[...hashes.values()].filter(g=>g.length>1),speechWorkerByteIdenticalToPreviousBuild:unchangedWorker,filesManifest:files};
await mkdir(out,{recursive:true});await writeFile(out+'/bundle-inventory.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({files:report.files,bytes:report.totalBytes,html,testPagesRemaining:0,suspicious:report.suspicious.length,unchangedWorker}));
