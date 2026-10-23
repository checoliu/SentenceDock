# 本地英文 OCR 资源

- Tesseract.js 7.0.0：naptha/tesseract.js 贡献者，Apache-2.0。https://github.com/naptha/tesseract.js/blob/master/LICENSE.md
- Tesseract.js-core 7.0.0：naptha/tesseract.js-core 贡献者，Apache-2.0。https://github.com/naptha/tesseract.js-core
- 完整 Apache-2.0 文本见 [Apache-2.0.txt](Apache-2.0.txt)。运行资源由锁定 npm 包原样复制，不修改上游实现；Worker 内置其他组件署名随 worker.min.js.LICENSE.txt、tesseract.min.js.LICENSE.txt 提供，core/LICENSE 随包复制。
- 英文模型：`@tesseract.js-data/eng@1.0.0` 的 `4.0.0_best_int/eng.traineddata.gz`，Tesseract 英文训练数据，来源 https://github.com/naptha/tessdata ，上游模型 Apache-2.0，https://github.com/naptha/tessdata/blob/gh-pages/LICENSE 。npm 包装元数据标为 MIT；本项目只分发模型，不复制包装器代码。
- 模型字节数、SHA-256、npm 压缩包完整性与原路径见 [model-manifest.json](model-manifest.json)。构建脚本复制 Worker 与 LSTM 的普通/SIMD/Relaxed SIMD 本机版本，并生成 runtime-manifest.json 的逐文件哈希。首次初始化和后续识别均无 CDN 请求。

模型及第三方运行资源适用其各自许可证，不改变 SentenceDock 应用代码的许可。现有英汉词库的数据许可仍独立适用；不将本项目代码改为 CC BY-SA。原创字幕测试页没有引用影视字幕或音乐歌词。
