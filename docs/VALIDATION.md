# V0.1 验收记录

日期：2026-10-23。环境：macOS、Node 22.23.2、npm 10.9.8。

## 自动验证

- `npm ci --no-fund --no-audit`：通过，使用锁文件安装 109 个包，无需 legacy 参数。
- `npm test`：3 个测试文件、20 项测试通过。
- `npm run typecheck`：通过。
- `npm run build`：通过，37 个模块，运行时 bundle 约 257 kB（gzip 约 81 kB）。
- `npm ls --depth=0`：依赖树正常；运行时只有 React 和 React DOM。
- `npm run dev`：Vite 成功监听 127.0.0.1:5173，HTTP 200。
- `npm run preview`：生产包在 127.0.0.1:4173 成功显示空白学习空间，空文本提交显示明确错误，浏览器无 error/warn。
- 源码网络/日志定向检查：无业务 fetch、XHR、WebSocket、sendBeacon、调试日志或 HTML 执行入口。
- lockfile 许可检查：MIT、MIT-0、Apache-2.0、BSD、ISC、CC0、BlueOak 等宽松许可；无 GPL/AGPL 包。根项目未授予对外开源许可证。

## 交互与布局

内置 Chromium 实际完成：载入主动选择的原创试读文本并分句；点击 discoveries；将词形改为 discovery、手写中文释义并收藏；刷新后按中文搜索；复习基本记住后显示下一次时间；JSON 下载后通过文件选择器读回、显示计数预览并确认合并；保存现有词卡；面板鼠标拖动、方向键移动、Home 复位及收起。

在 1440×1000 桌面与 390×844 窄屏检查布局。窄屏 document.clientWidth 与 scrollWidth 都为 390，无横向溢出；面板默认收起。浏览器检查无 error/warn 日志。临时视口覆盖已恢复。

组件测试还验证：真实 IndexedDB 边界下的收藏、重新挂载后读取、搜索无结果、复习掌握、确认删除；新建材料不覆盖已有材料；导入更新当前材料后继续阅读和保存不会回写旧正文。

## 已修复的失败回归

- Intl.Segmenter 对 Dr. 称谓缩写的错误分句。
- 新建材料使用当前材料 ID 而覆盖旧文。
- 导入后阅读状态未刷新导致旧正文回写。
- 合并累计材料数量、字节数超过可恢复备份上限。
- 不一致词卡 ID 导致编辑时丢失原卡上下文和生成重复卡。

这些回归均已观察对应测试失败，再修复并通过完整测试。

## 验证边界

独立 Mac Chrome 自动控制接口不可用，原生窗口连接超时；因此未宣称完成独立 Chrome 的交互自动化，实际浏览器验收使用内置 Chromium。未模拟真实磁盘满或系统清理 IndexedDB；相关失败提示已实现，坏备份及超限写入的原子保护有自动测试。未验证未来功能，也未创建远程 GitHub 仓库或公网部署。
