# V0.3.37.2–V0.3.39 Semantic Recovery Implementation Plan

> Use executing-plans for inline implementation; dispatch independent frozen gold/source audit and a final read-only review under dispatching-parallel-agents.

Goal: 修复有证据的语义首义、补来源关联，所有入口明确区分词典义与已确认句义。
Architecture: 继续使用共享word-presentation与精确sourceIdentity，保留全部词义/IPA/raw/user数据；不改模型、声线、OCR或PiP底层。独立gold由其他开发助手在规则改动前冻结，主实现不读取内容。
Tech Stack: existing React/TS/CSS/Vitest/Playwright，仅本地已授权模型、隔离临时Chrome。
Spec: 当前用户附件d63d190b的V03372→V0339任务全文。

## Global Constraints
无推送/部署/公网/付费服务/新依赖；不清数据，不改原始词典、学习schema、主题与图标；保留主动预热。初始HEAD0cacc1bb4f04b9575bfac97d052d72665dc55f07，工作区干净。

## Review Focus
语境弃判不等于首义适合；同POS不等于同语义；标题引用/否定/从句/重复词不能制造确定；无关sourceID漂移应弃判；手动笔记不能被句义覆盖，IPA路由与语义独立。

## Tasks
- [x] V03372基线：导出新36中9条实际错误/旧9交叉来源；冻结10890 raw及645/517/500中立。建立身份/IPA/手写保护。
- [x] V03372失败测试→最小显示修复：WordEditor/MiniWordCard共用word-presentation派生确认标记，明确词典常见义不是已确定句义；所有候选仍可访问，独立PiP复用。反例：仅POS/IPA匹配不算语义确认，手动优先，空/中立不警告。
- [x] V03372验收：全量npm test/typecheck/build/diff，五宽度+200%浏览器/OCR/PiP/44PCM/数据，报告V0337-2-FIRST-SENSE-REPAIR，本地提交。
- [x] V0338证据改进：以9条与开发集真实源英文/中文/词形/句法为据，先失败测试，再复用精确来源匹配与保守局部结构；不按句子答案、中文长度或来源数量排序，不猜synset。无法证实则保留缺口。
- [x] V0338验证：独立60+在代码冻结后解封，五类与首义适合分别审核，全部历史语境及中立/raw/IPA/来源/手写逐项对照。全量工程/browser，报告V0338-SEMANTIC-EVIDENCE，本地提交。
- [x] V0339真实流程：新文章/字幕/PiP，候选发现、语义/普通义区分、收藏复习/备份刷新/热离线、44PCM、全部视口，资源/3残留OCR不美化。写人工待审清单、报告、全量测试并独立提交。
- [x] 最终报告V0339-CONTINUOUS-SEMANTIC-QUALITY：完整SHA与真实分母、改善/未改善与局限，清理本任务回环服务，文档提交并确认工作区干净。

Ruling: 用户明确连续自主执行及逐版本地提交，已审定边界，不因技能计划交接再次请求确认。沿用正式当前分支，不创建工作树/新项目。不把安全UI区分统计为语义选择成功。

Verification note: safe scope/status/association/compact-candidate work completed. Semantic gate is NOT universally passed: old36 improves3 first senses; frozen76 unchanged, exploratory article5 unsuitable firsts. Final summary task remains unchecked until local phase39 and documentation commits/owned-service cleanup.

Final: V0339 code3ed1a483fa79232b9539d5ddf1fd2d656c28845e. Six owned ports verified closed. Final summary explicitly retains unmet semantic/OCR/Worker-close gates; only safe scope completed, not general language certification.
