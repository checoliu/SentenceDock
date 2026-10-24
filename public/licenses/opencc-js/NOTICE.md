# OpenCC.js normalization

SentenceDock pins opencc-js 1.4.2 (nk2028 Project), verified via GitHub tag v1.4.2 and npm integrity recorded in package-lock.json. Software: MIT; bundled OpenCC conversion dictionary data: Apache-2.0. Do not describe the whole package as MIT-only.

- https://github.com/nk2028/opencc-js/tree/v1.4.2
- https://github.com/nk2028/opencc-js/blob/v1.4.2/THIRD_PARTY_LICENSES.md
- https://github.com/nk2028/opencc-data
- MIT program notice: LICENSE-MIT.txt; Apache dictionary license: LICENSE-Apache-2.0.txt; upstream third-party attribution: THIRD_PARTY_LICENSES.md (preserved in full).

Only the published converter and bundled data are imported, unchanged. SentenceDock adds a wrapper using the phrase-aware twp → cn conversion for dictionary gloss/translation fields on in-memory copies. Source dictionary files, source names/licenses, English headwords, IPA, code spans and user-authored learning records are not rewritten. Converted Wiktionary text retains its CC BY-SA 4.0 obligations; this tool's license does not replace the source data license or change the application's code license.

No runtime CDN, dictionary download or remote conversion request. MIT/Apache attribution and license copies must accompany redistribution. OpenCC can normalize orthography and regional vocabulary, not validate facts or translate English; ambiguous names/rare expressions still need source review.
