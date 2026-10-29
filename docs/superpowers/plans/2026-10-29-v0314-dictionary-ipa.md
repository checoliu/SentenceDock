# V0.3.14 dictionary semantic depth and regional IPA

Baseline: 544af1692487ff5a899747c6f4d86fb8eb902d19, ui-hints-wip, initially clean.

Scope: current offline dictionary, sense grouping/presentation, independent dictionary IPA. No study-schema changes, TTS/ONNX/cache/voice changes, OCR/PiP lifecycle changes, AI requests or theme changes.

- [x] Freeze the existing 3000/10000 token lists; capture actual before meanings, source concepts, direct-spelling US/GB IPA and query costs.
- [x] Verify upstream licenses/version and bound downloads; reject GPL UK ipa-dict and untraceable translations. Preserve every failure and source evidence.
- [x] Add red regression tests for source semantic identity, synonym-vs-concept grouping, preserved meanings, exact inflection IPA, explicit regions/multiple readings and source failures.
- [x] Build separate small letter shards from verified Wiktionary and CMU records; no changes to original dictionary assets or guesses from spelling/TTS.
- [x] Integrate source-safe semantic evidence and ordered concept groups, keep all legal candidates and user notes; complete card core concepts visible, mini compact.
- [x] Integrate common IPA accessor and visible alternative readings/POS/source details without changing audio behavior.
- [x] Re-run full fixed-list scans, developer source-based semantic review, retention and IPA audits. Distinguish structural checks from independent language correctness.
- [x] Verify isolated local Chrome at 320/390/768/1100/1440 and actual 200% zoom, existing workflows, query costs/long tasks/memory.
- [x] Full tests/types/build/diff/license review, truthful report/screenshots and authorized local Git commit. No push/deployment.

Quality boundary: source review is 19 supported / 5 partial / 6 missing facets. Independent exhaustive language accuracy remains unverified. Local delivery commit follows the verified gates; exact SHA is recorded by Git.
