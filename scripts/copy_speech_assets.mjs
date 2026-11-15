import { mkdir, copyFile } from "node:fs/promises";
const voices = [
  "af_heart",
  "af_bella",
  "bf_emma",
  "bf_lily",
  "bf_alice",
  "bm_fable",
  "am_michael",
];
for (const dir of ["public/speech/voices"])
  await mkdir(dir, { recursive: true });
for (const voice of voices)
  await copyFile(
    `node_modules/kokoro-js/voices/${voice}.bin`,
    `public/speech/voices/${voice}.bin`,
  );
for (const [pkg, name] of [
  ["kokoro-js", "kokoro-LICENSE"],
  ["phonemizer", "phonemizer-LICENSE"],
  ["@huggingface/transformers", "transformers-LICENSE"],
])
  await copyFile(`node_modules/${pkg}/LICENSE`, `public/speech/${name}`);
console.log(
  "Kokoro voices and licenses ready; preparing the locked ONNX runtime.",
);

// Pinned installed assets; runtime verifies bytes before retaining a file.
const {readFile,writeFile}=await import('node:fs/promises');
const {createHash}=await import('node:crypto');
const integrity={};
await mkdir('public/speech/runtime',{recursive:true});
for(const name of ['ort-wasm-simd-threaded.jsep.mjs','ort-wasm-simd-threaded.jsep.wasm']){
 const bytes=await readFile('node_modules/onnxruntime-web/dist/'+name);
 await copyFile('node_modules/onnxruntime-web/dist/'+name,'public/speech/runtime/'+name);
 integrity[name]={size:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')};
}
for(const voice of voices){const bytes=await readFile('public/speech/voices/'+voice+'.bin');integrity[voice+'.bin']={size:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')};}
await writeFile('src/speech/asset-integrity.json',JSON.stringify(integrity,null,2)+'\n');
