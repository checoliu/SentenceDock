# V0.3.49 中文来源范围纠错

起点297371a（完整SHA见最终汇总）；唯一修改前查询基线d73b9ac4c1808d2af1aad3971bff9e83a8dd6526。保持200词池不换样，7581原始来源记录中2163缺英文定义；200为结构扫描，不是200词独立语言审校。28优先词首项逐一比较已有英文定义，7词缺对应英文首项仍待核；flat确认范围误层级，其余已读首项只认为与自身定义可兼容，不代表适合所有句子或完整词条已核。object/can等仍有宽泛中文或不自然表达风险，不凭主观批量改写。

另对旧错误线索4词、7条完整原始来源做精确开发审核（含flat两来源，sharp一条，atmosphere两条，catch两条），可复核原件在tests/fixtures/v0349-source-cases.json.gz。实际修复4类问题、7记录投影：

- flat：侧向扁平的植物/鱼体形态义→“侧扁的”，明确专门范围，移到special；普通horizontally level有独立PWN01233020-a，保留其核心候选。未用全局排序或测试句硬编码。
- sharp：尖锐物体定义却配音乐“升号”的1条汇编记录→review隔离，translation状态conflicting；并未另造中文。英文Wikt真正的升号义继续保留。
- atmosphere：environment/surrounding influence定义投影为“周围环境；气氛”，不再混入大气圈/层；物理空气独立义保留。
- caught→catch：突然/短暂感官察觉定义投影为“发觉；察觉到”，不混入物理抓捕。独立抓捕义保留，**守门员句首义仍不合适，未宣称语境已修好**。

共6条来源投影纠正/范围细化、1条隔离，不删除原始内容；额外对flat合法水平概念做有证据核心层保留。英文原义是合法PWN/Wiktionary/汇编，编辑中文标明开发定义审核而非原来源直译或专家认证。每条需原词、POS、来源ID/记录ID（包括null）、完整英文/中文、synset/semanticGroup及标签一致才生效。漂移拒绝回归通过。来源事实、许可、IPA、用户手写不变。

有限外部核对只读官方索引：[flat](https://dictionary.cambridge.org/dictionary/english/flat)确认一般水平与形态限定应区分；[atmosphere](https://dictionary.cambridge.org/dictionary/english/atmosphere)确认环境气氛与实体空气是不同义。未复制其正文、未视作内容授权或完成逐义ID对齐。有道搜索页本次不可访问，未伪称通过。

9新测试初始4失败，定向纠正后全量曾暴露flat原形容词核心层空缺；根据真实水平义保留修复后1339/1339（145文件）通过，旧正确断言未改。双TS/build/diff通过。

534冻结语境仅4条首项/来源概念投影改变：N033 caught、N046 flat、N083 atmosphere、N092 sharp。只有flat首义可据水平原句确认改善；另3的误配减少不等于语境选义正确。所有已有确认/读音/音素路径保留。200中仅flat展示结构及首项改变，其余199不变；原始数据/来源身份/关联/手写/IPA全部一致。完整对照见docs/v0347/pool-comparison.json及本目录context-changes.json。

独立临时Chrome对修改前后四词做8次真实迷你卡/完整卡观察与截图，pageerror/外部请求0；flat水平核心可读、侧扁归专门义。原件.test-tools/v0349/browser，摘要cards.json。最终五宽度/200%、OCR/PiP/44PCM/持久化与性能在V52统一验收。

修改限精确纠错JSON、flat核心证据、冲突状态、测试及审核脚本。风险：其余中文语境仍大量不适合，不能将7源记录修复称整库准确率提升。20检查/40盲测尚未读，V49代码已冻结。
