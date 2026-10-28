# V0.3.13 数据来源、授权与构建

本轮核查于 2026-10-28/29。程序许可与数据许可分别检查。仅下载公开语言学数据/词频表；没有下载电影字幕、歌词、商业词典或执行第三方程序。所有词义是来源候选，非模型翻译、商业词典认证或独立真人审定。原有词库及代码许可证不变。

| 来源 | 版本/固定证据 | 数据许可与决定 |
| --- | --- | --- |
| 原有中文 Wiktionary / Kaikki | 原 `manifest.json`、`v03-manifest.json`、`v0311-manifest.json`（各版本现有文件），本轮不改写 | Wiktionary contributors，CC BY-SA 4.0；保留现有署名/全文 |
| 原有 Simple English Wiktionary / Open English WordNet | `public/word-details/manifest.json`；本轮不改写 | 各自现有 CC BY-SA / WordNet 记录；英文解释不被算作中文覆盖 |
| Chinese Open WordNet (COW) | OMW 仓库 `wns/cow/wn-data-cmn.tab`；原 2013/2014 词库，2026-10-28 获取；SHA256 `379fd2e41d3e1395f9f27cf23a39c6181849ffb4020c14a07ed2a4d4dd651122` | Francis Bond、Shan Wang；**WordNet 许可**，不是把新版 COW 的 CC 声明套到旧数据上；允许再分发/商用，保留完整声明 |
| OMW English 2.0 / Princeton WordNet 3.0 | 发布 `v2.0/omw-en-2.0.tar.xz`；SHA256 `0e09dfb7f096bc3f10b9de68ffecf13839fa22ae46fd9b227cec890d204ca1dc` | Princeton University 2006 与 OMW 转换署名；WordNet 许可，保留完整声明，不得暗示 Princeton 背书 |
| koreader-dicts en-zh **数据汇编** | StarDict ifo 日期 2026.09.11；zip SHA256 `910d8fc3bf054f7a36f5db134f0624619711e5b414ebf7de45a3c0e04e98232c` | 汇编 CC BY-SA 4.0，内部原始来源为 English Wiktionary、COW、PWN3，WordNet 条款分别保留。没有复制其 MIT 工具链代码；只读取静态数据中的显式中文、POS、义项号、英文定义和限定语；不导入例句、媒体、音标、HTML 或算法生成的 .syn 变形 |
| English Wiktionary / Kaikki 缺义复查 | 冻结初次广泛合并后缺词集合；逐 URL/响应 SHA 在 `v0313-manifest.json.missingWordFollowup` | Wiktionary contributors，CC BY-SA 4.0；只取明确 Mandarin 翻译与来源声明的 form_of/alt_of，不跨语言造译文 |
| 中文 Wiktionary 官方 revision 复查 | 同一缺词集合，逐词 oldid、原文 hash、批响应 hash、失败记录在 `.officialChineseFollowup` | CC BY-SA 4.0；严格只取英语段落的字面中文定义，未知模板不猜，未知词性不伪造；原始译文未上传 |

完整新来源版权/许可文件在 [`public/dictionary/licenses-v0313`](../../public/dictionary/licenses-v0313/)，CC BY-SA 全文沿用 [`CC-BY-SA-4.0.txt`](../../public/dictionary/CC-BY-SA-4.0.txt)。新数据的归属、修改声明及各文件 SHA256 在 [`v0313-manifest.json`](../../public/dictionary/v0313-manifest.json)。将 CC BY-SA 内容的修改/汇编分发时须署名、链接许可证、说明修改并按适用的相同方式共享；不能把本应用代码自动改成 CC BY-SA。

核查入口（原始发布者）：[COW 许可](https://github.com/omwn/omw-data/blob/main/wns/cow/LICENSE)、[OMW 英语发布](https://github.com/omwn/omw-data/releases/tag/v2.0)、[汇编 README 与发布](https://github.com/DanielGregorini/koreader-dicts)、[wiktextract](https://github.com/tatuylonen/wiktextract)、[Kaikki 中文原始数据](https://kaikki.org/zhwiktionary/rawdata.html)。

## 明确没有集成

- **ECDICT**：顶层 MIT 不等于其历史收录的 EDictAZ、cdict、考试列表等所有第三方数据均已授权；README 可见混合来源，无法逐义项追溯。没有复制其译文、考试标签、Oxford/Collins 指标或实现。
- **WikDict**：代码 MIT / 数据 CC BY-SA 4.0 本身可用，但抽样发现 English 的“英格兰人”义配“英语”、present 时间义配“在场”等跨义项问题。原包 SHA256 `16cf69dc8037a8d4dc6bde260142bf0181f9ff0a008d457f26452f1d80ca5ecd`，仅放忽略的源审计缓存，**不进正式词库**，不把 score/is_good 当作真人认证。
- 未引入新版 COW1.1 的 AI 新增资料、GPL/AGPL 代码、ipa-dict GPL 英式 IPA、商业词典、机器翻译、未经核实的词根或词形猜测。

## 固定评估词表

[`wordlists.json`](wordlists.json) 保存完整集合、顺序、分母与哈希，不删除失败词：

- [FrequencyWords](https://github.com/hermitdave/FrequencyWords) `content/2018/en/en_50k.txt` 原始前 3000/10000 **token**，数据 CC BY-SA 4.0、工具 MIT；原始 SHA256 `5351ff405b1126ef555791dd4d9798a48e3e9a501a9fc481a9da957752cfb458`。来自 OpenSubtitles 聚合词频，不是词元清单，含名字/缩约残片；只用了发布的聚合词频，未获取字幕。
- [NGSL 官方](https://www.newgeneralservicelist.com/) 1.2（2809）与 NAWL 1.2（957），Browne/Culligan/Phillips，官方声明 CC BY-SA 4.0；源文件 SHA256 分别 `2098bab8955a120a9766c6282a51d7d578c6cb0a7d946600d2ffb73ba25a0b44`、`88a99099e10010ea40992cca4a5119102d05a0f2888ee5d43d4c8b4afd597fef`。
- `scripts/quality-wordlists.json` 原有 CET4/CET6 等是**开发样本**，不是完整官方考试大纲。中高考、CET、IELTS、TOEFL、GRE 完整可再分发官方词表本轮未核实，不能声称完成这些整表覆盖。

## 加工与复现

保留原有资产不变，新增按首字母 gzip 分片；COW 中文与 PWN3 英文只按**同一 synset ID**关联（s/a 归一）；保留原始中文词项、POS、来源顺序/Count、限定语、短语标记、审核状态。Count 是原 WordNet 标注语料次数，不是本项目生成的词频。不同明确 synset/英文义项不会因为中文相同而自动合并。简体展示复用 OpenCC；汇编的汉字间形态 `+` 去除，原字段 `sourceGloss` 保留。短语单独索引，不能冒充单词基本义。

脚本均自写 stdlib/现有 Vite，未安装依赖：

1. 根据 manifest URL 获取对应**哈希匹配**的源包到忽略目录 `.test-tools/v0313/sources`（不将源包、模型或开发个人数据提交）。
2. `python3 scripts/build_v0313_cow.py --sources .test-tools/v0313/sources`
3. `python3 scripts/build_v0313_compilation.py .test-tools/v0313/sources/koreader-en-zh.zip`
4. `python3 scripts/fetch_v0313_missing.py`、`python3 scripts/fetch_v0313_chinese_pages.py` 默认仅读任务缓存；显式 `--fetch` 才联网。缺缓存/限流保留失败证据，不静默编造/重试绕限流。不提供通用用户原文上传入口。
5. `SD_PHASE=after node scripts/check_v0313_dictionary.mjs` 使用已提交词表；`node scripts/audit_v0313_retention.mjs` 只读提取基线必要的 7 个模块到忽略目录作对照，不 checkout/reset。

缓存源快照未提交（避免重复原始数据/体积）；固定已生成资产可离线完整复验，重新构建额外复查快照须联网或取得相同 SHA 的缓存，缺失时不保证复现更新后的站点内容。最终资产 SHA 可用自动测试核验。网络失败也是审计结果，不等同于词典证明“无此词”。

## 补充复查：CC-CEDICT 完整英文释义反向索引

初审认为汉英方向不足以直接替代英汉词典；后续核查确认可以**谨慎补充完整、显式的英文释义单元**，而不是反向做英文子串检索。通过 GitHub 连接读取 [rhcarvalho/cedict README](https://github.com/rhcarvalho/cedict)，并对照 [MDBG 官方数据下载/许可页](https://www.mdbg.net/chinese/dictionary?page=cedict)。数据 CC BY-SA 4.0，镜像工具 Apache-2.0；本项目没有复制/执行工具代码。

固定 commit `0b813dce9ed4392c6b7262c7affdea2c8efe10d6`，MDBG 数据头日期 2026-10-28T00:15:09Z，9,869,203 bytes，SHA256 `714c3e7ea6086956f163eb9387d627859e5c00c0e51725197b7a0c670cc2641a`。MDBG 与 CC-CEDICT editors/contributors；原 CEDICT Copyright 1997,1998 Paul Andrew Denisowski。原声明完整保留于 `licenses-v0313/CC-CEDICT-NOTICE.txt`。不对 MDBG 网页/查询接口自动批量抓取；只读取其 GitHub 静态文本镜像。

限制：只用完整 `/gloss/`；目标须同时存在于独立英语/Wiktionary 词头资料；`to + verb` 还须有独立动词证据，否则排除，不把 `to and fro` 推成动词。仅明确的参数括号保留为限定信息；其他不能解析的说明不猜。其余候选 POS 保持“未注”，不会把 minute 的中文候选伪装成已验证的形容词音标/词性。源中文、英文完整单位、行号与行 hash 均保留。没有导入拼音、IPA、媒体或英语词形推断。

脚本：`python3 scripts/build_v0313_cedict.py .test-tools/v0313/sources/cedict.txt .test-tools/v0313/sources/cedict-source.json`，在其他补充之后运行，幂等重建本来源及短语导航。具体接受/排除数量见 manifest。`v0313-review.json` 是开发者的负向来源对齐记录（目前隔离 COW `13893129-n` 的错误“主角”别名，保留原始词项及本义“瞄准的角”；不影响演员义），不是追加测试句中文答案或独立真人认证。

### 旧格式来源结构污染修复

一次有界的开发审查源复查（16 词，冻结在 `tests/fixtures/v0313/source-review-followup.json`）发现：部分页面的 `==英语==` 段落内还存在旧式 `{{-pol-}}` / `{{-mnc-}}` 语言边界。严格解析器在这些边界终止，并把原始词库中与外语段落完全相符、且不在英语有效定义中的污染项，仅在**自动查询副本**中过滤（`sourceAudit.foreignGlosses`，保留 revision 证据）。没有改写原词库、个人释义或笔记。页面自身 POS 标题与多种英语 POS 分类矛盾时不盲信单一标题，降为未知，保留 `sourcePosOriginal`；例如 compound 混列了“以复利算息”“混合的”等，不会继续断言它们全是名词。

默认缺词补查与开发审查补查可分别使用缓存复现：`python3 scripts/fetch_v0313_chinese_pages.py --selection tests/fixtures/v0313/source-review-followup.json`。网络失败与缺缓存分开记录，不把缓存回放计作新网络请求。

### 声明父词的复查

进一步对实际缺词的 **93 个来源声明父词/异体词**复查（`tests/fixtures/v0313/declared-root-followup.json`），只沿已有关系，不剥后缀/猜空格。英文 Kaikki 实际请求 102 个含来源大小写变体的 URL，新增网络读取约 1.16 MB；中文官方按相同集合有界分批复查，结果在 manifest。没有因为父词也缺中文而直接生成翻译。`alt_of` 显示为拼写变体，不冒充过去式/分词或唯一原形。

许可证排版说明：新增 COW/PWN3/CC-CEDICT 声明只去除行尾空白，许可文字、署名与限制完整保留；原始源文件哈希仍指下载原件。
