# V0.3.41 developer code review

Review scope: the uncommitted bounded POS preference, attested noun phrase projection, lemma guard, generator and source metadata. Formal base HEAD is `4f65996ecf396ffba3f572bd376e2c4a01580230`; runtime comparison uses the preserved `e4e14f413095e3c8da1d7088a0d91688a1f6ebda` baseline. No production files or commits were created by this reviewer. The review never opened V0.3.42 independent inputs, gold or answers. This is developer code review, not independent language-expert certification.

## Final review status

No unresolved blocking finding remains in this scoped code review after the final rerun. This is conditional on the separately required full regression, typecheck, build, data-protection and browser gates; it is not a general semantic-quality pass.

The final phrase boundary rejects lexical finite spellings that also have a noun alternative. These previously false confirmations now retain candidates with `senseMatched: false` and no attested-phrase evidence:

- `The criminal record stores sell jazz albums.`
- `The criminal record labels sell jazz albums.`
- `The criminal record covers were torn.`

The genuine positive `His criminal record was clean.` still selects the same existing PWN noun synset `06490173-n` and full English definition. Evidence: R12/R16–R18 in `.test-tools/v0341-review/results.json`; the earlier failures remain in `pre-final-results.json`.

The first tightening briefly removed the positive noun preference for `What practical use does this extra socket have?`, because `does` also has the unrelated plural-noun reading of `doe`. The weak nominal-POS path now distinguishes explicit do/does/did auxiliary boundaries from merely lexical finite flags; R21 again prefers noun `作用；功能；机能`, without sense certainty. The failed intermediate run is retained in `failed-final-vitest.json` and `failed-final-results.json`.

The bare command path now requires a direct object: `Wind across the platform.` abstains (R19), while `Wind the cable around the reel.` retains a verb preference with both sense and pronunciation uncertain (R20).

Final reviewed `src/contextual-syntax.ts` SHA-256: `740ec2ad985d34d31eb9e5d9b50e60bdf4b30a502de4144a5342ab4de1db64bc`. The other reviewed source hashes are in `results.json`.

## Findings corrected during review

1. **[P1] Phrase assembled across punctuation.** `A criminal, record in hand, approached the turntable.` and OCR-like `The criminal.record was missing.` previously selected the criminal-history sense and displayed `首项已匹配本句`. The updated matcher requires literal adjacent whitespace; the current rerun no longer gives either an attested-phrase confirmation. Initial R01/R03 evidence is retained in `initial-results.json`.
2. **[P1] Naming complement certified as an ordinary sense.** `I named my album criminal record.` previously confirmed the criminal-history sense. Naming-verb rejection removes phrase certainty in the rerun (R02). It may still show an unconfirmed noun preference; this does not certify the named item's meaning.
3. **[P2] Singular noun plus finite homograph treated as a noun compound.** `The sun set in the west.` changed from a verb default to noun `一套`. `The family rose in protest.`, `The teacher spoke for the class.`, and `The man left in a hurry.` acquired similarly incorrect noun evidence. The competing-predicate guard now removes the noun claim. R04/R06/R07 prefer verb; R05 abstains; R08 (`The child left in the room was crying.`) also abstains rather than claiming nominal `left`.
4. **[P2] Lemma guard suppressed old source-attested paths.** The initial guard removed `wind` for `She has already wound the clock.` despite explicit matched source readings identifying the past participle of `wind`; it also removed `find` for `They found the keys.`. The updated guard is limited to the new `bounded-syntax` evidence. Both original lemma suggestions are restored, while `They will saw the wood.` no longer suggests `see` through the new weak path. See `initial-lemma-results.json` and `lemma-results.json`.

The implementer also added a reviewed-sense precedence flag in the weak fallback. This reviewer inspected that change; the full historical confirmed-sense regression is being run by the main implementer and is not claimed complete here.

## Source and identity checks

The 17,081 metadata rows were independently reconstructed in memory from the existing fixed vocabulary and 26 source shards. All rows, entry counts, shard SHA-256 values, upstream manifest hashes, output SHA-256 and the canonical manifest SHA-256 matched. There were 11,949 Simple Wiktionary and 11,213 EWN entry references. The output is 229,260 bytes / 56,531 gzip bytes. Both referenced notice files exist and identify the data sources and retained license notices. No new download, commercial dictionary content, meanings, IPA or source merges were introduced by the reviewed generator.

Phrase perturbation checks reject missing phrase license, missing noun synset, missing full definition, changed full definition, absent EWN synonym link and an absent phrase. The link uses the noun synset and full original English definition; Chinese text similarity is not used. Changing only a phrase's source URL/name to an unknown source is still accepted if its existing exact synset/definition and independent EWN synonym remain unchanged. Thus the matcher relies on the already validated bundled asset pipeline; its `license.includes('WordNet')` test is not a general-purpose validation of arbitrary new data sources. No actual unknown source was found in the reconstructed metadata.

For all 21 review inputs, source records and semantic associations equal the neutral projection. For 12 real development fixture words, complete neutral presentation objects and suggested lemmas equal the runtime baseline. These are sampled checks, not a claim that all 10,890 queries have passed this review.

## Verification and limits

- Targeted `tests/v0341-contextual-syntax.test.js`: 31 passed, 0 failed; JSON evidence in `.test-tools/v0341-review/vitest.json`.
- New independent development probe: 21 cases against real local dictionary data / the existing real fixture, with baseline and current first output, POS and match evidence saved separately. These probes are diagnostic and are not represented as passing semantic gold tests.
- `git diff --check`: passed at the review checkpoint.
- Warm Node 22.23.2 presentation microbenchmark: 600 iterations per version after warmup over 12 fixture entries. Baseline p50/p95/p99: 1.113/2.065/2.499 ms; current: 1.120/2.069/2.333 ms. This short sequential local run shows no material warm-path increase, and does not measure browser paint, cold bundle parsing or real user-perceived latency.
- Repeated queries, explicit quoted/nominal mentions and the singular compound control remained unconfirmed. The positive `His criminal record was clean.` still confirms the same existing PWN identity.
- Broader POS limitations remain explicit: `He is back.` receives an unconfirmed adjective preference with `后面的`; a copula does not generally resolve adjective/adverb use. `Wind the cable reads the sign.` receives an unconfirmed verb preference despite a competing lexical finite predicate. These development probes demonstrate limitations of the finite sketch, not independently certified linguistic truth or new sense certainty.
- The bare fragment `The criminal record` still confirms the exact existing lexical phrase. This reviewer records that behavior separately from complete-sentence semantic validation.
- Full suite, typecheck, build, all historical data protection gates and browser/real-card verification are owned by the main implementer; this review does not claim those gates passed.

Current conclusion: all blocking findings raised in this scoped review have targeted fixes and fresh reproductions verifying their resolution. The finite grammar sketch still has the explicit limitations recorded above. Final semantic-quality and release completion remain dependent on the main implementer's independent verification and required gates; no general semantic-quality pass is asserted.
