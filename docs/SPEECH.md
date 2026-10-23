# 自然英语发音

## 引擎与使用

`npm run dev`，进入「数据与设置 → 自然英语发音」。阅读来源/体积/联网说明并确认后，点击下载；下载完毕不会自动发音。选择试听内容，点击 Heart / Bella / Emma / Michael 的试听按钮，再勾选喜欢的声线。美音可选 af_heart、af_bella、am_michael，英音为 bf_emma。正常 speed=1，慢速=0.8；不做升降调。AI 与系统输出音量均为 0.7。

完整词卡保留原有单词、字典音标与释义；增加紧凑口音/语速和自然发音，原句下方可直接朗读当前关联句子。原词、缩写与标点原样传入引擎，不用原形替换点击词。分段不丢字符；超出 1200 字符或音素限制时明确拒绝，避免静默裁切。模型内部正规化是上游实现，并非字典读音保证；同形异音词优先试听原句，但上下文仍可能读错，不会改写词典音标。

旧实现按数组顺序选第一个 en-US 本地声音，固定 rate=0.9，没有声线选择。实际枚举中 Albert 位于 Samantha 前面，旧选择会得到 Albert；旧代码并未设置异常音高，不能把听感问题归因为已证实的 pitch 错误。新版系统备用优先实际枚举到的 Samantha/Daniel 等叙述声音，自动选择排除已知特效声线。用户可显式选择列表中的声音；Chrome 没有列出的 macOS 声音不可使用。localService=false 的声音始终拒绝。

## 模型、缓存及隐私

- 模型：[onnx-community/Kokoro-82M-v1.0-ONNX](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX)，固定 revision `1939ad2a8e416c0acfeecc08a694d14ef25f2231`，Apache-2.0。
- q8 模型 `onnx/model_quantized.onnx`：92,361,116 bytes；SHA-256 `fbae9257e1e05ffc727e951ef9b9c98418e6d79f1c9b6b13bd59f5c9028a1478`。
- 三个 tokenizer/config 文件合计 3,654 bytes；下载到 CacheStorage `sentence-dock-kokoro-q8-v1`，校验长度与模型 SHA-256 后写入。下载失败或取消只保留完整片段，可重试，不加载半文件。
- 声线从锁定的 kokoro-js npm 包准备；WASM/模块从锁定的 ONNX 包由 Vite 构建到本机。约 24 MB，本机静态资源，无 CDN。`public/speech` 为可重建资源，模型不写项目文件，不入 Git。
- 只有主动下载会向 Hugging Face 及其文件 CDN 请求固定模型文件；不携带账户凭证、词、句子或学习数据。首次网络下载仍会向源站暴露普通网络请求信息（如 IP）；这不是远程合成服务。
- 生成 Worker 关闭 Transformers 远程模型加载，只读已校验的模型缓存；声线请求映射到同源文件，其他外网 fetch 被拒绝。发音文本与音频只在内存；不持久化、不上传、不写日志。已有 IndexedDB 和备份格式完全不变，偏好使用独立 localStorage key `sentence-dock.speech.v1`。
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
