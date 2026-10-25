# V0.3.4 真实视觉截图

来自独立临时Chrome、仅本项目本地原创材料，未修改像素。桌面1440×1000、手机真实390×844视口。PiP使用viewport:null，图中不包含Chrome原生标题栏。数据与限制见[V034验收](V034-VALIDATION.md)。

| 验收内容 | 桌面 / 原生 | 手机 |
| --- | --- | --- |
| 56px球 | ![圆形入口](screenshots/v034/orb-1440.png) | [390px](screenshots/v034/orb-390.png) |
| 336px迷你卡 | ![迷你卡](screenshots/v034/mini-1440.png) | [390px](screenshots/v034/mini-390.png) |
| 独立PiP收起 | ![原生内容248×76](screenshots/v034/pip-minimized-native.png) | — |
| 独立PiP展开 | ![原生内容336×266](screenshots/v034/pip-expanded-native.png) | — |
| interesting | ![完整词卡](screenshots/v034/interesting-1440.png) | [390px](screenshots/v034/interesting-390.png) |
| realized | ![完整词卡](screenshots/v034/realized-1440.png) | [390px](screenshots/v034/realized-390.png) |
| learned形容词场景 | ![保留两种词性](screenshots/v034/learned-1440.png) | [390px](screenshots/v034/learned-390.png) |
| learned动词场景 | ![动词优先及独立音标匹配](screenshots/v034/learned-verb-1440.png) | — |
| 合法例句 | ![真实例句](screenshots/v034/dictionary-examples.png) | — |
| 合法搭配 | ![真实词组](screenshots/v034/examples-phrases.png) | — |
| 缺义、无扩展 | ![无空面板](screenshots/v034/qzxtest-1440.png) | [390px](screenshots/v034/qzxtest-390.png) |
| 阅读空间 | ![正常阅读](screenshots/v034/reader-1440.png) | [390px](screenshots/v034/reader-390.png) |
| English多词性 | [中文名词与形容词](screenshots/v034/English-1440.png) | [390px](screenshots/v034/English-390.png) |

打开完整词卡的截图同时证明正文有独立留位；卡片内部滚动，词性与原形不混排。词卡上的喇叭可以先准备，截图并不证明该项音频已预生成。真实就绪/点击测量另见性能JSON。

## 拆词前后

[修复前的reali/ze](screenshots/v034/before-realized.png)与上方realized对照：数据未损坏，旧38px网格及anywhere换行造成异常，现已在通用布局修复。
