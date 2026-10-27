// Reconstruct only V0392-relevant baseline modules through Vite transforms.
// The checkout, index and Git history are never modified. No dependency installs.
import {build} from 'vite';import {execFileSync} from 'node:child_process';import {mkdir,readFile,writeFile} from 'node:fs/promises';import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url)),revision='016e13d3a51922c6bdc8548953c0344db1ae0525';
const files=['src/ocr.ts','src/ocr-host.ts','src/capture.ts','src/capture-browser.ts','src/components/CaptureStudio.tsx','src/experience.css','src/subtitle-reading.css','src/ocr-benchmark.tsx','src/App.tsx','src/crop-geometry.ts','src/components/AccentPronunciation.tsx','src/components/PronounceButton.tsx','src/components/SpeechSettings.tsx','src/components/Icon.tsx','src/components/WordPanel.tsx'];
const originals=new Map(files.map(path=>[root+path,execFileSync('git',['show',revision+':'+path],{cwd:root,encoding:'utf8'})]));
const baseline=()=>({name:'sentence-dock-explicit-baseline',enforce:'pre',transform(_code,id){const text=originals.get(id.split('?')[0]);if(text!==undefined)return{code:text,map:null};}});
await build({root,plugins:[baseline()],worker:{plugins:()=>[baseline()]},build:{outDir:'.test-tools/v0392/baseline-dist',emptyOutDir:true}});
await mkdir(root+'.test-tools/v0392',{recursive:true});const source=await readFile(root+'scripts/benchmark_subtitles.mjs','utf8');
await writeFile(root+'.test-tools/v0392/isolated-before.mjs',source.replace("const base='http://127.0.0.1:4181'","const base='http://127.0.0.1:4183'").replace('docs/${tag}-browser-${stage}.json','docs/${tag}-browser-${stage}-isolated.json').replace('${stage}-${width}.png','${stage}-isolated-${width}.png').replace('${stage}-source.png','${stage}-isolated-source.png'));
console.log('Prepared only .test-tools/v0392/baseline-dist; serve it on loopback 4183 for the explicit before/after comparison.');
