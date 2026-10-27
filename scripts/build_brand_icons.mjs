// Deterministic processing of the user-approved PNG. No generation, recoloring or tracing.
import sharp from'sharp';import{readFile,writeFile,mkdir}from'node:fs/promises';import{createHash}from'node:crypto';
const root='design/brand-locked',out='public/brand',source=await readFile(root+'/sd-approved-source.png');
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
if(sha(source)!=='662022dab69344bf021934a46c3fd0523bef00c9ddd8c461082ebc98c3d1988a')throw Error('Approved reference changed; do not silently substitute another design');
await mkdir(out,{recursive:true});const{data,info}=await sharp(source).ensureAlpha().raw().toBuffer({resolveWithObject:true});let cleared=0,retained=0;
for(let i=0;i<data.length;i+=4){if(data[i+3]<=8){if(data[i+3])cleared++;data.fill(0,i,i+4);}else retained++;}
await sharp(data,{raw:info}).png({compressionLevel:9}).toFile(root+'/sd-cleaned-source.png');
const exports=[];
for(const size of[16,32,48,64,128,180,192,256,512,1024]){const path=out+'/sd-icon-'+size+'.png';await sharp(data,{raw:info}).resize(size,size,{kernel:'lanczos3'}).png({compressionLevel:9}).toFile(path);const bytes=await readFile(path);exports.push({path,size,sha256:sha(bytes),bytes:bytes.length});}
// Modern ICO directory with native PNG payloads, preserving alpha/material.
const frames=await Promise.all([16,32,48].map(n=>readFile(out+'/sd-icon-'+n+'.png'))),header=Buffer.alloc(6+16*3);header.writeUInt16LE(1,2);header.writeUInt16LE(3,4);let offset=header.length;
for(let i=0;i<3;i++){const p=6+i*16;header[p]=header[p+1]=[16,32,48][i];header.writeUInt16LE(1,p+4);header.writeUInt16LE(32,p+6);header.writeUInt32LE(frames[i].length,p+8);header.writeUInt32LE(offset,p+12);offset+=frames[i].length;}
await writeFile('public/favicon.ico',Buffer.concat([header,...frames]));
await sharp(data,{raw:info}).resize(180,180,{kernel:'lanczos3'}).flatten({background:'#F2E9DD'}).png({compressionLevel:9}).toFile('public/apple-touch-icon.png');
await writeFile(root+'/processing.json',JSON.stringify({source:'sd-approved-source.png',sourceSHA256:sha(source),width:info.width,height:info.height,alphaNoiseFloor:8,removedLowAlphaPixels:cleared,retainedPixelsExact:retained,method:'Only RGBA pixels with alpha <=8 become all-zero; all other decoded source pixels unchanged. No crop, redraw, recolor or generative processing. Lanczos3 downsample uses normal alpha-aware sharp resampling.',tool:'Existing sharp 0.35.5; no new dependency',exports},null,2)+'\n');
console.log('Approved icon:',info.width+'x'+info.height,'low-alpha dust cleared:',cleared,'10 faithful PNG sizes + ICO + opaque touch icon');
