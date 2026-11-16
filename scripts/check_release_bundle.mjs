import {readdir,readFile,mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const root='dist',out=process.argv[2]??'.test-tools/vercel-release';
async function walk(dir){const files=[];for(const entry of await readdir(dir,{withFileTypes:true})){const path=dir+'/'+entry.name;if(entry.isDirectory())files.push(...await walk(path));else{assert.ok(entry.isFile(),'Unexpected symlink/special output: '+path);files.push(path);}}return files;}
const files=[];const hashes=new Map(),suspicious=[];
const category=path=> /(?:license|copying)/i.test(path)?'license-notice':
 /^(?:dictionary|lexicon-v0315|word-details|context-lexicon)(?:\/|$)/.test(path)?'dictionary-data':
 /^ocr(?:\/|$)/.test(path)?'ocr-runtime':/^speech\/voices/.test(path)?'speech-voices':
 /^speech(?:\/|$)/.test(path)?'speech-runtime':/^brand(?:\/|$)/.test(path)?'brand-assets':'application-runtime';
for(const path of (await walk(root)).sort()){
 const bytes=await readFile(path),size=bytes.length,sha256=createHash('sha256').update(bytes).digest('hex');
 files.push({path:path.slice(root.length+1),bytes:size,sha256,category:category(path.slice(root.length+1))});
 hashes.set(sha256,[...(hashes.get(sha256)||[]),path]);
 if(/(?:^|\/)(?:artifacts|\.test-tools|\.git|\.env[^/]*)(?:\/|$)|\.(?:log|map)$/i.test(path))suspicious.push({path,reason:'Unexpected private/debug path'});
 if(/\.(?:js|json|html|css)$/i.test(path)&&/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|\bsk-proj-[A-Za-z0-9_-]{30,}/.test(bytes.toString()))suspicious.push({path,reason:'Potential secret signature; needs review'});
}
const html=files.filter(f=>f.path.endsWith('.html')).map(f=>f.path);
assert.deepEqual(html,['index.html']);assert.equal(suspicious.length,0);
const sum=predicate=>files.filter(predicate).reduce((n,f)=>n+f.bytes,0);
const worker=files.find(f=>/^assets\/kokoro\.worker-.*\.js$/.test(f.path));
const directories=new Map();
for(const file of files){let path=file.path;while(path.includes('/')){path=path.slice(0,path.lastIndexOf('/'));directories.set(path,(directories.get(path)??0)+file.bytes);}}
const proof=JSON.parse(await readFile('src/speech/asset-integrity.json','utf8'))['ort-wasm-simd-threaded.jsep.wasm'];
const onnxCopies=files.filter(f=>f.sha256===proof.sha256);
assert.equal(onnxCopies.length,1,'Locked ONNX WASM must have a single output copy');
assert.equal(onnxCopies[0].path,'speech/runtime/ort-wasm-simd-threaded.jsep.wasm');
const report={files:files.length,totalBytes:sum(()=>true),html,testPagesRemaining:0,sourceMaps:files.filter(f=>f.path.endsWith('.map')).length,suspicious,secretCheckScope:'Deterministic path and private-key signatures only; not a guarantee for all possible sensitive content',largest30:[...files].sort((a,b)=>b.bytes-a.bytes).slice(0,30),largestDirectories30:[...directories].map(([path,bytes])=>({path,bytes,category:category(path)})).sort((a,b)=>b.bytes-a.bytes).slice(0,30),groups:{js:sum(f=>f.path.endsWith('.js')||f.path.endsWith('.mjs')),css:sum(f=>f.path.endsWith('.css')),wasm:sum(f=>f.path.endsWith('.wasm')),speech:sum(f=>f.path.startsWith('speech/')),voices:sum(f=>f.path.startsWith('speech/voices/')),ocr:sum(f=>f.path.startsWith('ocr/')),onnxWeights:sum(f=>f.path.endsWith('.onnx'))},duplicateGroups:[...hashes.values()].filter(g=>g.length>1),onnxCopies:onnxCopies.map(f=>f.path),speechWorkerSHA256:worker?.sha256,filesManifest:files};
await mkdir(out,{recursive:true});await writeFile(out+'/bundle-inventory.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({files:report.files,bytes:report.totalBytes,html,testPagesRemaining:0,suspicious:report.suspicious.length,onnxCopies:report.onnxCopies}));
