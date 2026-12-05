import {normalizeWord} from './domain';
import {safeSyntaxContext} from './contextual-syntax';
import type {DictionaryEntry} from './dictionary';

interface PhraseConstruction {
  root: string;
  pos: 'verb' | 'noun';
  before?: RegExp;
  after: RegExp;
  record: string;
  definition: string;
  gloss: string;
  sourceHeadword: string;
}
const constructions: readonly PhraseConstruction[] = [
  {
    root: 'look', pos: 'verb',
    // Restrict the complement to something that can be retrieved from a reference.
    // The directional reading in "look up the chimney" has the same token order.
    after: /^\s+up\s+(?:(?:the|a|an|my|your|his|her|our|their|its|this|that)\s+)(?:[a-z'-]+\s+){0,3}(?:number|address|name|definition|meaning|timetable|schedule|entry|date|spelling)\b(?=\s*(?:$|[.,!?]|in\b|on\b|before\b|after\b|for\b))/i,
    record: 'oewn-look_up__2.32.00..', definition: 'seek information from',
    gloss: '查阅；查找', sourceHeadword: 'look up',
  },
  {
    root: 'give', pos: 'verb',
    after: /^\s+up\s+(?:on\s+(?:[a-z]+\s+){0,4}[a-z]+|(?:smoking|drinking|gambling))\b/i,
    record: 'simple:give up:verb:1',
    definition: 'If you give up on something (or give something up), you stop doing it; you quit; you lose hope about it.',
    gloss: '放弃', sourceHeadword: 'give up',
  },
  {
    root: 'give', pos: 'verb',
    after: /^\s+up\s+(?:a|the|my|your|his|her|our|their)\s+(?:seat|place|claim|right)\b/i,
    record: 'oewn-give_up__2.40.03..', definition: 'part with a possession or right',
    gloss: '让出；放弃', sourceHeadword: 'give up',
  },
  {
    root: 'charge', pos: 'noun',
    before: /\b(?:am|is|are|was|were|be|been|being)\s+(?:now\s+)?in\s+$/i,
    after: /^\s+of\s+[a-z]/i,
    record: 'simple:charge:noun:2',
    definition: 'If someone is in charge of something, they are responsible for it.',
    gloss: '负责；主管', sourceHeadword: 'charge',
  },
];
const heads = new Set(constructions.map(row=>row.root));

export function contextPhrasePreference(
  word: string, sentence: string, forms: readonly {root:string;pos:string;tags:string[]}[],
): DictionaryEntry | undefined {
  const key = normalizeWord(word);
  if (!sentence || sentence.length > 500 || (!heads.has(key) && !forms.some(f=>heads.has(normalizeWord(f.root))))) return;
  const roots = new Set(forms.filter(f=>f.pos==='verb'&&f.tags.some(tag=>['past','participle','present','third-person'].includes(tag))
    &&!f.tags.some(tag=>['alternative','alt-of'].includes(tag))).map(f=>normalizeWord(f.root)));
  const tokens = [...sentence.matchAll(/[a-z]+(?:['’‐-][a-z]+)*/gi)].filter(token=>normalizeWord(token[0])===key);
  if (tokens.length !== 1) return;
  const hit = tokens[0];
  const prefix = sentence.slice(0,hit.index);
  const suffix = sentence.slice(hit.index+hit[0].length);
  if (!safeSyntaxContext(prefix,suffix) || /[;:\n]/.test(suffix) || (/^[A-Z]/.test(hit[0]) && prefix.trim())) return;
  const matches = constructions.filter(row=>(row.root===key||row.pos==='verb'&&roots.has(row.root))&&
    (!row.before||row.before.test(prefix))&&row.after.test(suffix));
  if (matches.length !== 1) return;
  const row = matches[0];
  const simple = row.record.startsWith('simple:');
  return {
    word: row.sourceHeadword, pos: row.pos, phonetics: [],
    sourceUrl: simple ? 'https://simple.wiktionary.org/wiki/'+row.sourceHeadword.replaceAll(' ','_') : 'https://en-word.net/',
    license: simple ? 'CC-BY-SA-4.0' : 'CC-BY-4.0 + WordNet attribution',
    senses: [{
      gloss: row.gloss, tags: [], topics: [], sourceRecord: row.record, sourceSense: row.definition,
      isPhrase: true, reviewStatus: 'developer-source-translation-not-independently-reviewed',
      sourceReviewNote: '局部搭配支持的候选释义，保留同形词的其他义项。',
    }],
  };
}
