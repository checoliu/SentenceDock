# SD 图标候选：未集成

产品名保持 SentenceDock / 拾句英语。三套结构独立，不是同图换色。建议先评选 A：字母最清晰且不限定语言。B 的书签细节、C 的卡片/停靠细节在16px时弱于大尺寸，仍属候选，不宣称最终商标或macOS生产图标。

- A Soft Monogram：开放圆润 S + 稳定 D，墨绿底米白字。
- B Sentence / Bookmark：完整D与独立书签尾，米白底墨绿字。首稿D近似P，已分离尾部后重新渲染。
- C Dock / Card：双字母在知识卡中停靠，保留温和浅绿托线。

每组 `icon.svg` 为原创1024画布、256几何坐标源稿；`icon-16/32/64/128/256/512/1024.png` 为真实Chromium栅格导出、逐一校验像素尺寸。`overview.png` / `index.html` 提供多尺寸、深浅背景、favicon、导航、中文/英文组合及启动情境。情境为设计示意，不是系统Dock/Chrome界面截图。主图标无字体、外链、位图、脚本、滤镜；预览组合文字用本地系统字体，未分发字体文件，不当作已轮廓化的商业字标。

构图：240/256的单圆角外形；字形约占宽度70%，用少量自制曲线和18单位等比笔画。A/C保留可编辑stroke，B含填充/负形；正式印刷/刻切前可在矢量工具展开stroke并清理连接。本轮没有Xcode、Icon Composer、icns打包或真实Finder/Dock验收。

参考方法：kaankiziltug/logo-design-skill（MIT，SVG构造、16px与反白检查）；LcpMarvel/macos-app-icon-designer（MIT，单轮廓、光学尺度、情境标注）；Misoto22/logo-banner只参考一致性与主图不塞名称，其raster-only生成流程未采用。全部字形自行构造，没有使用Skill案例Logo、Phosphor/Tabler图标、Aiko或其他商标。没有外部图像API调用。

本项目未被擅自设置新的开源许可证；参考Skill的MIT不等于候选已获商标清查。本轮未做商标/名称和全球相似标识清查，不能保证商用零风险。正式favicon、现有主图标、品牌文案均未替换，须由用户明确选定后另行集成。

复跑：`node scripts/design_sd_candidates.mjs`；在此目录启动仅本地4184静态服务后，设置既有Playwright路径并运行 `node scripts/render_sd_candidates.mjs`。无需安装工具或调用图像服务。
