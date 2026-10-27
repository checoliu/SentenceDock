# SentenceDock V0.3.10 最终验收

## 最终范围与 Git 基线

以用户最新决定为准：**V0.3.9.2 原网页配色＋锁定 SD PNG＋PiP Bug 修复**。没有进行新一轮全站设计。

开始时分支 `ui-hints-wip`，HEAD `a30d3e0d61050463e306571bd49806c559f4ff11`，工作区干净；其上游是 V0.3.9.2 `6a4dbe74e92acf5232a3709679686bcaf15fe3e0`。阶段A提交 `c5d90ed9b65998eecd7cb986eb2984633c16832f` 接入正式图标，曾扩展网页配色。用户随后收窄范围，本次只删除该颜色覆盖，不 reset、不 revert 整个提交，保留全部正式图标与 PiP 修复。最终修复与本文同一提交，完整SHA见交付回复 / Git日志。

AGENTS.md未替换，学习数据库/词典/原有提交未清空、迁移或重写。没有推送、公开部署、依赖增删、收费服务、Qwen自动调用或私人浏览器操作。

## 1. 颜色按历史准确恢复

- `src/styles.css`、`product.css`、`experience.css`、`subtitle-reading.css` 与V0.3.9.2逐字节一致。
- 删除 `brand.css` 中的 `:root` 品牌色变量及 body、导航、按钮、选中态、词卡、提示等颜色覆盖。该文件仅剩PNG显示、透明容器与48px空状态占位。
- 恢复页面 theme-color `#f7f8f0`；新manifest的页面背景使用既有 `#f5f5ef`，没有把图标三色变成网页主题。
- 原导航 `#173d32`、选中导航 `#d6e5b7`、正文 `#183e32`、米白背景及全部既有Token保留。PiP专用颜色局限于其Document，沿用旧小窗的绿/米白。
- 独立Chrome对比25组页面/宽度组合（阅读、字幕、词库、复习、设置 × 320/390/768/1100/1440），逐项计算样式相等；选中interesting词卡的颜色也相等。没有为通过测试重配颜色。
- 实际文字/背景对比度：正文10.82:1，导航选中9.00:1，导航普通文字8.69:1。原生200%缩放下innerWidth720、DPR2，无横向溢出。

[完整计算样式及原CSS摘要](V0310-colors.json)。前后截图：

| 视口 | V0.3.9.2 | 最终V0.3.10 |
| --- | --- | --- |
| 桌面1440 | [原主题](screenshots/v0310/colors-v0392-reader-1440.png) | [旧主题＋新SD](screenshots/v0310/colors-final-reader-1440.png) |
| 手机390 | [原主题](screenshots/v0310/colors-v0392-reader-390.png) | [最终](screenshots/v0310/colors-final-reader-390.png) |
| 手机320 | [原主题](screenshots/v0310/colors-v0392-reader-320.png) | [最终](screenshots/v0310/colors-final-reader-320.png) |
| 词卡 | [原主题](screenshots/v0310/colors-v0392-word-card.png) | [最终](screenshots/v0310/colors-final-word-card.png) |

字幕页各宽度使用同一命名中的`capture`截图。阶段A的暖陶网页效果仅留在Git历史，不是最终主题。

## 2. 锁定图标保持原样

唯一来源是用户提供的1254×1254 PNG，SHA-256 `662022dab69344bf021934a46c3fd0523bef00c9ddd8c461082ebc98c3d1988a`，保存在 `design/brand-locked/sd-approved-source.png`。没有再次生成、改画SD、选择旧候选或用SVG替代材质。

仅清除alpha≤8的透明边缘噪点：91,660个非零低透明度像素置零，其余1,259,507像素RGBA完全不变。没有裁切、换色或改材质；原图主体alpha252–253也保留。已有sharp0.35.5进行alpha-aware Lanczos3缩放，不增加依赖。

- `public/brand/`：1024/512/256/192/180/128/64/48/32/16 PNG。
- `favicon.ico`：16/32/48 PNG帧；16/32PNG favicon；180px Apple Touch Icon；192/512 manifest图标。
- Apple Touch仅将透明外角展平至图标自己的锁定米白；不影响网页。
- 导航、空词卡提示、HTML favicon和manifest均使用正式PNG。旧SVG和A/B/C设计记录没有删除。
- PNG和ICO尺寸/透明通道、逐像素保真、正式引用、主题不扩散共4个资产测试通过。深浅背景、16至1024真实CSS像素已实际渲染检查；无可见脏黑边、额外白边或容器切角。16px以SD轮廓为主，不宣称细小皮革纹理可辨。

[工程规则与文件摘要](../design/brand-locked/README.md) · [浅底多尺寸](screenshots/v0310/brand-sizes-light.png) · [深底多尺寸](screenshots/v0310/brand-sizes-dark.png) · [资源/manifest/缩放实测](V0310-brand-browser.json)。原生标签栏、Finder/Dock和安装后的macOS Web App图标未通过无头截图冒充验收；没有新增Service Worker或承诺完整离线安装能力。

## 3. PiP 与跨窗口修复

本项目使用Chrome **Document Picture-in-Picture**，不是视频Picture-in-Picture，也不是网页fixed面板。保留网页内LearningDock作不支持时的降级。

| 问题 | 最终修复 |
| --- | --- |
| 248×110紧凑窗隐藏操作与词卡、字幕只剩一行 | 初始请求360×300；核心操作在两种尺寸模式均保留，单一纵向滚动区；取消单行截断，200–640px不横向溢出 |
| 旧窗口迟到pagehide清掉新窗口 | 每个child单独监听、核对窗口身份；旧监听移除，closed窗口重新检测 |
| 关闭待完成请求后无法马上再开，旧finally清掉新pending | revision失效保护、pending身份校验，迟到窗口只关闭自身 |
| 初始化后立刻resize及120ms延迟重试 | 删除自动resize；只在用户主动操作时请求调整 |
| resizeTo外框和内容尺寸不同；Chrome缩放上限把高窗口变窄 | 按当前原生外框比例请求扩大，计算内容目标；通过resize事件观察异步结果，不定时重试。受限时明确反馈并保留可滚动内容 |
| 关闭PiP误停主页面较新的语音 | `useOwnedPlayback`记录播放revision。被动控件卸载不停止别人，同文本/声线的旧请求也不能取消新请求；自己的播放仍正确取消 |
| 焦点丢失、键盘关闭不完整 | 打开聚焦本窗关闭按钮；Tab/Shift+Tab可达；Escape先收词卡，再关窗口；忽略输入法Escape；返回关联词或合理后备；关闭返回原触发按钮且preventScroll |
| 收藏无反馈/重复点击 | 保存期间去重、成功/失败明确反馈，保存原结构化行及片段来源；单词/句子收藏立即反映在主页面 |
| 长篇已存释义撑满小窗 | 预览加可选展开，保留用户完整原文与手动笔记，不改存储记录 |
| 暂停/恢复信息不准确 | 展示真实paused、failed、recovering、initializing及冻结状态；原错误仍直接可见 |

Portal仍挂在原App共享状态上，没有第二个OCR、MediaStream、词典、学习库或音频引擎。内部路由切换不重建窗口。关闭child不清空冻结句、选词、历史或学习记录。样式复制仅在创建时做一次，保持ownerDocument事件；不添加与既有CSP冲突的base标签，不放宽安全策略。

初始原生内容区实测360×300。无头Chrome虚拟显示器的面积限制下，扩大请求最终为359×299，并显示“窗口尺寸由Chrome调整”；允许2CSS px边界舍入，修复前是294px宽的明显缩窄。**没有宣称浏览器必须接受指定尺寸、窗口位置或永久置顶。** 平台规则见[Chrome官方Document PiP文档](https://developer.chrome.com/docs/web-platform/document-picture-in-picture/)。

[同360×300文档视口前](screenshots/v0310/pip-before-360.png) / [后](screenshots/v0310/pip-after-360.png) · [实际点词小窗](screenshots/v0310/pip-word-native-page.png) · [详细浏览器结果](V0310-pip-browser.json) · [前后操作可见性](V0310-pip-comparison.json)。截图来自本任务真实原生Document PiP页面目标；不是克隆HTML，但仍不能代替可见macOS窗口验收。

## 4. 实际应用的设计规则

没有安装第三方脚本、Motion或Tailwind，也未重做全站。

- Emil `apple-design`：保留用户既有品牌体系，主要内容直接可见，次要释义/来源折叠；克制表面效果。
- `emil-design-eng`：打开/关闭立即响应，窗口身份连续，收藏立即确认，焦点交接可追踪。
- `animate` / `review-animations`：频繁点词、Esc和窗口开关不增加装饰延迟；保留可中断交互，不用关闭动画推迟资源清理。
- `animation-performance`：不增加持续动效、transition:all或布局动画；不将资源生命周期绑到动画完成事件。
- `mobile-native`：100dvh、单滚动区、min-width:0，按钮和选择器可触达，触屏不依赖hover。
- Vercel `web-design-guidelines`：标签、焦点、权限失败、无障碍状态、减动和真实窄屏验证。
- 本地React检查：稳定session effect与最新回调ref；移除监听/只清理自己拥有的资源，不为每次字幕更新重新挂载昂贵引擎。

官方技能文件在[Emil仓库](https://github.com/emilkowalski/skills/tree/main/skills)及[Vercel仓库](https://github.com/vercel-labs/agent-skills/tree/main/skills/web-design-guidelines)。沿用已经读取的emil-design-eng/apple-design；本轮补读animate、review-animations、animation-performance、mobile-native和web-design-guidelines。没有复制第三方品牌/素材、执行其安装器或改变项目/词典许可证。

## 5. 自动测试与浏览器结果

- `npm test`：**614通过，0失败，82文件**；原593保留，新增21项资产、主题边界、会话竞态、播放所有权、长手动释义、窗口尺寸、收藏和焦点等回归。
- TypeScript主应用及Kokoro Worker检查通过；正式build通过；OCR7本地资源与语音资源校验通过。依赖清单仅版本号改为0.3.10。
- [112组字幕时间序列](V0310-sequences-after.json)：112/112，178/178完整句参考恢复；这是文本状态机合成集，**不是图像OCR准确率**。
- 真实Chrome156.0.8078.48，临时隔离Context，仅本项目本地页面；无私人Profile、ChatGPT、全局桌面输入或屏幕/麦克风录制。
- [通用回归](V0310-regression.json)：30次原生PiP开/关，OCR初始化数不增；冻结/恢复、双行与位置变化、选择/DOM节点稳定、编辑/撤销、收藏、JSON合并、5轮停止/重启、模拟权限拒绝、刷新持久化、320px触屏、减动通过；stop后轨道全部ended。
- PiP专用：点词正确关联原句、双口音入口、收藏同步、最近句、实时更新、所属测试页切换、Worker崩溃自动恢复、停止共享及不支持时的网页面板降级通过。
- 主页面320/390/768/1100/1440全部无横向溢出；小窗200/248/320/390/400/640全部无横向溢出，操作可滚动到达。
- Tab/Shift+Tab、Escape分层关闭和焦点返回通过；700ms提示在500ms时未出现，随后出现且不越小窗；减动下无活动动画。无应用pageerror、正常流程外网或Ollama请求。

早期测试工具问题均保留过程记录后修复：旧导出器版本白名单拒绝V0310；深色文字对比度公式明暗倒置；全局Fetch拦截令原生PiP图片请求挂起；模型准备与PiP入口所在页面顺序错误。没有因此删除测试、降低准确率断言、清空个人数据库或改变生产模型逻辑。PiP验收改用独立Chrome、仅本地DNS及请求审计，不依赖私人浏览器。

## 6. OCR 性能对照（两次同条件均开启 PiP）

自制1280×720 Canvas captureStream(5) → 实际video/ROI → 本地Tesseract → 原拼接/去重 → React。每次约43秒、相同序列、独立Chrome；不是操作系统getDisplayMedia权限面板。源画面5fps与“有效采样/OCR任务率”分开。

| 指标 | 前 | 后 |
| --- | ---: | ---: |
| 真实图像完整句精确恢复 | 5/7 | 5/7 |
| 精确恢复句展示p50/p95，n=5 | 870.5 / 929.4ms | 857.2 / 924.0ms |
| PiP DOM更新p50/p95，n=5 | 837.2 / 929.4ms | 857.2 / 924.0ms |
| 有效采样率 | 0.866Hz | 0.857Hz |
| OCR任务吞吐（含定位） | 1.371Hz | 1.381Hz |
| Chrome进程树CPU p50/p95，n=43 | 8.6 / 50.8% | 10.3 / 50.3% |
| Chrome进程树RSS p95/最大 | 1793 / 1806MiB | 1788 / 1801MiB |

没有从这5条和约5ms差异宣称显著提速。DOM+rAF不是物理显示时刻；ps/RSS为整个自建Chrome进程树的近似采样，并非独占内存/整机负载或严格实验室隔离。

两处既有错误仍为 `| never thought we would meet again.` 和 `really wanted to tell you the truth.`，分别涉及I/竖线和首字遗漏；其余五条准确，前后列表一致。没有让PiP或AI掩盖、补写这些错误。字面三帧两句在合成状态机测试中仍正确；真实OCR两处错误不能混称为已修复。

完整裁切、宿主调用、稳定等待、拼接、去重、长任务、逐样本时间及原输出见 [PERFORMANCE](V0310-PERFORMANCE.json)、[前](V0310-browser-before.json)、[后](V0310-browser-after.json)。

## 7. Kokoro 与资源保护

使用已存在的四份本地模型文件，8个模型资源请求重定向本机，不实际联网下载或提交模型。32个真实Kokoro播放样本：4文本×美音am_michael/英音bf_emma×首次/缓存×单独/并发。声音偏好、ONNX、缓存键、模型及播放算法没有更换；player仅增加只读请求revision，供UI所有权清理。

| 指标 | Kokoro单独 | OCR＋PiP＋Kokoro |
| --- | ---: | ---: |
| 新音频点击→AudioBufferSource.start p50/p95，n=8 | 2502.7 / 3831.2ms | 2305.9 / 3849.5ms |
| 缓存相同调度p50/p95，n=8 | 0.430 / 0.585ms | 0.535 / 0.625ms |
| 这些缓存重播的新推理次数 | 0/8 | 0/8 |
| 进程树CPU p95 | 224.4% | 290.9% |
| 进程树RSS最大 | 1928MiB | 2167MiB |

并发确有CPU/RSS成本，没有宣称零影响。上述是**JS到播放器调度，不是耳朵听到首声**；未使用麦克风、系统音频回环或独立真人听感验证，不能据此宣称声学p95≤100ms或音质更好。模型可能已由用户授权的预加载初始化，新文本指标不等于每次应用冷启动。所有权测试使用真实player区分新旧请求，包含同文本/声线、被动组件卸载、变更句子和自身取消；正常音频同步路径不调用Qwen。

三分钟连续运行：临时历史60、OCR profile120、原文trace60、文本profile120；JS heap16.94MiB，Chrome进程树RSS最大2254MiB，CPU p95 175.9%。没有观察到这些核心缓冲无界增长；仍不足以证明数小时稳定。并发阶段确认PiP未关闭，长阶段终点没有独立采样原生窗口可见性，不能冒充macOS持续置顶验收。

[完整并发样本与资源](V0310-load.json)。

## 8. 真实限制与人工验收

1. 无头Chrome确实创建了Document PiP窗口目标并实际交互，但没有验证macOS原生置顶、全屏视频、Spaces、屏幕录制授权弹窗或安装后的App图标。
2. 本任务在所属测试标签间切换时，headless仍报告document.hidden=false；不能证明真正后台限速已解决。未操控用户Chrome或私人视频补测。
3. Chrome可调整窗口尺寸且限制面积；位置与永久置顶不受网站无条件控制。极小窗需要纵向滚动，不能同时展示完整词典所有内容。
4. 原有真实OCR仍5/7；I/竖线与漏首字继续需要后续OCR专项，词典/AI没有替它猜词。
5. 发音物理首声、人耳音色及真实扬声器是否被系统策略阻止未验证。新生成仍需秒级，缓存路径没有再次推理。
6. 旧4185/app是设计审阅工具，不是正式Vite启动入口；正式手动验收使用项目根目录`npm run dev`后的127.0.0.1:5173。任务未操作现有4185用户标签页。

Mac Chrome建议：主动共享本地自制字幕页 → 开独立窗 → 切到该视频标签，观察3–5分钟 → 冻结、点词、英美播放、收藏 → 拖动窗口边缘/展开按钮 → Esc收词卡再关窗 → 返回主页面检查词库/句子 → 停止共享确认系统指示消失 → 重启并取消一次授权。验证系统窗口行为需用户真实授权流程，不绕过DRM/隐私限制。

## 9. 文件与复跑

完整清单见 [V0310-files.txt](V0310-files.txt)。主要代码变化：`pip.ts`会话；`FloatingLearning.tsx`Portal交互；`LearningDock.tsx`共享紧凑操作；`MiniWordCard.tsx`折叠与关闭；两个发音控件及`use-owned-playback.ts`所有权；`brand.css`只保留图标几何，`pip.css`只作用于小窗；App接入关闭选词，两个入口引入对应CSS。OCR、拼接、词典、学习数据库、既有四份网页样式和AGENTS原件不变。

验证工具均为项目内受控脚本，无新依赖或下载脚本：

```sh
npm test
npm run typecheck
npm run build
node scripts/build_v0310_baseline.mjs
python3 scripts/serve_subtitle_benchmark.py                 # 4181 正式dist
python3 scripts/serve_subtitle_benchmark.py --baseline-v0310 # 另一个终端，4183 基线
```

已有Playwright运行时通过`SENTENCEDOCK_PLAYWRIGHT`显式指定。依次运行`check_v0310_brand.mjs`、`check_v0310_colors.mjs`、`check_v0310_pip.mjs`、`compare_v0310_pip.mjs`；`SENTENCEDOCK_REPORT_TAG=V0310`支持既有OCR benchmark/regression/load工具。前基线报告拒绝覆盖，重测时应保留旧文件并另作记录，不触碰用户学习数据。`report_v0310.py`用nearest-rank规则从原始JSON重算统计。
