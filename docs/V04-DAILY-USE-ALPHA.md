# V0.4.0-alpha · Daily Use

基线95a3a254f6e29b42fd146493610e4be07ff73076，ui-hints-wip。开始时仅两项原有未跟踪上传资料。用户已指定直接实施与单智能体，采用现有React/TypeScript/CSS，不增加依赖。

实施范围：封存V0.3已知问题；复用原学习流程；新增独立localStorage反馈（五类、明确选择原句、有限容量、损坏/配额错误不覆盖）；在现有完整词卡和设置中接入；版本元信息统一；更新路线。未采用服务端/账号方案，不引入学习数据库迁移或全局状态重构。先验证反馈失败测试，再完成实现和正反例；最后运行隔离浏览器完整流程及全量正式测试。

## 实际交付

- package.json / 锁文件根版本与导航版本统一为 `0.4.0-alpha`，共享 `src/version.ts`。没有升级依赖或新模型。
- `docs/KNOWN-ISSUES.md`登记原14条POS、84条细义、7条审核参考及port/yield/spare与新30例限制，保留原caseId/行号。不修改任何历史标签。V0.3专项正式收尾，这些非阻断项不再阻止Alpha。
- 保留原阅读/词卡/字幕/PiP/收藏/复习/备份实现，没有重复开发。新增的是独立本地反馈闭环：五类、可选说明、原句显式勾选、版本/词头/原形/显示中文/POS/义项和合法来源身份。不上传，不自动改写词典。
- 完整词卡在例句之后提供「反馈这个词的问题」，默认折叠；迷你卡仍通过既有展开入口进入完整卡。设置提供反馈计数与JSON导出。
- 反馈使用独立localStorage键 `sentence-dock.feedback.v1`，上限200条/2MiB；无自动驱逐，损坏/配额错误不覆盖原记录且保留输入。导出不会清空反馈。学习IndexedDB、schema、word/document/sentence数据及备份格式均未修改。
- 墨绿米白主题、SD图标、字体和固定收藏底栏保留；只增加反馈区域局部CSS。不触碰OCR/PiP/Kokoro/ONNX/词典/IPA/语境规则。

## 自动测试及代码复核

先执行新增失败测试（模块尚未实现导致导入失败），实现后10/10反馈测试通过，覆盖原句默认排除/选择后保存、来源证据、持久化、JSON导出、损坏保护、非法分类、容量与配额错误、非嵌套表单按钮和可访问错误。

最终全量：153个文件，1478/1478通过（原1468+新增10），0失败。主程序及语音TypeScript通过，正式构建通过，git diff --check通过。没有重跑全库/181979句或619语义实验。现有jsdom scrollTo和Vite chunk >500kB警告保留，不为警告重构。

按React检查规则手动复核：独立组件、稳定label/id、type=button、不嵌套form、有界存储、清理事件监听、无额外模型初始化、不添加UI框架。严格沿用用户指定技术栈。

## 隔离浏览器真实流程

正式本地开发入口127.0.0.1:5173，全新headless Chrome/newContext，访问本项目本地地址；未连接个人Profile。`scripts/check_daily_use_alpha.mjs`执行并通过10个流程检查：

1. 首次启动，粘贴自写两句，保存材料，迷你卡展开完整卡，读取中文。
2. 展开已有英文释义，断言真实英文条目可见；默认原句例句保持展开。
3. 保存两条反馈，第一条不带句子，第二条勾选才带；来源身份实际保留。
4. 320/390/768/1100/1440px无横向溢出、反馈保存按钮可达、收藏底栏保留。200%等效检查采用720 CSS px/DPR2；不是原生浏览器菜单缩放。
5. 收藏单词→查看复习释义→基本记住，复习次数变为1；词卡获得焦点时Escape关闭并返回原单词。
6. 下载学习备份与反馈JSON，实际解析：1词卡/1材料/1次复习，反馈2条；原句选择与来源字段核对成功。
7. 刷新后二次启动材料/词卡/复习仍存在；已加载同词查询在浏览器offline模式的当前页面可用。
8. 字幕页面、共享入口及独立悬浮窗入口可用；未自动申请屏幕/麦克风权限。
9. 第二个空白隔离Profile导入刚导出的学习备份，明确确认合并，刷新后材料仍在。
10. 导入坏JSON被拒绝，既有恢复数据未损坏。

最终console error/pageerror/HTTP错误/未授权外部请求均0；正常学习没有Ollama请求。用户真实IndexedDB未访问/清空。截图和完整测试日志均为测试数据。

## 少量真实语音验证

另一个隔离会话仅将**已有**本地测试Kokoro资源流式写入该临时Profile缓存，没有联网下载。点击完整词卡中learn的美音af_heart、英音bf_emma、再美音复播，走现有真实Worker/ONNX及Web Audio路径，3次均为非零缓冲并调用播放调度，长度33000、19200、33000采样，采样率24000Hz。

这不是PCM一致性基准、不是物理扬声器首声或真人听辨。未重复44条PCM及昂贵性能试验；未更改声线、音素、缓存键或队列。人耳自然度与实际听见声音仍需用户验收。

## 验收工具问题与未扩大的修改

- 初始根元素CSS zoom模拟产生溢出，与原生缩放媒体查询行为不等价；改用明确标注的DPR/视口等效检查，未据此修改全站CSS。
- 大模型通过自动化协议整块复制时曾出现页面退出；改用隔离本地服务流式提供既有文件。不据此宣称产品存在模型内存泄漏。
- 语音脚本首次按ready等待/重复点击的假设不适合已有的音素首击直接播放路径，曾超时或多记一次调用；改为点击前后比较实际start记录，取得3次真实证据。
- 鼠标收藏重挂载后body焦点上直接发Escape不会触发词卡处理；已记录非阻断限制，最终验证明确先聚焦词卡关闭控件。不擅自改变现有焦点/语音生命周期。
- 先分开保存真实音频证据，再在轻量核心流程中验证其余步骤，最后在正式5173入口复跑完整非音频流程；没有把模拟播放事件当真实Kokoro合成。

## 离线与安装边界

现有manifest可解析，192/512图标存在，主题色未改。未发现Service Worker注册，未做系统安装验收；不能宣称已支持完整离线PWA。Mac本地服务器保持运行时，查词依赖本地文件而非互联网；当前页已加载资源的离线检查通过。服务器关闭后的离线冷启动不保证，首次模型下载仍需要明确授权。原生Document PiP系统置顶、macOS共享选择器、真实视频背景OCR与人耳试听继续保留人工验收。

## 立即运行与反馈

已有依赖，无需重复安装：`npm run dev`，打开 `http://127.0.0.1:5173/`。本轮已启动该仅本机服务；可在对应终端Ctrl+C停止，环境退出后需重新运行。正式构建预览为 `npm run build` 后 `npm run preview`，固定4173如占用则报错，不随意杀其他进程。不同地址/端口/Profile的数据不共享，换入口前先导出学习备份。

词卡→反馈这个词的问题→选类型/填说明→可选勾选原句→保存本地反馈；设置→问题反馈→导出问题反馈JSON。手动将文件交给Codex复现，不自动上传。学习数据备份、句子本导出和反馈导出分别处理。

复跑轻量浏览器：先启动本地应用，运行 `node scripts/check_daily_use_alpha.mjs`。需要已有Playwright运行时（可通过PLAYWRIGHT_MODULE指定），未新增项目依赖；ALPHA_ORIGIN可指定本机端口，只接受127.0.0.1。结果位于 `.test-tools/daily-use-alpha/browser-results.json`；音频证据另存audio-evidence.json；截图在screenshots目录。所有这些是隔离测试数据，未把模型或大型产物提交Git。

## 后续方向与当前状态

V0.5 Learning Experience；V0.6 Quality & Personalization；V1.0 Stable Release。仅规划，不自动进入下一版。详见ROADMAP与KNOWN-ISSUES。

本轮验证范围内未发现启动、查词、收藏/复习、反馈、持久化或备份恢复阻断。历史语义缺陷没有标为解决。词典、IPA、原审计、原用户文件与学习数据完整保留。原有未跟踪上传资料不纳入提交。

本轮独立5174测试服务已关闭；5173本地使用入口保留。未推送、未部署、未新建公网预览。验证后只创建一次本地Alpha提交；完整SHA见交付回复或git log -1。


## 截图

- [feedback-320.png](/Users/liuqinan/Documents/SentenceDock/.test-tools/daily-use-alpha/screenshots/feedback-320.png)
- [feedback-390.png](/Users/liuqinan/Documents/SentenceDock/.test-tools/daily-use-alpha/screenshots/feedback-390.png)
- [feedback-768.png](/Users/liuqinan/Documents/SentenceDock/.test-tools/daily-use-alpha/screenshots/feedback-768.png)
- [feedback-1100.png](/Users/liuqinan/Documents/SentenceDock/.test-tools/daily-use-alpha/screenshots/feedback-1100.png)
- [feedback-1440.png](/Users/liuqinan/Documents/SentenceDock/.test-tools/daily-use-alpha/screenshots/feedback-1440.png)
- [feedback-200.png](/Users/liuqinan/Documents/SentenceDock/.test-tools/daily-use-alpha/screenshots/feedback-200.png)

## Daily Use 定向优化验收（2026-11-16）

基线：ui-hints-wip / 781de0d351cec7961efb4d93b1ce1e8681bce7d5。保留原有两项未跟踪上传资料，不修改词典、IPA、学习数据库、模型、声线、OCR识别或PiP生命周期。

### 实际修改

- 采集页移除常驻的授权/本机处理长说明，必要隐私说明放入已有设置权限信息。字幕模式去掉A/C技术字母，空状态压缩为“暂无完整句子”。
- 字幕搜索在窄屏自适应，校正文本区取消继承的绝对定位，保留换行和草稿；390px真实复现由absolute/90px修复为static/120px，避免编辑框浮层覆盖。
- 自动暂存由60条提升至5000条；保留30分钟/本次内存/刷新清除规则。容量满后明确告警，保留最近未暂存文本，旧记录不因容量静默淘汰；提供全部暂存JSON导出、确认清空。超过容量不能永久保存全部后续字幕，需用户导出/清理。
- 每页最多50条，搜索覆盖全部暂存；保留原拼接、短时去重、编辑、收藏。去重先排除超过原12秒窗口的历史记录，避免对全部5000条执行昂贵文本比较。延迟候选以其原始观察时间判重；长暂停回归先失败、再修复通过。
- 阅读句子序号改为原生按钮，点击及Enter/Space切换对应既有工具栏；不打开词卡、不自动发音、不变句子ID与分词。
- 已授权Kokoro自动补齐13个所需文件，持久缓存不等于内存预热；未授权不下载。新增资源SHA/长度与写后回读验证，取消、离线、有界重试及联网恢复；权重已缓存但运行文件失败时仍可看到错误/重试。共享下载Promise避免StrictMode重复任务/丢失重试归属。
- 实测发现Vite拒绝导入public目录mjs：正式静态构建可用而开发播放失败。开发模块恢复依赖路径，生产保留已验证静态路径；真实开发及生产Worker/ONNX播放均再次通过。

### 实际浏览器和压力结果

隔离Playwright Chromium，本地5173开发入口及仅本机正式静态构建；不访问个人Profile。合成英文字幕使用实际稳定/拼接/去重流水线，不是直接填充结果数组。

|输入条数|实际保留|处理耗时|可见历史节点|
|---:|---:|---:|---:|
|60|60|11ms|50|
|200|200|76ms|50|
|1000|1000|506ms|50|
|5000|5000|2970ms|50|

5000条时观测JS已用堆约57.2MiB，1000条约36.9MiB；这些是受GC影响的快照，不是存活堆、峰值或泄漏结论。末条全库搜索9ms，导出实际5000条，清空至0。320/390/768/1100/1440px及720CSSpx+DPR2的200%等效检查通过，无横向溢出，序号工具栏、搜索、编辑、导出、收藏入口可见。未声称操作系统浏览器菜单的原生缩放已测。

浏览器证据：`.test-tools/use04/browser-results.json`及history-320/390/768/1100/1440.png、article-320/390/1440.png、history-200.png、edit-before/after.png。console/pageerror及非授权外部请求未见错误。

### 下载、缓存与真实音频

首次隔离会话确实从固定Hugging Face版本下载config.json、tokenizer.json、tokenizer_config.json、onnx/model_quantized.onnx四文件，并下载/校验2运行文件及7既有声线；合计117,660,953 bytes。刷新不重新下载，播放前Worker数0。证据speech-results.json保留首次真实下载及其后开发路径失败，未把失败记录覆盖成成功。

随后复测复用既有固定版本本地模型文件，明确不重复联网下载权重。speech-static-results.json和speech-dev-final.json均pass；实际learn美音af_heart、英音bf_emma及美音复播生成非零PCM，33000/19200/33000采样、24000Hz，调用原生Web Audio调度；序号对应原句朗读与离线缓存复播通过。并非44条PCM一致性基准，不是物理扬声器首声或人耳音质认证。

受控本地运行文件503注入实际尝试3次；断网重试无新增文件请求，恢复网络后自动补齐9文件。证据download-recovery-results.json；未冒称真实运营商故障。缓存持久化仅验证独立测试Profile；用户个人浏览器需打开应用、已有授权且网络允许后自行准备。

### 修改文件范围及限制

实现：scripts/copy_speech_assets.mjs；src/App.tsx；components/CaptureStudio、DataSettings、Reader、SentenceHistory、SpeechSettings；sentence-history.ts；subtitle-reading.css；speech/asset-integrity.json、runtime-assets.ts、use-startup-download.ts、model.ts、player.ts、kokoro.worker.ts。

测试：daily-use-history、speech-runtime-assets、speech-startup-download新增；speech-player、speech-ui、v039-history-safety定向更新。保留正确既有断言，旧60条容量断言改为新5000条合同，诊断trace仍限60条。文档仅更新本页及SPEECH.md。无新增依赖、大型审计或模型资源Git入库。

限制：未重新运行全词库、18万句、44条音频或实体系统共享/PiP置顶专项；未核验物理出声延迟和真人听感。默认授权不绕过；现有模型/phonemizer许可限制继续适用。最终正式测试、类型检查、构建与Git结果见本节后续记录和提交交付。

最终验证：npm test 为156个文件、1497/1497通过（19.27s）；npm run typecheck 主应用及speech均通过；npm run build 通过（Vite 3.11s）；git diff --check 无输出。既有jsdom scrollTo未实现提示与构建大分片警告仍存在，未为消除提示扩大修改。新增zoom-results.json及history-200.png记录200%等效截图，不冒称原生菜单缩放。

截图最终复核补充：编辑框曾使绝对定位工具栏上移覆盖句尾，现仅编辑态工具栏回到正常流；editor-layout-results.json记录五档宽度均位于句子下方、保留空行且无横向溢出，edit-after.png已更新。修改后再次全量1497/1497通过，build（包含两套TypeScript检查）通过。
