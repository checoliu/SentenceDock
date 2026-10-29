# IPA覆盖与保守修复
固定词表与来源同V0314；精确当前拼写查询，不用原形代替屈折词读音，不从Kokoro/Qwen取得IPA。

| 词表 | 中文 | US前→后 | GB地区前→后 | 最终双IPA |
| --- | --- | --- | --- | --- |
| frequency3000 | 2919/3000 (97.30%) | 2958→2958/3000 (98.60%) | 2012→2012/3000 (67.07%) | 2012/3000 (67.07%) |
| frequency10000 | 9276/10000 (92.76%) | 9755→9755/10000 (97.55%) | 5310→5310/10000 (53.10%) | 5309/10000 (53.09%) |
| ngsl | 2803/2809 (99.79%) | 2809→2809/2809 (100.00%) | 2111→2111/2809 (75.15%) | 2111/2809 (75.15%) |
| nawl | 951/957 (99.37%) | 955→955/957 (99.79%) | 649→649/957 (67.82%) | 649/957 (67.82%) |

中国词义存在率不是完整性。GB含England/Scotland等明确地区，不能全称RP；genericGB列及所有缺失项见after-summary.json。未因缺音标删除词条。

## 实际修复

- tokenizer优先识别完整`/.../`与`[...]`，外部`(/æ/ raising)`是音位说明，不能成为完整单词候选；内部可选音保留。单个完整转写带外部说明也只输出转写，不把整段说明再包成IPA。
- 最终全表审计发现旧构建把缺失一侧斜线的转写再整段包裹，形成`//ˈheɪtɹɪd/`等。新回归先复现后修复，只规范一条已给定音素串的缺失/重复分隔符，不补音素、不改地区。hatred的RP重新正常显示；eternal/finale/researcher同类候选规范化、重复表示收敛。保留originalIPA，源文件不改。
- 重新打开有固定快照SHA的排除资料，scanner恢复3个完整澳洲候选。Australia保留accent unknown，不冒充英国/美国。不是双IPA覆盖增长。
- garlic两条含非IPA撇号/不明确格式仍隔离，不猜。原sourcePosOriginal和词性冲突保守降级、CMU来源全部保留。read/lead/record/present/object/produce/wind/tear/bow保留多异读，不强行确定语境唯一读音。

scripts/v0315-ipa-verified.json记录原串、地区、sourceRecord、snapshotSHA及拒绝理由；独立原记录哈希保留检查0丢失。音标覆盖率不是逐义项/时态/地区的语言匹配准确率，未做全库独立人工认证。真实词卡双IPA见screenshots/v0315；缺地区仍显示暂无音标，没有克隆另一栏。

Wiktionary CC BY-SA4、CMU原BSD-style、WordNet原许可沿用；没有新增未经核验来源、GPL UK IPA、收费或商业词典正文。详见SOURCES.md。

24个多音词/变形词在最终构建的隔离Chrome中逐项检查，明确地区及来源合同均可追溯，hatred实际显示成功；见ipa-browser.json和hatred-390.png。第一次附加浏览器检查错误地要求所有旧条目都自带行内URL，失败记录ipa-browser-initial.json保留；修正为核验既有Simple/EWN包级manifest（来源URL、许可、快照SHA）及地区标签，不修改或伪造原词条。
