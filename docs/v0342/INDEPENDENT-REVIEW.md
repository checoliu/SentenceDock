# V0.3.42 independent-set developer review

Frozen independent developer-authored gold and explicit developer semantic/source review. **Not independent human language-expert certification. No true human listening.**

All 100 frozen rows are retained: 94 reliable single-reference rows and 6 pending ambiguous/context-poor rows. Existing real application outputs were graded offline. This grader did not rerun the matcher, browser, models, or APIs; did not modify gold or production; and did not access learning data.

## Definitions

- **First-fit** means lexical meaning fits after the full English source definition (where present), complete Chinese gloss, and sentence are reviewed. POS is separate; a nominalized action may share meaning and still fail POS. Pending unique meanings remain unresolved.
- **Combined fit** requires both lexical meaning and displayed first POS. Favourable Chinese cannot override a conflicting source definition.
- **correct-confirmed / wrong-confirmed** require an actual `senseMatched:true` assertion. A fitting default first gloss or POS-only rule does not qualify.
- **reasonable-candidates** is reserved for legitimately ambiguous/context-poor references with retained licensed alternatives and justified abstention. It is not used as success for a clear unanswered sentence.
- **insufficient-evidence** means a clear intended sense exists, but the app has not reliably confirmed it. Candidate coverage remains a separate measurement.
- **unverifiable** means the asserted decision/reference or source evidence cannot support a verdict. Pending rows never receive a forced unique first-fit answer.
- Chinese naturalness is a separate subjective developer text review, not expert certification, source-ID accuracy, or audio naturalness.

## Exact denominators

| Metric | Before | After | Denominator |
|---|---:|---:|---|
| First lexical meaning true | 49/94 | 54/94 | 94 reliable |
| Displayed first POS true | 74/94 | 80/94 | 94 reliable |
| Lexical meaning and POS both true | 47/94 | 52/94 | 94 reliable |
| correct-confirmed | 0/100 | 0/100 | All 100 |
| wrong-confirmed | 0/100 | 0/100 | All 100 |
| reasonable-candidates | 6/100 | 6/100 | All 100 |
| insufficient-evidence | 94/100 | 94/100 | All 100 |
| unverifiable | 0/100 | 0/100 | All 100 |
| Allowed sourced candidate retained | 94/94 | 94/94 | Coverage only, not first/decision accuracy |
| Pending unique first-fit | 6 unresolved | 6 unresolved | Retained in all 100 |

Full-set first-fit: before {'true': 49, 'false': 45, 'unresolved': 6}; after {'true': 54, 'false': 40, 'unresolved': 6}. No forced 100-row correctness percentage.

## All changed first candidates

30 contextual-state changes include eight changed first concepts; the other 22 do not change the first lexical concept. Every changed first is reviewed here.

| ID | Before first | After first | Meaning fit | POS fit | Review |
|---|---|---|---|---|---|
| N002 | 密封；封；封牢；封闭 | 海豹, 海狗 | false → true | false → true | Before is the sealing action. After defines a pinniped and gives 海豹/海狗, the same marine-animal sense as gold despite a different source record. |
| N012 | 收费；要求支付 | 费用 | false → true | false → true | Before demands payment as an action. After gives the price of a service, 费用, the delivery charge. |
| N025 | 音高 | 轻投；轻抛 | false → true | false → true | Before is sound frequency/pitch. After is throwing/tossing lightly, the ball command's meaning. |
| N030 | 对折；折；折叠；折起 | 折痕；折褶；皱；皱痕；皱褶；褶痕 | false → true | false → true | Before is the folding action. After denotes the crease/shape made by folding, 折痕, the map noun's sense. |
| N031 | 月季；玫瑰；蔷薇 | 上升；上涨；出现 | false → true | false → true | Before is the rose shrub. After move upward expresses rising water; 上升/上涨 fit while 出现 is overly broad. |
| N033 | 以击球员击球，外野手接球的方法出局的 | 了解；发觉；抓住 | false → false | false → true | Before is a cricket-dismissal adjective, not the goalkeeper's action. After fixes POS but defines sudden sensory perception, not physically stopping/seizing a ball. Chinese 抓住 alone is not equivalence. |
| N046 | 平坦的, 扁平的 | 浅箱；浅苗床 | false → false | true → false | Gold is horizontally level. Before defines lateral flattening along an entire leafstalk/flatfish, so superficially suitable 平坦的 is not strict source-semantic success. After means a shallow seedling box, 浅箱/浅苗床, with noun POS: explicit visible/POS regression despite false-to-false strict meaning scores. |
| N076 | 左舷的, 左舷方向的 | 左舷；左舷侧 | false → false | false → true | Before is a left-side adjective and after a left-side noun; neither denotes a computer peripheral interface. Correcting POS does not repair the first meaning. |

**N046 is a visible regression.** Its baseline adjective 平坦的/扁平的 had the wrong complete definition (lateral flattening of leafstalks/flatfish rather than horizontal level). After it becomes noun 浅箱/浅苗床, a seedling box. Strict first meaning stays false→false, while POS changes true→false and Chinese quality natural→wrong. An unchanged strict score must not hide the degradation.

**Source conflicts preserved:** N033 catching a ball vs sudden sensory perception; N036 operating a van vs travelling/being transported; N046 horizontal level vs lateral flattening; N066 surrender vs forfeiture; N083 Earth atmosphere vs surrounding influence; N092 Chinese 升号 vs English pointed object. These are not passed by a favourable Chinese token.

## Explicit equivalence and provenance limits

Different anchors are accepted only after the written definition/context review below. The JSON preserves complete first definitions, all gold source references, per-row reasons, and raw pronunciation evidence. Shared Chinese alone is not proof of source identity.

- **N002**: Before is the sealing action. After defines a pinniped and gives 海豹/海狗, the same marine-animal sense as gold despite a different source record.
- **N041**: Having undergone freezing/being in frozen form and not thawed denote the same relevant state of these peas. This is contextual equivalence of the compilation and COW definitions, not source identity.
- **N042**: The complete first Chinese definition describes damage by fire/heat, 烧坏/烧伤, which includes overheated toast, although 烧伤 is awkward for food. Raw zh-burnt-en-adj-ISnGMGwX retains this complete Chinese definition; gold separately supplies food-specific 碳化/焦 and EWN ruined-by-overcooking. Broader lexical agreement is accepted without inventing a shared English definition or source identity.
- **N051**: 在...之上 expresses placement above/covering the bowl; gold and a separate licensed compilation record explicitly define this relation. The legacy first lacks an English definition/record and wrongly labels it noun: accept lexical meaning only, preserve the provenance gap, and fail POS/combined fit.
- **N052**: From one side of an opening to the other exactly describes cycling through the tunnel. Compilation and gold Wikt records differ but complete definitions agree.
- **N053**: Since September gives a starting time, 自从. The legacy first lacks English/record linkage; raw zh-since-en-prep--p5kdZHN preserves its full Chinese definition, while gold separately supplies from (time). This is lexical agreement, not a shared-record assertion.
- **N054**: Except on a specified condition and 除非 express the gate's exception clause. The complete same-URL legacy definition agrees with the separately retained gold record, although the first projection lacks an ID.
- **N055**: Not as of the referenced time/还 fits not arrived yet. Compilation and gold Wikt definitions express the same temporal meaning.
- **N057**: All/every singular individual agrees with each participant. The complete compilation/Wikt definitions agree; 每隔 adds an inapplicable periodic-interval gloss.
- **N058**: Plural of that and 那些 fit the determiner. The first legacy English-Wikt projection lacks a record ID, but complete definition/Chinese and explicit Wikt f16412230c6b9a772e69 remain in raw data. No compilation identity is invented.
- **N059**: The cable is spatially below the floorboards. Legacy 在……以下 lacks English/record linkage; separate licensed Wikt 66c34311602a5a15f5c0 defines beneath the surface of with that exact Chinese. Lexical agreement supports meaning, while 以下 is less natural than 底下/下面; no same-source identity is asserted.
- **N060**: Not having the key prevents opening; not having/没有 fit. The complete legacy same-URL definition agrees with the separately retained Wikt anchor despite no first-record ID.
- **N067**: CEDICT explicitly glosses 实施 as to carry out. Performing/fulfilling safety checks is within that meaning and gold's To fulfill. This is contextual lexical equivalence across sources, not exact synset identity or exhaustive phrasal-verb disambiguation.
- **N085**: A line limiting an area can denote the perimeter of the table surface, the same spatial boundary as gold's outside limit of an object/area/surface here. This local equivalence does not collapse all boundary/edge senses. 分界线/界限/范围/边界 is understandable but less natural than 边缘.
- **N089**: An act of stretching/伸展 denotes the same stretching action as extending the arms. Accept lexical meaning through nominalization only; displayed noun fails required verb POS and combined fit. This does not certify a contextual grammatical choice.

N042/N051/N053/N059 first legacy projections lack English definitions and individual record IDs. Lexical fit is supported by the complete retained Chinese definition and separately licensed explanatory records; the source-identity gap remains explicit. N054/N058/N060 retain a complete English definition/source URL but no first-projection record ID. These reviews do not invent a source identity.

## POS, IPA, Chinese text quality

After: 45/100 explicit POS suggestions; among 44 reliable issued suggestions, 43 fit and 1 fail, plus one pending adjective suggestion (N097). This differs from displayed first POS: 80/94 fit.

Dictionary IPA exists for 93/100 rows; seven phrasal expressions lack it (N061–N066, N068). All 100 before/after IPA inventories are unchanged. Availability is not contextual pronunciation correctness. Only N037 stolen has a matched source-backed contextual reading (US/GB past participle of steal); N045 is uncertain and 98 have no selected reading. All recorded US/GB contextual phoneme routes are null. No successful phoneme rendering, browser playback, human listening, or audible naturalness is claimed.

Chinese naturalness before: {'natural-for-context': 43, 'wrong-for-context': 40, 'mixed-or-awkward': 11, 'unresolved': 6}. After: {'natural-for-context': 46, 'wrong-for-context': 36, 'mixed-or-awkward': 12, 'unresolved': 6}. These subjective developer text judgments remain separate from source meaning and POS.

## Reproduce and verify

- Gold SHA-256: `a2d694554cdcf9ed9a15ec3939944d23dd5bd670a9104ceede629a7f3d935157`.
- Full real-output gzip SHA-256: `a1a77cd2ec993c06f21c36b403cddf146fb12af7e02834a9ceda71d90bec8fa0`.
- Baseline `e4e14f413095e3c8da1d7088a0d91688a1f6ebda`; frozen semantic implementation `9a8e49eacf2cf444493dfc4d4191bf9a73399660`.
- Full collected outputs: `independent-real-outputs.json.gz` beside this report. Complete review: `INDEPENDENT-REVIEW.json.gz`.
- Original real-output collector: `.test-tools/v0342/evaluate-independent.mjs`, SHA-256 `af7255ae7de2841963ada3522b236204bf31fbb09403f4a2e8b3ebacfd48f4ba`. Its complete original source is preserved in the JSON `collectionEvidence.originalScriptSource` and embedded in this grader; it was not rerun for grading. Its baseline-snapshot paths/imports are location-dependent.
- Validate/reproduce: `python3 scripts/report_v0342_quality.py --check`; explicitly regenerate with `--write`. Offline assertions check input hashes, all 100 IDs/target/sentence bytes, the four frozen rule hashes, local source-license files, retained alternatives, and actual/saved invariant equality.
- All 100 preserve raw lookups, details, source inventory, links, candidate membership, manual notes, review inventory, and dictionary IPA. Grading changes only report artifacts and this grader.
- Dictionary-derived report/evidence adaptations retain CC BY-SA 4.0 and original WordNet/COW/EWN terms. Attribution/license paths are preserved in unchanged gold `evidenceInventory.sourceLicenses` and copied into the JSON report. Application code license is unchanged.

## All 100 rows

| ID | Target | Reliable | Before meaning | After meaning | After POS | After decision | After Chinese | Review |
|---|---|---|---|---|---|---|---|---|
| N001 | seal | True | true | true | true | insufficient-evidence | natural-for-context | The imperative requests leakage-tight jar closure; make tight/secure against leakage and 密封 agree. |
| N002 | seal | True | false | true | true | insufficient-evidence | natural-for-context | Before is the sealing action. After defines a pinniped and gives 海豹/海狗, the same marine-animal sense as gold despite a different source record. |
| N003 | address | True | false | false | false | insufficient-evidence | wrong-for-context | A parcel must be labelled with an address. A computer storage code is neither this action nor the delivery destination. |
| N004 | address | True | false | false | true | insufficient-evidence | wrong-for-context | The courier checks a delivery location; a computer information-storage code is a different address sense. |
| N005 | plant | True | false | false | true | insufficient-evidence | wrong-for-context | The numbered potted item is a living organism; industrial buildings mean a factory, not that organism. |
| N006 | plant | True | true | true | true | insufficient-evidence | natural-for-context | Setting tomato seedlings into the ground agrees with the planting definition and 种植. |
| N007 | match | True | false | false | true | insufficient-evidence | wrong-for-context | A contest is about to begin; a combustible wood/cardboard lighter is a different match noun sense. |
| N008 | match | True | false | false | false | insufficient-evidence | wrong-for-context | The fabrics harmonize in properties; a friction lighter does not express compatibility. |
| N009 | watch | True | true | true | true | insufficient-evidence | natural-for-context | A portable timepiece stops at a stated time; 手表 and the full definition agree. |
| N010 | watch | True | true | true | true | insufficient-evidence | natural-for-context | Attentive viewing of birds agrees with look attentively and 观看. |
| N011 | charge | True | true | true | true | insufficient-evidence | natural-for-context | Passing current into a battery before use agrees with the battery-energizing definition and 充电. |
| N012 | charge | True | false | true | true | insufficient-evidence | natural-for-context | Before demands payment as an action. After gives the price of a service, 费用, the delivery charge. |
| N013 | draw | True | false | false | true | insufficient-evidence | wrong-for-context | Making a drawing of a map is intended; causing movement by pulling is a different action. |
| N014 | draw | True | true | true | true | insufficient-evidence | natural-for-context | The horses cause the wagon to move by pulling; 拉/拖 and the full definition agree. |
| N015 | drop | True | false | false | false | insufficient-evidence | wrong-for-context | The command prohibits letting a bowl fall, not a small spherical liquid shape. |
| N016 | drop | True | true | true | true | insufficient-evidence | natural-for-context | The water on a leaf is a droplet; 小滴/液滴 and the source small-shape definition fit. |
| N017 | spring | True | false | false | true | insufficient-evidence | wrong-for-context | A mechanical elastic latch component is intended; the growing season is a different noun sense. |
| N018 | spring | True | true | true | true | insufficient-evidence | natural-for-context | The orchard's early flowering season fits the season-of-growth definition and 春季. |
| N019 | train | True | false | false | false | insufficient-evidence | wrong-for-context | Rail transport departs from a platform; training/teaching does not denote that railway train. |
| N020 | train | True | true | true | true | insufficient-evidence | natural-for-context | The instructor teaches recruits; create by training and teaching agrees with 培训/训练. |
| N021 | branch | True | true | true | true | insufficient-evidence | mixed-or-awkward | An apple tree's secondary stem fits the full definition. Chinese 树枝 fits but 支部 adds an organizational association. |
| N022 | branch | True | false | false | true | insufficient-evidence | wrong-for-context | The cooperative opens a local organizational office; a plant's secondary stem is a different sense. |
| N023 | bank | True | false | false | true | insufficient-evidence | wrong-for-context | A financial institution approves a loan; sloping waterside land does not denote the lender. |
| N024 | bank | True | true | true | true | insufficient-evidence | natural-for-context | Grassy sloping land beside a river agrees with the full waterside-land definition and 岸/河边. |
| N025 | Pitch | True | false | true | true | insufficient-evidence | natural-for-context | Before is sound frequency/pitch. After is throwing/tossing lightly, the ball command's meaning. |
| N026 | pitch | True | true | true | true | insufficient-evidence | natural-for-context | Matching a sung note to a tuning fork concerns sound frequency, 音高. |
| N027 | file | True | true | true | true | insufficient-evidence | natural-for-context | Receipts kept together form related written records; 文档 and the full definition fit. |
| N028 | file | True | false | false | true | insufficient-evidence | wrong-for-context | A toothed steel smoothing tool is intended, not a collection of written/electronic records. |
| N029 | Fold | True | true | true | true | insufficient-evidence | natural-for-context | Bending paper so one part covers another agrees with folding and 折叠. |
| N030 | fold | True | false | true | true | insufficient-evidence | natural-for-context | Before is the folding action. After denotes the crease/shape made by folding, 折痕, the map noun's sense. |
| N031 | rose | True | false | true | true | insufficient-evidence | mixed-or-awkward | Before is the rose shrub. After move upward expresses rising water; 上升/上涨 fit while 出现 is overly broad. |
| N032 | fell | True | true | true | true | insufficient-evidence | natural-for-context | The apple descends freely under gravity; 掉/落下 and the source definition fit. |
| N033 | caught | True | false | false | true | insufficient-evidence | mixed-or-awkward | Before is a cricket-dismissal adjective, not the goalkeeper's action. After fixes POS but defines sudden sensory perception, not physically stopping/seizing a ball. Chinese 抓住 alone is not equivalence. |
| N034 | chose | True | true | true | true | insufficient-evidence | natural-for-context | Selecting one fabric from alternatives agrees with the choice definition and 挑选/选择. |
| N035 | brought | True | true | true | true | insufficient-evidence | natural-for-context | Taking a hot meal to neighbours agrees with bringing something with oneself and 带来. |
| N036 | driven | True | false | false | true | insufficient-evidence | mixed-or-awkward | The target is transitive operation of the delivery van, causing the vehicle to move. The first source describes travelling/being transported in a vehicle, including passengers. 开车 overlaps but the predicate/argument meaning differs; gold's operate-vehicle sense is separately retained. |
| N037 | stolen | True | true | true | true | insufficient-evidence | natural-for-context | Taking the sign without its owner's consent agrees with stealing and 盗窃. |
| N038 | hidden | True | true | true | true | insufficient-evidence | mixed-or-awkward | Preventing the key from being discovered agrees with hiding. 躲藏 is less suitable for this transitive key object than 藏/隐藏. |
| N039 | broken | True | true | true | true | insufficient-evidence | natural-for-context | The physically cracked/split vase agrees with broken and 破碎了的. |
| N040 | worn | True | true | true | true | insufficient-evidence | natural-for-context | The coat is damaged by long use; 用旧的/磨损的 and the full definition fit. |
| N041 | frozen | True | true | true | true | insufficient-evidence | natural-for-context | Having undergone freezing/being in frozen form and not thawed denote the same relevant state of these peas. This is contextual equivalence of the compilation and COW definitions, not source identity. |
| N042 | burnt | True | true | true | true | insufficient-evidence | mixed-or-awkward | The complete first Chinese definition describes damage by fire/heat, 烧坏/烧伤, which includes overheated toast, although 烧伤 is awkward for food. Raw zh-burnt-en-adj-ISnGMGwX retains this complete Chinese definition; gold separately supplies food-specific 碳化/焦 and EWN ruined-by-overcooking. Broader lexical agreement is accepted without inventing a shared English definition or source identity. |
| N043 | left | True | true | true | true | insufficient-evidence | natural-for-context | Going away from a village agrees with the departure definition and 离开. |
| N044 | fair | True | false | false | true | insufficient-evidence | wrong-for-context | Equitable opportunity is intended; pale skin/hair colour does not express fairness of treatment. |
| N045 | fine | True | false | false | true | insufficient-evidence | wrong-for-context | Small powder particles are intended; satisfactory condition is a different fine sense. |
| N046 | flat | True | false | false | false | insufficient-evidence | wrong-for-context | Gold is horizontally level. Before defines lateral flattening along an entire leafstalk/flatfish, so superficially suitable 平坦的 is not strict source-semantic success. After means a shallow seedling box, 浅箱/浅苗床, with noun POS: explicit visible/POS regression despite false-to-false strict meaning scores. |
| N047 | sound | True | false | false | true | insufficient-evidence | wrong-for-context | A timber frame free of structural defects is intended; financially secure/资金充实的 is a different sound sense. |
| N048 | current | True | true | true | true | insufficient-evidence | natural-for-context | An updated edition belongs to the present time; 当前的/最近的 and the definition fit. |
| N049 | still | True | false | false | false | insufficient-evidence | wrong-for-context | The queue continues moving; not in physical motion/静止的 contradicts the intended temporal adverb. |
| N050 | right | True | false | false | true | insufficient-evidence | wrong-for-context | The code is correct; the bodily/directional right side is a different sense. |
| N051 | over | True | true | true | false | insufficient-evidence | natural-for-context | 在...之上 expresses placement above/covering the bowl; gold and a separate licensed compilation record explicitly define this relation. The legacy first lacks an English definition/record and wrongly labels it noun: accept lexical meaning only, preserve the provenance gap, and fail POS/combined fit. |
| N052 | through | True | true | true | true | insufficient-evidence | natural-for-context | From one side of an opening to the other exactly describes cycling through the tunnel. Compilation and gold Wikt records differ but complete definitions agree. |
| N053 | since | True | true | true | true | insufficient-evidence | natural-for-context | Since September gives a starting time, 自从. The legacy first lacks English/record linkage; raw zh-since-en-prep--p5kdZHN preserves its full Chinese definition, while gold separately supplies from (time). This is lexical agreement, not a shared-record assertion. |
| N054 | unless | True | true | true | true | insufficient-evidence | natural-for-context | Except on a specified condition and 除非 express the gate's exception clause. The complete same-URL legacy definition agrees with the separately retained gold record, although the first projection lacks an ID. |
| N055 | yet | True | true | true | true | insufficient-evidence | natural-for-context | Not as of the referenced time/还 fits not arrived yet. Compilation and gold Wikt definitions express the same temporal meaning. |
| N056 | Since | True | false | false | false | insufficient-evidence | wrong-for-context | The opening clause means because the bridge is unsafe, not a starting time 自从. |
| N057 | Each | True | true | true | true | insufficient-evidence | mixed-or-awkward | All/every singular individual agrees with each participant. The complete compilation/Wikt definitions agree; 每隔 adds an inapplicable periodic-interval gloss. |
| N058 | Those | True | true | true | true | insufficient-evidence | natural-for-context | Plural of that and 那些 fit the determiner. The first legacy English-Wikt projection lacks a record ID, but complete definition/Chinese and explicit Wikt f16412230c6b9a772e69 remain in raw data. No compilation identity is invented. |
| N059 | under | True | true | true | true | insufficient-evidence | mixed-or-awkward | The cable is spatially below the floorboards. Legacy 在……以下 lacks English/record linkage; separate licensed Wikt 66c34311602a5a15f5c0 defines beneath the surface of with that exact Chinese. Lexical agreement supports meaning, while 以下 is less natural than 底下/下面; no same-source identity is asserted. |
| N060 | without | True | true | true | true | insufficient-evidence | natural-for-context | Not having the key prevents opening; not having/没有 fit. The complete legacy same-URL definition agrees with the separately retained Wikt anchor despite no first-record ID. |
| N061 | turn off | True | true | true | true | insufficient-evidence | natural-for-context | 关/关掉 fits deactivating the lamp. Gold deliberately anchors this same licensed literal turn/off cross-reference; this is lexical closure agreement, not an invented detailed English definition. |
| N062 | look up | True | false | false | true | insufficient-evidence | wrong-for-context | The first is a literal-use cross-reference, not the reference-book retrieval sense needed for consulting a glossary. |
| N063 | Take off | True | false | false | true | insufficient-evidence | wrong-for-context | Removing a coat is intended; leave/出发 is a different take-off sense. |
| N064 | put off | True | true | true | true | insufficient-evidence | natural-for-context | Holding the inspection back to a later time agrees with postponing and 推迟/延期. |
| N065 | break down | True | false | false | true | insufficient-evidence | wrong-for-context | A pump stopping functioning is intended; mathematical/chemical/grammatical analysis into components is a different break-down sense. |
| N066 | give up | True | false | false | true | insufficient-evidence | mixed-or-awkward | Giving up after a mistake means admitting defeat. The first full definition is forfeiting a thing/right through error/offense/crime, not surrender. Shared 放弃 does not establish equivalence. |
| N067 | carry out | True | true | true | true | insufficient-evidence | natural-for-context | CEDICT explicitly glosses 实施 as to carry out. Performing/fulfilling safety checks is within that meaning and gold's To fulfill. This is contextual lexical equivalence across sources, not exact synset identity or exhaustive phrasal-verb disambiguation. |
| N068 | set up | True | true | true | true | insufficient-evidence | mixed-or-awkward | Founding a cooperative agrees with set up or found. 确立 is less natural for an organization than 创办/成立/设立. |
| N069 | account | True | false | false | true | insufficient-evidence | wrong-for-context | A transaction/balance statement is intended, not a narrative description of historical events. |
| N070 | draft | True | false | false | true | insufficient-evidence | wrong-for-context | A written-report version is intended, not a bank payment order/汇票. |
| N071 | cell | True | true | true | true | insufficient-evidence | natural-for-context | The microscope shows a biological structural unit in tissue; 细胞 and the complete biology definition fit. |
| N072 | cell | True | false | false | true | insufficient-evidence | wrong-for-context | The prisoner's room is intended, not a biological cell. |
| N073 | volume | True | false | false | true | insufficient-evidence | wrong-for-context | Lowering sound magnitude is intended, not three-dimensional occupied space. |
| N074 | volume | True | false | false | true | insufficient-evidence | wrong-for-context | A book in a publication series is intended, not three-dimensional occupied space. |
| N075 | port | True | false | false | false | insufficient-evidence | wrong-for-context | A harbour with a berth is intended, not an adjective locating a ship's left side. |
| N076 | port | True | false | false | true | insufficient-evidence | wrong-for-context | Before is a left-side adjective and after a left-side noun; neither denotes a computer peripheral interface. Correcting POS does not repair the first meaning. |
| N077 | bond | True | false | false | true | insufficient-evidence | wrong-for-context | An interest-paying financial obligation is intended, not a kinship/marriage/common-interest connection. |
| N078 | interest | True | true | true | true | insufficient-evidence | natural-for-context | A borrowing charge agrees with the full interest definition and 利息. |
| N079 | memory | True | true | true | true | insufficient-evidence | natural-for-context | Working storage is an electronic memory device; 内存/存储器 and the full definition fit. |
| N080 | solution | True | true | true | true | insufficient-evidence | natural-for-context | Salt dissolved in water is a homogeneous mixture; 溶液 and the full definition fit. |
| N081 | mouse | True | false | false | true | insufficient-evidence | wrong-for-context | A computer cursor-control device is intended, not a small rodent. |
| N082 | lens | True | true | true | true | insufficient-evidence | natural-for-context | An optical device forming focused images agrees with lens and 镜头/透镜. |
| N083 | atmosphere | True | false | false | true | insufficient-evidence | mixed-or-awkward | Satellite/weather measurements concern Earth's air mass. The first source defines a particular environment/surrounding influence. Mixed Chinese 大气层 does not repair this English-definition/source alignment failure. |
| N084 | circuit | True | true | true | true | insufficient-evidence | natural-for-context | An electrical-current path is interrupted; 电路 and the complete electrical-device definition fit. |
| N085 | edge | True | true | true | true | insufficient-evidence | mixed-or-awkward | A line limiting an area can denote the perimeter of the table surface, the same spatial boundary as gold's outside limit of an object/area/surface here. This local equivalence does not collapse all boundary/edge senses. 分界线/界限/范围/边界 is understandable but less natural than 边缘. |
| N086 | branch | True | true | true | true | insufficient-evidence | natural-for-context | Dividing the path into two routes forms a fork; 分叉/分岔 and the complete definition fit. |
| N087 | yield | True | false | false | false | insufficient-evidence | wrong-for-context | The trees produce apples; 付款/支付 does not express agricultural production. |
| N088 | cast | True | true | true | true | insufficient-evidence | natural-for-context | Depositing a vote in a ballot agrees with the deposit sense and 投. |
| N089 | stretch | True | true | true | false | insufficient-evidence | natural-for-context | An act of stretching/伸展 denotes the same stretching action as extending the arms. Accept lexical meaning through nominalization only; displayed noun fails required verb POS and combined fit. This does not certify a contextual grammatical choice. |
| N090 | settle | True | false | false | true | insufficient-evidence | wrong-for-context | Financially settling/paying a hotel bill is intended, not sediment settling onto a surface/ground. |
| N091 | light | True | true | true | true | insufficient-evidence | natural-for-context | The suitcase has little physical weight; 轻的 and the complete definition fit. |
| N092 | sharp | True | false | false | false | insufficient-evidence | wrong-for-context | The adjective concerns a cutting edge. The first noun's English pointed-object definition and Chinese 升号 conflict with each other, and 升号 does not fit a knife adjective. This source pair is not certified. |
| N093 | duck | False | unresolved | unresolved | unresolved | reasonable-candidates | unresolved | The frozen reference is pending: her duck may be an owned bird or the action of ducking. Both licensed alternatives remain; abstention is justified, with no unique first-fit truth. |
| N094 | Saw | False | unresolved | unresolved | unresolved | reasonable-candidates | unresolved | Isolated Saw permits a tool, sawing command, or past see reading. All licensed alternatives remain; no unique first-fit truth is available. |
| N095 | May | False | unresolved | unresolved | unresolved | reasonable-candidates | unresolved | Isolated May does not establish month, given name, or modal use. Retained alternatives justify abstention; permission as first gloss cannot be forced correct/wrong from this fragment. |
| N096 | closed | False | unresolved | unresolved | unresolved | reasonable-candidates | unresolved | The gates were closed permits a result-state adjective or passive closing event. Both licensed alternatives remain; no unique first-fit truth is forced. |
| N097 | light | False | unresolved | unresolved | unresolved | reasonable-candidates | unresolved | It is light lacks the referent needed to distinguish weight, colour, and illumination. All allowed adjective alternatives remain; POS preference alone does not settle the sense. |
| N098 | Sound | False | unresolved | unresolved | unresolved | reasonable-candidates | unresolved | Isolated Sound permits sound noun, adjective, verb, or proper name. Licensed alternatives remain; the financial adjective first is not certified as intended. |
| N099 | May | True | false | false | false | insufficient-evidence | wrong-for-context | May is a person who signed a guest book; permission/可以 is not a given name. |
| N100 | May | True | false | false | false | insufficient-evidence | wrong-for-context | In May after spring exams denotes the calendar month; permission/可以 is not a month. |

Pending references remain pending. Browser/PiP consistency, application tests/build, and actual audio experience are separate root-task evidence, not results of this offline grader.
