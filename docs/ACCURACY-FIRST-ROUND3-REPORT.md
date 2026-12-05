# SentenceDock V0.4 Accuracy First Round 3

基线 `cf9399112fc269cb5c86789d86549f3a728b9d11`，分支 `ui-hints-wip`。固定开发集、留出集、词形补充和评测工具均在本轮单次本地提交内。提交对象可用 `git log -1 --format=%H -- docs/ACCURACY-FIRST-ROUND3-REPORT.md` 查验。

## 1. 结论与评测口径

| 分组 | 总数 | 可评分 | 部分核验 | 未核验 | 词性正确 | 首项中文合适 | 明确错义 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 开发集 | 60 | 54 | 0 | 6 | 46 → 49 | 14 → 22 | 7 → 6 |
| 留出集 | 120 | 114 | 0 | 6 | 94 → 94 | 32 → 32 | 14 → 14 |

留出集的中文首项合适率为 32/114（28.1%）→ 32/114（28.1%）。原始例句和开发编写句分开计数。词性、首项合适和明确错义是分立指标。首项以卡片首条中文的第一段为评分对象，要求词性一致、经复核的中文范围命中、且无预先列出的排斥词。未命中可能来自同义范围或标注覆盖的局限。明确错义只计命中排斥范围且未出现可接受词的样本。未核验例句排除准确率分母。

| 分组与来源 | 可评分数 | 首项合适 | 词性正确 | 明确错义 |
| --- | ---: | ---: | ---: | ---: |
| 开发集 · 本地许可例句 | 43 | 11 → 11 | 37 → 38 | 6 → 6 |
| 开发集 · 开发编写句 | 11 | 3 → 11 | 9 → 11 | 1 → 0 |
| 留出集 · 本地许可例句 | 102 | 28 → 28 | 82 → 82 | 14 → 14 |
| 留出集 · 开发编写句 | 12 | 4 → 4 | 12 → 12 | 0 → 0 |

样本先按本地英文定义、例句和源义项 ID 建立参考，后才运行产品。开发集 43 条许可例句、17 条编写句，留出集 102 条许可例句、18 条编写句。编写句经开发阶段来源核对；全体样本均未经过独立语言专家审校。许可例句来自本地 Simple English Wiktionary 2026-10-02（CC BY-SA 4.0）和 Open English WordNet 2025（CC BY 4.0 与 WordNet 归属）。各例句保留源 ID、原定义和许可。编写句保留所依据的定义。已提交的固定语料仅供测试使用。

随机种子为 `2026112303`。先对 206 条候选过滤标准化后的重复文本与既有测试、冻结样本和 279 条已评分历史样本中的文本，再按固定种子洗牌并按词族分配。以可复现的子集和选出 60 条开发集，其余 120 条留出。两集核心词族无重叠，分别覆盖 29 与 59 个词族。来源库示例可能曾参与早期结构查验；没有遍历 181,979 条旧结构案例来排除这种重叠。参考在查看预测前冻结。代码与数据通过开发和历史回归后记录 SHA-256，留出评测只运行一次。

- 开发集 SHA-256 `1c588de6431eb7cf8cca09b7f6623601ec2626b4af69dd4de34f70575b20730b`
  类别分布 polysemy 28, inflection 13, proper 2, collocation 10, modal 3, ambiguity 4。同词性细义、专业例句和词性歧义有交叉，按主类别标注。
- 留出集 SHA-256 `2ed6ebb9e47516ecf4ecda7a6746daa2ed5e3b55591019d2f83f475d54950755`
  类别分布 inflection 20, polysemy 78, ambiguity 4, proper 2, collocation 6, modal 10。同词性细义、专业例句和词性歧义有交叉，按主类别标注。

## 2. 调用链与错误根因

阅读选择保留句子与目标词。词典查词用独立的语境缓存键，合并经许可的义项、源词形和复查证据。词卡投影独立维持来源事实、已确认关联与未决关联，然后经过现有精确匹配、语法证据及展示排序。迷你卡和完整卡用同一投影，完整卡继续显示其他来源义项。

在 `looked up`、`give up`、`in charge of` 语境中，词典可查到来源证据，已识别的表面词没有把相关搭配提升到共同的词卡首项。补充动词词形、宾语类别、介词或系词结构的联合约束，并投影原头词的短语证据；不同义项的来源身份各自保留。证据只形成候选。原 `does not bear apples` 的基础动词被 noun 候选挡住；有明示主语的 do 支持和词典基础形态只建立动词候选。该句还有「结果」细义问题，首项语义未通过。

短语方向词、标题、无许可词形、非短语用法和否定反例均设有定向断言。包括 `look up the chimney`、`give my sister a call`、`charge for delivery`、没有已声明词形的 `gave`、疑问倒装及引用词字面。先前 `used to` / `be used to` 及被动目的的区分继续通过。

| 开发案例 | 英语原句 | 旧首项 | 新首项 | 参考来源 |
| --- | --- | --- | --- | --- |
| AF3-D005 | This apple tree is 100 years old, it does not bear apples anymore. | noun · 熊 | verb · 具有；怀有 | simple:bear:verb:4 |
| AF3-D020 | Marta is in charge of checking the water filters. | verb · 收费；要求支付 | noun · 负责；主管 | simple:charge:noun:2 |
| AF3-D021 | The night manager is in charge of all arrivals after midnight. | verb · 收费；要求支付 | noun · 负责；主管 | simple:charge:noun:2 |
| AF3-D034 | Do not give up on the project just because the first design failed. | verb · 引起；给 | verb · 放弃 | simple:give up:verb:1 |
| AF3-D035 | She gave up smoking before she turned thirty. | verb · 引起；给 | verb · 放弃 | simple:give up:verb:1 |
| AF3-D036 | You do not need to give up your seat unless someone asks. | verb · 引起；给 | verb · 让出；放弃 | simple:give up:verb:0 |
| AF3-D038 | Look up the bus timetable before you leave. | verb · 望；注视；看；瞧 | verb · 查阅；查找 | oewn-look_up__2.32.00.. |
| AF3-D039 | She looked up the account number in her notebook. | verb · 望；注视；看；瞧 | verb · 查阅；查找 | oewn-look_up__2.32.00.. |
| AF3-D040 | We looked up the author's name in the library catalog. | verb · 望；注视；看；瞧 | verb · 查阅；查找 | oewn-look_up__2.32.00.. |

搭配的三组对照分别核对检索信息、放弃或让出、负责的语义。证据使用定义与原句结构，只在上述受约束的结构中使用搭配译义。未命中的词继续沿用其词典候选。

| 失败归类（评分脚本） | 开发前 → 后 | 留出前 → 后 |
| --- | ---: | ---: |
| 已有同词性候选，首项不合适 | 18 → 18 | 35 → 35 |
| 词性不匹配 | 8 → 5 | 20 → 20 |
| 对应译义未命中，需核对来源或词形 | 7 → 8 | 18 → 18 |
| 搭配未选取 | 7 → 1 | 3 → 3 |
| 情态或语法用法未区分 | 0 → 0 | 6 → 6 |

归类先检查可用中文及词性，再区分搭配、情态、包含可接受文本的同词性候选和未命中的译义。最后一类需要进一步核对范围、词形和源译文，现有数据无法认定整类都缺义。开发集的改进集中在搭配。较大的同词性细义问题继续保留待核。

- 开发集首项新增合适 8 条，负向回归 0 条。显式歧义 4 条，修复后确认为唯一义项 0 条。
  语境状态 {'insufficientEvidence': 26, 'candidate': 32, 'missingSense': 2} → {'insufficientEvidence': 21, 'candidate': 37, 'missingSense': 2}。
- 留出集首项新增合适 0 条，负向回归 0 条。显式歧义 4 条，修复后确认为唯一义项 0 条。
  语境状态 {'candidate': 69, 'insufficientEvidence': 50, 'missingSense': 1} → {'candidate': 69, 'insufficientEvidence': 50, 'missingSense': 1}。

留出结果没有显示本轮机制带来的词族外准确性收益。评分后仅归纳残留问题，未回流调整规则或参考标准。典型明确问题有 `address the United Nations` 错推「写地址」、`a thin coat of paint` 错推「外套」、`ask the waiter for the check` 错推「支票」和 `I don't know how to sign` 错推「签名」。其中权威不足的细义可留待下一批独立语境核对；本轮停止在本地可复现的范围。


## 3. 补充译文、词形及高频缺口

前轮原 85 条为 74 条词条／词形补充与 11 条语法释义。复核过去未抽查的 57 条，全部回查到相同英文原定义及原词性；具备屈折关系的记录均在原头词中查到对应词形。57 条经开发者核对，未发现必须改写的明确错译、错 POS 或错误词形关系。两条有措辞备注，`quacking` 的鸭叫括注和 `cackling` 的自然度。上轮已审 28 条沿用其审核结果，复验此前修改的语法用法。无独立语言审校，亦无未经复核的人工译文升为已确认的语境结果。

| 范围 | 基线缺口 | 本轮补全 | 仍缺 |
| --- | ---: | ---: | ---: |
| P0 前 3,000 词元 | 3 | 0 | 3 |
| P0＋P1 前 10,000 词元 | 36 | 0 | 36 |
| 上轮队列的已声明关联屈折词形 | 84 | 14 | 70 |

沿用上一轮 FrequencyWords English 2018 与同一大小写折叠统计口径，前 3,000 词元覆盖为 99.90%，前 10,000 为 99.64%。针对全部 36 个词元和 84 个词形重查，未进行全库扫描。保留 `ben`、`terry`、`beth` 的专名风险；如 `pronto` 的本地单条义覆盖不足，需另有合规一般义证据。仍未补的 106 项留有分类及原词频排名。

待处理分类按本轮主因记账。sense-range-or-register-needs-review 47、fixed-construction-or-incomplete-source 16、proper-name-or-case-collision 24、competing-grammatical-identity 7、no-sufficient-modern-general-sense 12。

新增 14 个既有词形入口的各 1 条简体义项，均来自 Simple English Wiktionary，保留原头词、POS、义项 ID、声明词形、英文定义、哈希与 CC BY-SA 4.0 归属。新增入口首次展示均匹配原 POS。另有 4 条局部搭配投影（2 条 EWN、2 条 Simple），不计入中立词形覆盖。未添加英文词条。代表例为 `sedated`「给……用镇静剂；使镇静」、`slitting`「切开一条窄缝；划开」、`pathologists`「病理学家；病理学专家」。

新增词形为 `lucked`、`bloodied`、`hosed`、`clawing`、`cuffed`、`slitting`、`slurping`、`slurps`、`brunettes`、`sedated`、`feuding`、`raiders`、`pathologists`、`grafted`。

## 4. 回归与真实浏览器

- 固定评分语境 62/62 首项和 POS 维持通过。额外 17 条对照有 16 条已核对，全部维持通过。原 66 条中另外 4 条仍不计分。
- 历史 279 条仅 `516aec94725e7ff388e08abe780044226e4e716e8d58da4e03a99684694601df` 发生变化。原句 `I did not use the spanner beside thc red toolbox.` 的有限谓语证据支持动词候选，`insufficientEvidence` 变为 `candidate`。首义、POS 展示、原始 IPA、源身份及关联保持一致。其他 278 条结果相同。
- 产品路径对照核查保留原始来源身份、原始 IPA、用户手写值。由于读音资格不随新短语投影强行改变，看到的候选和 IPA 归属仍可分别查验。

- 隔离 Chrome 156.0.8078.48，320 和 1100 CSS px 各 11 条，实际打开 44 张词卡。两类卡的目标释义、原句和 IPA 双标签一致。验证阅读粘贴、切词、展开、例句、收藏后刷新、已加载词典离线查词、本地反馈及来源 ID。专名 Ben 和无词典结果可正常关卡并继续读。页面异常 0。歧义 `port` 仍给出普通字典首项，保留其他义项，不把它标为已确认。
- 真实 Kokoro 测量包括 2 组正常路径、2 组受控下载失败、24 个区域或键盘激活动作及 40 次非零 PCM 播放调度。完整和迷你卡已有卡框在播放、停止及切换中几何变化为 0px，长 IPA 仍可键盘滚动。该结果未检验真人听感及设备首声。

截图可在 `artifacts/accuracy-first-round3/` 查看。包括 320 和 1100px 的 `looked`、`charge` 双卡，以及 `accent/` 的音标与播放状态。浏览器使用独立临时配置与已存在测试模型。学习数据写入只发生在测试浏览器内。

## 5. 同环境性能

20 个固定查询各做三轮。使用相同资产与操作系统文件缓存交错 A/B，冷查询新建产品查询加载器；热查询用同加载器立即重复五次。每个版本各 60 次冷、300 次热（有语境与无语境分别计数）。输入含短语、多义词、屈折形、情态及无语境对照。耗时包括词典、英文详情、语境及词卡第一组投影，不计浏览器渲染。

| 负载 | 冷 p50 ms | 冷 p95 ms | 热 p50 ms | 热 p95 ms |
| --- | ---: | ---: | ---: | ---: |
| 有语境 | 57.23 → 57.14 | 75.17 → 72.58 | 1.24 → 1.34 | 3.64 → 3.58 |
| 无语境 | 56.83 → 56.07 | 77.46 → 68.10 | 1.06 → 1.06 | 3.36 → 3.41 |

样本内没有发现明显 p95 回归。无语境热查询 p95 增加约 0.04ms，有语境冷、热 p95 分别减少约 2.59ms 和 0.06ms。小幅差异随实际负载浮动。实现未新增长期驻留缓存或在线查询。

## 6. 工程检查与文件

- `npm test` 通过 168 个文件、1,635 项。新增 4 项定向测试。
- 两套 TypeScript 检查、`npm run build`、`git diff --check` 通过。Vite 保留已有大分块提示。
- 生产实现为 `src/contextual-syntax.ts`、`src/context-phrase-preference.ts`、`src/word-presentation.ts`；数据补充为 `src/high-frequency-chinese.json`。原始词典、IPA、音频及学习存储文件没有差异。
- `tests/fixtures/accuracy-first-round3-development.json`、`tests/fixtures/accuracy-first-round3-locked.json`、`tests/fixtures/accuracy-first-round3-freeze.json` 保存语料、出处和冻结哈希。断言在 `tests/accuracy-first-round3.test.ts`。
- `scripts/check-accuracy-first-round3.mjs` 执行成对对照和评分，`scripts/bench-accuracy-first-round3.mjs` 运行基准。`.gitignore` 只增加本轮本地证据目录。原有两个未跟踪资料保持原状。

本地完整证据为 `artifacts/accuracy-first-round3/`。其中 `development.json`、`locked.json`、`regression.json` 保存逐条前后值和证据。另有 `coverage.json`、`pending-reviewed.jsonl`、`supplements-review.json`、`performance.json`、`browser-after.json`、`accent/measurements.json`。重放开发和历史对照时，可用 `git archive cf9399112fc269cb5c86789d86549f3a728b9d11 src` 解包到 `.test-tools/accuracy-first-round3/baseline`，运行 `node scripts/check-accuracy-first-round3.mjs development` 或 `regression`。留出模式要求候选代码哈希一致，已有结果不覆盖。样本冻结脚本与人工标注输入保存在同一 `.test-tools/accuracy-first-round3` 下。

