# V0.4 词卡与阅读交互最终精修

基线 `2380c93c67ea60c0262091d27e1a52098613b37c`，分支 `ui-hints-wip`。

- 迷你卡与完整卡复用两个独立浅灰绿音标框。英左美右，每组 DOM 和视觉顺序均为喇叭、地区标签、IPA。320px 下实测每框 126×44 CSS px，间距 6px。390px 下迷你卡 149×44px、完整卡 160×44px，间距均为 8px。1440px 下完整卡 199×44px。长 IPA 容器可聚焦并左右滚动。缺地区证据时保留缺失说明。
- 迷你卡、完整卡、简义提示与普通词典释义使用共享词性缩写。核心义与其他义项的正文对齐到标签右侧 56px。只有来源明确标注时才显示 `modal v.`。
- 完整卡展示可靠原形。原句及同词头的一个可引用词典例句默认可见，有来源译文才显示。其他常见义移出父折叠并默认展开。仅合并完全相同的显示行。默认搭配预览限于原句能证实且有中文的现有搭配，其余在拓展中可访问。少见义、词典详细释义、更多学习和来源诊断默认关闭。点击发音授权或出现模型错误时打开相应说明。
- 本地反馈图标位于完整卡右上角，44×44px，独立于内容滚动区。原生对话框使用原五类反馈表单。原句须主动勾选，诊断证据和 JSON 导出沿用原格式。Escape 只关闭对话框并恢复图标焦点。收藏成功复用同一编辑实例。
- 字幕模式下拉采用 SD 浅底、选中对勾和单选列表语义。方向键移动候选，Enter/Space 提交，Escape、Tab 或点击外部关闭。触摸可直接选择。保存偏好的键及字幕内容均沿用原流程，带字幕行的回归确认切换不会创建、修改或清空句子。
- 沿用上轮已读的 redesign-existing-projects、emil-design-eng、apple-design、web-design-guidelines、frontend-design。应用局部间距节奏、内容层级、克制背景、焦点及截图复核。规则来源见 [上轮验收](V04-WORDCARD-VISUAL-QUALITY.md)。

浏览器使用独立 Chromium，同基线和最终产物比较。320、390、768、1100、1440px 与 720×500 @2x 等效 200% 均覆盖。realized、English、familiar、could、run 和极长词共 36 组双卡，逐组检查顺序、两框同高、无水平溢出、应打开与折叠的区域。六档交互验证菜单触摸与键盘、反馈焦点恢复、收藏后手动折叠和滚动保持。长原句键盘展开与长 IPA 方向键滚动另测三档。实际查看了前后图片、反馈面板和极长词。声线分派由组件测试验证，浏览器未进行模型下载或真人试听。could 的释义和英式音标缺失仍见 `V04-COULD-20261121`。

| 界面 | 修改前 | 修改后 |
|---|---|---|
| realized 迷你卡 320px | [图](../.test-tools/final-refine/before-realized-mini-320-1.png) | [图](../.test-tools/final-refine/final-realized-mini-320-1.png) |
| realized 完整卡 390px | [图](../.test-tools/final-refine/before-realized-full-390-1.png) | [图](../.test-tools/final-refine/final-realized-full-390-1.png) |
| English 迷你卡 390px | [图](../.test-tools/final-refine/before-english-mini-390-1.png) | [图](../.test-tools/final-refine/final-english-mini-390-1.png) |
| English 完整卡 390px | [图](../.test-tools/final-refine/before-english-full-390-1.png) | [图](../.test-tools/final-refine/final-english-full-390-1.png) |
| 字幕模式 390px | [原生触发器](../.test-tools/final-refine/before-mode-390-1.png) | [新触发器](../.test-tools/final-refine/final-mode-390-1.png) / [展开](../.test-tools/final-refine/final-mode-popup-390-1.png) |

其他图与尺寸 JSON 位于 `.test-tools/final-refine/`，其中包括 [反馈面板](../.test-tools/final-refine/feedback-390.png)、[长 IPA](../.test-tools/final-refine/final-long-mini-320-1.png)和[缺侧音标](../.test-tools/final-refine/final-could-mini-390-1.png)。
