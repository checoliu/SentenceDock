// Fragment cleaning is deliberately textual: no guessed words, speakers or translations.
export function cleanFragment(raw:string){
 return raw.split(/\r?\n/).filter(line=>!/^\s*(?:\d{1,4}|\d{1,2}:\d{2}:\d{2}[,.]\d{3}\s*-->.*|\[(?:music|applause|laughter)\])\s*$/i.test(line)).join('\n').replace(/[\u0000-\u0008\u000b-\u001f]/g,'').replace(/[ \t]+/g,' ').trim();
}
export const fragmentKey=(s:string)=>s.toLowerCase().replace(/[’]/g,"'").replace(/[^a-z0-9' ]/g,' ').replace(/\s+/g,' ').trim();
export function sameFragment(a:string,b:string){
 const x=fragmentKey(a),y=fragmentKey(b);if(x===y)return true;
 if((x.match(/\b(?:not|no|never|\d+)\b/g)||[]).join()!==(y.match(/\b(?:not|no|never|\d+)\b/g)||[]).join())return false;
 if(x.split(' ').length!==y.split(' ').length||x.length!==y.length)return false;
 let diff=0;for(let i=0;i<x.length;i++)if(x[i]!==y[i])diff++;
 return x.length>=20&&diff===1;
}
export function sentenceBoundaries(text:string){
 const complete:string[]=[];let start=0;
 for(let i=0;i<text.length;i++){
  if(!/[.!?]/.test(text[i]))continue;
  if(text[i]==='.'){
   if(/\d/.test(text[i-1]??'')&&/\d/.test(text[i+1]??''))continue;
   if(text[i+1]==='.')continue;
   const head=text.slice(start,i+1),word=head.match(/(?:[A-Za-z]\.){2,}$|[A-Za-z]+\.$/)?.[0]??'';
   if(/^(Mr|Mrs|Ms|Dr|Prof|Sr|Jr|St|vs|etc|e\.g|i\.e)\.$/i.test(word)&&i<text.length-1)continue;
   if(/[A-Z]$/.test(head.slice(0,-1))&&/[A-Z]\./.test(text.slice(i+1,i+3)))continue;
   if(/^(?:[A-Za-z]\.){2,}$/.test(word)&&i<text.length-1&&!/^\s+(?:They|We|He|She|It|I|You|This|That|The|There|A|An)\b/.test(text.slice(i+1)))continue;
  }
  while(/[.!?"”')]/.test(text[i+1]??'')&&i+1<text.length)i++;
  const sentence=text.slice(start,i+1).trim();if(sentence)complete.push(sentence);start=i+1;
 }
 return {complete,tail:text.slice(start).trim()};
}
export function joinFragments(previous:string,next:string){
 const a=previous.trim().split(/\s+/),b=next.trim().split(/\s+/);let overlap=0;
 for(let n=1;n<=Math.min(a.length,b.length);n++)if(fragmentKey(a.slice(-n).join(' '))===fragmentKey(b.slice(0,n).join(' '))&&(n>=2||fragmentKey(b[0]).length>=4))overlap=n;
 return {text:[...a,...b.slice(overlap)].join(' '),overlap};
}
