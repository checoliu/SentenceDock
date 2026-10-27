# V0.3.9.1 去框化规范与技能应用

保留墨绿/米白、系统中文与 Georgia 英文、204px 导航、桌面预留查词列、固定收藏区和 V038 动效。仅改变阅读正文、词卡内部、字幕摘录的视觉组织；不更改词义、IPA、分词、收藏、TTS 或字幕拼接。

## 官方只读来源与实际决策

本轮经 GitHub 只读接口读取下列当前文件及必要规则；没有运行安装脚本、安装依赖或复制第三方实现。已有 Emil MIT 许可保留在 `licenses/emil-skills-MIT.txt`；Anthropic frontend-design 的独立 LICENSE.txt 为 Apache-2.0。Vercel 未复制源码或技能全文，仅应用设计原则。词典及项目代码许可均不变。

| 技能 | 实际决策与代码 |
| --- | --- |
| [Anthropic frontend-design](https://github.com/anthropics/skills/blob/main/skills/frontend-design/SKILL.md) | 用真实文章内容检查层级。正文去掉大圆角白卡，标题、段落与中文释义用排版组织；`experience.css`。 |
| [apple-design](https://github.com/emilkowalski/skills/blob/main/skills/apple-design/SKILL.md) | 保留来源与词卡的稳定空间关系，正文不因词卡开关变窄；不叠加玻璃材质或引入弹簧。双口音仍有独立可发现的按钮、按下反馈和焦点。 |
| [emil-design-eng](https://github.com/emilkowalski/skills/blob/main/skills/emil-design-eng/SKILL.md) | 高频点词即时响应；删除多层容器和重复选中底色，保留单词高亮。工具条保留原地稳定占位，不以隐藏功能换简洁。 |
| [review-animations](https://github.com/emilkowalski/skills/blob/main/skills/review-animations/SKILL.md) | 本轮未新增动效；复核 V038 的160/120ms、transform/opacity、可中断、键盘即时与 reduced-motion，保留原实现。 |
| [web-design-guidelines](https://github.com/vercel-labs/agent-skills/blob/main/skills/web-design-guidelines/SKILL.md) / [最新规则](https://github.com/vercel-labs/web-interface-guidelines/blob/main/command.md) | 真实按钮、aria 标签、错误就近呈现；“选用”保留可见文字、触达面积、下划线、hover/focus，移除装饰小边框。缩放与窄屏不裁切。 |
| 本地 Vercel react-best-practices | `CaptureStudio` 保持稳定 controller effect；用派生布尔量 ocrActive 更新负载，不因 recognizing/ready 的文字状态反复重启 effect。无新数据层/依赖。 |

## Before / After / Why

| Before | After | Why |
| --- | --- | --- |
| 大文章框、句子底色、单词底色叠加 | 无外框文章；选中词保留墨绿浅绿高亮 | 文字优先，避免重复编码选择状态。键盘焦点轮廓继续保留。 |
| 工具栏又套白底与边框 | 原位轻量工具行；按钮仍可交互与聚焦 | 不遮字、不改变句序/ID，避免选择后文章跳动。 |
| 词性为色块、“选用”为小框 | 轻量词性列、清晰中文列表、带反馈的文字动作 | 区分信息和动作，不缩小正文。 |
| 发音72px大色块、来源句嵌套卡 | 紧凑双口音行、开放排版的来源句 | 压缩空容器，保持 IPA/异读警告和两个独立播放入口。 |
| 待核对为整块卡片、句子工具套框 | 收起区用一条分隔线；工具无外框 | 真实待核对和原始证据仍可访问，完整句保持优先。 |

## 动效复核

| Before | After | Why |
| --- | --- | --- |
| V038 已有可中断的160ms进入、120ms退出 | 保留，未增加动画属性或时长 | 外观去框化不需要新运动；键盘与减动继续即时。 |

结论：本轮动效变更 **Approve**（没有新增动效）；没有 transition: all、布局尺寸动画或新循环动画。

## 布局检查

真实应用截图覆盖320、390、768、1100、1440px，另用独立临时 Chrome profile 验证原生200%缩放（outer1440 / CSS720 / DPR2）。保留输入、真实弹窗、错误、交互按钮和功能面板边界，静态文本以字重、间距和对齐组织。图集及测量条件见 `V0391-VALIDATION.md`。

## 本轮代码复核

- `src/components/CaptureStudio.tsx`：稳定的 createDependencies effect 与对称事件清理；恢复状态不触发第二次共享授权；就近 role=alert 与文字重试入口。
- `src/experience.css`：静态内容无新套框；交互 focus-visible、hover/active、减动及安全区沿用并实测。
- `src/subtitle-reading.css`：保留待确认标记、详情和人工校正入口；未隐藏识别错误。
- 独立只读复核指出的两项恢复竞态已补红测并修复：迟到的终止结果核对 generation；mute/unmute 不覆盖 failed 或把空 Worker 标为 ready。

窄屏真实几何命中检查另发现瞬时保存提示压住词卡收藏按钮；仅在底部词卡/迷你层存在时，将状态提示移到顶部，不隐藏反馈、不改变保存或计时逻辑。新增真实 elementFromPoint 点击命中红/绿验证。
