# SD 三版精修 / V0.3.9.2-icon-polish

**A、B、C 全部保留，均为待用户选择候选。未替换正式 favicon、导航品牌或应用图标。** 旧版 `../v0392-sd/` 未修改。完整说明与实际验收见 [ICON-POLISH](../../docs/V0392-ICON-POLISH.md)。

## 看图

- `index.html`：统一审阅页，每版同等展示，含前后对比、全部尺寸、三种语言组合、深浅背景、真实应用截图及情境应用稿。
- `overview.png` / `overview-dark.png`：三版总览。
- 每个候选的 `presentation.png`：该方向的完整展示板。
- `gallery-full.png`：完整网页截图。
- `iterations/round-1` 至 `round-4`：保留几何迭代。第一轮B有SP误读风险，第二轮恢复完整D，第三轮柔化转角/填充化边缘。A主稿首轮通过几何检查后保留；C第二轮缩浅托座，第四轮三版都增大了16/32px的光学字面。

本地查看（专用服务仅监听127.0.0.1，未公开部署）：

```sh
cd /Users/liuqinan/Documents/SentenceDock
# 若没有dist先运行npm run build；本轮已实际构建
python3 scripts/serve_sd_polish.py
# http://127.0.0.1:4185/
```

服务只映射候选、旧候选和现有dist，供真实应用预览，不提供上传或模型代理。不要把个人浏览器接给验收脚本。

## 文件选择

| 文件 | 用途 |
| --- | --- |
| `sd-*.svg` | 1024主图，256几何坐标；全部填充轮廓，无字体/描边依赖/外部素材 |
| `sd-*-small.svg` | 16/32px光学稿，拉开字间通道；不是额外设计方向 |
| `sd-*-16/32/64/128/256/512/1024.png` | 真实像素导出；16/32来自small，其余来自主稿 |
| `sd-*-symbol-ink.svg` / `-symbol-paper.svg` | 去底板的单色与反白符号，适合未来品牌区；不是系统菜单栏生产包 |
| `lockup-en-*` | 图标+SentenceDock |
| `lockup-zh-*` | 图标+拾句英语 |
| `lockup-bilingual-*` | 英文主名/中文副名；light、dark各有SVG和PNG |
| `application-desktop.png` / `application-mobile.png` | 实际V0392应用1440/390px截图；独立测试Context临时替换品牌DOM，源码与正式资源不变 |

A：更紧密、稳重的原创SD字面，优先适合通用国际化品牌。B：完整D下部自然连成书签，产品语义更直接。C：删除内卡片框，字母与开放托座表达停靠，工具感更强。三者都支持多语言产品方向，没有字母教学、国旗或语言限定符号。

## 交付及合规边界

主图标为原创几何，不含字体、第三方Logo或Phosphor路径。SVG无脚本、外链图片、滤镜、遮罩或渐变。B的米白底板有极细的浅灰绿填充边缘，单色版本不带该底板。PNG来自独立Chrome，保留透明圆角；所有21个尺寸及39份导出记录在 `validation.json`，含SHA-256。

品牌组合稿使用本机系统字体文本，适合网页候选预览，不分发字体文件；并非已经轮廓化、跨平台字形完全固定的商业印刷字标。纯SD主图不依赖字体。色值为sRGB CSS HEX；没有宣称提供了印刷CMYK或Display-P3认证。

桌面与手机图是实际应用；欢迎/深浅卡片是可运行的品牌应用稿，favicon标签栏是明确标注的HTML情境示意。已核对独立应用页的真实favicon链接、32px文件及HTTP200，**没有声称取得原生Chrome标签栏或Finder/Dock截图**。

参考方法和许可见 `SOURCES.json` 与 `REFERENCE-LICENSES.txt`。未执行外部Skill脚本、安装依赖或调用图像服务。Logo Banner的raster-only流程不适用于本轮SVG要求，仅借鉴其深浅一致与中英文层级规则；未声称使用其生成工作流。MIT Skill许可不等于新品牌完成商标清查；没有擅自设置整个项目的新许可证。

未做全球商标/名称相似性检索、受众辨识实验、Icon Composer/Xcode/Finder/Dock生产验收。本轮成果是精修候选，不是已定稿商标或已安装的原生Mac图标。

## 复跑

使用本机已有Playwright，不安装新工具：

```sh
# 新几何应指定新的round，已有快照若内容不同会拒绝覆盖
node scripts/design_sd_polish.mjs round-5
node scripts/present_sd_polish.mjs
# 先在另一个终端启动上面的4185专用服务
SENTENCEDOCK_PLAYWRIGHT=/Users/liuqinan/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs node scripts/render_sd_polish.mjs
```

生成器只写此新目录；不会写旧候选、public/favicon.svg或App品牌引用。渲染器自己创建/关闭临时无头Chrome，仅允许本项目4185地址，不启用语音、OCR或Ollama，不使用屏幕/麦克风权限。
