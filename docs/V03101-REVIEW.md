# 提交前只读代码复核

基线99a04dbe50ec8281340abc20435f4736215fe32a；审查当前增量，没有改动Git/源码、启动浏览器或独立声称测试通过。

结论：未发现Critical/Important；两项Minor已由实现者核实并修复：

1. SourcesSettings原先只比较savedSentence，句子相同但标题不同的历史收藏来源不可见。改为有历史句子字段时比较句子或标题；空历史句子也处理。新增回归先失败后通过。
2. DisclosureSummary样式原先只在主入口词卡CSS中，独立实验/计时/OCR测试页可能出现原生marker与SVG并存。改为组件直接导入共享CSS，OCR测试入口同时加载正式词卡样式；真实浏览器验证三个入口list-style none、Enter/Space和展开旋转。

被检查但未扩展的范围：

- 未保存草稿跨页面持久化不属于本轮；延续README及原导航“切换/关闭前先保存”约定。Sources导航不会自动保存用户未提交输入。
- 基线已有口音override、短语收藏及OCR算法没有为本轮重写。
- 无头声源调度不代替物理出声或真人听感；可见macOS窗口置顶没有虚构验收。

实现者应用React清单：不因字幕/播放更新重挂昂贵引擎，旧下载不调用停音setter，取消/权限有独立验证；effects清理监听与异步结果；SVG具装饰语义，标签与原生summary保留；只静态命名导入已核实图标；无新动画依赖、全局transition:all或全站Token更改。
