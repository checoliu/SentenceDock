# V0.2.3 targeted repair implementation plan

Goal: fix licensed regional IPA visibility, consistent Mainland Chinese dictionary display and observable, selectable local sentence/UK speech without changing existing US audio, OCR or learning records.

User explicitly requests direct implementation. Keep current checkout; HEAD 99e3124 clean. OpenCC 1.4.2 is the only added dependency (explicitly requested; software MIT, data Apache-2.0). No database migration, data clearing, model replacement or upload.

- [x] RED tests: retained generic/shared-region IPA, actual static response decoding, simplified dictionary copies, source/user immutability, independent UK preferences, sentence voice/cache/fallback and natural boundaries.
- [x] IPA: retain source tags/raw_tags and unlabelled EWN sounds, supplement love from already licensed English Wiktionary, separate loading/error/missing; add reproducible nine-word coverage report. Preserve original Chinese dictionary bytes and raw archives.
- [x] Chinese: single OpenCC phrase converter at dictionary normalization boundary, copied fields only (Chinese gloss/translation), original headword/IPA/source/user notes unchanged. Include complete dependency/data licenses.
- [x] Speech: retain q8 US model/path/rate/pitch; add official Emma/Lily/Alice/Fable binaries from installed locked Kokoro; persist independent UK preference. Sentence playback resolves chosen accent's saved voice; visible engine/fallback. Natural sentence/clause splitting with no broken words; bounded shared audio cache and one worker remain.
- [x] Settings-only development diagnostics: actual engine, voice, language, speed, cache, fallback/reason, load/generation duration and segment count, no text logging.
- [x] Run full tests/type/build, real browser generation/playback of words/three sentences/four UK voices, offline/CSP and original records checks. Document limits of human listening and uncovered IPA. Review diff and commit without push/deploy.

Final browser limitations and exact checks are recorded in docs/V023-VALIDATION.md; completion marks implementation and available verification, not human listening approval.
