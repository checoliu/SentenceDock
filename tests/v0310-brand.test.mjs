import{expect,it}from'vitest';import{readFileSync,existsSync}from'node:fs';import sharp from'sharp';
const root='public/brand/';
it('ships every required native-size PNG and a PNG-based multi-size favicon',async()=>{
 for(const size of[16,32,48,64,128,180,192,256,512,1024]){const path=root+'sd-icon-'+size+'.png';expect(existsSync(path),path).toBe(true);const meta=await sharp(path).metadata();expect([meta.width,meta.height]).toEqual([size,size]);expect(meta.hasAlpha).toBe(true);}
 const ico=readFileSync('public/favicon.ico');expect(ico.readUInt16LE(2)).toBe(1);expect(ico.readUInt16LE(4)).toBe(3);for(let i=0;i<3;i++){const entry=6+i*16,offset=ico.readUInt32LE(entry+12);expect(ico.subarray(offset,offset+8).toString('hex')).toBe('89504e470d0a1a0a');}
});
it('preserves approved pixels above the declared alpha-noise floor and removes only low-alpha dust',async()=>{
 expect(existsSync('design/brand-locked/sd-cleaned-source.png')).toBe(true);const source=await sharp('design/brand-locked/sd-approved-source.png').ensureAlpha().raw().toBuffer(),clean=await sharp('design/brand-locked/sd-cleaned-source.png').ensureAlpha().raw().toBuffer();expect(clean.length).toBe(source.length);let kept=0,cleared=0;for(let i=0;i<source.length;i+=4){if(source[i+3]>8){kept++;if(!source.subarray(i,i+4).equals(clean.subarray(i,i+4)))throw Error('Approved pixel changed at '+i/4);}else{cleared++;if(clean.readUInt32LE(i)!==0)throw Error('Transparent dust remains at '+i/4);}}expect(kept).toBeGreaterThan(1e6);expect(cleared).toBeGreaterThan(1e5);
});
it('uses real brand PNGs in manifest and HTML, not an approximate vector substitution',()=>{
 expect(existsSync('public/manifest.webmanifest')).toBe(true);const m=JSON.parse(readFileSync('public/manifest.webmanifest','utf8'));expect(m.name).toContain('SentenceDock');expect(m.background_color).toBe('#f5f5ef');for(const icon of m.icons){expect(existsSync('public'+icon.src)).toBe(true);expect(icon.type).toBe('image/png');}const html=readFileSync('index.html','utf8');expect(html).toContain('manifest.webmanifest');expect(html).toContain('apple-touch-icon');expect(html).not.toContain('href="/favicon.svg"');
});

it('keeps the locked palette inside icon assets and does not override the established webpage theme',()=>{const css=readFileSync('src/brand.css','utf8');expect(css).not.toMatch(/:root|#[0-9a-f]{3,8}\b/i);const html=readFileSync('index.html','utf8');expect(html).toContain('name="theme-color" content="#f7f8f0"');const m=JSON.parse(readFileSync('public/manifest.webmanifest','utf8'));expect(m.theme_color).toBe('#f7f8f0');});
