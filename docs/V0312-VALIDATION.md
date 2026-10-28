# SentenceDock V0.3.12 验收报告

## 基线与范围

- 实际起点：分支 `ui-hints-wip`，HEAD `c76a70943c31f1167f9d8861c4ad5eb2e6ef28e3`，开始时工作区干净。本轮没有丢弃用户修改、重置历史、清空个人数据库、推送或部署。
- 保留墨绿米白主题、SD 图标、导航、Hugeicons、现有音标与声线。没有新增依赖，没有修改 OCR 拼接/去重、Kokoro/ONNX 引擎、Ollama、词典原始资产或 IndexedDB schema。
- 版本更新至 0.3.12。开发会话模型由宿主配置，没有通过工具切换模型或虚称切换成功。
- 实现与本报告一起提交；最终完整 SHA 见交付回复，也可运行 `git log -1 --format=%H -- docs/V0312-VALIDATION.md` 定位。

## 1. 跨标签不可见及返回主页面的实际根因

1. 旧绿色圆球的入口是 **LearningDock 网页内 Portal**；它没有调用 Document PiP。CSS 浮球只能显示在所属页面，无法跟随到 `ocr-test.html`。旧版另有真正的 PiP 按钮，不能把两条路径混为一谈。
2. 圆球内的单词选择回调同时执行 `onReturnToMain`；原生卡还保留“在主页面编辑”。音频未启用时，按钮会派发主页面声音设置事件。这些都是显式返回主页面的路径。
3. 另复现了显示层问题：PiP 默认使用最新完整历史句。历史正确去重近期重复句时，最新历史条目可能仍是上一句；因此画面返回早先字幕后，小窗显示滞后。现在默认跟随当前采集文本，只有用户明确选取历史时才显示该历史。历史拼接、去重、保留上限均未改变。
4. `Hint` 在没有提示显示时仍吞掉 Escape，妨碍外层词卡退出。现在仅在提示待显示/显示期间消费 Escape；关闭状态让外层接收。700ms、触屏及现有提示关闭行为保留。
5. 没有复现“原生 PiP 一打开就关闭”的新生命周期缺陷，不把它当作本轮已定位根因。

## 2. Document PiP 与生命周期

- 字幕页圆球直接在用户 click 调用栈内执行现有 `requestWindow({width:240,height:52})`，不先等待动画或异步查询。标题/可访问名称明确为独立字幕窗。
- 仍复用 `PictureInPictureSession` 的 pending/revision 防护、旧窗口延迟 pagehide 隔离和样式复制；没有通过 z-index、循环 focus、循环重开冒充置顶。
- PiP 内容挂载到原生子 Document。App 内导航只隐藏持续挂载的采集组件；新增 `inlineVisible` 仅控制网页内圆球，避免 Portal 漏到其他页面，**不卸载 PiP/OCR**。
- 标签切换、blur、visibilitychange 不关闭小窗。主动关闭或宿主页 pagehide/真正卸载才释放；关闭后不会偷偷重开。
- 点词、切词、收藏、收起与恢复不新建 PiP、OCR 或 Kokoro。实际 30 次开关期间 OCR 初始化仍为 1 次。主动重启采集和故障恢复另行创建替代 Worker，不能与重复并发初始化混淆。
- 关闭词义后焦点返回对应字幕词；找不到时返回小窗关闭按钮。小窗关闭沿用原有宿主触发控件焦点恢复，不循环激活宿主窗口。
- 不支持/拒绝时，清晰提示并允许“网页内学习面板”降级；这种降级不能跨标签。用户显式重试成功时重置降级面板的局部打开态，避免原生窗与网页面板重复出现；不重建 OCR/语音会话。

## 3. PiP 内直接查词

- 实时字幕可以直接点词，使用点击时的词、句子和来源快照，不伪称已冻结采集。
- 复用正式 `lookupWord`、词形资料、`buildWordPresentation`、来源与缓存、手动笔记优先规则。没有第二份 PiP 词典，没有测试注入释义作为浏览器验收数据。
- 原生卡仅常驻词头、经过验证的原形/词形参考、词性及最多 3 条候选中文义项、关闭和轻量收藏。多个词性保留候选标记，不假称唯一语境义。
- 发音收在折叠入口内，保留原有双口音播放；未启用时本窗提示，不自动跳回主页面下载/设置。播放故障保留真实错误，但移除仅在主页面可执行的声音设置跳转。不修改 TTS 准备、缓存、取消或所有权实现。
- 切词仍用现有异步 active/token 防护；旧查询不能覆盖新词。收藏保留原词、实际来源句与手动记录。
- 实际浏览器 `Children are running beside the river.` → 点击 running：显示 `原形 run · 现在分词`、`v. 候选 · 奔跑`，其他源义项仍为候选；快速 river → Children 原位更新。

## 4. 词库质量与原形

- 没有新增数据源或义项。保留 Wiktionary contributors、CC BY-SA 4.0、现有 NOTICE/版本/追溯记录。OEWN、Simple/English Wiktionary 的原有数据与音标未改。
- 取消“还原义项无条件挤在当前词形词性之前”的排序。明确进行时/完成时等证据仍可优先对应动词；没有证据时保留当前 lexical noun/adjective，其他原形义项不删除。不为示例词写特例或虚构频率。
- 提供统一的原形建议：可验证屈折关系或已经验证的纯原形引用才用于新收藏；同形名词/形容词存在且句法不确定时显示词形参考，保留原词。已有用户编辑原形不重写。同一词在一句中重复、又没有点击位置证据时不强行采用原形；原形字段只保留统一展示模型这一处异步完成后的建议入口，防止旧回调互相覆盖。
- 中文主释义桌面 16–17px、窄屏 17px、PiP 15px，字重 400。首次截图发现窄屏旧 media rule 仍覆盖到 19px，已修正并重新截图，未全局缩小字体。

### 当前真实覆盖

复用 V0.3.11 的 150 个开发审核样本：130 个真实词/短语、10 个故意构造的缺词、10 个手动笔记。不是 CET 全量词表或随机人群样本。

| 检查 | 本轮结果 |
| --- | --- |
| 真实样本有中文 | 127/130（97.69%），与上一轮相同 |
| 未收录安全返回 | 10/10 |
| 手动笔记原文保留 | 10/10 |
| 原义项集合/来源与上一轮比较 | 150/150 不变，只有顺序变化 |
| 真实资产词形关系 | 24/24 |

24 个词形：running、learning、studies、studied、went、understood、written、children、women、men、feet、teeth、better、best、bought、took、gave、spoken、driven、eaten、making、loved、reads、realized。该结果不代表所有英语词形 100% 正确。

仍缺 `get over`、`as well`、`zeugma`。本轮只读检查现有来源时，present 的某份中文页混合未标注词性，as well 未找到可靠页面，未贸然打包。没有用 Qwen/Ollama 或商业词典补造。

没有把旧开发语义审核分数套用到新排序。无上下文的 understood 可能先显示合法形容词义，running/learning 可能先为名词；完整候选保留，不能宣称当前句义已确定。排序仍受源数据及有限句法证据限制。

原始 150 例输出：[V0312-quality.json](V0312-quality.json)，结构比较：[V0312-quality-summary.json](V0312-quality-summary.json)。

## 5. 真实隔离浏览器验收

环境：本机 Apple M4 / 16 GB，Chrome 156.0.8078.48、Node 22.23.2。Playwright 启动全新临时无头 Chrome Context，无个人 Profile，无桌面全局鼠标键盘。仅本项目 `127.0.0.1:4186`，远程请求 0、Ollama 请求 0、页面错误 0。

### 输入、授权与能力边界

专用 `cross-tab-test.html` 展示明确测试说明，必须点击“打开本地字幕页并允许测试 Canvas 传输”。A 打开 B=`ocr-test.html`，仅将 B 的自制 Canvas.captureStream 交给**测试入口**的 getDisplayMedia 夹具；静止画面持续提交同一画布帧，停止轨道同步清理重绘定时器。此举既不获取桌面像素，也不绕过正式页面的共享授权。正式 `/` 的 getDisplayMedia 完全不改。

因此本轮实际覆盖：B Canvas → MediaStream/video → ROI → 本地真实 Tesseract Worker → 正式字幕状态 → 原生 Document PiP → 正式词典 → 收藏与刷新。**系统屏幕共享选择器/真实视频授权没有自动验证**，不把 Canvas 夹具说成已完成系统授权。

### 通过的浏览器场景

- A 由圆球创建真实 PiP，收到 enter，`documentPictureInPicture.window.document` 含 `.pip-root`。
- B bringToFront 后 hasFocus=true、visibility=visible，切换 B 字幕，真实 OCR 在原生 PiP 更新；点击 running 未增加 A 的 focus 事件，也没有主页面编辑入口/路由跳转。
- running → river → Children 快速切词；关闭释义/键盘 Escape 返回字幕；Tab/Shift+Tab、收藏单词及句子、冻结后 B 换帧保持旧句、恢复后更新。
- 收起/展开、主动关闭/重开、App 内跳到阅读空间仍保持原生会话；重复字幕能回到当前画面，不被历史去重钉在旧句。
- 30 次真实 PiP 开关，未额外初始化 OCR；停止轨道全部 ended，采集重启通过；终止真实 OCR Worker 的故障夹具触发替代 Worker 恢复；自制双行长字幕显示并可滚动。
- 收藏单词在刷新后仍在正式词库；宿主 pagehide 关闭子窗；不支持 API 的浏览器能力夹具显示明确网页内降级。
- 320/390/768/1100/1440px 的简义、完整词卡、采集页；没有横向溢出。系统 reduced-motion 场景通过。原生 Chrome 200%：CSS viewport 720px、DPR2，没有横向溢出，补充词卡滚动后截图。

实际尺寸（内容区 / 外窗，含 Chrome 固定标题栏）：

| 状态 | 内容区 | 外窗 |
| --- | --- | --- |
| 首开收起 | 240×52 | 240×86 |
| 展开 | 320×220 | 320×254 |
| 再次收起 | 240×66 | 240×100 |

尺寸是浏览器本次实际允许值，不承诺任意尺寸/坐标或隐藏原生标题栏。网页圆球仍为原有圆形紧凑入口。

源 B 点击下一句到 PiP 出现 running 的单次观测为 **813 ms**，包含事件、采集/OCR及可见文本等待；不是 fps、p95、出声时间或长期性能承诺。本轮没有下载模型、重跑声学/TTS 性能基准或宣称人耳音色验证。

### 真实截图

这些是分别截取的本地目标页面/原生 PiP 内容，**不是同时可见的 macOS 桌面截图，也没有拼接伪造置顶效果**。

- [B 测试页在前台](screenshots/v0312/source-b-front.png)
- [原生收起态](screenshots/v0312/pip-minimized.png) / [展开态](screenshots/v0312/pip-expanded.png) / [再次收起](screenshots/v0312/pip-collapsed.png)
- [PiP running 真实词义](screenshots/v0312/pip-running.png) / [快速切词 Children](screenshots/v0312/pip-fast-word.png) / [双行长字幕](screenshots/v0312/pip-long-subtitle.png)
- [320px 完整卡](screenshots/v0312/full-320.png) / [390px](screenshots/v0312/full-390.png) / [1440px](screenshots/v0312/full-1440.png)
- [200% 缩放](screenshots/v0312/full-zoom200.png) / [200% 滚动后](screenshots/v0312/full-zoom200-scrolled.png)
- [不支持 API 的网页内降级](screenshots/v0312/unsupported-fallback.png)

完整实测记录：[V0312-browser.json](V0312-browser.json)。

## 6. 自动测试、差异和文件

- `npm test`：**94 个文件、690/690 通过，0 失败**，相对起点新增 16 项。覆盖实时字幕/历史分离、24 个词形、名词不被强制改根、词义竞态、原生入口、拒绝/降级、标签生命周期、小窗语音未启用不跳转、Escape，保留原有 OCR、PiP、双口音缓存/取消、词库/复习/JSON/IndexedDB 等既有回归。
- `npm run typecheck`：通过；`npm run build`：通过，包括本地 Tesseract/语音资源校验；`git diff --check`：通过。
- 测试中的 jsdom `window.scrollTo` 未实现提示是既有模拟环境提示，不是浏览器控制台错误。浏览器本轮记录 error 为 0。
- 红→绿证据：新实时回归先复现第三帧重复句仍显示第二句；新 Hint 回归先复现空提示吞 Escape；修复后对应测试及真实 B 切回旧字幕通过。初次 Canvas 夹具不持续提交帧导致 video.play 等待，修复仅位于测试入口。第一次收紧原形建议导致旧 realized 收藏测试失败，已恢复“纯已验证原形引用”回退，不删除或降低原测试。最终全量还捕获 `I saw a saw.` 的原形误归类，已保守保留原词/候选并集中字段更新，未把两次同词猜成同一种用法。

修改分组：

- `src/App.tsx`：显示当前字幕与显式历史分离；网页圆球可见性；版本。
- `FloatingLearning/LearningDock/SubtitleSentence/MiniWordCard`：真正 PiP 入口、实时窗内查词、紧凑义项、轻量收藏、降级。
- `PronounceButton/AccentPronunciation/SpeechNotice`：仅 UI 层未启用提示留在当前小窗；引擎不变。
- `Hint`：空提示不吞 Escape。
- `word-presentation.ts`、`meaning-ranking.ts`、`WordEditor.tsx`：验证原形、当前词形词性排序和展示，手动内容不覆盖。
- `pip.css`、`word-card.css`：固定小窗内可滚动义项、中文 15–17px；主题不变。
- `cross-tab-test.html`、`src/cross-tab-test.tsx`、`vite.config.ts`、`scripts/check_v0312_browser.mjs`：明确隔离的本地测试输入、真实跨标签/原生 PiP 驱动；不影响正式共享 API。
- `tests/*` 新增/调整、本报告与 JSON/截图；`package.json`/lock 仅版本，依赖不变。

## 7. 未验证限制及 Mac Chrome 手动验收

1. 无头 Chrome 可以验证真实原生 PiP Document、尺寸、生命周期、内容及前台测试页，但不能证明 macOS WindowServer 中“视频页与 PiP 同时肉眼可见”、跨普通应用窗口的置顶层级、原生全屏 Space 或系统保护窗口。本轮没有这些 OS 合成截图；不能标为通过。
2. 不自动操作个人 Chrome 或系统录屏选择器。用户需在 Mac Chrome 亲自完成真实 getDisplayMedia 授权/拒绝、其他视频标签页及普通窗口置顶；不承诺 DRM 内容可用。
3. 本轮没有增加中文覆盖率，3 个缺词仍明确返回缺失；无独立真人语义评分。已有义项排序仍可能不符合特定语境，不自动认定唯一含义或读音。
4. 浏览器真实播放音色、声学延迟、长期 OCR+Kokoro 并行 CPU/内存未在本轮重新测试；相关引擎未修改，适用自动回归通过不等于这些实体测量通过。

人工步骤（用户自行操作独立测试窗口即可）：

1. 在项目启动 `npm run dev`；A 打开 `http://127.0.0.1:5173/`，B 打开同源 `/ocr-test.html`。
2. A 进入字幕学习，主动共享 B；暂停 B 轮换并切到 running 场景。
3. A 点击绿色圆球，确认出现 Chrome 原生 PiP 标题栏；展开后切回 B，确认 B 与小窗同时可见。
4. 在小窗点 running，检查中文/词性/run，不返回 A；点 Children，再关闭释义；收藏，冻结/恢复，B 切字幕，验证同步。
5. 收起、展开、关闭、重开，A 切阅读页仍不丢会话；停止共享应显示未共享，且无需再次捕获就可以查已显示词。
6. 用户自行切普通 Chrome 视频标签/普通浏览器窗口验证置顶；全屏 Space 不作保证。关闭 A 应同时关闭小窗；返回 A 词库确认收藏和手动笔记。
