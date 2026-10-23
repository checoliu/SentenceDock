# 数据、内容与许可

## 学习数据

材料、词卡、释义及复习记录只写入当前浏览器 IndexedDB。不上传、记录到服务器、发往第三方或用于分析。无账号、后端或云数据库。导出仅触发本机 JSON 下载；导入仅读取用户主动选择的文件，并在确认后写入本地。运行时没有 fetch、XHR、WebSocket 业务调用或埋点。Vite 开发模式会连接本机热更新 WebSocket，不携带学习记录。

HTML 内容安全策略限制资源来源为自身；开发连接仅允许自身与本机 Vite 热更新。不加载远端字体、图片、脚本或翻译服务。用户文本由 React 以文本渲染，不执行 HTML。

本地保存不等于加密保险库：同一系统/浏览器配置的使用者或具有读取该站点权限的扩展可能访问站点数据。清理站点数据、隐私模式结束或存储配额均可能影响记录。应用说明定期导出，不承诺浏览器绝不清理。

## 内容来源

没有商业词典数据、自动中文释义或自动词形还原。释义与词形由用户填入；默认词形仅转换大小写和弯撇号。应用自写的原创试读文本不来自影视字幕、音乐歌词或商业词典。用户应仅粘贴和导入本人拥有或有权使用的材料。本版本不自动抓取或下载字幕、歌词和网页。

## 权限与费用

无需摄像头、麦克风、屏幕捕获、跨应用控制或剪贴板读取权限。没有付费 API、付费服务、自动公网发布或公开仓库。依赖安装只下载开源开发包，不发送学习数据。

## 直接依赖许可

截至 2026-10-23，通过 npm 元数据及上游仓库核实版本、维护情况及许可证；精确安装版本见 package-lock.json。没有复制第三方项目实现代码。

| 依赖                                          | 用途                    | 许可证     | 上游                                                     |
| --------------------------------------------- | ----------------------- | ---------- | -------------------------------------------------------- |
| react / react-dom                             | 唯一运行时 UI 框架      | MIT        | https://github.com/facebook/react                        |
| vite                                          | 本地开发与生产构建      | MIT        | https://github.com/vitejs/vite                           |
| typescript                                    | 静态类型检查            | Apache-2.0 | https://github.com/microsoft/TypeScript                  |
| @types/react / @types/react-dom               | 开发类型定义            | MIT        | https://github.com/DefinitelyTyped/DefinitelyTyped       |
| vitest                                        | 单元与组件测试          | MIT        | https://github.com/vitest-dev/vitest                     |
| fake-indexeddb                                | 测试环境 IndexedDB 实现 | Apache-2.0 | https://github.com/dumbmatter/fakeIndexedDB              |
| @testing-library/react / @testing-library/dom | 真实组件交互测试        | MIT        | https://github.com/testing-library/react-testing-library |
| jsdom                                         | 测试 DOM 环境           | MIT        | https://github.com/jsdom/jsdom                           |

这些项目当前仍有维护更新。测试依赖仅用于开发，不进入生产应用。传递依赖以 lockfile 和 node_modules 中各包许可为准；本次安装许可检查不含 GPL/AGPL 包，未复制 GPL/AGPL 实现。未来添加依赖必须重新核验许可证和维护状态。

## 数据导入规则

version 为 1 的 JSON 对象，包含 exportedAt、words、documents。最大 10 MiB / 10,000 词卡 / 500 篇材料；字符串长度、日期、状态、复习次数和重复 ID 均先校验。未知版本直接拒绝，不静默降级。校验通过后单事务合并，保留更新时间较新的同 ID 记录，不删除本机其他内容；同时间优先本机。

本地数据整体与单份备份使用同一上限：10 MiB、10,000 张词卡、500 篇材料。每次保存或合并都在事务内先检查完整快照；超限会拒绝本次写入并保留旧数据，避免生成应用自身无法恢复的备份。JSON 使用紧凑格式导出。备份词卡 ID 必须等于规范化后的原词，不接受任意 ID。
