import {createServer} from 'vite';
import {readFile,writeFile} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import {queries} from './lib/v0316-query.mjs';
const s=await createServer({configFile:false,server:{middlewareMode:true,ws:false},appType:'custom'});
try{
 const {dict,details}=await queries(s),{buildWordPresentation}=await s.ssrLoadModule('/src/word-presentation.ts'),{splitSentences,tokenize,normalizeWord}=await s.ssrLoadModule('/src/domain.ts');
 const f=JSON.parse(await readFile('docs/v0339/scenarios.json'));
 const inputs=f.article.targets.map(word=>({word,sentence:splitSentences(f.article.text).find(t=>tokenize(t).some(w=>w.word&&normalizeWord(w.text)===word))})).concat({word:f.subtitle.word,sentence:f.subtitle.text});
 const rows=[];
 for(const x of inputs){const raw=await dict.lookup(x.word,x.sentence),detail=await details.lookup(x.word,raw.lemmas),p=buildWordPresentation(raw,detail,x.sentence,'手写保持');rows.push({...x,raw,detail,presentation:p});}
 await writeFile('.test-tools/v0339/article-evidence.json.gz',gzipSync(JSON.stringify(rows)));console.log({n:rows.length,firsts:rows.map(r=>({word:r.word,pos:r.presentation.precision.core[0]?.pos,first:r.presentation.precision.core[0]?.concepts[0]?.text,match:r.presentation.contextMatch?.senseMatched}))});
}finally{await s.close();}
