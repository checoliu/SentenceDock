# SentenceDock V0.3.15 offline index

This is a lossless, word-hash repartition of the existing dictionary and word-details assets. Original source files are retained unchanged. No model-generated definition or IPA is included. Explicit CC-CEDICT simplified labels have source-line-hash verification; no dictionary meaning was created by the indexing process.

Attribution: Wiktionary contributors (CC BY-SA 4.0), CC-CEDICT editors/contributors and MDBG (CC BY-SA 4.0), Chinese Open WordNet Francis Bond/Shan Wang and Princeton University WordNet (original WordNet notices), Open English WordNet contributors (original attribution), Carnegie Mellon University CMUdict (original BSD-style notice). Full notices and source versions remain at /dictionary/NOTICE.md, /word-details/NOTICE.md, /dictionary/licenses-v0313/, /dictionary/licenses-v0314/ and their manifests. Applicable CC BY-SA adaptations are distributed under CC BY-SA 4.0 with attribution, modification notice and share-alike retained. The application code license is unchanged. See docs/v0315 and docs/v0314/SOURCES.md.

Changes: only static hash partitioning, shared bounded reads, source-verified display annotations. Manifest records every input/output SHA256. No audio/media/commercial dictionary/GPL UK IPA/model weights bundled.

Additional reviewed metadata: five explicit existing Wiktionary/PWN concept equivalences and three full IPA candidates recovered from a fixed-hash Wiktionary record for scanner (Australia, not US/GB). Original record text and regions are retained; see scripts/v0315-concept-links.json and scripts/v0315-ipa-verified.json. No new Chinese translation or AI-generated phonemes.
