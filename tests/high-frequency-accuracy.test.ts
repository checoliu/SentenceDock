import {expect,it} from 'vitest';
import {createDictionary} from '../src/dictionary';
import {buildWordPresentation,formatLearningPOS} from '../src/word-presentation';
import {miniMeaningPreference} from '../src/mini-meanings';

const dict=createDictionary(async name=>name==='inflections.json'?{could:['can','cannot',"can't","couldn't"]}:{},{
 lemmas:async word=>word==='could'?['can','cannot',"can't","couldn't"]:[],
});

it.each([
 ['could','I realized that learning English could be interesting.','可能'],
 ['could','Could you help me?','可以'],
 ['could','It could rain tomorrow.','可能'],
 ['could','When I was young, I could swim.','能够'],
 ['could','If I had time, I could help.','就能'],
 ["couldn't","She couldn't understand him.",'没能'],
 ["can't","I can't see the sign.",'不能'],
 ['cannot','I cannot see the sign.','不能'],
 ['could','Could it be true?','可能'],
 ["couldn't","It couldn't be true.",'不可能'],
])('shows the source-scoped modal use of %s in %s',async(word,sentence,gloss)=>{
 const raw=await dict.lookup(word,sentence),model=buildWordPresentation(raw,null,sentence);
 const group=miniMeaningPreference(model,sentence).groups[0];
 expect(group?.pos).toBe('verb');
 expect(formatLearningPOS(group.pos,group.concepts[0].senses[0].tags,group.label)).toBe('modal v.');
 expect(group.concepts[0].text).toContain(gloss);
 expect(model.precision.core[0].concepts[0].text).toBe(group.concepts[0].text);
 expect(model.contextSelection?.status).not.toBe('confirmed');
 expect(model.inflections.every(f=>!['cannot',"can't","couldn't"].includes(f.root))).toBe(true);
});

it('keeps ordinary verbal use and the past-habit construction distinct',async()=>{
 const sentence='I used to live here.';
 const model=buildWordPresentation(await dict.lookup('used',sentence),null,sentence);
 expect(model.precision.core[0]?.concepts[0].text).toContain('以前');
 const other='This tool is used to cut metal.';
 const passive=buildWordPresentation(await dict.lookup('used',other),null,other);
 expect(passive.precision.core.flatMap(g=>g.concepts).some(c=>c.text.includes('过去常常'))).toBe(false);
});

it('uses the distinct accustomed sense with be used to and a gerund',async()=>{
 const sentence='I am used to working late.';
 const model=buildWordPresentation(await dict.lookup('used',sentence),null,sentence);
 expect(model.precision.core[0]?.pos).toBe('adj');
 expect(model.precision.core[0]?.concepts[0].text).toContain('习惯');
});

it('retains the reviewed noun record as evidence without teaching it as a could sense',async()=>{
 const dictionary=createDictionary(async name=>name==='c.json'?{could:[{word:'could',pos:'noun',phonetics:[],senses:[{gloss:'可能性',tags:[],topics:[]}]}]}:{});
 const sentence='It could rain tomorrow.';
 const model=buildWordPresentation(await dictionary.lookup('could',sentence),null,sentence);
 expect(model.sourceRecords.some(r=>r.pos==='noun'&&r.gloss==='可能性')).toBe(true);
 expect([...model.precision.core,...model.precision.common,...model.precision.special].some(g=>g.pos==='noun')).toBe(false);
});
