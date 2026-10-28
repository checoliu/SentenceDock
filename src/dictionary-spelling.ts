import {normalizeWord} from './domain';
// Title/lowercase lexical variants remain candidates. Initialisms (US/us) keep
// their source spelling when an exact lexical spelling is available.
export function spellingCandidates<T extends {word:string}>(rows:T[],query:string):T[]{
 if(!rows.some(row=>row.word===query))return rows;
 const key=normalizeWord(query),initialism=(s:string)=>/^[A-Z][A-Z.0-9]{1,9}$/.test(s);
 return rows.filter(row=>normalizeWord(row.word)!==key||row.word===query||!initialism(query)&&!initialism(row.word));
}
