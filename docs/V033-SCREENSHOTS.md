# V0.3.3 新旧截图

所有图来自本任务独立临时 Playwright 上下文、原创验收材料。桌面1440×1000；手机真实390px文档视口。截图未修改像素，不涉及个人Chrome或其他网站。

## 词卡与阅读层级

| 改前 | 改后 |
| --- | --- |
| ![旧词卡](screenshots/v033/before-card-desktop.png) | ![当前词形中文优先的词卡](screenshots/v033/interesting-desktop.png) |

移除重复音标/词性和播放器技术状态；保留当前词形中文、简洁双口音与必要操作。原形、异读、资料和编辑按需展开。右侧留位，正文不被覆盖。新版图中的模型音频已经实际准备，未自动播放；未准备状态另见[真实按钮状态](screenshots/v033/interesting-unprepared-desktop.png)。

| 手机改前 | 手机改后 |
| --- | --- |
| ![旧390词卡](screenshots/v033/before-card-390.png) | ![新390词卡](screenshots/v033/interesting-390.png) |

## 阅读空间

| 桌面 | 390px |
| --- | --- |
| ![阅读空间](screenshots/v033/reader-desktop.png) | ![390阅读](screenshots/v033/reader-390.png) |

| 选句展开 | 390px选句 |
| --- | --- |
| ![紧凑工具](screenshots/v033/selected-sentence-desktop.png) | ![手机紧凑工具](screenshots/v033/selected-sentence-390.png) |

正文只显示一次；朗读、点词、收藏、校正、复制在一行。更多保留逐句移除、拆合句、分组、撤销与来源详情。

## 字幕捕获

| 改前 | 改后 |
| --- | --- |
| ![旧字幕页](screenshots/v033/before-capture-desktop.png) | ![新字幕捕获页](screenshots/v033/capture-desktop.png) |

新页面只负责捕获，识别记录进入阅读空间；必要权限/失败/冻结状态仍可见。[390px捕获截图](screenshots/v033/capture-390.png)。

## 识别框同区域比较

| 正常 | 悬停 |
| --- | --- |
| ![细线四角](screenshots/v033/crop-normal.png) | ![悬停控制点](screenshots/v033/crop-hover.png) |

四个细角，悬停出现小控制点；透明触控目标32px。图中框和实际OCR裁剪来自同一video区域。性能、流程分母和待人工事项见[V033验收记录](V033-VALIDATION.md)。
