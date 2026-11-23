import {normalizeWord} from './domain';

// The can paradigm conflates contractions and negative spellings in some
// source tables. These are the audited learner lemma links, not new inflections.
const canFamily = new Map<string, readonly string[]>([
 ['can', []], ['could', ['can']], ['cannot', []], ["can't", ['can', 'cannot']], ["couldn't", ['could']],
]);

export function allowedGrammarLemma(surface: string, lemma: string) {
 const roots = canFamily.get(normalizeWord(surface));
 return !roots || roots.includes(normalizeWord(lemma));
}

export function requiresDirectModalMeaning(surface: string) {
 const word=normalizeWord(surface);
 return word==='could'||word==="can't"||word==="couldn't";
}
