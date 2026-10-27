# V0392 官方 Skills、排版及资产来源

完整读取清单、官方URL与修改日期在 `V0392-SKILLS.json`。本轮通过GitHub只读接口核实；没有安装任何Skill/依赖、执行安装或搜索脚本、迁移Tailwind、调用付费服务、替换AGENTS。

| 实际读取的技能 | 许可/依赖边界 | 应用规则 → 实际实现 |
| --- | --- | --- |
| Microsoft frontend-design-review + quick-checklist | 仓库MIT；文档注明Anthropic设计指导来源。未复制组件代码，无Figma/Storybook项目则以现有CSS体系为准。 | Frictionless/Trustworthy：共享源由真实getSettings类型与尺寸描述，不猜网页名；一个主采集操作、错误有下一步。`CaptureStudio.tsx`、`capture-status.ts`。 |
| UI UX Pro Max + quick-reference | MIT；可选Python标准库搜索/CLI安装，本轮均未运行。不是使用数据搜索匹配的结果。 | 使用明确的静态指南：状态语义、4.5:1对比、标题/行长、窄屏重排、focus可见；`experience.css`、声音设置直达。未采用其Tailwind或其他整套技术栈。 |
| Emil emil-design-eng | MIT；纯文档，可选组件/动效库未安装。 | 高频操作即时；复用已有词卡，不为新状态重挂载；采集状态归纳、去重复提示。 |
| Emil apple-design | MIT；不复制Apple素材或界面。 | 内容优先、稳定的查词空间、排版层级与适度边界。控制预览高度同时让CropOverlay继续按contain坐标映射。 |
| Emil animate | MIT。 | 动效频率门控：字幕、读音就绪更新不应装饰性动画；本轮新增动画0，沿用V038按钮按下反馈。 |
| Emil review-animations | MIT。 | 检查可中断、键盘即时、减动与明确属性；未引入all、尺寸动画、弹跳和不可中断循环。 |
| Emil animation-performance | MIT。 | 无逐帧React状态；视频轻量像素变化仅通知单Worker，500ms预算，忙时合并一个标记；不新增will-change和大面积模糊。 |
| Emil mobile-native | MIT。 | 保留safe-area/dvh/16px输入、不禁用缩放；触屏词卡关闭按钮44px，原焦点/手势替代保留；实体手机仍未验证。 |
| Vercel web-design-guidelines + command.md | README声明MIT；根LICENSE/ LICENSE.md接口均404，因此仅采纳公开规则，不复制实现。 | 标签与实际动作一致，未启用发音进入真实设置区、未就绪明确“准备”、就绪才播放；保留错误、按钮语义、Tab/Escape和动态reduced-motion。 |
| kaankiziltug logo-design + svg-construction/testing-checklist | Skill文本/脚本MIT，图库商标不因MIT可独占；未下载图库、运行工具或复制案例。 | 原创SD、三种结构、SVG无字体主稿、两轮视觉检查、16px检查；`design/v0392-sd`。用户明确要求直接交付全部候选尺寸，故未在单方向选择前停止；未集成正式资源。 |
| Misoto22 logo-banner | MIT；该工作流限定ChatGPT Image/raster，且可能含外部生成要求。 | 仅作用户指定的辅助参考，采纳主符号与品牌组合分离、深浅一致；本轮按用户SVG要求使用几何设计，没有执行它的raster-only生成工作流。 |
| LcpMarvel macos-app-icon-designer + design-and-delivery | MIT；可选sips/iconutil/ImageMagick，未安装/执行外部工具。 | 单轮廓、光学尺寸、透明外角、小尺寸、深浅与情境检查。只交付Web候选，未称为已通过原生Mac图标验收。 |

Emil前三项与本任务前轮读取文件内容完全一致，已按新GitHub返回值核对，并实际读取新增animate/animation-performance/mobile-native。因用户品牌、无新依赖与性能要求，未采用规则中装饰渐变、页面入场stagger或强制组件库建议。

## 站内图标

核对现有Icon全部名称（导航、播放/停止、收藏、删除、搜索、关闭、展开、提示等）：统一24坐标、1.6线宽、round cap/join、aria-hidden，实际按钮另有标签。Phosphor core 2.1.1与Tabler React 3.49.0均MIT；前者无运行依赖，后者peer React>=16且依赖同仓图标包，现有React19满足声明范围，但未安装/集成/测量其包体。只参考柔和轮廓，修正本地book图标偏右1单位及screen硬角，不更换库或接口、不把第三方图标用于品牌标志。

## 视觉决策与动效复核

| Before | After | Why |
| --- | --- | --- |
| 采集页大外框、预览随源页面高度撑大 | 开放布局、16:9预览容器+440px上限，视频contain | 操作不被推远，裁切仍对应实际视频内容。 |
| 未知Canvas/浏览器类型也提示窗口递归 | 仅实际window/monitor显示该提醒；未知类型明确核对预览 | 不用推测的共享源信息误导用户。 |
| 工具栏写“播放”却只准备、或要求已授权用户再次启用 | setup/prepare/play/busy分别命名，设置入口实际聚焦 | cached:false是尚未刷新的快照，不能据此取消已有授权。 |
| 上方字幕锁定后，复查只看下方候选 | 只有候选位于原锁定区域才提前结束搜索 | 保护真实字幕，避免锁到页面说明。 |
| SD书签D首稿近似P | 保持完整D，下方书签分离 | 首先保证字母可读，不能为隐喻破坏SD。 |
| V038动效已有中断/键盘/减动 | 原实现保留，新增动画0 | Approve：无新增动效风险；不为视觉重建语音生命周期。 |

未知模型首次准备可能包含初始化，不伪造独立“已在播放”状态；错误消息来自既有播放器，设置类错误提供真实入口。所有设计/品牌预览是独立候选而非正式品牌变更。
