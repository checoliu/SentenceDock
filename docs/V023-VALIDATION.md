# V0.2.3 验证记录（2026-10-24）

基线：99e312495a4d0ba63fd787bccf2fdf08cf9a5c11。当前分支增量修改；没有数据库迁移、清空站点数据或修改 OCR 核心逻辑。

## 根因与边界

- IPA：love 的 Simple Wiktionary 原记录只有未标地区 IPA；不能从旁边音频文件猜地区。旧脚本忽略 raw_tags、不能正确处理同时标注英美的 IPA，并丢弃 EWN 的未标地区音标。其他八个重点词在基线已有英美 IPA。另复现了 HTTP 透明解压后重复 gzip 解压失败；原用户请求日志不可得，不能断言当时所有缺失均由此造成。现在按实际字节解析，区分加载、失败、真实缺失，独立显示词性、来源与地区。
- 繁体：原词典保留上游文字，缺少统一简体展示层。现在只转换词典副本的 gloss / translation；原始数据、英文、IPA、来源和已有手动笔记不改。OpenCC 1.4.2 软件 MIT / 数据 Apache-2.0，完整许可在 public/licenses/opencc-js。
- 机械朗读：原 gbVoice 被固定为 Emma；整句使用 legacy voice，可能与独立口音偏好分叉。Chrome 实测在模型未下载时走了系统英音备用，这是已确认的一种机械声音来源；无法据此认定用户此前每次都是备用。Emma 本身仍正确使用 Kokoro 的 b→en 英式音素配置，无证据证明用了美式配置。现保持美音不变、开放四种英式声线与偏好，所有备用都说明原因，整句按对应口音偏好生成。

## 自动验证

- npm test：159/159，通过；原有测试保留。新增 IPA/HTTP 解码、简体副本与手动笔记保护、UK 偏好、三句整句声线、音频缓存、降级、无语音/异步失败、自然分段回归。
- npm run build：通过，包含应用及 Speech Worker 两套严格 TypeScript 检查；Tesseract 7.0.0 本地资源及英文模型校验通过。
- Python unittest：11/11，通过；包括地区共享标签、raw_tags、空标签、词形索引等。
- 实际资源关系回归：love 不误还原为 loves；realized→realize；saw→see、bore→bear、better→good 保留跨词性候选，不假装已判断语境。
- git diff --check：通过。原始 public/dictionary 分片未修改；不包含模型文件、缓存或用户学习记录。

## IPA 覆盖率

python3 scripts/check_ipa_coverage.py 可复现；逐词词性/地区/来源详见 ipa-coverage-v023.json。

| 重点词 | 美/英地区 IPA | 数据解释 |
| --- | --- | --- |
| love | 均有 /lʌv/ | 补充 English Wiktionary 同条 General-American / Received-Pronunciation 标签，允许两栏相同 |
| preserve | 均有 | Simple Wiktionary 已有明确地区 |
| beautiful | 均有 | 基线 English Wiktionary 地区补充已存在 |
| realized | 均有 | 使用 realized 自身地区音标，不冒用 realize |
| schedule | 均有 | Simple Wiktionary / EWN 明确地区 |
| record | 均有 | 名词、动词分别保留 |
| water | 均有 | Simple Wiktionary 明确地区 |
| better | 均有 | Simple Wiktionary 明确地区，比较级与自身动词保持候选 |
| comfortable | 均有 | Simple Wiktionary 明确地区，英音保留多个来源读法 |

指定词 9/9 双地区覆盖；全库 157,222 词头，11,661 双地区，14,038 有美音、14,975 有英音，17,275 仅未标地区，122,595 无 IPA。缺失不从 TTS、原形或拼写推测。beautiful、realized、schedule 等缺少可靠中文义项时仍明确提示手填，不用英文定义生成翻译。

## 实际浏览器与性能

测试机器实际读取为 Apple M4（Mac16,12）。所有下列完成的生成测试来自本机独立 Chromium/IAB 测试会话；不是用户个人 Chrome 的自动化替代声明。用户新增隔离约束后，个人 Chrome 操作已停止，未操作 ChatGPT 或其它个人页面。独立开发页为 127.0.0.1:5173；隔离生产测试服务器只服务 SentenceDock dist（127.0.0.1:4174）。

九个重点词已逐一点击检查两栏 IPA、来源、简体义项或明确缺失状态。love 的四个英音按钮均完成生成与播放状态周期：

| 声线 | 生成时间 | 音频长度 |
| --- | --- | --- |
| bf_emma | 1.27 秒（首次加载另 0.75 秒；重复命中缓存 0 秒） | 0.78 秒 |
| bf_lily | 1.56 秒 | 1.07 秒 |
| bf_alice | 1.22 秒 | 0.82 秒 |
| bm_fable | 1.35 秒 | 0.90 秒 |

三条指定原句正常速率，实际使用 am_michael / bm_fable，均完成生成与播放状态周期，无降级提示：

| 完整原句 | Michael 生成/音频秒数 | Fable 生成/音频秒数 |
| --- | --- | --- |
| I realized that learning English could be interesting. | 5.89 / 4.00；重复缓存 0 | 5.41 / 3.70 |
| We must preserve these historical documents for future generations. | 7.19 / 4.97 | 6.93 / 4.75 |
| For all our scientific advances, we still have a lot to learn. | 7.08 / 4.88 | 6.57 / 4.42 |

独立开发页诊断实际显示 Kokoro、bm_fable、en-gb / en、速率1、缓存未命中、未降级、加载0.83秒/生成5.61秒、生成片段1。证明该句为单段推理，不能证明音色优劣。单 Worker 复用，内存缓存按完整文本/声线/速率区分。

## 离线和人工验收限制

模型约92.4MB必须主动确认后下载；缓存与浏览器/来源绑定。运行时本地模型及声音不上传文本。没有 Service Worker，离线仍需本地服务器运行。私密模式、站点清理或配额回收会丢缓存；缓存缺失时会明确显示系统备用原因。

用户明确授权 4174 独立测试地址后完成补充验收：服务器只服务本项目 dist，HTTP 响应确认 `Content-Security-Policy: connect-src 'self';`；词库响应同时包含 `Content-Encoding: gzip`。刷新新测试页后，love 的双地区 IPA、简体释义和正确原形均正常。

刷新清空音频内存后，Fable/love 从已有 CacheStorage 模型重新初始化，加载0.49秒、生成1.31秒、音频0.90秒，完整播放流程结束，无降级提示。禁止外部连接的同一页面中，Fable 对第一条完整句子慢速生成6.73秒、音频4.70秒，重复播放命中内存缓存，生成0秒。完整词卡的原句按钮实际显示“Kokoro · 美音”，Michael 正常速率原句完整播放流程结束，随后设置页确认命中缓存、音频4.00秒。没有物理断开 Wi-Fi；这是页面/Worker 外部连接受 CSP 限制、依赖已缓存模型的离线生成验证，不等同于所有浏览器断网场景。

独立测试页偏好已恢复测试前的 Michael / Emma、默认英音、正常速率，并刷新核对持久化。已有 preserve 手动笔记“保留；保护（手动验收笔记）”、原句和材料来源保持原样，仍为1张词卡/2篇材料；补充测试没有收藏或修改已有记录。390px 视口检查 document 宽度与 scrollWidth 均为390，面板边界12–378，双口音按钮边界29–191及199–361，无水平溢出；结束时恢复默认视口。桌面截图已保存为本任务的独立验收附件。

之前4174访问曾被自动审批要求明确授权而暂停；本轮收到用户针对该地址的授权后才继续。仅操作自动化创建的独立页面，未使用个人 Chrome 或无关网页。独立测试标签页和本轮临时4174服务器完成后关闭，不影响5173开发服务。

无法通过自动化证明自然度、重音正确或无听觉裁切；请在 Mac Chrome 人工试听：进入“数据与设置”，选择三句或测试词，逐个点击 Emma/Lily/Alice/Fable，保存喜好；词卡来源句子选择英音/美音与正常/慢速，对照界面实际引擎。美音既有声音与模型不变，不宣称英音已达到 Google 翻译水平。

尚需在用户 Chrome 人耳完成自然度评估。已有 phonemizer 内嵌 eSpeak NG 的 GPL 来源追溯/未来再分发边界见 SPEECH.md；本次无公开部署或推送，未修改项目整体许可证。
