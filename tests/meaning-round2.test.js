import{it,expect}from'vitest';import{readFileSync}from'node:fs';
import{gunzipSync}from'node:zlib';
import{miniMeaningPreference,miniMeaningText}from'../src/mini-meanings';
import{buildWordPresentation}from'../src/word-presentation';
const rows=JSON.parse(gunzipSync(readFileSync('tests/fixtures/meaning-round2.json.gz'))).cases;
const get=id=>rows.find(x=>x.id===id);
it.each([['DQ2-014','打算'],['DQ2-060','打算'],['DQ2-011','在场']])('%s uses source grammatical evidence for a relevant first sense',(id,meaning)=>{
 const f=get(id),v=buildWordPresentation(f.raw,f.detail,f.sentence);expect(v.precision.core[0].concepts[0].text).toContain(meaning);expect(v.contextMatch?.senseMatched).not.toBe(true);
});
it('preserves neutral lookup, source identities, unresolved associations, manual notes and IPA',()=>{
 for(const id of['DQ2-014','DQ2-060','DQ2-011']){const f=get(id),v=buildWordPresentation(f.raw,f.detail,f.sentence,'我的释义'),n=buildWordPresentation(f.raw,f.detail,'','我的释义');expect(v.sourceRecords).toEqual(n.sourceRecords);expect(v.semanticAssociations).toEqual(n.semanticAssociations);expect(v.manual).toBe('我的释义');expect(v.details).toEqual(n.details);}
});

it('records the borrowed Chinese source and can revoke the exact review without changing original data',async()=>{
 const {default:reviews}=await import('../src/context-translation-reviews.json');const {dictionaryCitation}=await import('../src/word-presentation');const f=get('DQ2-014'),v=buildWordPresentation(f.raw,f.detail,f.sentence);const id=v.precision.core[0].concepts[0].senses[0].sourceIdentity;expect(v.senseEvidence.some(e=>e.sourceRecordIdentity===id&&e.licenseStatus==='licensed')).toBe(true);expect(dictionaryCitation(f.raw,f.detail,f.sentence)).toContain('https://kaikki.org/dictionary/English/meaning/i/in/intend.jsonl');
 reviews.rows[0].enabled=false;try{expect(buildWordPresentation(f.raw,f.detail,f.sentence).precision.core[0].concepts[0].text).not.toBe('打算');}finally{reviews.rows[0].enabled=true;}
});
it.each(['definition','synonym'])('does not apply the reviewed translation after source %s drift',field=>{
 const f=structuredClone(get('DQ2-014')),s=f.detail.entries.find(e=>e.source==='ewn'&&e.word==='mean'&&e.pos==='verb').senses.find(s=>s.id==='oewn-mean__2.31.00..');if(field==='definition')s.definition+=' changed';else s.synonyms=[];expect(buildWordPresentation(f.raw,f.detail,f.sentence).precision.core[0].concepts[0].text).not.toBe('打算');
});

// The frozen fixture stays intact. These six reviewed corrections describe
// the licensed meanings in the original sentences and protect their source IDs.
const sourceCheckedChanges={
 'DQ2-005':{pos:'noun',text:'唱片',record:'f740d0c0b66279572b7b'},
 'DQ2-017':{pos:'noun',text:'端口；接口',record:'a0aaaca56185d697d2cf'},
 'DQ2-019':{pos:'verb',text:'出产；产生',record:'zh-yield-en-verb-1dZWANlC'},
 'DQ2-020':{pos:'verb',text:'让行；让路',record:'zh-yield-en-verb-EMUhMtkA'},
 'DQ2-027':{pos:'verb',text:'预订',record:'f4ae8cd69b3f0e91b79b'},
 'DQ2-032':{pos:'verb',text:'实现',record:'910d8fc3bf054f7a36f5db134f0624619711e5b414ebf7de45a3c0e04e98232c:realize:verb:4'},
};
it.each(rows)('$id preserves all original sources, IPA and manual text without unreviewed preview drift',f=>{
 const v=buildWordPresentation(f.raw,f.detail,f.sentence,'手动笔记'),n=buildWordPresentation(f.raw,f.detail,'','手动笔记');expect(v.sourceRecords).toEqual(n.sourceRecords);expect(v.semanticAssociations).toEqual(n.semanticAssociations);expect(v.details).toEqual(n.details);expect(v.manual).toBe('手动笔记');
 const changes={'DQ2-011':{pos:'adj',text:'出席的；在场的'},'DQ2-014':{pos:'verb',text:'打算'},'DQ2-060':{pos:'verb',text:'打算'},'DQ2-030':{pos:'verb',text:'点燃'}};const p=miniMeaningPreference(v,f.sentence),g=p.groups[0],actual={pos:g?.pos,text:g?miniMeaningText(g,g.concepts[0].text,!!p.pos):null};const reviewed=sourceCheckedChanges[f.id];
 if(reviewed){
  expect(actual).toEqual({pos:reviewed.pos,text:reviewed.text});
  expect(g.concepts[0].senses.some(s=>s.sourceRecord===reviewed.record)).toBe(true);
 }else expect(actual).toEqual(changes[f.id]??f.summary.mini);
});

it.each(['The patient is in the ward.','Please be a patient.','Please be patient: the opening words of the play.'])('does not override nominal or metalinguistic boundaries: %s',sentence=>{
 const f=JSON.parse(gunzipSync(readFileSync('tests/fixtures/semantic-pos-source.json.gz'))).patient;expect(buildWordPresentation(f.raw,f.detail,sentence).precision.core[0].pos).toBe('noun');
});
