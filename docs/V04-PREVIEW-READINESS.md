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

## 7. 最终专项独立复核（基线dc10f248，2026-11-16）

### 新eSpeak候选证据

只读获取候选提交 `0dfd1d77dd7f96ef1ea6856c9fa5cfac01599582` 的官方归档。其configure.ac明确为1.52-dev，但emscripten/README仍写2017年的1.49.1；不能把陈旧README或候选版本当作本机嵌入版本认证。

候选emscripten/Makefile提供C++胶水、IDL、pre/post JS及构建条件：EMSCRIPTEN变量、webidl_binder、file_packager、LLVM IR库、-O3、-s WASM=0、FORCE_FILESYSTEM等；没有锁定这份已安装生成代码实际使用的Emscripten/LLVM版本与构建环境。本机无emcc/wasm-opt，未擅自安装或执行上游脚本。

候选post.js与现有生成JS均存在synthesize_ipa、list_voices接口，这是适配关系线索，不是底层二进制身份结论。独立解码现有WORKER_DATA，得到890,802 bytes，SHA-256 `6262621f3f8267fb61ef41fe7af75b8fe7e2315d6c9092afd29d7629bb21a60b`，与phonemizer固定提交中的data/espeakng.worker.data逐字节一致。确认的是包装仓库数据对应关系；引擎C/C++提交、修改和可重复生成关系仍未确认。没有把其他项目的来源声明作为本项目证书。

路线A仍缺：准确对应源码与补丁/构建闭环，以及同Worker调用/跨Worker消息组合的GPL分发范围法律审核。候选Makefile声明GPL第3版或以后版本；保留声明、副本、对应源码及修改说明都是需核实的义务，不等于整个SentenceDock已经能闭源发布。既不擅自认定必须全项目GPL，也不把独立文件、Worker或CDN当豁免。未修改项目许可证或公开源码。

### 路线B的有限结论

- Misaki上游Python包0.9.4外层为Apache-2.0，但英文模块实际导入spaCy、NumPy、Torch、Transformers及num2words；en extra还列出phonemizer-fork和espeakng-loader。不能把默认安装路线当作已移除GPL。num2words本身的上游COPYING为LGPL-2.1，不能把传递依赖统称Apache/MIT。
- fallback=None示例可以避免一次eSpeak回退调用，不证明默认依赖包不含eSpeak，也不是浏览器可直接替换的JS实现。没有安装额外依赖、移植Python运行时或更换模型。
- 既有CMU数据为BSD-style许可，但只解决美国词典式读音的一部分，无法自然替代英音、词典外词、数字、缩写、混合文本与句子韵律。项目现有显式音素绑定仅35条/11种拼写，来自en-wikt/simple且有自身数据归属义务；它是受限读音通道，不能泛化成完整G2P或证明整个语音包已经非GPL。
- 没有达到浏览器、全依赖许可、英美/混合文本和真实音质验收门槛的替代候选，因此不替换，也不伪造新G2P的PCM或人耳结论。正式音素、模型、声线、队列及学习数据未变。

### 已完成的安全体积优化

确定两份21,596,019 bytes的ONNX WASM来自同一锁定依赖，SHA相同。Rollup普通与Worker输出现在共用speech/runtime/ort-wasm-simd-threaded.jsep.wasm；没有改字节、加载参数或音素，没有通过手工删文件留下悬空引用。

正式包由773文件/213,703,067 bytes降为772文件/192,107,046 bytes，减少21,596,021 bytes（约21.60MB，10.11%）。全部30个最大文件及实际存在的15个目录、用途分类、重复组和SHA见.test-tools/vercel-final/bundle-inventory.json。嵌套目录体积不能相加当总量。其用途分类是路径级资源分类，不是语言学或许可认证。

主占用仍是离线词典分片、OCR和语音运行资源；合法词典、许可声明、模型配置、7条声线、OCR文件均保留。测试HTML仍为0、source map为0；私钥签名和异常路径扫描无发现，不将规则检查称为完整隐私认证。代码分包只能改变加载时机，不能使这些数据不需要部署；不据此虚报源包下降。

### 实际PCM和浏览器对照

优化前后使用相同本机静态服务、相同模型/声线/文本及新建隔离Chromium Context。每轮复用已有固定版本本地测试模型，不联网下载、不访问个人Profile。真实ONNX/Web Audio记录5段PCM：learn美音、英音、美音缓存复播、完整原句、原句离线复播；长度分别33000、19200、33000、57000、57000样本。前后SHA-256为5/5完全一致。对比只证明本次资源去重的这5段未变，不代表替代G2P合格或已经真人听辨。

原有自动准备前Worker数0、重载不重新下载、五档视口、词卡双IPA、序号关联原句、离线复播及页面错误检查继续通过；无新增外部请求。未测实体扬声器延迟、所有声线人耳质量、数字/缩写/混合文本替代算法或系统PiP置顶，不把历史回归当成本轮实际试听。

证据为.test-tools/vercel-final/baseline-speech.json、candidate-speech.json及pcm-comparison.json。定向新增资源命名测试先失败后通过；全量157文件/1501测试通过，主应用/speech类型检查通过，正式build与build:labs通过。git diff --check通过。实验构建仍10个HTML且与dist分离。

### 三条部署路径与停止结论

1. CLI源上传：候选输入895文件、144,373,445 bytes，仍高于文档100MB；本轮只测本地输入，没有上传。旧候选压缩126.32MB也已超限，未将新dist192.11MB误称为CLI源包大小。
2. 本地预构建：dist归档实测143,264,438 bytes。它只是dist tar估计，不是已经执行vercel build得到的.vercel/output，更不是实际云端接收量。--prebuilt不意味着豁免CLI上传或GPL要求。
3. Git集成：Vercel从Git提供商检出，避开本机CLI源上传这条路径；不证明所有Git/云构建/输出限制都已满足。Hobby不支持私有组织/群组/工作区仓库，应检查个人账户私有仓库、提交作者与Hobby所有者关系。未创建、推送或链接仓库。重要：.vercelignore不负责阻止文件被推入Git，未来必须单独审查所选Git内容，不能把12GB审计或上传资料加入仓库。

尚需用户决策：是否继续路线A的正式法律审核并决定可能更广的源码分发；是否授权独立的新G2P实验；在许可解决后是否授权创建个人私有远程仓库及选定文件推送。三者后果不同，均未代用户执行。当前不满足Preview条件，不分发、不创建公网URL、不升级套餐、不部署Production。

参考：候选提交https://github.com/espeak-ng/espeak-ng/commit/0dfd1d77dd7f96ef1ea6856c9fa5cfac01599582；Misaki源码https://github.com/hexgrad/misaki/blob/main/misaki/en.py及pyproject.toml；num2words https://github.com/savoirfairelinux/num2words/blob/master/COPYING；Vercel https://vercel.com/docs/limits、https://vercel.com/docs/git、https://vercel.com/docs/cli/deploy。网页核对不替代本地源码对应证明或法律意见。
