# V0.3.14 数据来源与构建记录

本轮于 2026-10-29 核对数据与程序许可。原有来源及程序许可证均不改写。所有新增内容是离线词典候选，非 AI 翻译或独立真人语言认证。

| 来源 | 固定版本 / 证据 | 数据授权与处理 |
| --- | --- | --- |
| English Wiktionary contributors / Kaikki | 2026-10-01 dump，2026-10-25 extraction；11985 个固定拼写 URL，654 次缺失/失败保留在 wiktionary-snapshots.json | CC BY-SA 4.0；只提取显式中文翻译、义项标识、限定语和音标，不导入媒体、引文或例句 |
| Chinese Wiktionary contributors / Kaikki | 2026-10-01 dump，2026-10-27 extraction；“英語”80295 条、“英语”16680 条；逐包 URL、字节数、SHA 在 chinese-english-sources.json | CC BY-SA 4.0；只读两个英语语言子集共85055396字节，不下载1.9GB多语言原文；保留原有语言污染审校 |
| CMU Pronouncing Dictionary / Carnegie Mellon University | cmusphinx/cmudict commit 74790861f652b15e4ac49015a90074ad62a27690；原文件3618488字节，SHA256 81917843c7f44ce2b094ac63873c2c7a4cf802040792c455ba3ca406891c3d22 | CMU BSD-style；原声明完整保留于 public/dictionary/licenses-v0314/CMU-LICENSE.txt；允许再分发与商业使用，保留版权、条件和免责声明 |
| CC-CEDICT / MDBG 与编辑者；Princeton WordNet 3.0 / OMW | 沿用 V0.3.13 固定源，19条双语对应记录、14个真实 PWN3 概念；scripts/v0314-sense-alignments.json 每条有精确源定义和双语单元 | CC-CEDICT CC BY-SA 4.0 + 原 WordNet 条款；原声明见 licenses-v0313；映射是开发审核，不是自动生成中文或独立真人认证 |
| 原 COW、EWN、中文维基及其他已审查离线词库 | 沿用 V0.3.13 SOURCES.md、原 manifests | 原始149个数据/许可文件逐字节保持，不以英文定义算中文覆盖 |

核查入口：[wiktextract](https://github.com/tatuylonen/wiktextract)、[CMUdict](https://github.com/cmusphinx/cmudict)、[ipa-dict README](https://github.com/open-dict-data/ipa-dict)、[Kaikki 英语](https://kaikki.org/dictionary/English/index.html)、[中文维基英语子集](https://kaikki.org/zhwiktionary/%E8%8B%B1%E8%AA%9E/index.html)。wiktextract 的 MIT 程序许可不代替 Wiktionary 的 CC BY-SA 数据许可。未执行第三方安装或转换脚本。

## 加工边界

- 新增26个中文分片和26个独立IPA分片，逐文件SHA、压缩/解码体积与来源在 public/dictionary/v0314-manifest.json。CC BY-SA 数据的加工和再分发须保留归属、链接、修改说明和适用的相同方式共享义务，不改变应用代码许可证。
- 原始 Wiktionary `sounds.ipa/tags/raw_tags` 均保留。只在 note 是完整明确地区列表时恢复该列表；一般描述、音频文件名、加拿大/澳洲/爱尔兰标签不能推成英美。英国具体地区在UI独立标注。
- CMU 自写转换器只处理原有39个音素 token、0/1/2重音及文档化的英语辅音连缀边界；AH0→ə，ER0→ɚ，重读ER→ɝ，i/u采用宽式记法。每条保留ARPAbet、源行号及 sd-cmu-broad-ipa-v1。不是拼写G2P、英式转换或音频。8条无元音核记录不猜测；7条不完整/格式含糊转写另列隔离，不填假值。
- 完整候选音标拆分时保留 originalIPA；说明中的单个音素不当作完整词。词性冲突82条保留原词性、降为unknown，不篡改音素。
- 义项按原始概念标识和词性分组；相同中文不等于同一义项，多个近义表述不等于多个核心语义。仅明确PWN概念匹配及精确来源定义关联，未证明等价的不同来源仍保留。
- 已核实的CC-CEDICT简体单元标为zh-Hans，避免地区词汇转换把“行程”改成“进程”；其余词典展示继续复用OpenCC，个人笔记不经过转换。
- 曾发现APFS大小写文件名碰撞：现在按精确拼写SHA命名缓存，逐响应哈希核验；189条冲突/不确定缓存重新取得。旧缓存没有删除，失败请求不算无此词。
- 不集成 ipa-dict 的GPL-3.0英式数据、混合来源未逐项许可的ECDICT、商业词典正文或音频。仅核查其官方说明，不复制其实现；未使用Qwen/Ollama生成词义或IPA。

## 复现

源缓存位于忽略目录.test-tools，不提交原始大包、模型或学习数据。先取得与上述及V0.3.13清单哈希一致的源文件，再运行：

```sh
python3 -m unittest discover -s scripts -p test_v0314_build.py
python3 scripts/build_v0314_lexicon.py
node scripts/finalize_v0314_ipa.mjs
SD_PHASE=before node scripts/check_v0314_dictionary.mjs
SD_PHASE=after node scripts/check_v0314_dictionary.mjs
node scripts/audit_v0314_quality.mjs
```

finalize必须紧跟原始重建，以生产校验器拆分完整异读并更新hash。来源下载工具默认只读缓存，显式--fetch才联网；不提供学习原文上传入口。下载有总量、单文件、并发与429停止限制。不保证上游变更后能再获取同一快照；缺失时应报告，不静默使用不同内容。已提交分片可以完全离线复验。
