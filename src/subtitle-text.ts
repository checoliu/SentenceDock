// Fragment cleaning is deliberately textual: no guessed words, speakers or translations.
export function cleanFragment(raw:string){
 const lines=raw.split(/\r?\n/);
 return lines.filter((line,i)=>!/^\s*(?:\d{1,2}:\d{2}:\d{2}[,.]\d{3}\s*-->.*|\[(?:music|applause|laughter)\])\s*$/i.test(line)&&!( /^\s*\d{1,4}\s*$/.test(line)&&/-->/.test(lines[i+1]??''))).join('\n').replace(/[\u0000-\u0008\u000b-\u001f]/g,'').replace(/[ \t]+/g,' ').trim();
}
export const fragmentKey=(s:string)=>s.toLowerCase().replace(/[’]/g,"'").replace(/[^a-z0-9' ]/g,' ').replace(/\s+/g,' ').trim();
export function sameFragment(a:string,b:string){
 const x=fragmentKey(a),y=fragmentKey(b);if(x===y)return true;
 if((x.match(/\b(?:not|no|never|\d+)\b/g)||[]).join()!==(y.match(/\b(?:not|no|never|\d+)\b/g)||[]).join())return false;
 if(x.split(' ').length!==y.split(' ').length||x.length!==y.length)return false;
 let diff=0;for(let i=0;i<x.length;i++)if(x[i]!==y[i]){if(!['il','li'].includes(x[i]+y[i]))return false;diff++;}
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
   if(/^(Mr|Mrs|Ms|Dr|Prof|Sr|Jr|St)\.$/i.test(word))continue;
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
 if(!overlap&&/[a-z]{3,}-$/.test(previous)&&/^(?:ing|ed|es|s)\b/.test(next))return {text:previous.trim().slice(0,-1)+next.trim(),overlap:1};
 return {text:[...a,...b.slice(overlap)].join(' '),overlap};
}

// A literal truncation is suppressible only near an observed parent, never globally.
export function coveredFragment(part:string,parent:string){
 const key=fragmentKey(part),whole=fragmentKey(parent);if(key.length<8||key===whole)return false;
 const tail=/^[a-z]/.test(part)&&key.split(' ').length>=3&&(whole.endsWith(key)||whole.indexOf(key)>0&&/[a-z]/.test(whole[whole.indexOf(key)-1]));
 const prefix=!/[.!?]["']?$/.test(part)&&key.split(' ').length>=2&&whole.startsWith(key+' ');
 return tail||prefix;
}
export function spacingEquivalent(a:string,b:string){
 const x=fragmentKey(a).split(' '),y=fragmentKey(b).split(' ');if(x.length!==y.length+1)return false;
 return x.some((word,i)=>word.length>=3&&(x[i+1]?.length??99)<=3&&(word+x[i+1]).length>=6&&[...x.slice(0,i),word+x[i+1],...x.slice(i+2)].join(' ')===y.join(' '));
}
export function usableFragment(text:string,continuing=false){
 if(!text||text.length>600||!/[A-Za-z]/.test(text))return false;
 if(/^(?:[A-Za-z]\s+){2,}[A-Za-z]$/.test(text)||/^[-_—~|]+$/.test(text)||(!continuing&&/^[A-Z]{2,3}$/.test(text)))return false;
 return text.length>=3||/^[IA]$/.test(text)||continuing&&/^[A-Z]{2,3}$/.test(text);
}
export function plausibleContinuation(previous:string,next:string){
 // Literal overlap is checked separately. Without it, require an open syntactic edge.
 if(/^[A-Z]/.test(next)&&!/\b(?:Mr|Mrs|Ms|Dr|Prof|Sr|Jr|St)\.$/.test(previous)&&!/^[A-Z]{1,3}[.!?]?$/.test(next))return false;
 return /\b(?:Mr|Mrs|Ms|Dr|Prof|Sr|Jr|St)\.$/.test(previous)||/\b(?:tell|give|show|send|bring|teach|ask|offer|lend|owe)\s+(?:me|you|him|her|us|them)$/i.test(previous)||/\b(?:a|an|the|to|of|for|with|from|in|on|at|that|these|those|would|could|should|will|can|must|may|might|is|are|was|were|have|has|had|not|never|very|more|most|than|and|or|but)\s*$/i.test(previous)||/^(?:and|or|but|for|with|from|in|on|of|to)\b/.test(next)||/,$/.test(previous);
}
