import bindings from './contextual-bindings.json';
import {contextualFrame,quotedContext} from './contextual-frame';
import {boundedSyntax,attestedNounPhrase} from './contextual-syntax';
import type {DictionaryEntry} from './dictionary';
import { normalizeWord } from './domain';
import { hasContextualReadings, pronunciationEvidence, pronunciationFormLabel, regionalAccentLabel, type RegionalPronunciation } from './ipa';
import type { DisplayConcept, DisplayGroup, MeaningPrecision } from './meaning-policy';
import { dictionaryPronunciations, type WordDetails } from './word-details';

export interface ContextualReading {
  status: 'matched' | 'uncertain';
  us?: RegionalPronunciation;
  gb?: RegionalPronunciation;
  unscoped?: RegionalPronunciation;
}
const rules = bindings.rows.map(row => ({
  ...row,
  before: new RegExp(row.before, 'i'),
  after: new RegExp(row.after, 'i'),
  instructionAfter: row.instructionAfter ? new RegExp(row.instructionAfter, 'i') : undefined,
}));
const subject = '(?:i|you|he|she|it|we|they)';
const modal = new RegExp('^\\s*' + subject + '\\s+(?:will|would|can|could|must|shall|should|may|might)\\s+(?:not\\s+)?$', 'i');
const perfect = new RegExp('^\\s*' + subject + '\\s+(?:have|has|had)\\s+(?:already|just|never|ever)\\s+$', 'i');
const determiner = /^\s*(?:a|an|the|this|that|my|your|his|her|our|their)\s+$/i;
const explicitCommand = /^\s*(?:please|do\s+not|don['’]t)\s+$/i;
const nominalTail = /^\s+(?:is|was|were|are|has|had|of)\b/i;

function localContext(word: string, sentence: string) {
  const tokens = [...sentence.matchAll(/[a-z]+(?:['’-][a-z]+)*/gi)];
  const occurrences = tokens.filter(token => normalizeWord(token[0]) === normalizeWord(word));
  if (occurrences.length !== 1) return null;
  const token = occurrences[0];
  const prefix=sentence.slice(0, token.index),suffix=sentence.slice(token.index! + token[0].length);
  const before=prefix.split(/[.!?;:\n]/).at(-1) ?? '';
  const after=suffix.split(/[.!?;:\n]/)[0];
  const earlier=before.trim().split(/\s+/);
  const naming=/\b(?:is|was)\s+(?:the|a)\s+(?:title|heading|headline|name)(?=\s*(?:$|,)|\s+(?:of|for)\b)/i.exec(after);
  const nameTail=naming?after.slice(0,naming.index).trim():'';
  // Only a short nominal tail or title-cased label is enough to veto the
  // main reading. A longer relative clause can name something else.
  const namesCurrentClause=!!naming&&(!nameTail||/^(?:a|an|the)\s+[a-z]+$/i.test(nameTail)
    ||/^(?:[A-Z][a-z]+\s+)+[A-Z][a-z]+$/.test(nameTail));
  const adjacentCapital=/^(?:a|an|the)$/i.test(earlier.at(-2)??'')&&/^[A-Z][a-z]+$/.test(earlier.at(-1)??'');
  return {
    before,after,prefix,suffix,
    namingUse:namesCurrentClause||adjacentCapital||(/[a-z]/i.test(before)&&/^[A-Z]/.test(token[0])),
  };
}

function attestReadings(rows: RegionalPronunciation[]): ContextualReading {
  const out: ContextualReading = {status:'uncertain'};
  for (const region of ['us','gb','unknown'] as const) {
    const scoped = rows.filter(p => p.accent === region && (region !== 'unknown' || !p.tags?.length));
    const preferred = scoped.find(p => !regionalAccentLabel(p) && p.ipa.startsWith('/')) ?? scoped.find(p => !regionalAccentLabel(p));
    if (preferred) out[region === 'unknown' ? 'unscoped' : region] = preferred;
  }
  if (out.us || out.gb || out.unscoped) out.status = 'matched';
  return out;
}

function rankFirst(precision: MeaningPrecision, group: DisplayGroup, concept?: DisplayConcept): MeaningPrecision {
  if (!concept) return {...precision, core:[group, ...precision.core.filter(g=>g!==group)]};
  const remaining = group.concepts.filter(c=>c!==concept);
  if (precision.core.includes(group)) {
    const first = {...group, concepts:[concept,...remaining], senses:[concept,...remaining].flatMap(c=>c.senses)};
    return {...precision, core:[first,...precision.core.filter(g=>g!==group)]};
  }
  const promoted = {...concept, tier:'core' as const};
  const samePOS = precision.core.find(g=>g.pos===group.pos && g.label===group.label);
  const concepts = [promoted,...(samePOS?.concepts??[])];
  const preferred = {...(samePOS??group), concepts, senses:concepts.flatMap(c=>c.senses)};
  const rest = {...group, concepts:remaining, senses:remaining.flatMap(c=>c.senses)};
  const replace = (groups: DisplayGroup[]) => groups.flatMap(g => g !== group ? [g] : remaining.length ? [rest] : []);
  return {...precision, core:[preferred, ...precision.core.filter(g=>g!==samePOS)], common:replace(precision.common)};
}

export function canMatchContext(word: string, sentence: string): boolean {
  return !!sentence.trim() && sentence.length <= 3000 && normalizeWord(sentence) !== normalizeWord(word);
}

export function contextualMatch(
  precision: MeaningPrecision,
  word: string,
  sentence: string,
  details: WordDetails | null,
  inflections: {root:string; pos:string; tags:string[]}[],
  phrases:DictionaryEntry[]=[],
  reviewedSense=false,
) {
  if (!details || !canMatchContext(word, sentence)) return undefined;
  const readings = dictionaryPronunciations(details, word);
  const heteronym = hasContextualReadings(readings);
  const uncertain: ContextualReading | undefined = heteronym ? {status:'uncertain'} : undefined;
  const context = localContext(word, sentence);
  if (!context || context.namingUse || /^[A-Z]{2,}$/.test(word)) return uncertain ? {precision, reading:uncertain, pos:undefined, senseMatched:false} : undefined;

  const {before,after} = context;
  const isBase = modal.test(before);
  const isPerfect = perfect.test(before);
  // New grammatical frames only rank an attested POS; they do not select a
  // Chinese sense or expand the narrower source-reviewed lexical bindings.
  // Newly inferred frames abstain on a finite naming reference. Possessives
  // or a changed copula must not turn a quoted label into a confirmed reading.
  const namesSuffix = /\b(?:title|heading|headline|name)\b/i.test(context.suffix)
    && /\b(?:is|was|are|were|becomes?|became|called|named)\b/i.test(context.suffix);
  const embeddedQuestion = /^\s+(?:whether|which|what|how|why)\b/i.test(context.suffix);
  const singleClause = !/[:;\n]/.test(context.suffix) && !/[.!?]\s*\S/.test(context.suffix.replace(/[.!?]\s*$/,''));
  const isInstruction = singleClause && explicitCommand.test(context.prefix) && (!namesSuffix || embeddedQuestion);
  const existentialNoun = singleClause && /^\s*there\s+(?:is|was|are|were)\s+(?:no|a|an|some|any)\s+$/i.test(context.prefix)
    && /^\s+(?:in|for|to|of)\b/i.test(context.suffix) && !namesSuffix;
  const isNominal = determiner.test(before) && nominalTail.test(after) || existentialNoun;
  const verifiedPast=inflections.some(f=>f.pos==='verb'&&f.tags.includes('past')&&!f.tags.includes('alternative')&&!f.tags.includes('alt-of'));
  const newClause=singleClause&&!namesSuffix&&!quotedContext(context.prefix+context.suffix)&&!/[;:\n]/.test(context.prefix);
  const directObject=/^\s+(?:a|an|the|this|that|these|those|both|all|each|my|your|his|her|our|their)\s+[a-z]/i.test(context.suffix);
  const pronounSubject=new RegExp('^\\s*'+subject+'\\s+$','i').test(context.prefix);
  const directedObject=/^\s+(?:me|you|him|her|us|them)\s+(?:to|into|through|past|out of)\s+[a-z]/i.test(context.suffix);
  const pastObject=verifiedPast&&newClause&&(pronounSubject&&directObject||directedObject);
  const extendedPerfect=verifiedPast&&newClause&&directObject&&/\b(?:have|has|had)\s+(?:(?:already|just|never|ever)\s+)?$/i.test(context.prefix);
  const roots=new Set(inflections.filter(f=>f.pos==='verb'&&f.tags.includes('past')&&!f.tags.includes('alternative')&&!f.tags.includes('alt-of')).map(f=>normalizeWord(f.root)));

  const eligible = readings.filter(p => pronunciationEvidence(p).status !== 'C' && !pronunciationFormLabel(p) && !(p.tags??[]).some(t => ['archaic','historical','obsolete'].includes(t)));
  const candidates = [...precision.core, ...precision.common];
  const selected = rules.filter(rule => (rule.word === normalizeWord(word) || rule.pos==='verb'&&pastObject&&roots.has(rule.word))
    && (((!rule.frame || isBase || pastObject) && rule.before.test(before) && rule.after.test(after))
      // An explicit instruction must cover the whole sentence. Local fragments
      // can hide a title prefix or a suffix that changes the interpretation.
      || (rule.instructionAfter && explicitCommand.test(context.prefix)
        && rule.instructionAfter.test(context.suffix.replace(/[.!?]\s*$/,''))))
    && (!rule.lexicalEvidence || details.entries.some(entry => entry.word === rule.word && entry.pos === rule.pos
      && entry.source === rule.lexicalEvidence?.source
      && entry.senses.some(s => s.id === rule.lexicalEvidence?.id && s.definition === rule.lexicalEvidence?.definition))));
  if (selected.length === 1) {
    const rule = selected[0];
    const group = candidates.find(g => g.pos === rule.pos && g.concepts.some(c => c.senses.some(s=>s.sourceIdentity===rule.sourceIdentity)));
    const concept = group?.concepts.find(c => c.senses.some(s=>s.sourceIdentity===rule.sourceIdentity));
    if (group && concept) {
      const proofs: {source:string; sourceRecord?:string; accent:string; ipa:string; reading?:string}[] = rule.pronunciations;
      const bound = eligible.filter(p => p.pos === rule.pos && proofs.some(proof =>
        p.source===proof.source && p.sourceRecord===proof.sourceRecord && p.accent===proof.accent && p.ipa===proof.ipa && p.reading===proof.reading));
      const reading = rule.pronunciations.length ? attestReadings(bound) : uncertain;
      return {precision:rankFirst(precision,group,concept), reading, pos:rule.pos, senseMatched:true};
    }
  }

  const phrase=attestedNounPhrase(precision,word,context.prefix,context.suffix,phrases,details,inflections);
  if(phrase)return {precision:rankFirst(precision,phrase.group,phrase.concept),reading:uncertain,pos:'noun',senseMatched:true,evidence:phrase.evidence};

  const frame=contextualFrame(precision,word,context.prefix,context.suffix,details,inflections);
  if(frame)return{precision:rankFirst(precision,frame.group,frame.concept),reading:uncertain,pos:'verb',senseMatched:frame.certain,evidence:frame.evidence};

  const verifiedParticiple = (isPerfect||extendedPerfect) && inflections.some(f=>f.pos==='verb'&&f.tags.includes('participle'));
  const pos = isBase || isPerfect || isInstruction || pastObject || extendedPerfect ? 'verb' : isNominal ? 'noun' : undefined;
  const group = pos && precision.core.find(g=>g.pos===pos);
  if (!group || (!heteronym && !verifiedParticiple && !pastObject)) {
    const syntax=reviewedSense?undefined:boundedSyntax(word,context.prefix,context.suffix,inflections);
    const candidate=syntax&&candidates.find(g=>g.pos===syntax.pos);
    if(candidate?.concepts.length)return {precision:rankFirst(precision,candidate,candidate.concepts[0]),reading:uncertain,pos:syntax!.pos,senseMatched:false,evidence:syntax!.evidence};
    return uncertain ? {precision, reading:uncertain, pos:undefined, senseMatched:false} : undefined;
  }
  const participleRoots = new Set([word, ...inflections.filter(f=>f.pos==='verb'&&f.tags.includes('participle')).map(f=>f.root)].map(normalizeWord));
  const isParticipleReading = (p: RegionalPronunciation) => {
    const root = /^(?:simple past and )?past participle of ([a-z'-]+)$/i.exec(p.reading??'')?.[1];
    return !!root && participleRoots.has(normalizeWord(root));
  };
  // Source tags alone can describe historical pronunciations. A perfect
  // construction requires the explicit grammatical relation to the surface/root.
  const lexical = eligible.filter(p => p.pos===pos && p.source==='en-wikt' && p.reading
    && (isBase || isInstruction ? !isParticipleReading(p) && !(p.tags??[]).includes('past') : isPerfect ? isParticipleReading(p) : true));
  if (isPerfect && !verifiedParticiple && !lexical.length) {
    return uncertain ? {precision, reading:uncertain, pos:undefined, senseMatched:false} : undefined;
  }
  const family = new Set(lexical.map(p=>p.reading));
  const bound = family.size===1 ? lexical : [];
  // A newly inferred POS alone must not hide an already reliable regional
  // citation behind extra, regionless evidence for an unambiguous spelling.
  const newPOSOnly=!isBase&&!isPerfect&&!isInstruction&&(pastObject||extendedPerfect);
  const regionlessOnly=newPOSOnly&&!heteronym&&!bound.some(p=>p.accent==='us'||p.accent==='gb');
  const reading = !regionlessOnly&&(heteronym || bound.length) ? attestReadings(bound) : undefined;
  return {precision:rankFirst(precision,group), reading, pos, senseMatched:false};
}
