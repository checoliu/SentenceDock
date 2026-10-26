# V0.3.8 第一阶段：实际交付与验收

2026-10-26 至 2026-10-27。基线 `94e8e39ae98682f62393e284ee9aecacb2a234c1`，当前分支 `ui-hints-wip`。开发助手验收，不宣称独立真人认证。

## 完成范围与设计依据

完整改造阅读页、完整词卡、迷你卡及其导航/反馈；第二阶段的词库、设置、复习专门重设计未启动。公共导航与按钮随本轮视觉规范统一，原有页面功能保留。没有安装任何依赖或执行第三方安装脚本。

七项实际读取的官方技能、固定版本、许可证和逐项设计决策见 [V038-DESIGN.md](V038-DESIGN.md)。落实了 Emil 的高频操作不等待动画、可中断 ease-out、transform/opacity 性能原则，Apple 的并列检查区与清楚层级，以及 Vercel 的焦点、触控、就近真实错误反馈。未照搬品牌、图标、素材或具体布局。

- 阅读：米白纸面、舒适英文排版、顶部材料切换、紧凑分段导航。桌面查词列一直预留，点词不挤窄正文。阅读模式/材料切换保留会话阅读位置，最多 64 条，不写入学习数据库。
- 词卡：突出单词和中文，双口音并排；内容独立滚动，收藏/保存始终在底部。原有 IPA、全部义项、原句、来源、手动笔记及拓展保留，次要内容仍可展开。
- 连续交互：快速切词保持外层 DOM；160ms 入场可打断，120ms 退出不延后真实 React 卸载和音频清理。仅不可交互、无重复 ID 的画面退出，重开立即清理。快照保留滚动位置和当前编辑内容。
- 反馈：按下状态即时，收藏完成以真实保存结果更新；等待时防重复提交。失败在保存区提示并保留输入，支持重试。输入法 Escape 不误关词卡。
- 窄屏：顶部品牌、底部导航；学习页避开安全区和导航。原句能放下时整句定位到词卡上方，长句至少保留所点单词可见可点；没有声称手机打开词卡完全不滚动。

## 前后截图

使用相同自制英语材料和相同临时学习记录，在修改前实际运行基线后拍摄，再对最终构建拍摄。没有使用生成图、合成截图或私人页面。

| 视口 | 修改前 | 修改后 |
| --- | --- | --- |
| 1440px | [阅读](screenshots/v038/before-reader-1440.png) · [词卡](screenshots/v038/before-card-1440.png) | [阅读](screenshots/v038/after-reader-1440.png) · [词卡](screenshots/v038/after-card-1440.png) |
| 390px | [阅读](screenshots/v038/before-reader-390.png) · [词卡](screenshots/v038/before-card-390.png) | [阅读](screenshots/v038/after-reader-390.png) · [词卡](screenshots/v038/after-card-390.png) |
| 320px | [阅读](screenshots/v038/before-reader-320.png) · [词卡](screenshots/v038/before-card-320.png) | [阅读](screenshots/v038/after-reader-320.png) · [词卡](screenshots/v038/after-card-320.png) |

桌面最终词卡：

![最终阅读与词卡](screenshots/v038/after-card-1440.png)

[390px 最终词卡](screenshots/v038/after-card-390.png) · [320px 最终词卡](screenshots/v038/after-card-320.png) · [真实失败注入后的提示](screenshots/v038/after-save-failure-390.png)。词库/设置的 [基线词库](screenshots/v038/before-library-1440.png)、[当前词库](screenshots/v038/after-library-1440.png)、[基线设置](screenshots/v038/before-settings-1440.png)、[当前设置](screenshots/v038/after-settings-1440.png) 仅证明公共样式与原功能保留，不作为第二阶段完成声明。

## 真实交互逐帧证据

本地隔离页通过 Chrome `Page.startScreencast` 捕获 63 张原生画面，选取 26 张供快速复核；没有录音。实际受信任 click 时间与 native frame swap 时间分别保存。

- [全部原生帧 ZIP](V038-interaction-frames.zip)（包含 timeline.json）
- [完整时间线与帧元数据](V038-interaction-frames.json)
- 以下为操作后的首张选取画面；接收时间含录制开销，不是点击首帧或声学延迟。

| 受信任点击时间 | 操作 | 选取画面 |
| --- | --- | --- |
| 134ms | 学习单词 interesting | [frame-001.jpg](screenshots/v038/frames/frame-001.jpg) · 接收 163ms |
| 215ms | 学习单词 English | [frame-006.jpg](screenshots/v038/frames/frame-006.jpg) · 接收 239ms |
| 281ms | 学习单词 preserve | [frame-010.jpg](screenshots/v038/frames/frame-010.jpg) · 接收 305ms |
| 597ms | 关闭单词卡片 | [frame-014.jpg](screenshots/v038/frames/frame-014.jpg) · 接收 624ms |
| 648ms | 学习单词 interesting | [frame-017.jpg](screenshots/v038/frames/frame-017.jpg) · 接收 671ms |
| 866ms | 收起学习面板 | [frame-018.jpg](screenshots/v038/frames/frame-018.jpg) · 接收 899ms |
| 1033ms | 展开迷你学习卡 | [frame-027.jpg](screenshots/v038/frames/frame-027.jpg) · 接收 1055ms |
| 1068ms | 收起迷你学习卡 | [frame-028.jpg](screenshots/v038/frames/frame-028.jpg) · 接收 1070ms |
| 1100ms | 展开迷你学习卡 | [frame-030.jpg](screenshots/v038/frames/frame-030.jpg) · 接收 1103ms |
| 1312ms | 展开完整学习 | [frame-041.jpg](screenshots/v038/frames/frame-041.jpg) · 接收 1337ms |
| 1547ms | 收藏到我的词库 | [frame-052.jpg](screenshots/v038/frames/frame-052.jpg) · 接收 1572ms |
| 1750ms | 关闭单词卡片 | [frame-054.jpg](screenshots/v038/frames/frame-054.jpg) · 接收 1781ms |

迷你卡打开至收起 **35ms**，收起至重开 **32ms**，均短于对应 160/120ms 动画；退出快照滚动偏移 **794 → 794px**。快速切词时验证外层引用不变、仅有一张真实词卡，无叠加交互层。

## 隔离浏览器与布局/键盘验收

只连接本任务创建的独立临时 headless Chrome 156.0.8078.48，只允许 `http://127.0.0.1:4180` 的项目构建；所有其他请求阻断。未连接个人 Profile，未操作 ChatGPT、用户标签页或桌面焦点。各 context 的学习记录由本任务在页面内创建，没有访问或清空个人 IndexedDB。

| 视口 | 文档宽 / 视口宽 | 选句后下一句位置变化 | 保存区 | 第一条中文 | 键盘/焦点 |
| --- | --- | --- | --- | --- | --- |
| 1440 | 1440 / 1440 | 0px | 可达 | 首屏可见 | 通过 |
| 390 | 390 / 390 | 0px | 可达 | 首屏可见 | 通过 |
| 320 | 320 / 320 | 0px | 可达 | 首屏可见 | 通过 |
| 768 | 768 / 768 | 0px | 可达 | 首屏可见 | 通过 |
| 1100 | 1100 / 1100 | 0px | 可达 | 首屏可见 | 通过 |
| zoom200 | 720 / 720 | 0px | 可达 | 需在内容区滚动 | 通过 |

200% 为临时专用 Profile 的原生页面缩放：外窗口 1440px、CSS 视口 720px、DPR 2、visualViewport.scale 1；并非简单截一张放大图片。该高度下中文需要在内容区滚动，保存和关闭入口可达。

实际操作覆盖：鼠标点词/切词/关闭、320px 触屏点词和迷你卡中断、Tab / Shift+Tab / Enter / Escape、完整→迷你→完整→关闭后焦点返回、动态 reduced-motion 开关、页面/材料返回位置（120→120px）、词卡内滚动、保存与刷新/词库搜索、删除确认取消及焦点、复习答案不提前显示、字幕捕获入口、缺少模型时真实启用提示。删除实际数据处理、OCR/PiP/TTS/备份由现有自动回归保护。

保存失败单独注入一次临时 `words.put` 异常：手动释义保留、警告可见、重试成功。最终视觉检查发现 `overflow:hidden` 可被浏览器聚焦滚动，改为外框 `overflow:clip`，防止标题和底部操作区离开视野；实际断言外框 scrollTop=0、标题在框内、页脚贴底。页面错误 **0**、控制台错误 **0**、外网请求 **0**。

## 实测性能与边界

同一设备、Chrome、1440×1000 视口、相同词条序列，各 24 次实际指针点击；先预热离线词典，没有模型推理/下载。修改前在基线构建运行，修改后在最终构建运行。测试、构建、截图与性能计时顺序执行，避免并行污染。

| 指标 | 修改前 | 修改后 |
| --- | --- | --- |
| 点击→首个正确可见词卡 rAF，p50 / p95 / 最慢 | 13.63 / 15.21 / 16.82ms | 13.99 / 15.49 / 16.63ms |
| rAF 间隔，p50 / p95 / 最慢 | 16.66 / 16.67 / 16.67ms | 16.66 / 16.67 / 16.67ms |
| ≥50ms 主线程长任务（测量窗口内） | 0 | 0 |
| 无近期输入的 layout shift 累加值 | 0.001174 | 0.000000 |
| JS heap 单次快照 | 90.82MiB | 91.11MiB |

这不是 TTS 首声测试，也不是物理显示器出帧计时。24 样本中 p95 的变化不足以证明更快；本轮不把动效包装成性能提升。主要改善是布局稳定与不中断操作。堆内存受 GC 影响，单次快照不能证明内存降低或无长期泄漏。

独立原生逐帧记录中，三个实际入场窗口共有 25 个 frame swap 间隔，p50 / p95 / 最慢 **16.666 / 16.667 / 16.667ms**，约 60Hz 的浏览器合成画面更新节奏。定义核对了 [Chromium DevTools 协议](https://chromedevtools.github.io/devtools-protocol/tot/Page/#type-ScreencastFrameMetadata)。录制有开销，不能认证实体显示器/手机 FPS。另一个 trace 的 DrawFrame 包含无变化不重绘的空闲间隔（最终 p95 82.98ms），不能把这个整体间隔误报为动画掉帧；DroppedFrame 事件 0 也不是物理屏幕绝无掉帧的证明。

桌面同一材料打开词卡前后正文宽度：基线 **680→602px**，最终 **666→666px**。390/320px 的原实现滚动 **1125/1282px** 到正文之后的词卡，最终为定位源句滚动 **408/444px**；正文的文档坐标、宽度不变。含近期输入的 layout shift 总和 4.385198→0.102224 仅原始诊断，不是 Core Web Vitals CLS 分数。所有原始样本、尺寸和错误数组见 [V038-MEASUREMENTS.json](V038-MEASUREMENTS.json)。

## 自动验证与代码审阅

- `npm test`：**66 个文件、418 项通过、0 失败**；基线 407 项，新增 11 项。没有删除旧测试以制造通过。
- `npm run build`：成功；其中 `npm run typecheck` 对应用及语音配置执行两组 `tsc --noEmit`，均成功。
- 本地 OCR 资源 Tesseract 7.0.0 / core 7.0.0、eng 校验通过；语音资源/许可证校验通过。没有为 UI 验收下载模型。
- 新回归覆盖中断、快速切词、键盘即时、动态减动、IME Escape、快照滚动/值与立即 React 清理、实际等待保存/防重提交/失败保留输入、会话阅读位置。原有发音、缓存、取消、OCR、PiP、词典、多义词选择、学习持久化、复习、JSON、AI 隔离测试保留。
- 只读复核发现的快照滚动和 IME 问题已修复；再次复核无阻塞项。最终 `git diff --check` 通过。无新依赖、AGENTS.md 改写、模型或数据文件改动。

## 实际修改文件

| 文件 | 原因 |
| --- | --- |
| `src/experience.css`（新增） | 独立 V038 视觉层；稳定桌面查词列、移动底部页、排版、双口音、按钮、减动与触控，外框不可滚动。 |
| `src/ui/surface-motion.ts`（新增） | 可中断 WAAPI 与短时 inert 退出快照；业务立即完成，资源及时清理。 |
| `src/App.tsx` | 视觉作用域、空查词区、会话阅读位置。原数据与条件挂载保留。 |
| `src/components/Reader.tsx` | 材料选择在顶部，帮助按钮可见且可聚焦，原分词/句子 ID 不变。 |
| `src/components/WordPanel.tsx` | 源句定位、焦点恢复、减动、IME 安全、外框动效。 |
| `src/components/LearningDock.tsx` | 消除动画期间输入锁，迷你/完整间键盘连续交互。 |
| `src/components/WordEditor.tsx` | 内容滚动与固定保存区，真实等待/失败/重试；保存载荷不变。 |
| `src/components/AccentPronunciation.tsx` | 仅精简可见读音警告，详细依据保留；播放器调用与生命周期不变。 |
| `src/main.tsx`、`src/capture-test.tsx`、`index.html` | 加载视觉层、主题色、安全区与允许缩放。 |
| `tests/v038-interactions.test.tsx`、`tests/v038-save-feedback.test.tsx`（新增） | 交互/清理与保存反馈回归。 |
| `tests/learning-dock.test.tsx`、`tests/ui.test.tsx`、`tests/v037-accessibility.test.tsx` | 更新立即响应的预期、会话位置和真实焦点准备，保持旧覆盖。 |
| 本报告、设计文档、测量 JSON、截图、逐帧包、Emil MIT 文本 | 可复核设计与真实证据、来源许可。 |

## 剩余事项与人工验收

- 词库、设置、复习的专门视觉/信息架构升级属于第二阶段，本轮未声称完成。
- headless Chrome 不替代实体手机、VoiceOver 人工朗读、实体屏幕动态流畅度和用户审美评价。建议 Mac Chrome 亲自体验“阅读→连续点词→收起→迷你展开→关闭”，手机查看输入法/软键盘与安全区。
- 本轮没有重测真实模型推理、物理声学延迟/音质、授权共享真实画面的 OCR 帧率或原生 PiP 持续窗口。相关核心实现未改，自动回归通过，但这些不能标为本轮真人验收通过。
- 原有词典语境/同形异音不确定提示保留，没有用视觉简洁掩盖错误或删减义项；数据、来源、手动笔记不变。
- 保留既有 package.json 版本号，未为 UI 工作改变依赖锁；页面原版本标记并非本验收报告版本。

提交仅保存在本地当前分支，不推送、不部署。不变更个人浏览器及学习数据。
