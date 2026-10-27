// Read the original app dependency graph from Git; never checkout/reset the working tree.
import{build}from'vite';import{execFileSync}from'node:child_process';import{relative}from'node:path';
const ref='a30d3e0d61050463e306571bd49806c559f4ff11';
const read=file=>execFileSync('git',['show',ref+':'+file],{encoding:'utf8'});
await build({plugins:[{name:'read-only-v0310-baseline',enforce:'pre',load(id){const file=relative(process.cwd(),id.split('?')[0]);if(file.startsWith('src/')&&/\.(tsx?|css)$/.test(file))return read(file);},transformIndexHtml:{order:'pre',handler:(html,ctx)=>ctx.filename.endsWith('/index.html')?read('index.html'):html}}],build:{outDir:'.test-tools/v0310/baseline-dist',emptyOutDir:true}});
