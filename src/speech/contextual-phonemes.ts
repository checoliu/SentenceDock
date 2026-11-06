import bindings from './contextual-phonemes.json';
import { MODEL_REVISION } from './model';
import type { ContextualReading } from '../contextual-match';
import type { RegionalPronunciation } from '../ipa';

type Accent = 'us' | 'gb';
type ReadingIdentity = Pick<RegionalPronunciation, 'word' | 'pos' | 'ipa' | 'source'> & { accent: string; sourceRecord?: string | null };
const identity = (reading: ReadingIdentity) => JSON.stringify([
  reading.word.toLowerCase(), reading.pos, reading.ipa, reading.accent, reading.source, reading.sourceRecord ?? null,
]);
const rows = bindings.modelRevision === MODEL_REVISION ? bindings.rows : [];
const phonemesByReading = new Map(rows.map(row => [identity(row), row.phonemes]));
const boundSpellings = new Set(rows.map(row => row.word));
export function hasContextualPhonemeBinding(word: string) {
  return boundSpellings.has(word.toLowerCase());
}


// Bind only the selected dictionary record for the clicked spelling. A
// regionless record can supply phonemes without assigning it an IPA region.
export function contextualPhonemes(word: string, context: ContextualReading | undefined, accent: Accent) {
  if (context?.status !== 'matched') return undefined;
  const reading = context[accent] ?? context.unscoped;
  if (!reading || reading.word.toLowerCase() !== word.toLowerCase()) return undefined;
  if (reading.accent !== accent && reading.accent !== 'unknown') return undefined;
  return phonemesByReading.get(identity(reading));
}

// Enforce the same small, model-pinned allowlist on the inference side.
export function allowsContextualPhonemes(word: string, phonemes: string, accent: Accent) {
  return rows.some(row => row.word === word.toLowerCase() && row.phonemes === phonemes &&
    (row.accent === accent || row.accent === 'unknown'));
}
