# V0.3.7 P0 可用性与无障碍验收

日期：2026-10-26。基线：`14ae2ac1064c1132a885d5a0704b22bd2c7d2e07`，分支 `ui-hints-wip`；开始时工作区干净。仅实施三项 P0，没有安装依赖、修改 AGENTS.md、变更学习数据结构或更改发音/识别引擎。

## 修改及根因

| 文件 | 原问题与最小修复 |
| --- | --- |
| `src/product.css` | 320px 下绝对定位工具条换成 68px 两行，正文只预留 36px，覆盖 `words / can / be / useful`。改为正文下方的网格行；未选中时也保留原有 36px 单行空间。工具按钮保持单行，只在工具条内部横向滚动，不增加整篇空白。真实发音提示可自然撑高该行，避免截断或覆盖正文。焦点边框延续墨绿。 |
| `src/components/Reader.tsx` | 仅给工具条增加可访问分组名称“句子操作，可横向滚动”。句子 ID、分词、选中、收藏和发音调用不变。 |
| `src/components/Library.tsx` | 原有自制弹窗没有 Escape / 焦点隔离。使用 `dialog.showModal()`，保留原文案、按钮和删除 Promise 回调；Escape/取消关闭，初始焦点为取消，首尾 Tab/Shift+Tab 循环，关闭后回到触发按钮；删除后原按钮卸载则回到搜索框。原生背景隔离、标题及描述关联。 |
| `src/components/WordPanel.tsx` | 原来写死 `behavior:'smooth'`。每次实际定位读取当前减动偏好，减动时 `instant`，普通偏好保留原 smooth；偏好变化本身不强行滚动。键盘打开时用 `preventScroll` 聚焦词卡，鼠标不抢焦点；关闭/收起返回原词。迷你卡展开前保存键盘意图，解决触发按钮卸载后的焦点丢失。WordEditor key、挂载结构及保存回调不变。 |
| `tests/v037-accessibility.test.tsx` | 新增 11 项回归：原生弹窗/描述/初始焦点、Escape、双向 Tab、忙碌禁用、取消重开、一次删除与后备焦点；减动开关及动态变化、键盘与指针焦点、迷你卡卸载交接、桌面不滚动。 |
| `tests/dialog-test-support.ts`、`tests/ui.test.tsx`、`tests/v033-reader-tools.test.tsx` | jsdom 不提供原生 modal API，测试辅助仅模拟打开/关闭；真实背景隔离与键盘循环由 Chrome 验收。保留旧测试并验证新工具分组。 |

未改动 `src/speech`、Kokoro/ONNX、OCR/PiP、Ollama、词典、缓存、存储、domain、WordEditor 和已有学习业务。没有新增动画。

## 自动测试

- `npm test`：**64 文件、407 项通过，0 失败**；原有 396 项均保留，新增 11 项。
- `npm run build`：成功；包含 `tsc --noEmit`、`tsc --noEmit -p tsconfig.speech.json` 及 Vite 构建。
- prebuild：Tesseract.js / core 7.0.0 与本地英文资源 checksum 通过，语音资源从锁定依赖校验/复制成功。
- 先验证旧实现失败，再修复：初始新增测试 8 失败；随后分别补充并复现 Tab 边界与迷你卡展开焦点失败；最终全部通过。没有删除或降低已有测试标准。
- `git diff --check`：通过；提交前检查差异仅限上述文件和本验收证据。

## 独立浏览器验收

Chrome **156.0.8078.48**，headless；仅由工具创建的新临时配置 / BrowserContext，只打开本项目 `127.0.0.1:4178` 的生产构建。触屏使用独立 touch-enabled context。没有连接个人 Chrome、访问 ChatGPT、读取个人 IndexedDB、操作桌面或下载模型。

| CSS 视口 | 阅读单词点击命中 | 页面水平溢出 | 正常工具条高度 | 选中后的下一句位移 | 键盘词卡/迷你卡/删除弹窗 |
| --- | --- | --- | --- | --- | --- |
| 320 × 1000 | 全部命中 | 无 | 36px | 0px | 通过 |
| 390 × 1000 | 全部命中 | 无 | 36px | 0px | 通过 |
| 768 × 1000 | 全部命中 | 无 | 36px | 0px | 通过 |
| 1100 × 1000 | 全部命中 | 无 | 36px | 0px | 通过 |
| 1440 × 1000 | 全部命中 | 无 | 36px | 0px | 通过 |
| 原生 200% 缩放，1440 宽窗口 / 720 CSS px | 全部命中 | 无 | 36px | 0px | 阅读、词卡与弹窗通过 |

200% 采用测试专属临时 Chrome 配置中的原生页面缩放，不用 CSS zoom 或 pinch 冒充。运行时验证 `outerWidth=1440 / innerWidth=720 / devicePixelRatio=2 / visualViewport.scale=1`。缩放截图直接从本测试页获取完整浏览器视口，避免 Playwright 默认截图的裁切问题。

实际操作：

- 每个视口逐词中心命中检查，工具条在正文下方；Tab 可依次到达朗读、点词、收藏句子、校正、复制。复制只写测试内存替身，不触及系统剪贴板。
- 每个视口键盘打开词卡，焦点进入词卡；收起后通过真实迷你卡再次展开，焦点仍进入完整词卡；关闭返回原词。鼠标连续快速切换单词后，最后词条正确。
- 五个视口及 200% 原生模态弹窗：初始取消、Tab/Shift+Tab 多轮、Escape、取消、焦点返回均通过。实际删除一次后搜索框获得后备焦点，剩余记录刷新保留。
- 320px 触屏模拟：工具条真实触控滚动 9px，点词、关闭、取消与实际删除通过。没有页面水平溢出。该滚动值随字体/内容可能变化，具体本轮值见 JSON。
- 同一页面动态切换 `no-preference → reduce → no-preference` 后，三个实际定位分别为 `smooth → instant → smooth`。
- 700ms 悬浮提示：450ms 尚未显示，随后出现；Escape 可关闭。复习未揭示答案时不泄露释义。
- 未启用模型时真实点击“准备朗读”，必要提示“请先在数据与设置启用本地 AI 发音。”完整显示，工具条自然增至约 65.8px；不裁切正文或提示。没有模型下载/音频播放。
- 字幕捕获入口可用；Ollama 请求 **0**，外网请求 **0**，页面异常与控制台错误 **0**。

原始结构化结果：[V037-browser-validation.json](V037-browser-validation.json)。保存/删除均只涉及隔离测试浏览器内的自制材料。

## 前后截图

同尺寸、同文档的主要对照（均为本地自制测试内容）：

| 场景 | 修复前 | 修复后 |
| --- | --- | --- |
| 320px 阅读工具条 | [前](screenshots/v037/before-reader-320.png) | [后](screenshots/v037/after-reader-320.png) |
| 320px 指针打开完整词卡 | [前](screenshots/v037/before-word-card-320.png) | [后](screenshots/v037/after-word-card-320.png) |
| 1100px 删除确认与初始焦点 | [前](screenshots/v037/before-delete-dialog.png) | [后](screenshots/v037/after-delete-dialog.png) |

补充截图：[390 阅读](screenshots/v037/after-reader-390.png)、[768 阅读](screenshots/v037/after-reader-768.png)、[1100 阅读](screenshots/v037/after-reader-1100.png)、[1440 阅读](screenshots/v037/after-reader-1440.png)、[键盘词卡焦点](screenshots/v037/after-word-card-390.png)、[320 弹窗](screenshots/v037/after-delete-dialog-320.png)、[原生 200% 阅读](screenshots/v037/after-reader-zoom-200.png)、[原生 200% 弹窗](screenshots/v037/after-delete-dialog-zoom-200.png)。320px 前后对照另用 844px 高度，其余矩阵默认 1000px 高度。

## 仍需人工验证的边界

- 没有进行人耳试听、模型下载、真实声学延迟或完整 TTS 性能基准。本轮只改 UI；原有语音调度/缓存/取消/双口音与 OCR/PiP/Ollama 等由现有自动测试回归保护，不把测试调用当作实际出声。
- 没有在本轮重新申请真实屏幕共享权限或证明原生 PiP 长期驻留；仅验收字幕入口与既有自动测试。
- 未做实体触屏、VoiceOver 真人朗读和其他浏览器验收；Chrome 原生语义、焦点与触屏模拟结果不能代替这些检查。
- 320px 下空间不足时仅工具条需要横向滚动。正常选择不会推动下一句；真实错误/等待提示出现时该行允许增加必要高度。

人工复核：在 Mac Chrome 打开阅读材料，320/390 宽选择句子并逐词点击；Tab 进入单词后 Enter，收起并从迷你卡展开，再关闭；在词库打开删除确认，循环 Tab/Shift+Tab、Escape/取消及删除测试词；切换系统减动并再次开词卡；1440 窗口调至原生 200% 确认无页面横向溢出。
