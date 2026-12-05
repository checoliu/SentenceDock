import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {createServer} from 'vite';
import {queries} from './lib/v0316-query.mjs';

const before='/.test-tools/accuracy-first-round3/baseline/src';
const roots=[before,'/src'];
// Usage examples and expected glosses were checked against the cited sense
// definitions. These are developer reference checks, not independent language labels.
const cases=[
 ['looked','She looked up the address in the guide.'],
 ['gave','He gave up gambling last year.'],
 ['charge','Ali was in charge of the accounts.'],
 ['bear','The tree does not bear apples anymore.'],
 ['used','The tool is used to cut metal.'],
 ['used','She bought a used car.'],
 ['realized','They finally realized their dream.'],
 ['record','She played an old record on the turntable.'],
 ['present','He wrapped the present.'],
 ['port','The ship returned to port.'],
 ['port','The cable plugs into a USB port.'],
 ['yield','The driver must yield to oncoming traffic.'],
 ['yield','These seeds yield more grain in dry years.'],
 ['spare','Could you spare a minute?'],
 ['book','They want to book a room.'],
 ['spring','The spring broke inside the watch.'],
 ['could','It could rain tomorrow.'],
 ['spring','Flowers appear in spring.'],
 ['record','They kept a record of the expenses.'],
 ['used','We are used to getting up early.'],
];
const s=await createServer({configFile:false,server:{middlewareMode:true,ws:false},appType:'custom'});
const rows=[];
try{
 const models=await Promise.all(roots.map(async root=>({
  ...(await s.ssrLoadModule(root+'/word-presentation.ts')),
  ...(await s.ssrLoadModule(root+'/mini-meanings.ts')),
 })));
 for(const root of roots)await queries(s,root);
 for(let repeat=0;repeat<3;repeat++)for(const mode of ['default','context']){
  for(const [index,[word,example]] of cases.entries()){
   for(const side of (index+repeat)%2?[1,0]:[0,1]){
    const {dict,details}=await queries(s,roots[side]);
    const sentence=mode==='context'?example:'';
    async function lookup(){
     const raw=await dict.lookup(word,sentence),d=await details.lookup(word,raw.lemmas);
     const model=models[side].buildWordPresentation(raw,d,sentence);
     const first=models[side].miniMeaningPreference(model,sentence).groups[0];
     return {pos:first?.pos??null,text:first?.concepts[0]?.text??null};
    }
    let t=performance.now();
    await lookup();
    const cold=performance.now()-t,hot=[];
    for(let j=0;j<5;j++){t=performance.now();await lookup();hot.push(performance.now()-t);}
    rows.push({side:side?'after':'before',mode,word,cold,hot});
   }
  }
 }
 const p=(a,n)=>a.toSorted((l,r)=>l-r)[Math.ceil(a.length*n/100)-1];
 const metrics={};
 for(const side of ['before','after'])for(const mode of ['default','context']){
  const batch=rows.filter(r=>r.side===side&&r.mode===mode);
  const cold=batch.map(r=>r.cold),hot=batch.flatMap(r=>r.hot);
  metrics[side+'-'+mode]={coldN:cold.length,hotN:hot.length,coldP50:p(cold,50),coldP95:p(cold,95),hotP50:p(hot,50),hotP95:p(hot,95)};
 }
 const output={method:'Alternating same-process A/B. Fresh query loaders per cold request, same OS file cache, five immediate hot repeats. Twenty fixed inputs, including complex polysemy, reviewed phrases and inflections.',metrics,rows};
 await writeFile('artifacts/accuracy-first-round3/performance.json',JSON.stringify(output,null,2)+'\n');
 console.log(metrics);
 assert.equal(cases.length,20);
}finally{await s.close();}
