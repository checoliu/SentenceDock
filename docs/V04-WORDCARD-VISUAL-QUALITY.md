# V0.4 词卡视觉质量修复

基线 `cab3306fc4c2b47d5dde4094e75e48de9ca534b1`，分支 `ui-hints-wip`。本轮为局部视觉修复，未修改词义、IPA或语音模型。下面尺寸均为CSS像素。

## 实际阅读的设计规则

本地未找到指定副本，使用官方仓库的实际文件及相关章节；未安装Skill或执行第三方脚本。采用以下方法，未采用它们推荐的其他品牌色、字体、框架、动画或图标：

- [redesign-existing-projects](https://github.com/elayadesign/redesign-skill/blob/main/skills/redesign-existing-projects/SKILL.md)：先诊断再修复，封闭间距刻度、对齐、最小范围调整。
- [emil-design-eng](https://github.com/emilkowalski/skills/blob/main/skills/emil-design-eng/SKILL.md)：交互克制、清晰反馈和前后对照，不新增动画。
- [apple-design](https://github.com/emilkowalski/skills/blob/main/skills/apple-design/SKILL.md)：字号/字重/行高共同建立层级，避免辅助内容竞争，保留用户控制。
- [web-design-guidelines](https://github.com/vercel-labs/agent-skills/blob/main/skills/web-design-guidelines/SKILL.md)及其[随附规则](https://github.com/vercel-labs/agent-skills/blob/main/skills/web-design-guidelines/references/command.md)：原生语义控件、焦点、长内容和固定底部的可达性。
- [frontend-design](https://github.com/anthropics/skills/blob/main/skills/frontend-design/SKILL.md)：先定局部尺度，再截图自查，收敛冲突选择器，而非叠加视觉装饰。

读取期间远程工具连接及两次自动审批曾超时；后改用可用的网页读取工具，正常启动只读本地服务器并完成本轮工作。没有绕过权限或关闭安全设置。

## 量化前后对照

同一隔离Chromium、同词条、同视口，重新构建基线与最终产物后分别测量。390px的实际代表值：

| Before | After | Why |
|---|---|---|
| English迷你卡360.67px | 281px | 移除常驻来源行和重复间距，内容驱动高度 |
| 仅输入English的迷你卡336.98px | 249px | 无有效当前原句时不制造占位 |
| familiar迷你卡382.36px | 301px | 统一内容与底部操作密度 |
| English完整卡660px | 553px | 标题与状态同区，紧凑分组，减少辅助折叠入口 |
| 迷你IPA带60px | 48px | 明确32px图标控件与8px上下内边距 |
| 完整IPA带52px | 48px | 与迷你卡复用同一规则 |
| 迷你IPA到释义47px | 12px | 来源信息移到完整卡更多学习中 |
| 迷你收藏37px / 完整收藏51px | 36px / 48px | 按钮与操作区统一；基线并非100px，未虚报缩减 |
| 迷你n.正文偏移27.33px，adj.偏移37.84px | 两卡统一32px词性列+8px间距 | 标签长度不再决定正文起点 |

完整卡原本n./adj.的水平边界已一致；主要问题是行距、注释位置及与迷你卡规则不同。本轮没有虚称修复原本不存在的水平错位。最终固定列在36组检查中一致。

## 结构与分组

- 英文字体仍是Georgia；中文仍用原系统字体；IPA保留原字体回退。词头完整卡36px/40px、迷你28px/32px；中文16px/24px，词性12px/24px，IPA14px/20px。字重保持常规。
- 局部间距采用4/8/12/16/24px；320px下音标组使用2px紧凑间距，专用于不裁切内容的窄屏降级。词卡样式重写为单一规则来源，保留同文件中阅读、词库、来源、反馈和PiP相关既有规则。
- English实际数据仍为n.英语、英格兰人及adj.三个义项。短且无额外限定的同词性义项可在同一文字行排版，每个li、semantic ID和来源仍独立；不合并语义，不硬编码English译文。
- “通常用复数，指群体”等说明放在所属释义之后、同一个li内，用次级字号呈现，不漂浮于两个词义之间。
- 中文标题保留给辅助技术，主视觉不再重复显示“中文释义”。收藏状态移至词头右侧，不另占一整行。
- 更多义项统一入口；详细词典仍可展开。音标来源和本地发音准备放回更多学习，真实下载进度或错误会展开父级；喇叭授权入口、模型大小/来源/隐私、允许与拒绝操作仍保留。

## 三轮视觉修正与复核

1. 收敛词卡CSS、固定POS列、去掉常驻来源行、注释附着、48px收藏区。查看English迷你/完整、familiar完整截图；发现辅助折叠行仍多。
2. 合并更多义项入口，将音标来源和准备信息收进已有更多学习。查看320px、390px、桌面及200%等效截图；发现极长IPA完整换行但背景仍过高。
3. 仅为超长IPA提供有名称、可聚焦、可左右键滚动的完整文本区与明确提示。普通音标仍并列；长文本未改写或省略。重新查看极长词、English、familiar、could最终图；未进行第四轮视觉调整。

|视觉问题|最终判断|
|---|---|
|明显无意义大空白|代表图已消除；全卡高度随内容决定，长内容才滚动|
|词性/正文错位|统一32+8列；n./adj.正文起点一致|
|字号突变|词头、正文、辅助三级字号明确，未改全站字体|
|语法说明漂浮|与原义项同li、跟随中文之后|
|不自然截断|短原句完整显示；长原句明确省略号及展开入口|
|过大按钮|完整卡48px、迷你36px；200%截图物理像素翻倍不视为CSS高度翻倍|
|重复辅助信息|迷你来源行删除，完整卡诊断集中到次级区域|
|两卡风格一致|相同音标带、颜色、POS列和间距尺度；完整卡信息更全|

本轮没有附带新的用户问题截图，使用当前正式代码的真实基线图对照问题清单；未声称核对了不存在的新附件。

## 截图与数据

- English迷你：[前](../.test-tools/wordcard-quality/before-english-mini-390-1.png) / [后](../.test-tools/wordcard-quality/final-english-mini-390-1.png)
- English完整：[前](../.test-tools/wordcard-quality/before-english-full-390-1.png) / [后](../.test-tools/wordcard-quality/final-english-full-390-1.png)
- familiar完整：[前](../.test-tools/wordcard-quality/before-familiar-full-390-1.png) / [后](../.test-tools/wordcard-quality/final-familiar-full-390-1.png)
- [could最终迷你卡](../.test-tools/wordcard-quality/final-could-mini-390-1.png)
- [320px极长词](../.test-tools/wordcard-quality/final-long-mini-320-1.png) / [200%等效完整卡](../.test-tools/wordcard-quality/final-english-full-720-2.png)
- 本地数据目录：`.test-tools/wordcard-quality/`。`before.json`、`final.json`、`comparison.json`保留每个边界/高度/间距的测量；`measure.mjs`可重现。图片与中间轮次保留本地，不批量提交PNG。

## 浏览器与自动化验收

- 320、390、768、1100、1440px及720×500 @2x（1440×1000下200%缩放的等效CSS视口）。English、仅词头English、familiar、could、run、极长词共36组双卡，前后清单一一对应，无页面或词卡横向溢出、无pageerror。
- 另24组功能验收通过：收藏同步与刷新、反馈保存与刷新、末项来源可达、固定操作区、展开关闭、Escape/焦点及阅读滚动位置恢复；喇叭能打开授权说明，未批准下载或自动播放。
- 320/390/短视口分别实际测试Enter展开长原句全文、方向键滚动长IPA与可见焦点，3/3通过。完整原句和IPA的textContent不变。
- 以上是自动化与开发助手的截图复核，不等于用户审美确认、VoiceOver实体试用或真人语音听辨。其他浏览器未新增实测。
- 新增4项组件测试，正式162个文件1599项全部通过。两套TypeScript检查、正式构建、git diff --check通过。保留已有大JS分块提示与jsdom scrollTo未实现提示，不能以这些测试代替截图结论。

## 未解决与保护

could仍显示有问题的中文首项，UK地区证据不足时仍如实显示“未标注此地区”；沿用 `KNOWN-ISSUES.md` 中 `V04-COULD-20261121`，未把它判为语境正确。极长IPA需要横向滚动，是明确且可访问的降级，不是完整转写在首屏一次性全部展示。

原始词典/IPA、语境选择、G2P/Kokoro、OCR/PiP生命周期、字幕和学习数据库、收藏复习及反馈数据格式均未修改。未安装依赖、未全库扫描、未访问个人Chrome。原有两个未跟踪上传资料保留。最终提交SHA以Git记录与本轮交付为准；不推送、不部署、不进入新版本。
