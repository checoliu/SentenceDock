# V0.2 共享字幕学习

基线 e7f56d6175bc10b66b538bb112ec915bc9da7aa3。此版本增量添加字幕学习，原词典数据、数据库 schema 1、JSON version 1、旧词卡 ID 与字段均不变。未授予全项目新的代码许可证。

## 实现与权限

在「字幕学习」点击「开始共享画面」，同步调用 getDisplayMedia，Chrome 每次显示选择器。允许选择标签页、窗口或屏幕；audio=false，不请求麦克风/摄像头。页面必须在安全来源运行，127.0.0.1 的本机开发地址符合要求。macOS 可能另需系统屏幕录制权限。

单个会话复用一个 Tesseract.js OCR Worker；外层所有权 Worker 使初始化或识别期间也可即时终止其子 Worker。成功初始化后约每2秒启动一次识别；一次识别超过2秒时等待其完成，不建立并发任务或积压队列。初始化超时45秒、单次识别20秒，连续3次识别失败停止并释放资源。

字幕区域默认 x=5%、y=70%、width=90%、height=25%，四个滑块可修改。裁剪尺寸按画面边界钳制，OCR图像限制1600×600。黑屏采样检测、置信度小于55、字母占比不足、空白、明显重复字符等会提示或过滤。相邻有效结果去掉大小写/标点后相同不重复接收；不维护永久历史。结果是 OCR，不保证拼写正确，不用词典或模型编造句子。

冻结停止后续识别，并丢弃已在途结果；共享本身继续，不控制视频播放。手动修正立即更新学习面板，清除旧的单词选择；按句点击词语后复用 V0.1.1 词典/手动释义/收藏。收藏时使用点击词语所属句子和自填来源标题；同词不同来源仍保留原卡关联，显式选择才能改。恢复清除旧选择，Worker 继续复用。停止、浏览器停止共享、离开字幕页或 pagehide 都会关闭 tracks、移除 video.srcObject、清空临时 Canvas 并终止 OCR。停止后当前文本仍可留在页面内存，未收藏不会写数据库；刷新消失。

## 自身画面与 DRM

请求 selfBrowserSurface=exclude、surfaceSwitching=exclude；主应用设置当前源的 Capture Handle，检测自身标签页立即停止。标签页共享可显示预览与识别框；窗口、屏幕或未知模式始终隐藏预览，防止画面套娃。若识别出本页防递归标记则停止。浏览器提示属于建议，各浏览器支持程度不同；任意窗口裁剪可能看不到标记，不能承诺自动识别所有自身画面。此时请将 SentenceDock 移出共享区域，优先共享独立视频标签页。

黑屏可能来自无字幕、选错区域、最小化窗口或受保护媒体，无法据此确定 DRM。应用提示调整，不解除或绕过保护；不下载视频、截图、字幕或歌词。

## 本地资源与许可

已核对 [Tesseract.js 官方仓库](https://github.com/naptha/tesseract.js)、[Apache-2.0](https://github.com/naptha/tesseract.js/blob/master/LICENSE.md)、[本地安装文档](https://github.com/naptha/tesseract.js/blob/master/docs/local-installation.md)、[数据许可](https://github.com/naptha/tessdata/blob/gh-pages/LICENSE)，并核对 npm 7.0.0 元数据。Worker、core、英文模型路径全部指定为本机 /ocr/；模型 gzip 随代码提供。predev/prebuild 仅从已安装锁定依赖复制 Worker/WASM，核验模型哈希，没有运行时下载。

完整来源与协议：public/ocr/NOTICE.md、Apache-2.0.txt、model-manifest.json。CSP 只增加本地 Worker 与 WebAssembly 必需的 wasm-unsafe-eval，不允许一般 unsafe-eval 或外部脚本/连接。画面只存在内存中的 MediaStream/Canvas/PNG缓冲；不写磁盘/IndexedDB，不用 MediaRecorder，没有服务端或遥测。只有显式收藏的文字词卡按原逻辑保存。

已核对 docs/DICTIONARY.md 与 public/dictionary/NOTICE.md：词典贡献者、数据/软件许可分离、数据来源、转储日期、SHA-256、补充版本号仍可追溯；本次不改词库或补充快照。

## Mac Chrome 人工验收

1. `npm ci`、`npm run dev`，在 Chrome 打开 http://127.0.0.1:5173/ 。保留原地址与端口以访问既有数据；可先导出备份。
2. 「字幕学习」→「打开自制字幕测试页」。测试页选「暂停字幕轮换」，使一条原创英文字幕停留。回主应用点击「开始共享画面」，在 Chrome 选择**测试页标签页**，授权共享；不要选择 SentenceDock 主页面。
3. 根据预览用4个滑块框住白色字幕。等待英文模型初始化及识别；主页面学习面板应显示字幕。测试页「下一句」后约2秒更新；留在同一句不重复增加接收数。
4. 冻结后修正为 `The hospital is nearby. We can walk.`，点学习面板 hospital，确认词典与音标；手动写释义并收藏。来源应仅为 `The hospital is nearby.`。刷新后从词库查看，原有记录仍在。
5. 恢复识别，确认旧词卡选择清除且字幕继续更新。测试页切换黑屏后看到明确提示；恢复画面后提示恢复。停止共享后 Chrome 共享指示结束，再开始时重新弹出选择器。
6. 分别取消选择器、点击 Chrome 自带「停止共享」、在初始化期间点停止、切换到阅读空间，确认提示及资源释放。窗口/屏幕模式请把本页移出字幕区域，确认预览隐藏；不要为测试解除受保护视频限制。
7. DevTools Network 离线**外网**或断开互联网但保持本机服务可达，重启会话确认 Worker/WASM/eng 都来自127.0.0.1；学习数据/画面不应有外站请求。DevTools 全局 Offline 也会阻止本地请求，不能用其失败来断言需要外网。

测试页还提供「运行本地 OCR 自检」与「测试 Canvas 视频流 OCR」：前者读取原创字幕裁剪；后者经 Canvas.captureStream → video → 本地裁剪 → 实际 OCR 会话。它们验证真实引擎与视频帧链路，不代替 getDisplayMedia 选择器或 macOS 系统授权验收，不写学习记录。

## V0.3.2 结构化字幕

OCR帧只是片段，经稳定、清洗、重叠去重后进入有界状态机；保留原文/时间/合并来源/质量，可靠标点才完成分句，来源或明确说话者改变、超时、停止时保守提交待核对。A/C仅切换排版，不复制记录。原始片段折叠，选句工具就地显示。深色底OCR画布可临时反色提升字符辨认，不改原图、坐标或自动替换缺字。PiP关闭原因可见；当前容器仍立即pagehide，见V032-VALIDATION.md。
