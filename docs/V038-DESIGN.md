# V0.3.8 设计与交互决策：第一阶段

本轮完整交付阅读页与词卡，以及它们共用的导航、反馈和窄屏布局。词库、设置、复习的专门信息架构改造留到第二阶段；本轮保留其功能并做回归，不用浅层换皮冒充全部重做。

基线 `94e8e39ae98682f62393e284ee9aecacb2a234c1`；React 19.3.1 / TypeScript / Vite / 原生 CSS 不变。没有新增依赖、迁移技术栈或引入外部素材。

## 实际读取并应用的技能

Emil 仓库固定在 `2d228630ba1446365f614a108cb8252f1feda202`，于 2026-10-26 通过 GitHub 只读接口获取。Emil 六项与 Vercel 一项均实际读取，未执行安装脚本。

| 技能与官方来源 | 本轮具体设计决策 | 实现位置 |
| --- | --- | --- |
| [emil-design-eng](https://github.com/emilkowalski/skills/blob/2d228630ba1446365f614a108cb8252f1feda202/skills/emil-design-eng/SKILL.md) | 高频换词、导航和文字更新即时完成；统一阅读纸面、查词层级与主要动作，避免到处漂浮的控件。 | `experience.css`、`Reader.tsx`、`WordEditor.tsx` |
| [apple-design](https://github.com/emilkowalski/skills/blob/2d228630ba1446365f614a108cb8252f1feda202/skills/apple-design/SKILL.md) | 桌面采用并列、非阻塞查词区；窄屏采用底部学习页，选中句保持可见。字体大小、字重、行高共同建立层级，透明材质仅用于小面积导航。 | `App.tsx`、`WordPanel.tsx`、`experience.css` |
| [animate](https://github.com/emilkowalski/skills/blob/2d228630ba1446365f614a108cb8252f1feda202/skills/animate/SKILL.md) | 先按频率判断是否应动；外框入场 160ms、退出 120ms，使用强 ease-out；键盘与减动即时，按钮按下反馈不等待业务回调。 | `surface-motion.ts`、`LearningDock.tsx`、`experience.css` |
| [review-animations](https://github.com/emilkowalski/skills/blob/2d228630ba1446365f614a108cb8252f1feda202/skills/review-animations/SKILL.md) | 对实际代码作只读复核，修复滚动快照跳回顶部和 IME Escape 误关闭；按 Before/After/Why 记录并复核通过。 | `surface-motion.ts`、`WordPanel.tsx`、`v038-interactions.test.tsx` |
| [animation-performance](https://github.com/emilkowalski/skills/blob/2d228630ba1446365f614a108cb8252f1feda202/skills/animation-performance/SKILL.md) | 新增位移动效只用 transform / opacity；不逐帧 setState、不动画布局尺寸、不滥加 will-change；录屏与性能计时分开进行。 | `surface-motion.ts`、`experience.css`、浏览器 trace |
| [mobile-native](https://github.com/emilkowalski/skills/blob/2d228630ba1446365f614a108cb8252f1feda202/skills/mobile-native/SKILL.md) | 安全区、动态视口、底部导航、独立滚动、触控输入 16px、保留缩放；hover 只用于精细指针，原生触控反馈即时。实体手机行为明确不以模拟器替代认证。 | `index.html`、`experience.css`、独立触屏验收 |
| [web-design-guidelines](https://github.com/vercel-labs/agent-skills/blob/main/skills/web-design-guidelines/SKILL.md) | 保留语义按钮和可见焦点；帮助入口移出被裁切的隐藏标题；真实保存状态和失败提示在操作区就近呈现；没有 transition: all。 | `Reader.tsx`、`WordEditor.tsx`、`experience.css` |

另读：Emil 的 `animate/RECIPES.md`、`review-animations/STANDARDS.md`、`pick-ui-library/SKILL.md`。当前需求用既有组件与 CSS/WAAPI 即可满足，无需安装 Motion、Base UI 或其他库。

Vercel 最新规则来自 [command.md](https://github.com/vercel-labs/web-interface-guidelines/blob/main/command.md)，读取的 blob 为 `3eb3a212b7b89493922ea418489d4c6f67ae8bd5`。亦核对 Apple 官方 [Motion](https://developer.apple.com/design/human-interface-guidelines/motion) 与 [Feedback](https://developer.apple.com/design/human-interface-guidelines/feedback)：动效用于说明关系和反馈，状态就近、可访问、不过度打断。`apple-design` 是 Emil 仓库的技能，不是 Apple 提供的组件代码。

## 从现状到方案

| Before | After | Why |
| --- | --- | --- |
| 打开词卡后桌面正文宽度变化；窄屏跳到正文下方。 | 桌面预留稳定查词列；窄屏词卡固定在底部，正文只作必要的定位滚动。 | 保持阅读位置和空间关系。 |
| 整张词卡滚动，收藏入口沉在长内容底部。 | 内容区独立滚动，收藏、保存和失败提示固定在底部。 | 主动作始终可达，无需反复寻找。 |
| 标题、音标、说明和中文竞争注意力。 | 单词标题、并列双口音、中文与手动释义形成层级；详细读音依据在原有展开区保留。 | 信息可扫描，警告与来源没有消失。 |
| 迷你卡在打开动画中拒绝关闭，关闭中不能重开。 | 控件立即可用，CSS 从当前视觉值反向过渡。 | 交互不等待动画。 |
| 关闭保留 React 到动画结束会延后音频清理。 | 真实 React 立即卸载，仅无 ID、aria-hidden、inert 的 DOM 画面退出。 | 不延后既有 stopSpeech 清理。 |
| 克隆画面默认回到滚动顶部。 | 插入并定尺寸后恢复滚动与当前字段值。 | 退出不闪回其他学习内容。 |
| Escape 可能同时取消输入法和关闭词卡。 | 组合输入、229 键码、已处理事件不触发关闭。 | 保护中文编辑。 |
| 离开阅读页再返回时总是回到顶部。 | 保留当前会话最多 64 个阅读位置，按材料与阅读模式恢复。 | 切换设置、词库和阅读模式后继续阅读；不更改持久化数据。 |
| 输入/保存时浏览器可滚动 overflow:hidden 外框，标题随之离开视野。 | 外框使用 overflow:clip，只有内容区可滚动。 | 标题、关闭与保存始终可达；不改变数据或播放路径。 |
| 保存失败只能依赖可能已滚出视口的全局提示。 | 操作区显示真实失败，保留输入并允许重试；等待中防重复提交。 | 失败可发现，也可恢复。 |

## 视觉规范

- 保留墨绿、米白与浅绿；用实体纸面、柔和边界和轻阴影分层，不用装饰渐变。
- 系统字体负责中文与界面；Georgia 负责英语正文与文章标题。不下载字体或复制第三方素材。
- 页面标题 25–27px，文章标题 26–34px，词卡标题 34–38px，英文正文 20–21px / 1.8–1.85，中文义项 17px / 1.65。辅助信息降低层级而不降低必要对比度。
- 主要间距使用 4 / 8 / 12 / 16 / 20 / 24 / 32px；按钮约 10px 圆角，阅读纸面 18–20px，学习页 20–22px。
- 1440px 下查词区固定 368px，主阅读列在打开、收起、关闭词卡时保持宽度；1100px 以下使用底部学习页，平板避开侧导航。
- 390/320px 保留顶部品牌与底部功能导航；学习页高不超过 `min(66dvh,620px)` 并避让底部导航和安全区。所有词义、原句、来源、编辑与拓展均可在同一滚动区继续查看。
- 正常选择句子不改变下一句的位置；必要的错误提示允许增加自身高度。没有通过截断词义或删除功能伪造简洁。

## 动效约束

| 对象 | 目的 / 规则 |
| --- | --- |
| 阅读到完整词卡 | 解释新学习区域；指针打开 160ms，8px 微位移、0.99 缩放、0.65 起始透明度，首帧即有可读内容。 |
| 快速换词 | 高频动作，不重播入场；外框同一 DOM 节点，新的词条立即更新。 |
| 关闭 / 收起 | 120ms 视觉退出；实际状态回调、React 卸载和音频清理不等待动效。 |
| 迷你卡 | 160ms 打开 / 120ms 收起；可在入场中关闭、退出中重开，CSS 过渡不从零重启。 |
| 常用按钮 | 指针按下 100ms、释放 160ms 的轻微缩放；键盘不做位移反馈。 |
| 收藏成功与导航 | 即时状态、文案和对比变化，不添加高频庆祝或页面入场动画。 |
| 减动 / 键盘 | 直接定位、直接显示；系统减动动态变化时取消正在进行的表面位移动效。 |

没有移动正文来制造效果，没有全局 transition: all、逐帧 React 状态、动画 blur、大量 GPU 提升或等待动画完成才执行业务的回调。

## 许可与业务边界

Emil 技能仓库为 MIT，保留 [许可文本](licenses/emil-skills-MIT.txt) 与固定版本链接。Vercel 仓库根目录未返回独立 LICENSE 文件，故不复制其实现或技能全文进应用，仅采纳公开设计原则并记录来源。

本轮没有新增、升级或安装依赖，没有运行第三方安装脚本。项目代码许可证、词典数据及其独立署名不变，详见 [DICTIONARY.md](DICTIONARY.md)。未更换声线或修改 ONNX、Kokoro、缓存、OCR/PiP、Ollama、数据库结构、词义生成或持久化逻辑。

验收证据、性能条件、剩余边界见 [V038-VALIDATION.md](V038-VALIDATION.md)。
