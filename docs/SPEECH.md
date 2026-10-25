# 自然英语发音

## 引擎与使用

`npm run dev`，进入「数据与设置 → 自然英语发音」。阅读来源/体积/联网说明并确认后，点击下载；下载完毕不会自动发音。选择试听内容，点击 Heart / Bella / Michael / Emma / Lily / Alice / Fable 的试听按钮，再勾选喜欢的声线。美音可选 af_heart、af_bella、am_michael，英音可选 bf_emma、bf_lily、bf_alice、bm_fable。正常 speed=1，慢速=0.8；不做升降调。AI 与系统输出音量均为 0.7。

完整词卡保留原有单词、字典音标与释义；增加紧凑口音/语速和自然发音，原句下方可直接朗读当前关联句子。原词、缩写与标点原样传入引擎，不用原形替换点击词。分段不丢字符；超出 1200 字符或音素限制时明确拒绝，避免静默裁切。模型内部正规化是上游实现，并非字典读音保证；同形异音词优先试听原句，但上下文仍可能读错，不会改写词典音标。

旧实现按数组顺序选第一个 en-US 本地声音，固定 rate=0.9，没有声线选择。实际枚举中 Albert 位于 Samantha 前面，旧选择会得到 Albert；旧代码并未设置异常音高，不能把听感问题归因为已证实的 pitch 错误。新版系统备用优先实际枚举到的 Samantha/Daniel 等叙述声音，自动选择排除已知特效声线。用户可显式选择列表中的声音；Chrome 没有列出的 macOS 声音不可使用。localService=false 的声音始终拒绝。

## 模型、缓存及隐私

- 模型：[onnx-community/Kokoro-82M-v1.0-ONNX](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX)，固定 revision `1939ad2a8e416c0acfeecc08a694d14ef25f2231`，Apache-2.0。
- q8 模型 `onnx/model_quantized.onnx`：92,361,116 bytes；SHA-256 `fbae9257e1e05ffc727e951ef9b9c98418e6d79f1c9b6b13bd59f5c9028a1478`。
- 三个 tokenizer/config 文件合计 3,654 bytes；下载到 CacheStorage `sentence-dock-kokoro-q8-v1`，校验长度与模型 SHA-256 后写入。下载失败或取消只保留完整片段，可重试，不加载半文件。
- 声线从锁定的 kokoro-js npm 包准备；WASM/模块从锁定的 ONNX 包由 Vite 构建到本机。约 28 MB，本机静态资源，无 CDN。`public/speech` 为可重建资源，模型不写项目文件，不入 Git。
- 只有主动下载会向 Hugging Face 及其文件 CDN 请求固定模型文件；不携带账户凭证、词、句子或学习数据。首次网络下载仍会向源站暴露普通网络请求信息（如 IP）；这不是远程合成服务。
- 生成 Worker 关闭 Transformers 远程模型加载，只读已校验的模型缓存；声线请求映射到同源文件，其他外网 fetch 被拒绝。V0.3 起音频可存入独立有界本地缓存；原文不作为明文键，不上传、不写日志。已有 IndexedDB 和备份格式完全不变，偏好使用独立 localStorage key `sentence-dock.speech.v1`。
- Worker/模型在首次播放后复用。只运行一个推理任务；新点击立即停止现有音频，丢弃旧任务结果，只保留最新待处理请求。推理中的 WASM 不能瞬间中断；停止后不会播放其结果。90 秒超时终止 Worker，允许系统备用并在后续重试。
- 模型首次加载前不会初始化 AI。清理站点缓存、配额回收、隐私模式会影响离线能力；没有 service worker，完全离线仍需本地开发/预览服务在运行。更换端口/浏览器产生独立缓存，需要重新准备。

## 版本与第三方许可

核查日期：2026-10-23。源码均通过包依赖使用，没有复制 GPL/AGPL 项目实现代码；未更改应用整体代码许可，词典许可保持独立。

| 组件 | 实际锁定版本 | 许可与来源 |
| --- | --- | --- |
| kokoro-js | 1.2.1 | [Apache-2.0 / 官方 JS 文档](https://github.com/hexgrad/kokoro/blob/664c76a704021239ba59c84dcbaa4d3dece01fe9/kokoro.js/README.md) |
| @huggingface/transformers | 3.8.1 | [Apache-2.0](https://github.com/huggingface/transformers.js/tree/3.8.1) |
| phonemizer | 1.2.1 | [JS 包 Apache-2.0](https://github.com/xenova/phonemizer.js/tree/6835144b7ee9043129222549c1ed2f6a27216278)，内嵌 eSpeak NG 见下文 |
| onnxruntime-web | 1.22.0-dev.20250409-89f8206ba4 | [MIT / 对应源码](https://github.com/microsoft/onnxruntime/tree/89f8206ba4f1c22c39e0297fb55272e8ce8cd7d0)，这是 Transformers 3.8.1 固定的上游运行时版本，未把它描述为正式稳定版 |
| sharp | override 0.35.5 | [Apache-2.0](https://github.com/lovell/sharp)，仅 Node 路径的传递依赖，不进入浏览器包；修复安装审计发现的旧 libvips/libheif/librsvg 问题 |

**不可遗漏的许可边界：** phonemizer npm 包虽标 Apache-2.0，其说明明确使用 eSpeak NG，包内嵌编译后的运行时；[eSpeak NG 上游为 GPL-3.0](https://github.com/espeak-ng/espeak-ng/blob/master/COPYING)。不能声称整个依赖树都是 Apache/MIT。这里用于本机私人运行，没有发布构建，没有擅自将 SentenceDock 改成 GPL。若将来分发包含此运行时的构建，必须核实该嵌入二进制准确对应源码与构建材料、保留署名和 GPL 对应义务，或替换有明确兼容授权的音素实现；仅保留本文链接不能宣称已完成再分发合规。上游 phonemizer 1.2.1 未给出内嵌 eSpeak 二进制的独立版本清单，这是将来发布前的真实追溯限制。

完整 ONNX MIT 与 eSpeak GPL 许可见 `docs/licenses/`；其余 npm 包 Apache 完整许可由资源准备脚本随本地声线提供。未使用 Google Translate 非官方发音接口、抓包、付费 API、在线合成或商业词典内容。模型/软件许可证不等同于承诺与 Google 的音色相同。

## 验证记录

详见 [SPEECH-VALIDATION.md](SPEECH-VALIDATION.md)。自动化验证控制流与资源边界；听感自然度、口音偏好及个别同形异音词最终需要人耳试听。

## V0.2.3 声线与句子修复

保留现有 af_heart / af_bella / am_michael、q8 WASM 模型、音量 0.7、正常 1.0 / 慢速 0.8，不引入变调。新增 bf_lily、bf_alice、bm_fable 与原 bf_emma 一起试听。四种官方 UK bin 均来自已安装 kokoro-js 1.2.1，由现有 predev/prebuild 拷贝至本机；不访问音频服务。新增约 1.6MB 静态声线，本地运行文件总计提示约 28MB，模型仍约 92.4MB，不入 Git。

Kokoro 1.2.1 已安装实现按 voice ID 首字母 `_validate_voice()` 选择 a/b，音素转换 a→en-us、b→en；b 是该库的英式配置，并未把 Emma 当美音。声线品质不能按名称/官方等级推断。用户在「数据与设置」分别试听 Emma / Lily / Alice / Fable 后选择英音偏好，美音偏好独立保留；不擅自替换英音默认。

原句播放现从口音对应的已保存 usVoice / gbVoice 解析，修复 legacy voice 与独立偏好可能分叉、gbVoice 被固定为 Emma 的问题。词卡来源句子的简洁口音/语速控件可直接选择；设置试听列表包括三条指定完整句子。正常单句（≤360字符）作为完整文本交给 Kokoro；长文本按句子与标点/连接词分段，保持原空白、撇号和标点，不逐词合成或拼接。不足以找到自然边界时提示缩短句子，不任意切词。保留音素超过512时拒绝播放裁切结果的保护。

默认选择 Kokoro 但没有确认启用/模型缓存缺失时会使用系统本地声音，界面明确说明具体原因，并显示实际“系统语音”；不会把它标作 Kokoro。主动选系统引擎也明确提示。若两者都不可用，则显示未播放，不伪报成功。每个缓存键仍包含原始完整文本、实际 voice、速率；一个 Worker 与单任务队列保留，取消旧播放/偏好变化不允许旧声音后来启动。

开发模式：设置页展开“上次播放诊断（开发环境）”，核对实际引擎、voice ID、语言/音素配置、速率、缓存、降级原因、加载/生成秒数和生成片段数。诊断不包含学习文本、不写 console/文件；正式 build 不显示。真实试听和性能结果见 V023-VALIDATION.md。是否自然、重音是否合适仍需人耳确认，不能以诊断或测试通过替代。

## V0.3 缓存与有限准备

音频缓存先于模型检查与推理队列查找，修复命中缓存仍等待过期生成任务的阻塞。内存仍为32条/20MiB/5分钟；独立 IndexedDB `sentence-dock-audio-v1` 只保存衍生PCM与LRU元数据，不升级 `sentence-dock` 学习数据库。默认64MiB、最多256条、最长30天，可选关闭/16/64/128MiB，关闭清除持久缓存，设置页可单独清理或查看占用。模型固定版本、原始文本（不删标点）、实际voice/口音/速率一起SHA-256后作为持久键；记录不含明文学习句子，但音频本身可能反映学习内容，应与学习数据同样保护设备。存储拒绝/损坏/配额不足只退化为内存和重新生成，不中断AI播放。JSON备份不包含音频缓存。

显式启用AI、已缓存模型且页面可见时，可在空闲阶段准备当前词及最多一个相邻词，单任务复用同一Worker。关闭准备/低内存、低并发能力、省流或前台任务繁忙时跳过；绝不下载资源或创建播放音频的AudioContext，不自动播放。后台WASM不能即时抢占，但新点击优先、旧结果不会后来自动播放。缓存命中可绕开正在进行的旧推理。

单词、原句和词典例句共用同一播放/缓存通道，不改满意声线或模型。词卡只有小型“准备发音”及停止操作；设置页保留准确生成信息。诊断新增缓存层(memory/disk/none)、点击至音频调度耗时和内存/磁盘占用；该值是WebAudio调度时间，不是麦克风测得的扬声器实际声学延迟。实际M4浏览器数据将在V03-VALIDATION.md记录。

## V0.3.1 准备与起音

授权模型缓存后可有限准备双口音和当前句子（最多4任务/30秒预算、逐项执行），不遍历整篇文章/字幕历史。可选跳过低于-80dB的前置近静音，保留60ms起音保护，最多250ms，不改原PCM、模型或声线。设置提供关闭开关。预计信号与实际人耳发声严格区分，原始样本见V031-PERFORMANCE.json及V031-VALIDATION.md。官方Kokoro/StreamingKokoroJS的Apache-2.0已核查，未复制代码或引入依赖；保持现有稳定完整句生成，不宣称已上线连续首段流播。

## V0.3.2 有界提前准备

授权且模型已缓存时空闲暖机，稳定未完成片段的词、完成整句与有限邻近内容串行双口音准备，最多6项。PCM外增加8MiB/16条原生缓冲缓存；模型版本纳入内存键。准备预算按墙钟滚动启动控制，正常12秒/分钟，OCR中6秒/分钟，不能抢占当前WASM任务；前台点击优先。就绪缓存点播不再推理，缓存失效仍如实提示准备。speech-lab.html仅本地测试页，可主动授权临时麦克风包络测量，权限等待/采样均有8秒限期，不录音、不上传；普通应用不请求麦克风。本轮声学样本为0，调度1–15ms不能冒充真实可听延迟，详见V032-VALIDATION.md。

## V0.3.3 准备与点播分离

视口内当前句及有限高概率词先排队；邻近句在六项计划中优先于第二关键词。当前词和当前句分别准备美英，保留模型、声线、语速和保守静音裁剪。缓存恢复先于额外暖机；用户已授权并交互后可无声唤醒AudioContext，不创建播放源。

未准备的词/句点击只准备，成功不自动播放，下一次点播命中PCM不推理。prepareOnly在系统引擎/缺模型/失败分支也不发声。普通词卡不显示就绪/缓存/诊断文字；准备按钮、小型等待和可取消反馈真实，故障仍可访问。

保持12秒/分钟后台启动预算，OCR中6秒/分钟，长OCR暂停及设备保护。单次WASM可越界，不能保证所有视口内容立即准备。实测数据见V033-VALIDATION.md；声学p95目标尚未验证通过。

## V0.3.4 缓冲与真实就绪

就绪必须同时命中PCM与原生AudioBuffer；后者LRU淘汰后从PCM重建，不启动模型。分配失败不能标就绪，主动准备会提示重试。双音、整句键及有界预算、声线、保守静音阈值不变。词卡不显示技术准备文案，未准备时通过title、真实data-audio-ready、aria-busy及小型等待反馈；不自动播。实测生成、缓存、资源与未取得声学样本的限制见V034-VALIDATION.md。
