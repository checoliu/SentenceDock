# 数据、内容与许可

## 学习数据

材料、词卡、释义及复习记录只写入当前浏览器 IndexedDB。不上传、记录到服务器、发往第三方或用于分析。无账号、后端或云数据库。导出仅触发本机 JSON 下载；导入仅读取用户主动选择的文件，并在确认后写入本地。词典和 OCR 只读本机静态资源，无外部查词或埋点。Kokoro 模型仅在用户阅读说明并确认下载后，从固定 Hugging Face 模型地址获取，文字与画面不发送。Vite 开发模式会连接本机热更新 WebSocket，不携带学习记录。

HTML 内容安全策略限制脚本与资源来源；语音模型下载另允许指定 Hugging Face/CDN 主机，开发连接允许本机 Vite 热更新。不加载远端字体、图片、脚本或翻译服务。用户文本由 React 以文本渲染，不执行 HTML。

本地保存不等于加密保险库：同一系统/浏览器配置的使用者或具有读取该站点权限的扩展可能访问站点数据。清理站点数据、隐私模式结束或存储配额均可能影响记录。应用说明定期导出，不承诺浏览器绝不清理。

## 内容来源

V0.1.1 自动释义来自中文 Wiktionary 的授权离线数据，按 CC BY-SA 4.0 保留归属与许可。原词、义项及缺失信息不通过生成模型补写；词形还原只返回实际收录的候选，手动笔记优先。应用自写的原创试读文本不来自影视字幕、音乐歌词或商业词典。用户应仅粘贴和导入本人拥有或有权使用的材料。应用运行时不抓取字幕、歌词或网页。开发阶段使用公开授权数据包及官方 API，固定词条和修订号已记录于 DICTIONARY.md。

## 权限与费用

文本学习无需额外权限；字幕学习仅在用户点击后请求 getDisplayMedia 画面共享和可能的系统屏幕录制权限。不请求音频、摄像头、麦克风、跨应用控制或剪贴板读取权限。没有付费 API、付费服务、自动公网发布或公开仓库。依赖安装只下载开源开发包，不发送学习数据。

## 直接依赖许可

截至 2026-10-23，通过 npm 元数据及上游仓库核实版本、维护情况及许可证；精确安装版本见 package-lock.json。没有复制第三方项目实现代码。

| 依赖                                          | 用途                    | 许可证     | 上游                                                     |
| --------------------------------------------- | ----------------------- | ---------- | -------------------------------------------------------- |
| react / react-dom                             | 运行时 UI 框架      | MIT        | https://github.com/facebook/react                        |
| vite                                          | 本地开发与生产构建      | MIT        | https://github.com/vitejs/vite                           |
| typescript                                    | 静态类型检查            | Apache-2.0 | https://github.com/microsoft/TypeScript                  |
| @types/react / @types/react-dom               | 开发类型定义            | MIT        | https://github.com/DefinitelyTyped/DefinitelyTyped       |
| vitest                                        | 单元与组件测试          | MIT        | https://github.com/vitest-dev/vitest                     |
| fake-indexeddb                                | 测试环境 IndexedDB 实现 | Apache-2.0 | https://github.com/dumbmatter/fakeIndexedDB              |
| @testing-library/react / @testing-library/dom | 真实组件交互测试        | MIT        | https://github.com/testing-library/react-testing-library |
| jsdom                                         | 测试 DOM 环境           | MIT        | https://github.com/jsdom/jsdom                           |

这些项目当前仍有维护更新。测试依赖仅用于开发，不进入生产应用。传递依赖以 lockfile 和 node_modules 中各包许可为准；未复制 GPL/AGPL 实现；语音新增依赖的 phonemizer 内嵌 GPL eSpeak NG 运行时，其私人使用与未来分发边界单独见 SPEECH.md，不能声称整个运行依赖链无 GPL。未来添加依赖必须重新核验许可证和维护状态。

## 数据导入规则

version 为 1 的 JSON 对象，包含 exportedAt、words、documents。最大 10 MiB / 10,000 词卡 / 500 篇材料；字符串长度、日期、状态、复习次数和重复 ID 均先校验。未知版本直接拒绝，不静默降级。校验通过后单事务合并，保留更新时间较新的同 ID 记录，不删除本机其他内容；同时间优先本机。

本地数据整体与单份备份使用同一上限：10 MiB、10,000 张词卡、500 篇材料。每次保存或合并都在事务内先检查完整快照；超限会拒绝本次写入并保留旧数据，避免生成应用自身无法恢复的备份。JSON 使用紧凑格式导出。备份词卡 ID 必须等于规范化后的原词，不接受任意 ID。

## V0.1.1 数据许可与语音

词典加工数据及补充快照按 CC BY-SA 4.0 提供；数据许可和上游软件许可分开记录，不复制 GPL/AGPL 程序代码。详见 DICTIONARY.md 和 public/dictionary/NOTICE.md。语音现使用本地 Kokoro 模型，并以 SpeechSynthesis 本地声音备用，拒绝 localService=false 的远程声音，不传送学习句子。原句只用于浏览器内的规则排序，不发送到第三方。

## V0.2 OCR 资源与画面

Tesseract.js 7.0.0、tesseract.js-core 7.0.0 按 Apache-2.0 使用。英文模型来源、SHA-256、npm压缩包完整性、完整许可证及运行包署名见 public/ocr/NOTICE.md、model-manifest.json。无CDN或联网OCR。应用代码许可未改变，词典CC BY-SA仅适用于词典派生数据。

画面仅在本机 MediaStream/Canvas/Worker 缓冲内处理，不持久化、不上传。没有 MediaRecorder、截图导出或识别历史保存。用户显式收藏的文字句子和词卡由既有IndexedDB保存。停止共享、离开页面及初始化取消均关闭资源；黑屏提示不尝试绕过DRM。自身标签页排除、Capture Handle、窗口/屏幕隐藏预览及可见标记降低递归；不能保证任意自身裁剪区均被自动检测，详见 CAPTURE.md。

## 本地 AI 发音

Kokoro/模型 Apache-2.0、Transformers Apache-2.0、ONNX MIT 与 phonemizer/eSpeak 的混合许可、固定版本、来源及完整许可路径均见 [SPEECH.md](SPEECH.md)。只用浏览器内存生成音频，模型按需确认下载，模型不入 Git。没有改变代码整体许可或词库数据。

## 完整词卡扩展数据

新增 public/word-details 的 Simple / English Wiktionary（CC BY-SA 4.0）与 Open English Wordnet 2025 core（CC BY 4.0、Princeton WordNet 原归属）。组合加工数据按 CC BY-SA 4.0，独立数据许可、来源、固定版本/哈希与变更声明随包提供，不扩展为应用代码许可证。数据可离线及商业使用，发布须保留归属、原许可及相同方式共享 Wiktionary 派生数据的义务。未采用授权风险未排除的 ECDICT 或 GPL 英式 ipa-dict 内容。全文见 public/word-details/NOTICE.md 和 DICTIONARY.md。

原材料中文翻译、语境语义、例句翻译及易混词均不通过模型生成；仅显示实际授权来源已有内容。语境匹配不足则明确不确定。V0.3 音频另可保存到有界、可关闭的独立衍生缓存，不进入学习备份，不改变学习数据库结构。

## V0.2.3 简体显示与区域音标

唯一新增依赖 opencc-js 1.4.2：MIT 实现、Apache-2.0 转换数据（GitHub 固定 tag 和完整许可见 public/licenses/opencc-js）。只在词典读取边界处理 gloss/translation 的副本，不转换用户文本或覆盖现有学习记录。Wiktionary 派生数据仍遵守 CC BY-SA 4.0。原中文词库字节、原始归属与应用代码整体许可不变。

love 的新 IPA 只来自已经核验 CC BY-SA 4.0 的 English Wiktionary / Kaikki 逐词快照；明确共享美式/RP 标签才在两栏展示，不将音频/TTS 标签当音标依据。不引入 ipa-dict GPL 数据、ECDICT 汇编或商业词典正文。新增英式声音取自锁定 kokoro-js 1.2.1 内含官方 bin，仍沿用既有 Apache-2.0 语音/模型许可与 SPEECH.md 独立混合依赖边界。

开发诊断仅显示上次实际引擎、voice ID、语言、速率、缓存、降级原因及耗时，不写日志、不落盘、不带学习文本；正式构建去掉诊断区域。模型下载不包含学习数据；音频缓存包括有界页面内存与独立可清理本地PCM缓存，详见 SPEECH.md。

## V0.3 小窗与缓存

独立学习窗仅由主动点击Document Picture-in-Picture API创建，复制同源CSS，不请求第二次画面权限，不增加OCR/推理引擎。返回主页面和关闭按API正常生命周期操作，不绕过浏览器或系统权限；屏幕共享仍须人工授权，后台间隔/DRM限制保持。仅使用工具独立Chromium会话中的本项目本地URL验收；不接入个人Chrome Profile，不操作ChatGPT或其它个人页面。音频缓存独立可控，不修改学习DB；词典新增记录见DICTIONARY.md及v03-manifest.json。

## V0.3.1 摘句与预览

自动短句仅存有界页面内存（60条/30分钟）；原始识别文本用于校对，绝不保存帧或音视频。只有主动收藏才写独立句子库（1000条/2MiB），备份单独且显式，不导出临时历史。不自动建立影视、字幕或歌词数据库。缺词记录只含词/次数/时间，最多100项、本地可清理。自动定位复用既有Tesseract worker，不增加捕获授权，不绕过DRM。所有浏览器操作仅工具独立本地页，未接触个人Chrome/ChatGPT。

## V0.3.2 数据边界

未新增生产依赖、词典或外部音频数据。OCR明暗处理及字幕拼接均为本项目实现，不生成缺失单词。临时历史仅内存60条/30分钟，主动收藏短句才保留有界片段元数据，不保存或导出整集字幕。既有词库schema、数据和许可不变。开发用speech-lab.html仅在明确点击授权后短时分析麦克风音量，不保留采样、不上传，超时/迟到权限/pagehide均释放；不是普通学习流程的权限要求。

## V0.3.3 边界

没有新增生产依赖、商业词典或付费语音。四个当前词形字面中文保留固定Wiktionary修订、哈希、词性核对及CC BY-SA归属，见DICTIONARY.md；应用代码许可证不变。手动笔记不自动改写，旧自动释义须主动采用并保存。

验收只用独立临时Playwright profile/context和项目本地页面。官方固定模型经授权下载、哈希核验，只经本机测试路由装入缓存。没有连接个人Chrome会话、读取ChatGPT或使用全局桌面输入。只保存要求的原创测试截图与测量元数据，不录制视频/麦克风文件，不上传。原始词库、学习库schema与拼句算法保持不变。

## V0.3.5 本地模型实验

仅向固定loopback Ollama发送用户主动输入的短句，无云端与付费API，拒绝remote模型元数据和重定向；模型不打包。AI结果单独标源，未进入正式学习存储或自动OCR修正。验收参考与场景均原创合成，不从影视/商业词典取得；结果不得作为授权词典。临时Chrome隔离、关闭与有限租约保护见LOCAL_AI.md/V035-VALIDATION.md。

## V0.3.5.2 语境解释边界

仅在原本地实验页主动请求，正常词卡/字幕/朗读不自动调用。完整原词典与用户笔记保持独立；模型选择真实候选并不代表来源确认当前语境。英文义项AI译文明确标源，不进入词典、音标或学习记录。候选缓存有界、内存临时，关闭即清。新增96条Wiktionary记录的CC BY-SA 4.0署名/固定版本/来源SHA与修改说明见context-v0352-sources.json；不改变整个程序许可证。原创封存工程参考与开发审核不冒充独立真人认证。
