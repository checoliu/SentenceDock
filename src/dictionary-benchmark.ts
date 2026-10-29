// Dedicated local fixture: the existing original Canvas OCR harness, no desktop capture.
import './ocr-benchmark';
import {lookupWord} from './dictionary';
import {accentIPA,lookupWordDetails} from './word-details';
import {buildWordPresentation} from './word-presentation';
(window as any).__dictionaryBench={async lookup(word:string,sentence=''){
 const start=performance.now(),r=await lookupWord(word,sentence),d=await lookupWordDetails(word,r.lemmas),p=buildWordPresentation(r,d,sentence);
 return {word,ms:performance.now()-start,groups:p.groups.map(g=>({pos:g.pos,label:g.label,word:g.word,root:g.lemma??g.mappedFrom,senses:g.senses.map(s=>({gloss:s.gloss,sourceId:s.sourceId,sourceSense:s.sourceSense,sourceSynset:s.sourceSynset}))})),semanticGroups:p.semanticGroups.map(g=>({id:g.id,pos:g.pos,linked:g.linked,definition:g.definition,senses:g.senses.map(s=>({gloss:s.gloss,sourceId:s.sourceId,sourceSynset:s.sourceSynset,sourceSense:s.sourceSense,tags:s.tags,sourceBilingualGloss:s.sourceBilingualGloss}))})),ipa:{us:accentIPA(d,word,'us'),gb:accentIPA(d,word,'gb')},forms:p.inflections,phrases:r.phrases?.map(e=>e.word),unavailable:r.unavailableSources};
}};
