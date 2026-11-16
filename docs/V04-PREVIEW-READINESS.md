# V0.4 Preview 发布准备与停止记录

日期：2026-11-16。基线：e337c73fc55ccfe779c0e2016fed2e979a70d83a。未创建Vercel项目、未上传构建、未部署Preview或Production、未推送/公开Git仓库。保留两个原有未跟踪上传资料，未访问真实学习数据库。

## 1. 实际依赖与证据

链路：src/speech/kokoro.worker.ts → kokoro-js 1.2.1 → phonemizer 1.2.1 → src/phonemizer.js 导入生成的src/espeakng.worker.js；官方Rollup配置将其打成phonemizer发布文件，再由Vite一起打入Kokoro Worker。普通文本的音素转换依赖它；已有显式音素路径不能使随包分发的代码消失。

- npm发布元数据gitHead为 `6835144b7ee9043129222549c1ed2f6a27216278`，与此前记录相符。
- 重新读取官方npm tarball，其SHA-512与package-lock完全相符；发布文件dist/phonemizer.js、dist/phonemizer.cjs、LICENSE、package.json与本地安装逐字节一致，未发现这些文件的本地修改。
- phonemizer ESM：1,322,380 bytes；SHA-256 `193481f474f7c1ea81df3195d18b45df8ef7254dbdccb3f193d60215c4897bec`。
- 固定源码提交的src/espeakng.worker.js：SHA-256 `6bab8f2f2cf25d65b596b87471cb17567a496012ee6ce649cfa88b284c1fb9f8`。包含Emscripten生成JS、内联数据及WebAssembly兼容层；不能简单认为删掉某个独立.wasm就移除了eSpeak。生产Worker中实际有espeakng/espeak_等运行时代码。
- 该固定提交包含生成JS、data/espeakng.worker.data和Rollup包装脚本，未提供能确认嵌入引擎准确版本/提交、上游修改、C/C++源码及编译再生成材料的完整链路。npm wrapper版本已确认，不等于底层eSpeak版本已确认。
- 已有官方归档和逐文件证明保存在.test-tools/vercel-release/phonemizer-source.tar.gz、phonemizer-provenance.json、npm-phonemizer.json。未安装依赖、未执行上游脚本。

## 2. 许可结论与尚未解决项

phonemizer JS包装声明Apache-2.0；eSpeak NG上游为GPL-3.0，不能用包装许可覆盖嵌入引擎。发行前需核实适用版权声明、GPL副本、准确Corresponding Source、修改说明及构建/再生成材料，并确保接收者可按许可获得来源。只有COPYING或泛化仓库链接不足以证明这套嵌入运行时已满足要求。

本实现属于同一Worker内的紧密调用与打包；是否及如何约束应用其他部分，仍需明确组合边界和法律意见。这里既不认定必须将整个应用开源，也不认定保持闭源必然合规。未改变项目许可证、未公开源码，不把Preview、独立chunk、另一个Worker或CDN当作豁免。存在未决问题，因此停止对外部署。

研究的候选为Misaki：官方外层LICENSE为Apache-2.0，英文示例可禁用eSpeak fallback，但当前上游是Python实现，en依赖和词典资料还需分别审核，不能宣称整个依赖树已获兼容许可。移植为浏览器替代还会改变音素、词典外词、缩写、数字和口音行为，本轮没有足够质量证据，因此不安装、不采用。独立本机进程/服务也不能自动证明GPL边界，更不满足当前手机与浏览器离线要求。未用系统TTS替换Kokoro。

参考：
- https://github.com/xenova/phonemizer.js/tree/6835144b7ee9043129222549c1ed2f6a27216278
- https://github.com/espeak-ng/espeak-ng/blob/master/COPYING （特别是Corresponding Source与第5、6节）
- https://github.com/hexgrad/misaki/blob/main/LICENSE
- https://github.com/hexgrad/misaki/blob/main/README.md
- https://github.com/hexgrad/misaki/blob/main/pyproject.toml

## 3. 构建与上传隔离

npm run build现在仅构建正式index.html，不再打包以下9个HTML入口：ocr-test、capture-test、speech-lab、ai-lab、tts-perf、ocr-benchmark、cross-tab-test、dictionary-benchmark、dictionary-audit。未删除任何源码或测试。

npm run dev继续按原方式访问本地实验页；npm run build:labs生成10个HTML到独立且Git忽略的dist-labs，不覆盖dist。正式设置/采集界面不会留下不存在的实验页链接；实验构建和开发模式保留这些链接。没有改动正常应用状态路由，未添加全局安全响应头。

新增.vercelignore采用默认拒绝、仅允许src/public、两项已有资源准备脚本和必要构建配置。排除artifacts、.test-tools、dist、tests、环境文件、日志、浏览器资料和依赖目录；可由现有prebuild重新生成的语音/OCR运行文件也不上传。vercel.json明确Vite、npm run build及dist，未设置Production目标。未修改锁文件、依赖版本或原始词典。

## 4. 体积及Hobby门槛

原始正式构建809文件/213,823,605 bytes；现在773文件/213,703,067 bytes，减少36文件、120,538 bytes。功能资源仍占主要体积，不夸大测试入口清理的空间收益。仅index.html，实验HTML残留0、source map 0、.onnx权重0。路径和私钥签名扫描未发现异常；这只是确定性检查，不代表能证明所有可能隐私均不存在。

候选输入本地测量895文件、144,373,033 bytes，tgz为126,315,632 bytes；已经排除可重建文件与审计/测试资料。此为本地候选归档，不是实际CLI上传量。CLI --dry因目录未关联项目停止；许可问题未解决，未创建项目以继续。实际上传量和Vercel云端构建输出均未测。

Vercel官方限制文档 https://vercel.com/docs/limits 当前标注Hobby CLI源文件上传100MB；本地候选连压缩后仍超过此值，因此不能宣称满足Hobby门槛。没有升级套餐、购买存储或将资源擅自分发至其他CDN。后续即使解决许可，也需另行确定合法资源交付方案；不以删除有效词典或降低语音质量换体积。

一组内容相同的ONNX WASM分别由依赖打包和显式运行资源路径产生，各21,596,019 bytes。已记录重复，但本轮未擅自删除或重写库引用以冒险影响发音。完整分组、SHA和20个最大资源见.test-tools/vercel-release/bundle-inventory.json。可复跑node scripts/check_release_bundle.mjs。

## 5. 实际验证

- 先新增3项构建失败测试，分别失败于生产10入口、实验输出覆盖dist、缺少上传白名单；修复后通过。
- Node侧构建测试原先放入TS测试目录会使Vite类型引入Node全局，触发原浏览器类型冲突；改为mjs隔离测试工具，未削弱旧断言或修改OCR类型。
- 全量npm test：157文件，1500/1500通过；npm run typecheck主应用和speech均通过；生产build及独立labs build均通过。保留既有大分片与jsdom scrollTo提示。
- 清理后的dist在独立本机静态服务及全新Chromium Context通过：阅读查词、完整词卡、双IPA、US af_heart/UK bf_emma/US缓存复播3个非零PCM缓冲（33000/19200/33000样本，24000Hz），原句播放、离线缓存复播、重载不重新下载。
- 本次复用已有固定版本本地测试模型缓存，没有重新联网下载权重；准备前推理Worker数0。未改音素实现、模型、声线、缓存或推理队列，未进行新的44条PCM基准或人耳认证。
- 320/390/768/1100/1440px无横向溢出；生产测试链接0；pageerror和未授权外部请求0。静态服务未加入COOP/COEP，crossOriginIsolated=false时原有单线程路径实际播放通过。
- 证据：.test-tools/vercel-release/speech-results.json、production-1440.png；线上HTTPS、系统捕获/PiP、物理首声和人耳听感未验证。

## 6. 发布停止条件

尚未通过：嵌入eSpeak准确来源与再生成材料、GPL组合范围/应用授权、Hobby上传体积。已安全完成入口隔离与回归，但不声称发布阻碍全部解决。未创建Preview URL，不部署Production、不推送、不公开仓库、不改用户数据。仅将本轮安全修改作本地提交，完整SHA见交付或git log -1。
