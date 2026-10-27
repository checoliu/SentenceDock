// Original vector construction. Never writes formal assets or the V0392 candidates.
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const root='design/v0392-sd-polish',round=process.argv[2];
if(!/^round-[1-9][0-9]*$/.test(round))throw Error('Use an explicit round-N snapshot');
export const ink='#193e32',paper='#fffefa';
const tile='M72 8H184C225 8 248 31 248 72V184C248 225 225 248 184 248H72C31 248 8 225 8 184V72C8 31 31 8 72 8Z';
const S='M111 82C96 69 73 68 56 78C40 88 37 107 48 120C57 131 70 135 83 141C94 146 100 150 97 158C94 169 77 172 63 167L49 160C43 157 38 159 35 165C32 172 36 178 42 182C58 192 78 194 96 187C113 180 121 166 118 151C115 136 102 129 88 123L69 115C59 111 55 106 57 99C60 88 77 85 91 91L100 96C107 100 113 97 116 91C118 87 115 85 111 82Z';
const D='M136 77H157C198 77 219 100 219 132C219 165 198 188 157 188H136C131 188 128 185 128 180V85C128 80 131 77 136 77ZM150 99V166H157C183 166 197 153 197 132C197 112 183 99 157 99Z';
const bookmark='M136 77H157C198 77 219 100 219 132C219 161 202 182 175 187Q174 187 174 189V199Q174 201 172 200L160 192L148 200Q146 201 146 199V188H136C131 188 128 185 128 180V85C128 80 131 77 136 77ZM150 99V166H157C183 166 197 153 197 132C197 112 183 99 157 99Z';
const dock='M36 183C36 179 39 176 43 176C47 176 50 179 50 183V184C50 190 55 193 63 193H193C201 193 206 190 206 184V183C206 179 209 176 213 176C217 176 220 179 220 183V184C220 198 209 207 193 207H63C47 207 36 198 36 184Z';
const glyph=(path,color,extra='')=>`<path fill="${color}" fill-rule="evenodd" ${extra} d="${path}"/>`;
const concepts=[
{id:'a-soft-monogram',stem:'sd-a-soft-monogram',name:'Soft Monogram',label:'A',old:'a-soft-monogram',title:'更紧密的双字母，安静而有辨识度。',idea:'重画S的肩部与收笔，D的圆弧与之呼应；以共用基线和负空间建立关系。',strength:'最干净；小尺寸识别最直接；适合长期、多语言品牌。',risk:'产品语义较含蓄，辨识度需要长期品牌使用积累。',changes:['等比描边改为自制闭合轮廓','字形靠近、字面放大，顶部与底部光学校正','小尺寸加宽字间负空间'],body:c=>`<g transform="translate(0 -5)">${glyph(S,c)}${glyph(D,c)}</g>`,small:c=>`<g transform="translate(-3 -22) scale(1 1.16)">${glyph(S,c)}</g><g transform="translate(4 -22) scale(1 1.16)">${glyph(D,c)}</g>`,bg:ink,fg:paper},
{id:'b-sentence-bookmark',stem:'sd-b-sentence-bookmark',name:'Sentence / Bookmark',label:'B',old:'b-bookmark',title:'收藏不是附加符号，而是D的一部分。',idea:'书签由D的下部笔画自然延伸；完整的D字腔仍然闭合，保留SD的第一眼读法。',strength:'三版中产品含义最鲜明；摘录、保存、回顾的联系自然。',risk:'16px时书签缺口很轻，主要依靠SD识别；语义在32px以上更清楚。',changes:['移除分离的书签尾','D下部与书签一体成形，保留完整D字腔','平衡S、D与尾部的视觉重量'],body:c=>`<g transform="translate(0 -7)">${glyph(S,c)}${glyph(bookmark,c)}</g>`,small:c=>`<g transform="translate(-3 -24) scale(1 1.12)">${glyph(S,c)}</g><g transform="translate(4 -24) scale(1 1.12)">${glyph(bookmark,c)}</g>`,bg:paper,fg:ink},
{id:'c-dock-card',stem:'sd-c-dock-card',name:'Dock / Card',label:'C',old:'c-docked-card',title:'知识停靠在这里，去掉框里的框。',idea:'删除白色内卡片，让字母直接成为主体；只保留开放托座表达停靠关系。',strength:'工具感明确；开放轮廓轻于旧版套框；小图标仍有独立剪影。',risk:'托座是额外视觉层，16px比A稍密；需避免以后重新增加内框。',changes:['彻底删除内部白色卡片','字母放大并上提，托座改为低矮开放结构','移除浅绿装饰色，统一为两色'],body:c=>`<g transform="translate(5 -6) scale(.96 .88)">${glyph(S,c)}${glyph(D,c)}</g>${glyph(dock,c)}`,small:c=>`<g transform="translate(-1 -26) scale(.96 1)">${glyph(S,c)}</g><g transform="translate(10 -26) scale(.96 1)">${glyph(D,c)}</g>${glyph(dock,c)}`,bg:ink,fg:paper},
];
const wrap=(body,title,width=1024,height=1024,view='0 0 256 256')=>`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${view}" role="img" aria-labelledby="title"><title id="title">${title}</title>${body}</svg>\n`;
const tileArt=c=>c.bg===paper?`<path d="${tile}" fill="#dbe2d6"/><path d="M72 9H184C224.5 9 247 31.5 247 72V184C247 224.5 224.5 247 184 247H72C31.5 247 9 224.5 9 184V72C9 31.5 31.5 9 72 9Z" fill="${paper}"/>`:`<path d="${tile}" fill="${c.bg}"/>`;
// Meaningful snapshots are immutable. A changed mark must use a new round number.
for(const c of concepts){
 for(const [suffix,body] of [['',c.body(c.fg)],['-small',c.small(c.fg)]]){
  const title=suffix?'SentenceDock '+c.label+' optical small-size candidate':'SentenceDock '+c.label+' polished candidate; not approved';
  const path=root+'/iterations/'+round+'/'+c.stem+suffix+'.svg',expected=wrap(tileArt(c)+body,title);
  try{if(await readFile(path,'utf8')!==expected)throw Error('Snapshot already exists with different artwork: '+path+'; choose a new round');}catch(e){if(e.code!=='ENOENT')throw e;}
 }
}
const oldHashes={};
for(const c of concepts){
 const dir=`${root}/${c.id}`;await mkdir(dir,{recursive:true});await mkdir(`${root}/iterations/${round}`,{recursive:true});
 const master=wrap(tileArt(c)+c.body(c.fg),`SentenceDock ${c.label} polished candidate; not approved`);
 const small=wrap(tileArt(c)+c.small(c.fg),`SentenceDock ${c.label} optical small-size candidate`);
 await writeFile(`${dir}/${c.stem}.svg`,master);await writeFile(`${dir}/${c.stem}-small.svg`,small);
 await writeFile(`${root}/iterations/${round}/${c.stem}.svg`,master);await writeFile(`${root}/iterations/${round}/${c.stem}-small.svg`,small);
 for(const [name,color] of [['ink',ink],['paper',paper]])await writeFile(`${dir}/${c.stem}-symbol-${name}.svg`,wrap(c.body(color),`SentenceDock ${c.label} one-color symbol ${name}`));
 for(const mode of ['light','dark'])for(const language of ['en','zh','bilingual']){
  const color=mode==='light'?ink:paper,sub=mode==='light'?'#536957':'#c9d4c7';
  const names=language==='en'?`<text x="174" y="94" font-size="47" font-weight="590" letter-spacing="-1.6">Sentence<tspan font-weight="690">Dock</tspan></text>`:language==='zh'?`<text x="174" y="95" font-size="45" font-weight="600" letter-spacing="3">拾句英语</text>`:`<text x="174" y="78" font-size="41" font-weight="590" letter-spacing="-1.3">Sentence<tspan font-weight="690">Dock</tspan></text><text x="176" y="112" font-size="20" font-weight="500" letter-spacing="5" fill="${sub}">拾句英语</text>`;
  const logo=`<svg x="22" y="20" width="120" height="120" viewBox="0 0 256 256">${tileArt(c)+c.body(c.fg)}</svg>`;
  await writeFile(`${dir}/lockup-${language}-${mode}.svg`,wrap(`${logo}<g fill="${color}" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">${names}</g>`,`SentenceDock ${c.label} ${language} ${mode} web lockup; uses system font`,{en:520,zh:410,bilingual:480}[language],160,`0 0 ${{en:520,zh:410,bilingual:480}[language]} 160`));
 }
 const bytes=await readFile(`design/v0392-sd/${c.old}/icon.svg`);oldHashes[c.old]=createHash('sha256').update(bytes).digest('hex');
}
await writeFile(`${root}/manifest.json`,JSON.stringify({version:'V0.3.9.2-icon-polish',status:'three-unapproved-candidates',integrated:false,baseline:'6a4dbe74e92acf5232a3709679686bcaf15fe3e0',round,sizes:[16,32,64,128,256,512,1024],opticalSmallSizes:[16,32],concepts:concepts.map(({body,small,...c})=>c),originalHashes:oldHashes,typography:'Icon masters are original filled geometry, no fonts. Lockups use local system fonts, editable web assets, not outlined print wordmarks.'},null,2)+'\n');
await writeFile(`${root}/review.html`,`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>SD几何检查</title><style>body{background:#ebece5;color:#193e32;font:16px/1.5 system-ui;margin:0;padding:48px}main{display:grid;grid-template-columns:repeat(3,1fr);gap:40px;max-width:1240px;margin:auto}img.hero{width:300px}section{min-width:0}.sizes{display:flex;align-items:center;gap:24px;height:140px}.pair{display:flex;align-items:center;gap:25px;margin-top:32px}.pair img{width:112px}h1{font-weight:600}.gray{filter:grayscale(1)}.backgrounds{display:flex;gap:8px}.backgrounds div{padding:16px;background:#fffefa}.backgrounds div:last-child{background:#142c27}.backgrounds img{width:64px}</style><main>${concepts.map(c=>`<section><h1>${c.label} / ${c.name}</h1><img class="hero" src="${c.id}/${c.stem}.svg"><div class="sizes">${[128,64,32,16].map(n=>`<img src="${c.id}/${c.stem}${n<=32?'-small':''}.svg" width="${n}" height="${n}" title="${n}px">`).join('')}</div><div class="backgrounds"><div><img src="${c.id}/${c.stem}-small.svg"></div><div><img src="${c.id}/${c.stem}-small.svg"></div></div><div class="pair"><img src="/originals/${c.old}/icon.svg"><span>→</span><img src="${c.id}/${c.stem}.svg"></div></section>`).join('')}</main></html>`);
console.log(root,round,'3 candidates, untouched originals');
