import {canonicalOCR,type OCRSuggestion} from './protocol.ts';
export interface OCREdit {id:string;start:number;end:number;before:string;after:string;evidence:string;auto:boolean;applied:boolean}
export interface OCRReview {original:string;edits:OCREdit[];blocked:boolean;note:string}
export function ocrDoubt(raw:string):{kind:'clean'|'doubtful'|'incomplete'|'protected';reason:string}{
 if(/\[.*(?:unreadable|inaudible|missing).*\]|[\p{L}\d][?□�][\p{L}\d]|\b\d{1,3}[?□�]\d?\b/iu.test(raw))return{kind:'incomplete',reason:'原文含缺损字/不完整数字，不能猜测人名年份或缺失词'};
 if(/[(){}=<>`"]|https?:\/\//.test(raw)||(/\b[A-Z][a-z]+\.[A-Z][A-Za-z]*\b/.test(raw)||/\b[a-z0-9-]+\.(?:com|org|net|edu|gov|io|dev|app|co|cn|uk)\b/i.test(raw)))return{kind:'protected',reason:'域名、缩写或技术标识符保留原文，不推测句界'};
 if(/\b[a-z]+[A-Z][a-z]+\b|\b[A-Za-z]+[01]+[A-Za-z]*\b|[|�□]|\d\s+:\s*\d|[a-z]{2,}[.!?][A-Z]/u.test(raw))return{kind:'doubtful',reason:'存在字形/断句疑点'};
 return{kind:'clean',reason:'未发现可验证疑点，不请求模型'};
}
// Exact edit script with original offsets; adjacent edits are grouped, no source mutation.
export function reviewOCR(raw:string,suggestion:OCRSuggestion):OCRReview{
 const target=suggestion.decision==='suggest'?suggestion.suggestion:raw;
 const safe=canonicalOCR(raw)===canonicalOCR(target)&&(raw.match(/\b\d+\b/g)?.join('|')??'')===(target.match(/\b\d+\b/g)?.join('|')??'')&&ocrDoubt(raw).kind!=='incomplete';
 if(raw===target)return{original:raw,edits:[],blocked:false,note:'没有修改'};
 if(!safe)return{original:raw,edits:[],blocked:true,note:'改动越过保守字形/数字/缺损边界，原文保留'};
 const n=raw.length,m=target.length,rows=Array.from({length:n+1},()=>new Uint16Array(m+1));for(let i=0;i<=n;i++)rows[i][0]=i;for(let j=0;j<=m;j++)rows[0][j]=j;
 for(let i=1;i<=n;i++)for(let j=1;j<=m;j++)rows[i][j]=Math.min(rows[i-1][j]+1,rows[i][j-1]+1,rows[i-1][j-1]+(raw[i-1]===target[j-1]?0:1));
 const ops:{start:number;end:number;before:string;after:string}[]=[];let i=n,j=m;
 while(i||j){if(i&&j&&raw[i-1]===target[j-1]){i--;j--;continue;}if(j&&rows[i][j]===rows[i][j-1]+1){ops.push({start:i,end:i,before:'',after:target[--j]});}else if(i&&rows[i][j]===rows[i-1][j]+1){ops.push({start:i-1,end:i,before:raw[--i],after:''});}else{ops.push({start:i-1,end:i,before:raw[--i],after:target[--j]});}}
 const grouped:typeof ops=[];for(const op of ops.reverse()){const last=grouped.at(-1);if(last&&last.end===op.start){last.end=op.end;last.before+=op.before;last.after+=op.after;}else grouped.push({...op});}
 const edits=grouped.map((op,index)=>{const left=raw.slice(0,op.start),right=raw.slice(op.end);const auto=/^ +$/.test(op.before)&&op.after===''&&ocrDoubt(raw).kind!=='protected'&&(/ $/.test(left)||/^ /.test(right))&&/\p{L} *$/u.test(left)&&/^ *\p{L}/u.test(right);return{...op,id:'edit-'+index,auto,applied:auto,evidence:auto?'独立规则：仅合并字母之间的重复ASCII空格，至少保留一个空格；不改字词和句界':'仅通过保守字形检查，语义未证实；需主动确认'};});
 return{original:raw,edits,blocked:false,note:'自动项只作用于实验校对预览；原始字幕与学习库不变'};
}
export function previewOCR(raw:string,edits:OCREdit[]){let value=raw;for(const e of edits.filter(x=>x.applied).slice().sort((a,b)=>b.start-a.start)){if(raw.slice(e.start,e.end)!==e.before)throw Error('原文已变化，拒绝套用旧差异');value=value.slice(0,e.start)+e.after+value.slice(e.end);}return value;}

export function spacingCandidates(raw:string){if(ocrDoubt(raw).kind==='protected')return[];return [...raw.matchAll(/\b([a-z]{2,})[.!?](?=(I\b|[A-Z][a-z]+\b))/g)].filter(m=>!/^(?:dr|mr|mrs|ms|prof|sr|jr|st)$/i.test(m[1])).map(m=>({offset:m.index!+m[0].length,left:m[1],right:m[2]}));}
