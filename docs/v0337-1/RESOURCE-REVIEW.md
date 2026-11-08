# 本地语音资源复核

开发助手基于本轮真实隔离 Chrome 156.0.8078.48、MacBook Air M4 / 16GB 的短探针复核；不是独立语言专家审核或8GB设备认证。before为2988757正式构建，after为本轮运行时代码（随后仅增加精确词典隔离配置，TTS代码与冻结hash相同）。既有q8模型SHA、af_heart/bf_emma、4线程和PCM保持。

## 来源与成本

单个语音Worker、单模型Promise、串行队列，没有发现同一时刻重复模型初始化。磁盘ONNX为92,361,116B；Transformers把资源转成JS缓冲，ORT复制到WASM并建立session、allocator、编译及线程运行时。临时装载缓冲释放不意味着WASM/session驻留消失。这个路径解释了RSS远大于模型文件的可能原因，尚不能精确把715MiB分摊至每个原生分配器。

锁定代码核查：@huggingface/transformers hub.js582–585；onnxruntime-web wasm-core-impl.ts281–315、480。未修改这些依赖。PCM内存LRU20MiB、native-buffer8MiB与已有持久缓存继续有界；主页面GC堆不包括Worker/WASM/AudioBuffer内部内存，不能作为总占用。

## 串行阶段测量

单位MiB；RSS为本次Chrome CDP进程RSS之和，可能重复共享页，并包含约92MB模型夹具播种开销。每个阶段只采1次。CPU为活进程累计CPU秒，退出进程有遗漏，因此区间是下界。Worker列只列speech/ocr-host，不包括ORT/Tesseract内部线程；完整事件在gzip原始报告。

|构建|阶段|RSS|GC主堆|speech/OCR|活进程CPU秒|累计长任务|
|---|---|---:|---:|---|---:|---:|
|before|no-consent-no-warm|1195.7|4.50|0/0|1.54|0|
|before|authorized-not-warmed|1200.8|4.50|0/0|1.56|0|
|before|explicit-preload-enabled-warm-complete|1764.4|5.81|1/0|4.75|1|
|before|after-eight-real-new-us-gb-word-sentence-plays|1688.3|6.41|1/0|44.47|1|
|before|after-eight-cache-replays|1689.1|6.49|1/0|44.59|1|
|before|preload-disabled-after-warm|1689.3|6.53|1/0|44.66|1|
|before|preload-disabled-after-warm-stable-2500ms|1686.4|6.53|1/0|44.85|1|
|before|preload-disabled-after-two-us-gb-cache-plays|1691.0|6.55|1/0|44.91|1|
|before|preload-reenabled|1691.3|6.57|1/0|45.00|1|
|before|real-ocr-and-native-pip-ready|1889.6|7.87|1/1|52.48|2|
|before|after-real-ocr-plus-pip-speech|1808.8|8.14|1/1|67.86|2|
|before|synthetic-main-hidden-native-pip-open|1817.4|8.15|1/1|67.93|2|
|before|ocr-stopped-pip-closed|1742.7|7.08|1/0|68.29|2|
|before|bounded-repeat-initial-disable-stable-2500ms|1723.8|7.25|1/0|72.44|2|
|before|bounded-repeat-preload-reenabled|1724.2|7.27|1/0|72.60|2|
|before|bounded-repeat-disabled-stable-2500ms|1697.4|7.30|1/0|72.86|2|
|after|no-consent-no-warm|1205.7|4.50|0/0|1.49|0|
|after|authorized-not-warmed|1202.2|4.50|0/0|1.49|0|
|after|explicit-preload-enabled-warm-complete|1981.2|5.81|1/0|4.62|1|
|after|after-eight-real-new-us-gb-word-sentence-plays|1940.2|6.41|1/0|44.97|1|
|after|after-eight-cache-replays|1940.7|6.49|1/0|45.09|1|
|after|preload-disabled-after-warm|1941.0|6.53|1/0|45.16|1|
|after|preload-disabled-after-warm-stable-2500ms|1658.0|6.53|0/0|45.38|1|
|after|preload-disabled-after-two-us-gb-cache-plays|1660.9|6.55|0/0|45.44|1|
|after|preload-reenabled|2001.3|6.57|1/0|47.74|1|
|after|real-ocr-and-native-pip-ready|1978.4|7.85|1/1|57.97|2|
|after|after-real-ocr-plus-pip-speech|1937.4|8.24|1/1|73.85|2|
|after|synthetic-main-hidden-native-pip-open|1937.2|8.23|1/1|73.92|2|
|after|ocr-stopped-pip-closed|1846.8|7.17|1/0|74.10|2|
|after|bounded-repeat-initial-disable-stable-2500ms|1552.0|7.30|0/0|74.58|2|
|after|bounded-repeat-preload-reenabled|1997.4|7.34|1/0|76.97|2|
|after|bounded-repeat-disabled-stable-2500ms|1630.2|7.36|0/0|77.72|2|

授权未准备→预热完成的观测窗口：
- before: 1128ms，RSS增加563.6MiB，活进程CPU增加3.20秒。这是含固定检测/采样的阶段窗口，不等于纯模型初始化。
- after: 1046ms，RSS增加779.0MiB，活进程CPU增加3.13秒。这是含固定检测/采样的阶段窗口，不等于纯模型初始化。

350ms关闭观测时新旧仍各有1个speech Worker；after到2500ms实际close且ORT子worker也关闭，RSS1941.0→1658.0MiB，缓存播放仍无新Worker/推理。旧版2500ms仍驻留。额外一次关闭/重启循环再次观察到0→1→0，RSS1552.0→1997.4→1630.2MiB。只能证明有界探针内生命周期修复与部分回收，不能证明长期无泄漏或物理RSS完全回收。

系统交换量约750.69MiB在测试前已有；两构建采样swap-used相同，系统compressed/free/pageout为整机状态，不能归因全部给应用。没有主动更改系统内存/安全设置。

## 播放调度

下表为可信QA按钮click到AudioBufferSourceNode.start调用，不是扬声器首声。每组n=8（US/GB普通词与句）；p50取排序中点均值、p95最近秩，n=8的p95就是最大值。相同本地缓存模型，冷启动与固定1300ms空闲机会分别测。

|条件|指标|before p50/p95 ms|after p50/p95 ms|
|---|---|---|---|
|cold|schedule|2700.43/4040.50|2712.43/4167.43|
|cold|memory|0.60/0.85|0.58/0.72|
|cold|initialization|426.64/635.95|427.84/634.00|
|cold|onnx|1985.46/3506.13|2002.44/3609.03|
|allowed-idle|schedule|1811.69/3720.12|1829.92/3733.33|
|allowed-idle|memory|0.55/0.67|0.56/0.67|
|allowed-idle|initialization|0.00/0.00|0.00/0.00|
|allowed-idle|onnx|1761.77/3649.09|1776.75/3664.74|

本轮未证明推理更快。关闭预热是资源策略调整，首次未缓存点播仍可能等待数秒；主动选择空闲准备才把初始化成本前移。32次新生成/复播PCM摘要前后相同。模型初始化耗时被前移时必须同时看上方准备阶段与RSS，不能从点击数据中隐去。

资源生命周期探针（与冷启动场景不同，不能混为同一统计）每构建24次调度：8新音频、8内存复播、2关闭预热缓存、2重开新生成、2 OCR/PiP新生成、2模拟后台PiP缓存。n=2不能稳定估计p95，仅可作为功能和范围观测：
- before: new-word-or-sentence n8 p50/p95 1313.92/2014.41ms; memory-replay n8 p50/p95 0.52/0.82ms; preload-disabled-memory-cache n2 p50/p95 0.80/1.27ms; after-reopen-new n2 p50/p95 796.69/1114.51ms; ocr-pip-concurrent-new n2 p50/p95 2352.46/2452.43ms; synthetic-hidden-pip-cache n2 p50/p95 0.54/0.79ms
- after: new-word-or-sentence n8 p50/p95 1355.18/2105.96ms; memory-replay n8 p50/p95 0.60/0.87ms; preload-disabled-memory-cache n2 p50/p95 0.70/0.89ms; after-reopen-new n2 p50/p95 837.56/1427.80ms; ocr-pip-concurrent-new n2 p50/p95 2414.02/2463.49ms; synthetic-hidden-pip-cache n2 p50/p95 0.49/0.87ms

真实OCR与ONNX区间重叠：before 6次、after11次OCR Worker任务（含locate与recognize），单OCR-host和单speech并存，未因PiP重复初始化。不是6fps/11fps，短周期不足以评估长期帧率或CPU压力。PiP实际文档打开/点击，后台由自制visibility事件模拟，不能代替macOS真实切标签节流和系统置顶测试。

## 结论与调整

没有足够证据让所有新用户默认承担提前驻留。因此新建/缺失preload值改为false；保存过true的偏好保留，明确点击允许下载并自动准备仍启用。关闭预热、撤销语音授权或切换系统引擎释放当前语音Worker，保留已下载模型和PCM/持久缓存。缓存点播不必重建模型；新的未缓存文本可按需重建。旧Worker延迟onerror不得释放新实例。

不按deviceMemory猜测8GB行为，不增加未经测试的自动内存阈值；不在主文档后台时强行卸载，以免破坏PiP。暂无8GB对照、长时间压力、物理首声或人耳听辨认证。预热性价比由用户明确选择，不宣称普遍性能提升。
