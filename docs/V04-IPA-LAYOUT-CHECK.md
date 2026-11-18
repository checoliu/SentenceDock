# V0.4 音标布局与定向核查

基线：12e3b67e33821c05694030fd74c96d4fe947f6f8。

共享 AccentPronunciation 改为左英右美。标签12px、IPA14px，顺序为标签、音标、独立喇叭按钮。字体使用支持IPA的本机字体回退，不下载字体。删除组内装饰背景和边框，保留按钮焦点提示及原有播放状态、来源详情、错误提示。完整词卡旧CSS仍含74px高度、两列子网格和标签28px占位，是窄屏异常换行的原因，已同步清理。超长音标允许在本组内自然换行，绝不省略、裁切；两组始终并列（既有极窄PiP小于260px的降级策略未改）。

## 实际验证

- 新增失败测试先证明旧顺序和整组按钮结构不符合要求，再验证英式bf_emma、美式af_heart路由；既有自选声线测试继续验证am_michael/bf_emma。只改变展示，没有改动声线、Kokoro、音素和缓存。
- 160个测试文件、1592项通过；两套TypeScript检查、正式构建、git diff --check通过。构建仍有既有大分块提示。
- 独立Chromium：320/390/768/1100/1440px、1440px下CSS zoom=2等效缩放；7种词卡语境共42次。均无页面横向溢出、组内越界或pageerror。截图实测320px interesting双音标完整并列。
- 18个实际查询：she、beside、besides、run、running、went、gone、children、better、record、present、lead、read、wind、close、live、use、interesting。均有英美候选，查询没有把原形音标冒用到变形词，无当前表层词头错配、无source枚举缺失，源记录保持不变。这是来源/地区/词形核查，不等于全部音标经过专家认证。
- record/close/use共5条已知来源冲突继续隔离；未标地区候选继续保留未标地区，未强填英美栏。强弱读及异读仍在来源详情可查看，不能将其误作地区差异。
- 定向词典测试继续核查she/beside、功能词强弱读、read/lead/record/present异读、held表层读音及来源漂移保护。未发现新增有足够证据修改的音素问题，本轮音标原始数据改动为0，不将排版变化称为读音修复。

少量公开核对参考（不导入商业词典数据）：
- https://dictionary.cambridge.org/help/phonetics.html
- https://dictionary.cambridge.org/pronunciation/english/she
- https://dictionary.cambridge.org/pronunciation/english/beside
- https://dictionary.cambridge.org/pronunciation/english/read
- https://dictionary.cambridge.org/us/pronunciation/english/record

## 证据与限制

本地详细结果：`.test-tools/ipa-layout/browser.json`、`source-audit.json`；截图`interesting-320-1.png`等位于同目录。本轮未在浏览器下载模型、重新合成音频或进行真人听辨；按钮参数测试通过不代表新的人耳认证。未重新测试原生PiP置顶行为。

2026-11-18收尾：仅将本轮布局、样式、测试及本记录创建本地提交；未推送或部署。原有两个未跟踪上传资料保留。未改学习数据、原始词典和IPA，5条待核冲突未处理。提交SHA以Git记录和最终交付为准。
