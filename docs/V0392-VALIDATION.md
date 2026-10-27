# SentenceDock V0.3.9.2：真实画面 OCR、响应与设计交付

日期：2026-10-27。实际起点 **016e13d3a51922c6bdc8548953c0344db1ae0525**，分支 `ui-hints-wip`，开始时工作区干净。V0391、V039、V036 验收、AGENTS、依赖和相关流水线已检查。保留原分支和历史，没有 reset、数据清空、推送或部署。

## 1. 结论与必须保留的边界

修复了一个真实像素链路中可重复的定位故障：**共享整个测试网页时，字幕不一定在视频画面的下半部**。旧搜索和筛选组合漏掉较高的字幕，转而识别下方说明，反复显示不可读。相同测试页的三种尺寸，目标字幕正确识别由 **1/3 → 3/3**，且9.2秒后复查没有重新锁到下方说明。

真实 Tesseract + 原创字幕视频流的串行对照，五条精确匹配句子从画面改变到新行 rAF 的 p95 **2502 → 943ms**。代价是更多有用识别与更高 CPU/RSS；不是 OCR 内核本身快了数倍。112组时间序列、178条完整参考句不变且全部通过。

**仍非全部真实场景通过：** 七条实际 OCR 参考只有5条精确恢复，`I`/竖线及漏首字仍存在。系统 getDisplayMedia 选择器、真实 Chrome 后台节流、实体桌面 PiP 置顶仍待人工；没有用自动授权参数、字符串注入或普通 fixed 面板冒充通过。没有进行声学录音或人耳音色认证。

证据入口：

- [整页像素修改前](V0392-page-frames-before.json)、[修改后](V0392-page-frames-after.json)。
- [同条件旧版](V0392-browser-before-isolated.json)、[新版](V0392-browser-after-isolated.json)、[性能汇总](V0392-PERFORMANCE.json)。
- [原112组实际结果](V0392-sequences-after.json)、[质量统计与每例](V0392-QUALITY.json)。
- [20次生命周期](V0392-lifecycle.json)、[30次PiP与摘句回归](V0392-regression.json)、[并发和3分钟](V0392-load.json)。
- [阅读/键盘/触屏/缩放](V0392-reading-regression.json)、[长文/输入法事件/原生权限探测](V0392-details-regression.json)、[前后视觉](V0392-visual-before.json) / [最终视觉](V0392-visual-after.json)。
- [实际应用的设计规则、许可和代码对应](V0392-DESIGN.md)、[官方读取记录](V0392-SKILLS.json)、[三个独立SD候选](../design/v0392-sd/README.md)。

## 2. 已证实的根因及针对性修复

### 全网页与全屏视频不是相同坐标分布

旧 `capture.ts` 仅搜索 y=40%–95%；`crop-geometry.ts` 又要求英文行 y≥45%。`ocr-test.html` 在1440×1000时字幕约71%，可以找到；390×1000约31%、1440×1600约44%，会漏掉。下方页面说明可能包含英文词，旧位置权重也偏好更低的说明。

本轮不改测试页布局、不匹配测试句答案，使用两条有界搜索带：下部40%–95%和上部10%–55%。候选筛选放宽到18%以上，保留英文数量、中心对齐、行高、置信度和控制文字排除；以候选框内真实像素的p95–p5亮度差辅助排序，降低过强的位置权重。亮度反相不影响该对比值，不生成或修改单词。

首次候选可先用于裁切识别，但必须继续位置稳定确认才显示“锁定”。已有锁时，只有搜索候选落在原ROI才提前结束搜索。代码审查指出最初快捷路径会在6秒复查时锁到下方说明，已修复并新增独立回归；最终三尺寸都保持正确目标。

| 相同的原测试页 | 旧版最终目标 | 新版最终目标 |
| --- | --- | --- |
| 1440×1000 | `She went to the hospital.` | 同句 |
| 390×1000 | 无可靠字幕 / 下方说明 | `She went to the hospital.` |
| 1440×1600 | 无可靠字幕 / 下方说明 | `She went to the hospital.` |

这里分母是**一个字幕句在三种网页尺寸下的目标定位**，不是3条不同语义样本或所有视频覆盖率。

### 端到端余量主要在等待下一次采样

旧例程中裁切Worker p95约44ms、文本处理不足1ms，但画面变化可能等待下一轮2秒采样，之后仍需稳定确认。没有取消稳定策略、另开Worker或只改2秒常量。

新增 `requestVideoFrameCallback`：最多5Hz读取当前真实ROI的96×32缩略像素，仅在变化时唤醒原单Worker循环，至少间隔500ms；忙时仅合并一个待处理标记。500ms预算内到达的变化延后执行，不丢掉唤醒。原2秒完整像素后备、静止帧复用、文本稳定与跨帧状态机全部保留，避免缩略图漏掉小标点后永久不识别。停止取消视频回调、清空临时Canvas，代次检查阻止旧回调污染新会话。

### 生命周期、来源和反馈

V0391已经修复资源503挂45秒及失效Worker恢复，本轮保留全部路径；新增真实初始化进度从宿主传到UI，不把 progress 当初始化完成，也不重置45秒预算。

来源只显示 `getSettings()` 提供的类型和尺寸，未知就明确未知，不猜网页名。“正在共享到此标签页”不被当成源判断依据。状态区区分等待选择、模型加载、初始化、恢复、轨道暂停、后台、不可读、稳定、停止和资源/Worker错误。未知来源不再错误显示“窗口递归”；确实窗口/屏幕共享仍保留必要提醒。原源身份和视觉递归防护继续保留。

## 3. 浏览器图像与权限证据

测试使用本机Chrome156独立临时上下文，只允许本项目loopback地址。整页测试流程是：打开未修改的 `ocr-test.html` → 截取该**自制页面的真实渲染像素** → Canvas视频轨道 → 原生产 `browserCapture`/裁切/真实Tesseract → 原文稳定/拼接/历史/UI。没有把预期字符串注入OCR或历史。

视频轨道在测试页中替代了系统选择器的返回值，因此该结果证明**图像到学习界面链路**，不能证明物理屏幕权限/捕获选择器成功。所有截图仅为本项目原创测试内容，不含私人浏览器或用户学习数据。

另在正常 `/` 页面主动调用一次原生 `getDisplayMedia`，没有自动授权参数：1.4秒内无结果、仍等待选择，关闭了自己的测试上下文，未选择或授权任何屏幕。这进一步说明隔离无头环境不能完成系统选择器验收，而非假装权限已通过。[截图](screenshots/v0392/native-permission-headless.png)

生命周期结果：

- **20次启动/停止**，全部轨道结束。点击到就绪 p50 **415ms**、p95 **420ms**、最大 **421ms**；第一次416ms。每次新Worker，不等于清空操作系统文件缓存后的冷机启动。
- 已加载Worker冻结→恢复5次：点击到新observation p50/p95 **165/165ms**，初始化数不增加；不是物理屏幕响应。
- 初始化时离开到阅读/词库/采集，识别时8轮内部往返：同一有效共享、同一Worker，没有重复授权。
- 本地兄弟标签往返5次、CDP冻结/恢复2.5秒：无错误。无头标签仍报告visible，CDP属于受控生命周期模拟，**不能认证真实隐藏状态节流或休眠恢复**。
- 宿主终止后自动恢复一次；模型503在 **408ms** 明确报资源错并保留原流，恢复资源后在同一授权上手动重试成功。
- 初始化中停止再启动，无迟到错误污染；受控NotAllowedError、刷新、按钮重新授权路径通过。后者是故障注入，不是真实系统拒绝选择器。
- 冻结/恢复、手动ROI、双行和字幕上移、校正/撤销、持续静止字幕与快速序列均经原回归复跑。
- 独立 Document PiP **30开/30关**，子Document存在，共享同一Worker。无头API通过**不等于**实体Mac可见、长期置顶、跨应用窗口认证；未进行PiP重设计。

真实错误源（用户误选另一个标签、自身页、DRM黑屏）、系统轨道切换/最小化/休眠仍需下文人工步骤。单元测试保留并验证自身CaptureHandle、视觉标记、mute/unmute、ended及自动重建上限，未冒充实际系统共享验证。

## 4. 串行真实性能对照

环境：实际设备 **Apple M4 /16GiB**，Chrome156.0.8078.48，Tesseract7，1280×720原创Canvas、相同字体/序列。只读 `git show 016e13d:路径` 重建旧版到忽略的任务目录，旧版4183、新版4181**串行**测试；没有reset工作区。分位数为nearest-rank。CPU/RSS来自本次Chrome进程树1Hz采样，RSS共享页可能重复计数，CPU100%约一个核心，不是全机百分比。

| 指标 | V0391同机重跑 | V0392 | 分母与含义 |
| --- | ---: | ---: | --- |
| 画面变化→新行rAF p50/p95 | 2051/2502ms | **853/943ms** | 各5条精确匹配，排除2条OCR字形错误；不是物理显示响应 |
| 采样频率 | 0.658Hz | 0.836Hz | 29/36次完整采样，包含复用帧 |
| 全OCR吞吐（含定位） | 0.868Hz | 1.375Hz | 37/57次，更多有用搜索而非并行Worker |
| 裁切Worker API p50/p95 | 27.15/43.55ms | 26.09/43.00ms | 16/17次 |
| 定位Worker API p50/p95 | 61.37/72.79ms | 49.74/73.50ms | 21/40次，候选区域分布不同，不声称内核加速 |
| 循环 p50/p95/最大 | 92.8/136.3/149.4ms | 99.2/153.9/161.1ms | 29/36次，新增有界定位带使局部工作略增 |
| 稳定等待 p50/p95 | 501/514ms | 530/551ms | 9/10次，必要稳定确认未取消 |
| 规范化/拼接/去重合计p95 | 0.190ms | 0.215ms | 28/34次，原算法不变 |
| 分发→新行rAF p95 | 1.63ms | 15.35ms | 各7行，含React调度与下一绘制机会，非独立渲染CPU |
| CPU p50/p95 | 5.3/28.7% | 7.7/41.5% | 各43次采样 |
| 进程树RSS p95/最大 | 1430/1438MiB | 1760/1766MiB | 各43次采样，**内存没有降低** |
| 主线程>50ms longtask | 0 | 0 | 本次短窗口，不能泛化所有网页 |

旧/新各一次初始化API **139.65/99.50ms**；核心加载11.66/10.66ms、核心初始化16.41/12.38ms、英文数据78.99/48.09ms、API初始化15.68/14.53ms。每项n=1，不声称初始化普遍提速，HTTP/文件缓存状态未清空。

其余分解见PERFORMANCE JSON：像素读取 p50/p95 0.78/1.91→0.60/2.04ms，宿主PNG编码5.64/9.77→3.87/10.17ms，Tesseract调用40.91/63.04→32.59/65.23ms（37/57次，包括定位/参数设置/图片读取/往返，**不是纯WASM内核耗时**）。ROI裁切p95 22.90→23.99ms。没有另报未测得的WASM内部排队时间；应用保持单任务背压。

结论：本样本中可见延迟改善来自**真实画面变化及时调度和正确ROI**，不是稳定判断削弱或OCR内核神奇加速。仍有约0.5秒稳定窗口与识别时间；没有宣称零延迟。

## 5. 质量、Kokoro并发与有限长测

### 文本质量

原输入、时间戳、期望、pending、finish逐字段对照V0391，保持原样：**112/112组、178/178完整句**。该合成集重复、残片误收录、错合并、过期结果、单词边界错、无依据补词、漏句均0。历史三屏仅形成：

1. `I never thought we would meet again.`
2. `I really wanted to tell you the truth.`

实际OCR七条参考仍为 **5/7**。错误实际输出为 `| never thought we would meet again.`、`really wanted to tell you the truth.`，保留原始证据，不无依据加I。`Children...`尾残片和连续 `Small discoveries...`不产生额外摘录。新ROI没有解决字体字形识别问题，也没有降低真实精确恢复数。

### 发音与OCR并发

本地原有Kokoro量化模型/声线 `am_michael`、`bf_emma`，32次点播，原有4个已授权模型文件仅从本地4181提供，8个模型地址转到本地文件；未下载新模型、改变偏好或请求云端。

| 指标 | Kokoro单独 | 与OCR并发 |
| --- | ---: | ---: |
| 新音频点击→AudioBufferSource.start p50/p95 | 2493/3873ms（n=8） | 2588/3839ms（n=8） |
| 内存缓存相同调度p50/p95 | 0.435/0.585ms（n=8） | 0.395/0.650ms（n=8） |
| 缓存点播新增推理 | 0 | 0 |
| Chrome进程树RSS最大 | 1962MiB | 2110MiB |
| CPU p95 | 198.8% | 243.8% |

OCR单独裁切API p50/p95 **33.23/35.15ms**（10次），并发 **35.41/37.16ms**（9次）；吞吐 **0.454/0.409Hz**。字幕场景含静止复用与资源保护，不能把该调用频率当屏幕采样频率，亦不能声称并发没有影响。样本小、未做统计显著性结论。

上述播放数值**仅JS/播放器调度，非可听首声**。本轮未使用麦克风、系统音频或人耳评估，没有声称声学p95≤100ms或音色更好。声音引擎、缓存、声线与取消机制未修改。

3分钟连续测试：临时历史60、OCR profile120、原文trace60、文本profile120，最终JS heap **19.92MiB**，进程树RSS最大 **2245MiB**，CPU p95 **177%**。未看到历史无界增长；部分阶段有正常预生成和短暂工程命令，不作为严格独占负载或数小时稳定性证明。正常流程外联、Ollama/Qwen请求和应用错误均0；Tesseract估算分辨率的原生日志独立保留。

## 6. UI、交互与真实截图

保留墨绿/米白、原CSS、V038可中断词卡及V037焦点/减动，没有新动画依赖。

- 采集页取消大外框，主操作集中；预览16:9、最高440px、视频contain，CropOverlay仍按实际视频内容坐标映射，不把外部留白裁进ROI。
- 状态、源核对、错误和下一步简洁分层，不把模型错误与发音或Qwen混淆；精细区域与原文证据折叠，错误不隐藏。
- 阅读行长70ch、辅助12px清楚对比；中文列表间距、词头/发音/操作层级微调。字幕历史继续完整句优先、原位编辑与暂存/永久分开。
- 双口音按钮根据真实UI动作显示“设置/准备/播放中”；未启用进入实际声音设置，不自动下载或播放。未准备只调用既有prepareOnly；已授权即使cached快照暂为false也不误要求重新授权。播放/取消仍由原引擎管理。
- 单词/原句入口到声音设置经实际浏览器确认，焦点落在 `#speech-settings`，不只切到页面顶部。
- 原站内图标统一24坐标、1.6线宽、圆端点；仅修book偏心与screen硬角，没有安装Phosphor/Tabler或替换整套库。触屏关闭按钮44px。
- 实际200%缩放发现保存toast会盖住原词：词卡定位计算纳入可见toast占用高度，空间不足时滚到原词而非整句，不改焦点/TTS清理。[修改前真实命中toast](screenshots/v0392/reading-obscured.png)，[修改后原词可见可点](screenshots/v0392/after-card-zoom200.png)，并新增回归。

| 页面 | 修改前 | 修改后 |
| --- | --- | --- |
| 1440阅读/选句 | [前](screenshots/v0392/before-reader-1440.png) | [后](screenshots/v0392/after-reader-1440.png) |
| 桌面完整词卡 | [前](screenshots/v0392/before-card-1440.png) | [后](screenshots/v0392/after-card-1440.png) |
| 390词卡 | [前](screenshots/v0392/before-card-390.png) | [后](screenshots/v0392/after-card-390.png) |
| 320词卡 | [前](screenshots/v0392/before-card-320.png) | [后](screenshots/v0392/after-card-320.png) |
| 桌面采集 | [前](screenshots/v0392/before-capture-1440.png) | [后](screenshots/v0392/after-capture-1440.png) |
| 320采集 | [前](screenshots/v0392/before-capture-320.png) | [后](screenshots/v0392/after-capture-320.png) |
| 390字幕摘录 | [前](screenshots/v0392/before-excerpts-390.png) | [后](screenshots/v0392/after-excerpts-390.png) |
| 窄屏整页ROI故障 | [前](screenshots/v0392/before-capture-390-1000.png) | [后](screenshots/v0392/after-capture-390-1000.png) |
| 高页面ROI故障 | [前](screenshots/v0392/before-capture-1440-1600.png) | [后](screenshots/v0392/after-capture-1440-1600.png) |
| 原生200% | [前](screenshots/v0392/before-zoom200-720.png) | [后](screenshots/v0392/after-zoom200-720.png) |

全部五档阅读、完整/迷你卡、采集、摘录截图在 `screenshots/v0392/`。未用设计稿替代实际应用截图。原生200%截图使用CDP完整视口捕获，避免Playwright原生缩放裁切错误；[旧版toast命中记录](V0392-toast-before.json)保留为明确预期失败，最终阅读回归文件是新版通过结果。

验收：320/390/768/1100/1440px均无横向溢出；outer1440、CSS720、DPR2的真正200%缩放也通过。选句后下一句文档位移0；词卡开合不改变正文文档坐标/宽度；内部滚动时保存按钮位置不变。快速切词外层同一DOM、退出反向不产生重复层；Tab/Shift+Tab/Escape、焦点返回、动态reduced-motion、Touch迷你→完整通过。200%短视口需要卡内滚动读取全部释义，没有隐藏内容。

手动释义收藏→刷新→搜索、复习答案隐藏、删除弹窗焦点圈定/取消返回、阅读位置恢复通过。原OCR回归确认校正/撤销、句子本JSON合并和刷新持久化、临时历史刷新清空。另实际载入200句长文，在五档滚到第60句点词；700ms提示出现/移开关闭，输入法composition事件中Escape不关卡、结束后可关。**输入法是浏览器DOM事件验证，不是实体macOS输入法认证**。无应用或普通控制台错误、无外部请求；预期503故障单独记录。

## 7. 三套原创 SD 候选与授权

[全部情境预览](../design/v0392-sd/index.html) · [总览PNG](../design/v0392-sd/overview.png) · [资产说明](../design/v0392-sd/README.md) · [21个PNG尺寸校验](../design/v0392-sd/render-validation.json)

- **A Soft Monogram**：开放圆润S与稳定D，推荐先评选；符号不限定英语学习。
- **B Sentence / Bookmark**：完整D和分离书签尾，偏摘录阅读。首稿近似P，已修后重新导出。
- **C Dock / Card**：SD位于可停靠知识卡，偏学习工具与多语言资料整理。

每组SVG原稿和1024/512/256/128/64/32/16 PNG均实际生成并校验尺寸。真实Chromium预览含深浅底、所有小尺寸、favicon/导航、中文“拾句英语”/SentenceDock组合和启动情境。情境为明确标注的HTML示意，不声称为Chrome系统栏、Finder或Dock截图；16px时B/C细节较弱，故仍是候选。

SD字形和形状为项目原创几何，不含第三方字体/图片/Logo/脚本/外链；情境文字只使用本机系统字体，未分发字体文件。A/C保留可编辑等比stroke，正式印刷可另展开描边。本轮没有商标/名称全球查重或icns生产包，不能保证商用零风险。

Skills与图标库许可逐项记录于DESIGN/SKILLS文件：Microsoft、UI UX Pro Max、Emil、Logo Design、Misoto、Mac Icon、Phosphor和Tabler核对MIT；Vercel README声明MIT但根LICENSE接口404，明确记录该不完整性、未复制其实现。Misoto限定raster生成，本轮只借鉴一致性规则，按用户要求自行构造SVG，没有冒称运行该生成工作流；没有任何未知脚本/付费图像API/依赖安装。

**正式favicon、主图标、中文/英文品牌均保持原样，候选尚未集成，等待用户选择。** Skill MIT不等于参考商标/字体获授权或新品牌已清查。本轮未擅自给整个项目设置新的代码许可证，词典署名/数据许可未改。

## 8. 修改文件与保护边界

| 文件 | 原因 |
| --- | --- |
| `src/capture.ts`、`capture-browser.ts` | 两带定位、源元信息、有界帧变化唤醒、代次与停止清理 |
| `src/crop-geometry.ts` | 上方字幕候选、真实像素对比、保持稳定锁定 |
| `src/ocr.ts`、`ocr-host.ts` | 真实模型阶段回传，保留已有失败/预算/恢复 |
| `src/capture-status.ts`、`components/CaptureStudio.tsx` | 来源/状态/错误分层，删除重复提示 |
| `src/speech-action.ts`、`components/SpeechNotice.tsx`、`PronounceButton.tsx`、`AccentPronunciation.tsx` | UI动作与真实准备/播放/设置一致，复用既有播放器 |
| `src/App.tsx`、`components/SpeechSettings.tsx` | 声音设置真实跳转和聚焦、版本显示 |
| `src/components/WordPanel.tsx` | 200%缩放考虑toast高度，原词不被盖住 |
| `src/components/Icon.tsx`、`src/experience.css` | 局部图标、行长、层级、预览与触屏尺寸 |
| `package.json`、`package-lock.json` | 仅项目版本号0.3.9.2，依赖及锁定包未改 |
| `src/ocr-benchmark.tsx` | 独立验收入口忽略进度消息的计时结束，记录真实完成 |
| 新3个`tests/v0392-*`、`speech-ui`、`v037-accessibility` | 13个新增回归保护ROI、调度、进度、提示、授权与缩放 |
| 旧full-word-card/reader-tools/word-editor/sequence测试 | 更新有授权的mock与真实动作名称，保留所有词典/收藏/语音断言；仅扩展独立报告标签 |
| `scripts/benchmark_*`、`check_*`、`summarize_v0392.py`、图标生成/渲染 | 保留原始基线，独立本地可复跑验收，不执行第三方安装 |
| README、此报告、PLAN/DESIGN/SKILLS、JSON与截图、`design/v0392-sd` | 真实结果、来源和独立候选工件 |

未修改AGENTS、正式词典/IPA/授权、数据库schema/学习数据、文章分词、字幕拼接去重状态机、Kokoro/ONNX引擎/缓存/声线/取消、Qwen/Ollama、已有正式品牌文件。没有个人学习数据、浏览器Profile、模型文件、dist、node_modules或测试临时目录进入提交。

代码审查发现并修复上方锁定复查、cached快照误门控两项重要问题；回归红绿证据及最终浏览器复查通过。普通验收脚本中的等待/焦点定位错误已修复，没有通过删断言制造成功。

## 9. 自动化结果和复跑

最终全量 `npm test`：**593通过、0失败，78文件**；580历史测试保留，本轮新增13项。`npm run typecheck`通过；`npm run build`通过；Tesseract7本地英文资源与语音资源校验通过；`git diff --check`通过。所有实际浏览器会话为任务自己启动的独立无头Chrome，只访问已确认的SentenceDock本地服务，不连接个人Profile或ChatGPT，不使用桌面全局操作。

```sh
npm test
npm run typecheck
npm run build
python3 scripts/serve_subtitle_benchmark.py  # 仅本机4181，独立终端
# 使用本机已有Playwright路径；不运行安装脚本
export SENTENCEDOCK_PLAYWRIGHT=/Users/liuqinan/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs
export SENTENCEDOCK_REPORT_TAG=V0392
node scripts/check_v0392_page_frames.mjs
node scripts/check_v0392_lifecycle.mjs
node scripts/check_v0392_reading.mjs
node scripts/check_v0392_details.mjs
node scripts/check_v0392_visual.mjs after
node scripts/check_subtitle_regressions.mjs
node scripts/benchmark_subtitles.mjs after
node scripts/benchmark_subtitle_load.mjs
SENTENCEDOCK_SEQUENCE_REPORT=docs/V0392-sequences-after.json npm test
python3 scripts/summarize_v0392.py
```

模型并发基准只读4个既有授权文件，缺少即停止，不会下载。基线脚本 `benchmark_v0392_baseline.mjs` 只读指定Git内容，在忽略目录生成旧构建；最终公平对照分别另存 `*-isolated.json`，不会覆盖历史报告。截图/报告用测试数据，不访问个人数据库。

## 10. 剩余问题及实体 Mac 人工验收

1. **系统共享权限和真实切换未验证。** 无头原生调用未完成选择，不能把Canvas流代替授权证明；也未证明用户先前那一次故障唯一由ROI引起。
2. **I/竖线与漏首字未解决，真实仍5/7。** 不猜补、不自动用AI修词。
3. 端到端p95显著改善仅基于5条精确句的固定序列，新增搜索有CPU/RSS代价；快速动画背景、顶边18%以内、角落字幕、低对比小字、Logo/大段英文UI仍可能需手动ROI。不能保证所有素材自动锁定。
4. 3分钟不足以保证长达数小时稳定；进程RSS不是整机/独占内存；首次初始化样本小且缓存未清空。
5. PiP30次是无头API生命周期，不是实体桌面置顶认证。真实后台节流、睡眠/最小化、实体触屏/输入法仍待人工。
6. 没有物理出声测量或音色自然度认证；本轮仅UI状态修正，未重写TTS。
7. 图标为候选，正式集成/商标查重/原生Mac图标打包未做。

人工流程（由用户主动操作，不交由自动化接管个人Chrome）：

1. 启动 `npm run dev`，在Mac Chrome打开127.0.0.1:5173；字幕学习→自制测试页→主动选择该字幕标签共享。核对真实预览和尺寸，不仅看共享提示条。
2. 首次模型加载时、识别中分别切到字幕源再返回；在应用内部阅读/词库/字幕间往返，确认不重新授权、继续出现摘录。暂停源视频、恢复，再冻结/恢复识别。
3. 测试宽/窄与高页面；字幕框应框住实际英文字幕，手动拖动后自动定位暂停；重新启用再观察。误选其他无字幕画面时应提示不可读，可手动调整或停止。
4. 共享自身页应被Chrome排除或应用阻止；屏幕/窗口误含自身时遵循提示移出应用；DRM黑屏停止，不绕过保护。
5. 点击独立PiP，切到视频看是否保持可见，点词/冻结/关闭并确认主页面继续；API拒绝或不支持时看明确反馈。
6. 主动停止共享、再授权；若资源失败，保留有效流点击重试。确认系统共享指示真正结束。词卡声音先设置、先准备、后播放各动作应一致，不自动下载或发声。

最终本地提交SHA由交付回复提供；本报告、源码、原始测量与候选同一提交。未推送、未部署。
