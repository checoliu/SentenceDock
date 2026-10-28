// Dedicated local fixture: the existing original Canvas OCR harness, no desktop capture.
import './ocr-benchmark';
import {lookupWord} from './dictionary';
import {lookupWordDetails} from './word-details';
import {buildWordPresentation} from './word-presentation';
(window as any).__dictionaryBench={async lookup(word:string,sentence=''){
 const start=performance.now(),r=await lookupWord(word,sentence),d=await lookupWordDetails(word,r.lemmas),p=buildWordPresentation(r,d,sentence);
 return {word,ms:performance.now()-start,groups:p.groups.map(g=>({pos:g.pos,label:g.label,word:g.word,root:g.lemma??g.mappedFrom,senses:g.senses.map(s=>({gloss:s.gloss,sourceId:s.sourceId,sourceSense:s.sourceSense,sourceSynset:s.sourceSynset}))})),forms:p.inflections,phrases:r.phrases?.map(e=>e.word),unavailable:r.unavailableSources};
}};
