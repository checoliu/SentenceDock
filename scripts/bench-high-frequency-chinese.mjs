import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {createServer} from 'vite';
import {queries} from './lib/v0316-query.mjs';

const before='/.test-tools/high-frequency-chinese/baseline/src';
const roots=[before,'/src'];
// Usage examples and expected glosses were checked against the cited sense
// definitions. These are developer reference checks, not independent language labels.
const cases=[
 ['nah','Nah, I will pass.','intj','不'],
 ['ooh','Ooh, what a surprise!','intj','哇'],
 ['matt','Apply a matt finish to the wall.','adj','哑光'],
 ['ranger','We asked the ranger about the trail.','noun','护林员'],
 ['upped','The company upped the price again.','verb','提高'],
 ['manning','They are manning the gate.','verb','值守'],
 ['texted','She texted me after lunch.','verb','发短信'],
 ['grunting','He kept grunting during the exercise.','verb','咕哝'],
 ['hiya','Hiya, it is good to see you.','intj','嗨'],
 ['donut','They shared a donut.','noun','甜甜圈'],
 ['stressful','The exam was stressful.','adj','压力'],
 ['refill','Please refill the bottle.','verb','加满'],
 ['typically','It typically takes a week.','adv','通常'],
 ['anyways','Anyways, we should get going.','adv','反正'],
 ['texting','Texting while driving is dangerous.','noun','发短信'],
 ['provider','The provider offers a faster connection.','noun','提供商'],
 ['recast','They recast the statue after it broke.','verb','重塑'],
 ['reportedly','It is reportedly closed today.','adv','据传'],
 ['discernible','There was a discernible change.','adj','明显'],
 ['out-of-date','The manual is out-of-date.','adj','过期'],
 ['songwriters','They invited three songwriters to speak.','noun','歌曲创作者'],
 ['lawmakers','The lawmakers debated the proposal.','noun','立法者'],
 // Unchanged common and ambiguous query controls.
 ['run','The children run to school each morning.'],
 ['charge','They charge a fee for the service.'],
 ['interest','The loan comes with high interest.'],
 ['bank','They sat on the bank of the river.'],
 ['spring','A spring in the hinge holds the lid open.'],
 ['plant','Each plant in the greenhouse has roots.'],
];
const s=await createServer({configFile:false,server:{middlewareMode:true,ws:false},appType:'custom'});
const rows=[],quality=new Map();
try{
 const models=await Promise.all(roots.map(async root=>({
  ...(await s.ssrLoadModule(root+'/word-presentation.ts')),
  ...(await s.ssrLoadModule(root+'/mini-meanings.ts')),
 })));
 for(const root of roots)await queries(s,root);
 for(let repeat=0;repeat<3;repeat++)for(const mode of ['default','context']){
  for(const [index,[word,example,pos,expected]] of cases.entries()){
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
    const actual=await lookup(),cold=performance.now()-t,hot=[];
    for(let j=0;j<5;j++){t=performance.now();await lookup();hot.push(performance.now()-t);}
    if(repeat===0&&mode==='default'&&expected){
     const row=quality.get(word)??{word,sentence:example,pos,expected,kind:'developer-source-check-new-gloss'};
     row[side===0?'before':'after']=actual;
     quality.set(word,row);
    }
    rows.push({side:side?'after':'before',mode,word,changed:!!expected,cold,hot});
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
 const checks=[...quality.values()];
 const acceptable=checks.filter(row=>row.after.pos===row.pos&&row.after.text?.includes(row.expected));
 const output={method:'Alternating same-process A/B. Fresh query loaders per cold request, same OS file cache, five immediate hot repeats. Twenty-two changed words and six unchanged controls.',metrics,checks,accepted:acceptable.length,rows};
 await writeFile('artifacts/high-frequency-chinese/performance.json',JSON.stringify(output,null,2)+'\n');
 console.log({metrics,reviewed:checks.length,defaultExamplesPassed:acceptable.length,review:checks.filter(row=>!acceptable.includes(row))});
 assert.equal(checks.length,22);
}finally{await s.close();}
