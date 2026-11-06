# SentenceDock V0.3.22 语境 IPA 与 Kokoro 发音

2026-11-06，正式基线 `a9a89181eabce4d1255a2f2d80cad9e9c44e25d6`，分支 `ui-hints-wip`。开始时工作区干净。正式验收使用隔离 Chromium 和项目内已有模型文件。

## 发音链路及复现

文章 `Reader`、字幕 `SubtitleSentence / SentenceHistory` 及原生 PiP 都保留 `Selection.sentence`。V0.3.21 的 `buildWordPresentation` 会按词形、词性、来源和原句证据提供 `ContextualReading`，完整卡和迷你卡据此显示 IPA。

旧喇叭以 `playSpeech(word, voice)` 请求播放器。Worker 通过 `tts.stream` 对孤立拼写做 eSpeak 音素化，词典选出的读音未进入请求。内存、AudioBuffer、并行请求去重和磁盘缓存都按原拼写和声线复用。因此即使过去式 `read` 显示 `/ɹɛd/`，也会播放原形的缓冲。基线实测 22 条语境 × 2 种声线，11 组同拼写对照在两种声线下均得到相同的 Float32 PCM 摘要，每组第二个语境没有新推理。三项新增针对性测试先复现了丢失音素、缓存混用和同拼写切换错误。

[逐例词典来源](v0322/cases.json) · [基线真实播放记录](v0322/before-audio.json)

## 已接入的控制方式

- 锁定的 `kokoro-js 1.2.1` 类型声明中，`generate` 和 `stream` 接收文本、voice 和 speed。其 `generate_from_ids(input_ids, {voice, speed})` 接收音素 tokenizer 的输出，现有 `stream` 也调用此方法。普通文本、句子和系统试听继续经过原路径。
- 词卡通过点击词的原拼写、选中 IPA 的词性、来源、记录 ID 和地区查小范围绑定表。音素字段独立传递。原词一直保留在请求、播放器状态和缓存中。模型 revision 固定，换模型后旧表会停止生效。
- Worker 校验该拼写、音素和声线地区的组合，并逐 token 比较实际 tensor 与允许的字符 ID，检查起止 token。这样可以发现 tokenizer 丢字符，而非把“接受了 IPA 字符串”视为成功。已校验的 tensor 送进原有 `generate_from_ids`。其中移除词典音节分隔符、处理连写或采用 eSpeak 重音位置等约定都记录为小范围输入映射，词典 IPA 原文保留。
- 美、英按钮仍采用用户选择的既有声线。来源只有未标地区 IPA 时可按该读音合成，屏幕仍显示“未标英美”。控制请求失败时显示未播放，避免自动用另一种读音冒充语境声音。
- 同一个读音组件供完整卡、阅读速览的“发音”展开区和 PiP 使用。受控条目一次点击即可开始生成，完成后进入播放。语境不明或缺少通过验收的绑定时，保留候选和原有单词试听，界面说明原句读音未验证。受控按钮也明确标注听感待核对。
- 内存 PCM、AudioBuffer、in-flight 和磁盘键增加 `kokoro-phonemes-v1` 与实际音素序列。缓存仍含原拼写、模型 revision、量化/后端、声线、口音和速度。相同输入可安全跨句复用。纯文本使用原有键。没有扩大缓存上限、持久化原句或迁移学习数据。

[精确来源与音素映射](../src/speech/contextual-phonemes.json) · [原词库来源和许可](../public/word-details/NOTICE.md)

## 实际音频及证据边界

使用现有 Kokoro-82M Q8 WASM，模型 revision `1939ad2a8e416c0acfeecc08a694d14ef25f2231`，ONNX SHA-256 `fbae9257e1e05ffc727e951ef9b9c98418e6d79f1c9b6b13bd59f5c9028a1478`。验收声线为默认的 `af_heart` 和 `bf_emma`。同一份 22 条语境用真实词卡按钮生成 44 次 Web Audio 播放。20 条语境的两种声线共 40 次使用明确音素，4 次保留普通试听。没有修改模型、声线文件或词典资料。

- 9 组双侧受控对照涵盖 `read, lead, record, present, wind, object, use, produce, conduct`。同一声线下各自的两种实际 PCM 均不同。模型收到的词始终是点击词，读音随独立音素字段变化。
- `close` 动词与 `live` 居住义有已验收的输入。距离义 `close` 和形容词 `live` 的目标句仍由 V0.3.21 标为不确定，继续单独试听。它们的 PCM 与基线同声线普通试听逐样本一致。未把这两组计入双侧受控。
- 同声线下，受控 `read` 原形、过去式、金属 `lead`、上发条 `wind` 的音频分别与独立普通词 `reed`、`red`、`led`、`wined` 的实际 PCM 摘要完全一致，两个声线共 8 项。这些词只作为验收参考。实际播放请求与缓存使用原拼写。
- `record` 和 `present` 的名、动词重音来自已选的不同来源转写。模型输入和真实 PCM 确认不同，重音听感仍待人工核对。其他受控条目的清晰度和口音自然度也未进行人耳验收。
- WAV 来自实际浏览器播放节点接收的 24 kHz 缓冲，按播放起点裁剪并转为 16 位 PCM。Float32 摘要在转换前计算。没有录制麦克风、扬声器或系统输出，也未测物理可听延迟。

| 对照词 | 基线美音两种语境 | 修复后美音 | 修复后英音 |
|---|---|---|---|
| read | [原形](v0322/audio/before-read-modal-af_heart.wav) / [过去式](v0322/audio/before-read-perfect-af_heart.wav) | [原形](v0322/audio/after-read-modal-af_heart.wav) / [过去式](v0322/audio/after-read-perfect-af_heart.wav) | [原形](v0322/audio/after-read-modal-bf_emma.wav) / [过去式](v0322/audio/after-read-perfect-bf_emma.wav) |
| lead | [引导](v0322/audio/before-lead-guide-af_heart.wav) / [铅](v0322/audio/before-lead-metal-af_heart.wav) | [引导](v0322/audio/after-lead-guide-af_heart.wav) / [铅](v0322/audio/after-lead-metal-af_heart.wav) | [引导](v0322/audio/after-lead-guide-bf_emma.wav) / [铅](v0322/audio/after-lead-metal-bf_emma.wav) |
| record | [名词](v0322/audio/before-record-noun-af_heart.wav) / [动词](v0322/audio/before-record-verb-af_heart.wav) | [名词](v0322/audio/after-record-noun-af_heart.wav) / [动词](v0322/audio/after-record-verb-af_heart.wav) | [名词](v0322/audio/after-record-noun-bf_emma.wav) / [动词](v0322/audio/after-record-verb-bf_emma.wav) |
| present | [礼物](v0322/audio/before-present-gift-af_heart.wav) / [展示](v0322/audio/before-present-verb-af_heart.wav) | [礼物](v0322/audio/after-present-gift-af_heart.wav) / [展示](v0322/audio/after-present-verb-af_heart.wav) | [礼物](v0322/audio/after-present-gift-bf_emma.wav) / [展示](v0322/audio/after-present-verb-bf_emma.wav) |
| wind | [风](v0322/audio/before-wind-air-af_heart.wav) / [上发条](v0322/audio/before-wind-clock-af_heart.wav) | [风](v0322/audio/after-wind-air-af_heart.wav) / [上发条](v0322/audio/after-wind-clock-af_heart.wav) | [风](v0322/audio/after-wind-air-bf_emma.wav) / [上发条](v0322/audio/after-wind-clock-bf_emma.wav) |

[最终真实播放、Worker 请求和缓存记录](v0322/after-audio.json)

## 播放调度及缓存

测量起点为词卡 click 事件，终点为真实 `AudioBufferSourceNode.start` 调用。Worker load/generate 另记。基线未缓存时需要“准备”后再次点击，因此首准备点击至调度包括测试脚本第二次点击的间隔。结果不能解释成扬声器、人耳延迟或严格等价的点击流程。

| 指标 | 基线 | 修复后 |
|---|---:|---:|
| 冷 Worker 首次启动至调度 | 2353.53 ms | 2125.18 ms |
| 首次生成的 Worker generate p95 | 1443.74 ms | 1386.94 ms |
| 从初次按键至首次调度 p95 | 1503.21 ms | 1413.25 ms |
| 同会话回放 read 单次内存命中 | 3.44 ms | 21.52 ms |
| 刷新后回放 read 单次磁盘命中 | 3.90 ms | 20.71 ms |

Worker p95 和首次调度 p95 的基线分母为 22 个实际新生成请求，修复后为 40 个受控请求。基线第二种读音经常错误命中第一种缓冲，未把这些错配命中计入新生成时延。内存和磁盘回放各为单次测量，修复后各自没有发起 Worker 请求。两个 read 读音刷新后仍分别命中各自 PCM，普通 read 试听仍走单独的文本键。较小样本不足以判断缓存延迟变化的稳定幅度。

## 回归验收

- 隔离 Chrome 156.0.8078.48 实测 320、390、768、1100、1440px 和浏览器 200% 缩放，无横向溢出。全部宽度都核对了阅读迷你卡与完整卡的 IPA 和受控按钮。
- 390px 阅读迷你卡、Canvas 送入真实本地 OCR 后的原生 PiP 词卡、字幕摘录完整卡都实际调度了 Kokoro PCM。对应声线的摘要与阅读完整卡完全一致。PiP 收藏后刷新仍保留原句。实体屏幕授权和系统置顶观感没有进行人工验收。
- 在真实 Worker 收到慢速请求后关闭词卡，陈旧结果未启动播放。连续点击同词美、英按钮时保留了两个真实 Worker 请求，仅最后的英音进入播放。慢速请求实际使用 0.8。
- 页面错误 0，外部请求 0。采样使用预先核验的项目内模型，隔离环境的缓存和收藏均为测试数据。

[阅读迷你卡](screenshots/v0322/mini-390.png) · [完整卡 320px](screenshots/v0322/full-320.png) · [200% 缩放](screenshots/v0322/zoom200.png) · [原生 PiP](screenshots/v0322/native-pip.png) · [字幕摘录](screenshots/v0322/subtitle.png)

- 保留 V0.3.21 固定语境的 29 条明确匹配、10 条合理保留候选及 1 条来源缺口。用原审核脚本重跑后，其前后记录完全一致。本轮未改词典原始查询、语境分类、IPA 数据、词形与来源投影，因此无上下文查词继续使用既有逻辑。
- `npm test` 125 个文件、1105 项全部通过。保留既有 OCR、PiP、词库、收藏、复习、备份及发音测试。jsdom 仍有既有的 `Window.scrollTo` 非失败提示。
- `npm run typecheck` 两个配置通过。正式构建通过，使用 `npm run build -- --outDir .test-tools/v0322/after-dist` 生成隔离验收产物。检查完整暂存差异及提交差异。
- 词典证据、逐条人耳确认和实际终端声学延迟属于不同验证层。本次核对了词典来源和模型调用，并取得真实合成 PCM。所有音频仍标记待人耳核对。没有强制解释新词、复合句或未得到可靠语境的发音。

## 改动范围

- `src/speech/contextual-phonemes.{ts,json}` 保存受控范围，`kokoro.worker.ts` 校验输入，`player.ts`、`persistent-audio.ts` 负责请求与缓存区分。
- `AccentPronunciation.tsx`、`MiniWordCard.tsx`、`PronounceButton.tsx` 负责词卡绑定、提示及播放器状态。完整卡的发音准备提示也读取语境缓冲键。现有主题、图标、原模型、引擎、声线和学习库结构沿用原版。
- 专项测试、验收脚本、来源样本、真实音频及截图随版本保存。运行 `scripts/check_v0322_audio.mjs` 的 before/after 阶段时，使用基线和当前独立构建、独立 Chromium 及 `.test-tools/models` 中校验通过的旧模型。可用 `python3 scripts/serve_v0322_speech.py` 启动两份构建的本地服务，再在仓库根目录运行 `node scripts/check_v0322_audio.mjs before` 和 `node scripts/check_v0322_audio.mjs after`。用 `SENTENCEDOCK_PLAYWRIGHT` 指向已安装的模块即可。测试页只连接任务创建的本地服务。
