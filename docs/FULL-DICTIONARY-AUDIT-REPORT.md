# FINAL FULL AUDIT — 当前正式项目全量自动化普查

基线91e4e00d83165eda556ab62b74abe35465a55261，ui-hints-wip，启动干净。仅新增审计工具、输出忽略规则与本报告；无产品修改。所有数量来自本轮运行，非历史沿用通过数。

## 第一部分：全词库规模与覆盖率

实际有限清单 **352,202** 个词形/短语键，实际执行352,202，覆盖100%，查询异常0，跳过0，未处理0。清单来自512个正式索引分片的条目、短语、词形键及明确原形关系；不声称穷尽大小写组合或不存在的自动生成英语变化。原输入SHA256 `e21acecbf1e1217d559fa916cb817b0f3747572efb819615669bf7985f720243`。

查询输出唯一lemma（来源词头）188,034，唯一原始来源身份563,730，唯一英文定义（word/POS/definition）202,013，中文来源义项身份563,730，有明确语义组的word/POS/group组合167,904，词性关联223,392，实际输出词形关系47,406。不同计数层次不相互冒充。

原索引按源资产声明计：中文词典entry 403,788、sense 568,118；英文details entry 196,787、sense 257,326、forms 196,093、IPA 78,930。源副本按声明分别计，不是独立语义数。数据仍使用项目现有许可、源归属与核验引用，未新增商业内容。

## 第二部分：中文释义结构质量

有中文词形215,356，缺中文136,846；确定控制字符/替换字符结构异常出现0次。说明型中文启发式线索826次，相同POS/中文的多来源记录组273543次；**均不能直接当错译或等价义项**。

本轮新确认的词典错译数量：未做逐义语言核验，不能报0准确错误。全部563,730个来源身份未获本轮全语义认证。已确认的历史语境首义不合适另列第三部分，不等于每个原始译文都错误。疑似项明细06，人工待核15；缺来源关系唯一记录486,614，有sourceId的563,730。unresolved不等于非法来源。

## 第三部分：语境句子质量

从实际JSON/压缩JSON、测试源码静态字面量及合法本地例句登记181,979个唯一目标词+句子案例；原集合归属191,924次，保留归属但不重复计算独立样本。实际执行全部181,979。解析失败文件0，详细原因在sentence-inventory.json。

首义合适159，不合适120，未核181700。旧参考只在细义ID、英文定义、POS和中文均与旧捕获一致时复用，不能因为中文同字就判同义。原76/100/60/40/20/24的仍存在记录已登记；来源是原有开发审核，非独立专家。无参考例句仅查结构；不产生新金标准。

状态统计：{"status:NO_GOLD_REFERENCE": 181662, "status:insufficient-evidence": 257, "status:reasonable-candidates": 57, "status:unverifiable": 2, "status:correct-confirmed": 1}。

有句子查询覆盖词形51,262，有存储参考的目标词168。未提供全词库逐义可靠参考，不能给全库语义正确率。参考缺失/歧义/未确认均原样保留。

## 第四部分：多义词及细义问题

多POS词形44,022，同POS多记录词形178,194；后者包含重复来源，不能全部称独立多义。逐来源、逐语义投影在03记录raw和provenance/displayMeaning；不能按中文相同合并源身份。重点29词数据在14，不改变current/plant/spring等已有缺陷。

## 第五部分：IPA与Kokoro

完整遍历全部词形的正式IPA输出，唯一音标记录289,558；US覆盖132,407，UK覆盖18,697，双口音16,887，无US/UK 217,985。控制/替换字符异常0，地区字段异常0，缺直接sourceUrl出现64293次，ASCII记号待核0次。来源缺URL不直接判定音标无许可；强弱读和音系真实性未进行全库人工核验，完整音素可解析率未测。

真实Kokoro44条PCM均与现有基线相同，失败0；内存/持久缓存、取消、快速切换、双口音及PiP通过。不合成数万音频，不宣称人耳自然度或扬声器首声。实际音频详细耗时和推理任务字段在audio/after-audio.json。

## 第六部分：OCR、PiP与浏览器

独立临时Chrome，本项目127.0.0.1服务，无私人Profile。阅读/迷你卡/完整卡/语境/来源/原生PiP/焦点Escape/收藏刷新/复习/JSON备份恢复/热离线通过。320、390、768、1100、1440px及真实200%缩放无水平溢出。44图混合OCR：英文40/40完整、误删0；中文行26中残留误读3。真实OCR故障恢复通过，未修改算法。系统选择器、OS置顶和长期实际影片未验证。真实截图位于audio/screenshots及after/mixed/frames。

项目测试1377通过、0失败、0跳过，类型与构建通过，既有大chunk提醒保留。全部正式单元测试包含OCR/PiP/语音缓存，不将功能通过当语义通过。

## 第七部分：性能与资源

全遍历查询混合缓存耗时ms：平均1.72、p50 0.23、p95 7.91、p99 21.08、最大549.74；超过1000ms 0次。扫描期间浏览器工作可重叠，不能与历史独立基准混称性能提升。

另在扫描结束后单独测当前构建：每模式12冷/60热/144持续；无语境冷p95 85.33ms、热3.15ms；语境冷p95 79.85ms、热3.06ms。冷指新BrowserContext而非清系统文件缓存。

词形Node进程采样RSS峰值743.42MiB，JS堆520.59MiB；不是整机所有进程峰值。扫描起止2026-11-14T12:37:50.994Z至2026-11-14T12:48:17.737Z，输出导出/全句阶段另计日志。不宣称全库冷查，未单独采集整机CPU或声学延迟。

## 第八部分：常见问题

无中文、没有金标准、来源细义身份未决、相同文本但不同源身份、缺地区IPA与说明型中文疑点。分类明细见05/06/07/08。可疑结果不自动纠错，不将来源结构完整等同语义完整。

## 第九部分：人工审核优先级

优先使用14中的current/plant/spring及已有错误首义；其次06分类标题线索、07来源未决、08标注待核。没有足够证据的字段必须保持不确定；无Cambridge/Youdao正式分发授权，不抓取其内容或使用付费API。

## 第十部分：数据路径

完整本地目录：`/Users/liuqinan/Documents/SentenceDock/artifacts/dictionary-full-audit/run-20261114-final`。01清单、02全词形CSV、03来源义项JSONL、04句子CSV、05确定失败、06疑点、07来源缺口、08IPA、09覆盖、10性能、11测试、12浏览器、13完整性manifest、14重点词、15人工待核、16执行日志、17本摘要；额外保留原始批次、参考来源、音频和截图。大型文件由.gitignore排除，不删除、不提交GB数据。

## 第十一部分：未执行与限制

上述manifest的limits为明确未验证项。完整语义正确性、全音系解析/强弱读逐条认证、全词形源关系语言学正确性、真人听感、物理首声、OS权限/置顶和长期影片不能用本轮结构扫描证明。部分动态生成句子只由真实npm测试执行，无法静态登记为单独金标准。没有启动AI/子代理、上传视频或访问商业词库。

## 第十二部分：Git

生产src/public及依赖未修改；仅审计脚本/.gitignore/本报告可提交。提交SHA和最终干净状态以本报告最近git log及最终回复为准。未推送、未部署。独立测试库不涉及真实IndexedDB。


Final audit addendum: raw IPA declarations 355666, distinct word/IPA/tags 260195, ASCII-notation review flags 354; these are not proven pronunciation errors. Stored reviewed references: 317 matched records, 279 checkable (159 suitable / 120 unsuitable), 38 pending; 181662 no gold. All are existing developer references, not independent human certification. Unique sentence input/output sets both 181979 and exactly equal. Completed word scan resume performed zero new queries. Raw English definitions without Chinese remain in 03-raw-english-senses.jsonl. Export peak RSS was 875.89 MiB; not whole-machine memory. Two audit-tool wrapper/export errors were recorded and recovered without product changes. Original historical before/after-diff-only scripts were not each replayed; current compatible suites and npm tests were executed. Full phoneme/grammar correctness, actual OS picker/always-on-top and human listening remain unverified. Own local services closed.


Reproduction commands (project root; use a NEW run directory for a fresh audit): node scripts/full-dictionary-audit.mjs RUN; python3 scripts/full-audit-raw.py RUN; node scripts/full-audit-sentences.mjs RUN; python3 scripts/full-audit-export.py RUN; python3 scripts/full-audit-report.py RUN. Preserve/copy legacy-reference-capture.json.gz into RUN for the frozen historical reviewer mapping; that exact input is now retained here with hash. Browser prerequisites/results use the existing scripts check_v0322_audio.mjs, check_continuous_stability.mjs, full-audit-mixed-ocr.mjs and full-audit-performance.mjs with dedicated local static server and SD_QA_PORTS/SD_QA_OUT. Current source/model/dependency environment and baseline remain documented; no silent downloads. Do not overwrite a prior completed RUN. Query scanners resume their existing run from checkpoints without repeating completed records; export/report regeneration reads saved results only.
