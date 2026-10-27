# SentenceDock V0.3.10.1 验收报告

## 实际基线与范围

- 分支 `ui-hints-wip`，开始时 HEAD `99a04dbe50ec8281340abc20435f4736215fe32a`，工作区干净。没有重建项目、reset/revert、清理学习数据库、推送或部署。
- 本轮固定目标为用户提供的 [HTML/PNG](../design/v03101-reference/)，不是以其他 App 为设计模板。原参考文件未修改。
- 旧网页墨绿/米白、全局字体、导航、已确认 SD PNG/favicons 保留。新增 `word-card.css` 只定向改完整词卡及共享 disclosure 图标。
- [30个文件 SHA 对照](V03101-integrity.json)：原主题 CSS、正式品牌 PNG、词典、数据库、OCR/拼接、音色/参数/缓存、点词提示、WordPanel及原动效代码逐字节不变。`speech/player.ts` 仅模型下载准备状态/授权竞态及关闭时取消，不改推理与播放缓存实现。

## 词卡交付

固定层级已实现：顶栏 → 收藏状态 → 大词头 → 实际原形/词形 → 并列美音/英音 → 本地发音准备 → 中文释义 → 默认展开例句 → 更多学习 → 独立收藏底栏。

- 中文按既有可靠词性分组，保留全部义项；首屏每组先展示3项，其余可展开。没有重写词库或推断唯一语境。
- 逐义项「选用」及同等交互彻底删除。历史选择仍作为已保存释义保留；手动修改、原句/原来源、复习次数及到期信息维持原保存语义。仍可在「更多学习」编辑释义和状态。
- 单口音只显示一组优先IPA，实际声线仍由用户各自美/英偏好决定。无可靠地区IPA就显示暂无音标；无TTS猜音标、共用口音或复制另一个地区IPA。
- 例句默认展开、点击词高亮；换词重新展开。学习原句优先，无原句时使用真实词典例句。中文翻译只在有匹配数据时显示；不复制静态参考中的示例翻译。
- 「更多学习」保留英文、其他例句、词形/拓展、语速、原句朗读、编辑及资料入口；多义缩写即使无唯一原形也保留展开，空资料不生成空栏目。
- 来源标题/记录、IPA出处、词典版本及CC BY-SA等归属集中至「数据与设置 → 资料与来源」。词卡只有短入口，进入后聚焦来源区域，保留当前词条、原句、旧收藏关联和可展开原始索引记录。全局未选词时不生成空查询链接。
- 独立滚动体与固定底栏分开；滚动到底或键盘聚焦最后操作时不被收藏按钮覆盖。没有新增词卡业务状态或数据库迁移。

## 本地发音自动准备与实测

完整词卡的首次下载在卡内明确说明：约92.4MB Kokoro模型、Hugging Face来源、另约28MB本地运行文件，文字不上传。必须主动允许；不要求先去设置。独立的自动下载许可为ask/allow/deny，保留现有引擎、声线、同意状态与preload开关。

- 已缓存模型直接复用；已启用并允许自动准备、且preload未关闭时，缺失模型才可自动补齐。系统引擎、未授权、拒绝及取消均不绕过。
- 复用一个全局下载控制器；快速换词及共享模块不重复下载。进度来自既有真实字节回调；截图百分比来自实际下载，参考42%没有作为假状态复现。
- 暂停会取消当前请求，保留已完整校验的文件；不承诺单个未完成大文件的HTTP断点续传。失败锁存，主动重试才恢复。
- 下载完成不再调用会停音的偏好setter；不把较新的播放phase重置成idle。期间用户改为系统引擎/撤销同意时，旧下载不得重新启用Kokoro。
- 后台只准备不播放。只有两种口音的实际AudioBuffer均就绪才显示「本地发音已就绪」；模型缓存本身不等于音频就绪。
- 已有模型、ONNX、音色、正常/慢速、缓存键、持久缓存、取消/播放所有权保持。关闭页面取消下载并沿用资源清理。

设备核对：Apple M4，17,179,869,184 bytes（16GiB）统一内存；隔离Chrome156.0.8078.48，Node22。四个已存在模型文件由本任务loopback服务提供，浏览器对固定Hugging Face文件URL的请求仅302到本地，没有真实外网模型下载、付费服务或上传。

最终一轮真实模型记录（单次功能验收，**不是大样本性能基准**）：

| 项目 | 实测 |
| --- | --- |
| 允许下载到running双音准备完成 | 8,568.00ms，含测试服务有意限速、本地缓存校验和实际推理 |
| Worker模型初始化 | 640.81ms，n=1 |
| running美音af_heart生成 | 1,466.78ms，33,000个PCM样本，非零信号 |
| running英音bf_emma生成 | 901.70ms，21,600个PCM样本，非零信号 |
| 已准备美音点击→AudioBufferSource.start | 2.72ms，n=1，新增推理0 |
| 已准备英音点击→AudioBufferSource.start | 1.63ms，n=1，新增推理0 |
| 页面重新打开 | 0次模型文件请求，0次文本推理，从持久音频恢复；仍可单次缓存模型warm |
| 断网缓存点播 | 浏览器offline状态下成功进入播放，不重新推理 |

上述点击时间是浏览器播放器调度，**不是扬声器实际首声、人耳听感或p95**。未使用麦克风/系统音频捕获，没有声学回环或本轮音色盲测；不宣称首声≤100ms或音质更好。正式Kokoro声音未替换。没有为了UI任务重新做完整TTS性能或CPU/内存基准。

[真实模型/缓存/交互记录](V03101-browser.json) · [失败503注入、实际取消、重试与离线记录](V03101-download.json)。故障503是模拟；真实下载代码、缓存、生成与播放在浏览器中运行，不拿mock当真实模型结果。

## 图标与依赖

用户明确授权后安装官方两个免费包，禁用安装脚本：`@hugeicons/react@1.1.10`、`@hugeicons/core-free-icons@4.3.5`。实际核对MIT、React peer、维护仓库与导出，npm审计0漏洞。没有Pro、CDN、Phosphor/Iconoir额外依赖，也没有重绘SD图标。

23个语义图标统一为Free Stroke Rounded；保留Icon API、按钮回调与aria-label。原生details/summary使用SVG chevron，仍可Enter/Space操作；移除旧字符三角及外链装饰字符。图标MIT全文随构建放入`/licenses/`，设置可访问。原生表单控件与OCR框几何不是第三方图标替代对象。

[完整映射、许可、备选排除和unpacked size](V03101-ICON-MAPPING.md)。Core约80.4MB是开发安装体积，未整包打入页面；使用命名导入tree-shaking。全体`dist/assets`中JS/CSS（包含原有Worker/实验页，不含模型、WASM、词库或PNG）基线2,950,885 bytes / gzip1,181,623；最终2,980,394 bytes / gzip1,189,775；增加29,509 bytes原始、8,152 bytes gzip。不是把80MB包当成用户网页负载。

## 实际应用的设计技能

只读获取官方/指定仓库，没有运行安装器；用户固定参考优先于技能里的通用审美建议。

| 实际读取/应用 | 对应决策 |
| --- | --- |
| [Microsoft frontend-design-review](https://github.com/microsoft/skills/blob/main/.github/skills/frontend-design-review/SKILL.md) | review模式检查任务/可用性/视觉三层，单一主CTA，真实加载与失败反馈；不采纳其创意改色建议 |
| [valewnrt dashboard-design](https://github.com/valewnrt/design-skills/blob/main/skills/dashboard-design/SKILL.md) | 信息优先、分组、渐进展开、稳定间距；不引入仪表盘布局或改变全局字体 |
| [Hugeicons SKILL](https://github.com/hugeicons/hugeicons/blob/main/skills/hugeicons/SKILL.md) | 验证真实命名导出、统一stroke/currentColor/语义、免费版、tree-shaking与MIT |
| [Emil apple-design](https://github.com/emilkowalski/skills/blob/main/skills/apple-design/SKILL.md) | 参考图限定的字体层级、紧凑操作、完整内容、温和边界；不复制Apple具体界面 |
| [Emil review-animations](https://github.com/emilkowalski/skills/blob/main/skills/review-animations/SKILL.md) | 高频点词和键盘即时响应；不新增装饰动画，不等待动画清理资源，保留减动与已有表面连续性 |
| [Vercel web-design-guidelines](https://github.com/vercel-labs/agent-skills/blob/main/skills/web-design-guidelines/SKILL.md)及当前guidelines | 语义按钮、标签、原生disclosure、可见焦点、错误反馈、底栏不盖住焦点 |
| Product Design image-to-code/QA | 只按用户HTML/PNG实施、真实同尺寸浏览器对照，不用新mockup替换目标 |
| 本地React review、verification-before-completion | 检查effect清理、下载单飞、偏好竞态、命名导入和新鲜测试证据 |

## 浏览器与自动化验收

- 基线：614/614，82文件；最终：**638/638，87文件，0失败**。新增24项词卡/例句、来源、图标、下载授权及竞态测试；旧测试只更新被明确删除的UI操作或文案，保存、来源、手动优先、同形异音、复习等断言保留。
- TypeScript主应用与Kokoro Worker检查通过，正式build通过，本地Tesseract7与语音资源校验通过。
- 新临时headless Chrome Context，只访问本项目4186及基线4187。原生200%另建临时Profile并清理；不连接个人Chrome/Profile、ChatGPT、环境中已有IAB，也无全局桌面输入。
- 320/390/768/1100/1440的阅读、捕获、词库、复习、设置共25组合无横向溢出。五档词卡底栏可见、滚动体止于底栏，320px最后来源按钮聚焦不被遮挡。
- 原生200%：outerWidth1440、innerWidth720、DPR2，无横向溢出；不是CSS zoom或仅设备像素模拟。
- 触屏收藏、键盘Tab/Shift+Tab/Escape、减动、来源页focus、折叠草稿、20次快速切词、例句换词重置、700ms提示通过。
- 模拟IndexedDB词库写入配额失败，草稿与错误保留；恢复后重试成功。手动繁体笔记不被简繁转换。刷新保留收藏，搜索、复习、JSON导出/合并导入通过。
- 无头Chrome快速切词期间42个rAF间隔样本p95/最大16.67/16.67ms，>50ms长任务0。仅该短交互样本，不代表物理屏幕帧率或长期CPU负载。
- PiP原生页面：点词双音入口、单词/句子收藏、主页面同步、关闭焦点、分层Escape、冻结/恢复、文本更新、崩溃恢复、停止共享轨道释放、6种小窗尺寸及不支持降级通过。没有第二个OCR Worker或语音引擎；本轮没有重写PiP。
- PiP测试中切换自有标签页后`document.hidden`实测false，不能据此宣称验证了真实后台限速；可见Mac原生窗口保持置顶仍需人工。
- 正常流程应用pageerror0，未授权外网/模型请求0，Ollama请求0。失败注入的503属于有意测试，不计作正常流成功请求。

[主浏览器记录](V03101-browser.json) · [PiP回归](V03101-pip-browser.json) · [独立入口图标/键盘](V03101-standalone-icons.json) · [几何](V03101-geometry.json) · [视觉QA](../design-qa.md)。

## 截图与差异

- [同条件首次打开：前/后并排](screenshots/v03101/compare-before-after-1440.png)
- [参考与实际440px完整卡](screenshots/v03101/compare-reference-desktop.png)
- [参考与实际362px下载卡](screenshots/v03101/compare-reference-narrow.png)
- [1440px](screenshots/v03101/after-1440.png) · [390px](screenshots/v03101/after-390.png) · [320px](screenshots/v03101/after-320.png)
- [320px更多/末尾焦点](screenshots/v03101/expanded-more-320.png) · [真实下载进度](screenshots/v03101/download-real-progress-362.png)
- [下载失败](screenshots/v03101/download-failure-390.png) · [离线且无模型](screenshots/v03101/offline-no-model-390.png)
- [资料与来源](screenshots/v03101/sources-settings.png) · [PiP点词](screenshots/v03101/pip-word-native-page.png) · [200%](screenshots/v03101/zoom200.png)

层级与尺寸按目标实现；示例中文翻译缺失、真实下载百分比、异读/缺音标提示、真实chevron方向等按数据与状态展示，不为了视觉一致伪造内容。具体检查见design-qa.md。

## 修改文件与原因

- `WordEditor.tsx`、`AccentPronunciation.tsx`、新增`word-card.css`：固定词卡结构、双音简化、中文/例句/更多/底栏；保存负载仍保留原字段。
- `LocalSpeechPreparation.tsx`、`speech/automatic-preparation.ts`、`speech/player.ts`、`SpeechSettings.tsx`：内联许可、权限/失败/取消状态、旧下载不干扰新播放与引擎选择。
- `SourcesSettings.tsx`、`learning-sources.ts`、`DataSettings.tsx`、`App.tsx`、`WordKnowledge.tsx`：来源集中、原始索引可追溯和焦点跳转。App另更新显示版本。
- `Icon.tsx`、`DisclosureSummary.tsx`、共享disclosure-summary.css及CaptureStudio/SentenceHistory/SentenceBook/MiniWordCard/ContextExplanation/ai-lab/tts-perf：仅共享图标与折叠摘要、过时选用文案；没有改OCR、AI或PiP算法。
- package/lock和两份MIT：仅授权的两个依赖与本轮版本。
- 测试、5个本地验收脚本、参考副本、截图/JSON/计划/报告：复现和审计证据。[最终文件清单](V03101-files.txt)。ocr-benchmark只补齐正式词卡样式导入，模型与node_modules未提交。

## 提交前只读审查

审查未发现Critical/Important问题；两项Minor已修复并补测：仅标题不同（含空历史句子）的收藏来源显示，以及独立入口/原生PiP测试页的共享折叠样式导入。未扩大为草稿跨页面持久化：与既有导航和README约定一致，切换页面/词卡前需先保存，关闭或来源跳转不会自动保存未提交输入。

## 剩余限制与人工步骤

1. 未测物理扬声器首声、未做真人声音自然度判定；在自己的Mac Chrome点击卡中两种喇叭实际试听，声线仍是已有偏好。
2. 离线依赖本机服务器及已有模型/词库/音频缓存；没有新增Service Worker，不承诺关闭服务器仍可完整离线重开。浏览器清理缓存后须重新许可/下载（已明确允许自动补齐时尊重该偏好）。
3. 首次未缓存音频仍需实际生成；不会把下载/生成等待伪装成正在播放。首次时长不是零延迟承诺。
4. PiP原生可见窗口置顶、真实视频共享授权面板和后台限速需用户人工验证；本轮只做受控Canvas→实际Tesseract→React/PiP回归，没有操作个人标签或受DRM内容。
5. 运行`npm run dev`使用原固定学习来源；本任务4186为独立测试来源，不包含个人学习记录。浏览器来源隔离不是数据丢失。

本报告与代码一起本地提交；完整最终Commit SHA由交付回复提供，或在项目运行`git rev-parse HEAD`获取。未推送、未部署。
