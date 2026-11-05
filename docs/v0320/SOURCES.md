# V0.3.20 来源、修改与许可

没有导入新词库、商业IPA或新音频。沿用 [词典总记录](../DICTIONARY.md)、[V0314来源](../v0314/SOURCES.md)、[V0315来源](../v0315/SOURCES.md) 及 public 的 manifest/NOTICE/LICENSE。全部 public 原始词典、音标和衍生索引文件未修改。

- Simple/English/中文 Wiktionary：贡献者原始条目与Kaikki固定快照，CC BY-SA 4.0；快照ID、URL、SHA继续由原manifest追溯。
- Open English WordNet：原CC BY4.0，保留源版本/归属。旧打包词性与音标冲突只在展示候选中隔离，不重写原源文件。
- CMUdict：已有固定源commit和BSD-style通知，原始ARPAbet至美式宽式IPA转换不变；从未用CMU生成UK。
- COW/PWN3与已许可汇编：保持各自原通知，中文关系义纠正只引用项目已有合法字面译词。

新增 `src/ipa-reviews.json`、sense-corrections追加项、meaning-reviews追加项、测试夹具及本轮审计快照，包含上述原始词段与派生核对标注。Wiktionary派生片段保留CC BY-SA4，EWN保留CC BY4，原WordNet/COW通知继续适用。修改内容：精确地区字段解释、已审读音/POS候选隔离、用语具体化、历史范围不一致待审；不是原作者的专家认证。数据许可不改变应用代码许可证。

核对规则参考（不作为新可再分发词库）：

- [Cambridge音标说明](https://dictionary.cambridge.org/help/phonetics.html)：搜索索引可见，直接请求403，未绕过或下载正文。
- [Oxford发音说明](https://www.oxfordlearnersdictionaries.com/about/english/pronunciation_english)：可读，用于理解宽/严式转写、重音、可选linking r及地区差异；不复制整表到应用。
- Cambridge的 [object](https://dictionary.cambridge.org/pronunciation/english/object)、[conduct](https://dictionary.cambridge.org/pronunciation/english/conduct)、[close](https://dictionary.cambridge.org/pronunciation/english/close)、[use](https://dictionary.cambridge.org/pronunciation/english/use)：仅核对少量词性/读音对比；直接请求403，搜索索引能确认词性分类，use索引确认s/z差异。具体运行时更正依据是已有许可源中的定义与音标，不将商业正文/音频/私有接口集成进应用。

没有UK/US音素互换、没有按拼写造音标、没有改Kokoro、没有模型请求、没有AI翻译。研发助手审核与程序规则不是独立真人语言审校。
