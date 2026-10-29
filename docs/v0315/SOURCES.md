# V0.3.15 数据归属与可复现边界

没有新增中文词典供应商或商业资料。沿用[上一版来源固定记录](../v0314/SOURCES.md)及[v0313来源](../v0313/SOURCES.md)。Wiktionary贡献者/Kaikki两英语子集与固定英文快照CC BY-SA4，CC-CEDICT/MDBG同CC BY-SA4，COW/Princeton WordNet原通知，EWN原归属与许可，CMU原BSD-style全部保留；原public notices/licenses不改。应用代码许可证不变。

public/lexicon-v0315是上述源的完整衍生索引；NOTICE明确相应CC BY-SA4共享及修改说明。manifest记录184个输入SHA及512输出SHA。scripts/v0315-concept-links.json是5条已核验英文义到PWN概念的开发关联，不新增译文；v0315-ipa-verified.json的3条转写保留固定原快照SHA、原串与地区。没有集成GPL英式ipa-dict、未核验ECDICT、商业词典正文/音频、AI权重或新音频。

复现：保持源manifest一致，使用现有忽略目录源包；运行`python3 scripts/build_v0315_index.py`、`python3 scripts/verify_v0315_index.py`、`python3 scripts/audit_v0315_encoding.py`、`python3 scripts/audit_v0315_structure.py`、`SD_PHASE=before|after node scripts/check_v0315_dictionary.mjs`、`node scripts/finalize_v0315_evidence.mjs`。实际构建前可先prepare_v0315_ipa.py/.mjs从固定缓存恢复候选，不联网。没有自动安装/下载源的脚本；缺固定缓存应报缺，不静默换版本。

已提交索引可离线使用、校验；重新从原始快照构建须拥有清单所列源文件，原始大包本身不入Git。Qwen已安装元数据与许可在LOCAL-AI.md，不将模型许可混成词典许可。
