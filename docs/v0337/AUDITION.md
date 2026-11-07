# 用户人工试听清单（待验收）

机器核对真实 Kokoro 参数、PCM 与播放调度，不代表真人听辨。保持 af_heart 美音、bf_emma 英音。先启用已授权的本地发音；陌生音频可能先显示准备，准备完成后再点播放。

阅读空间新建材料，粘贴 scenarios.json 的 article.text 或某条 sentence，点词打开迷你卡、展开完整卡，分别试听美音、英音。整句在更多学习中切口音。字幕及真正独立 PiP 需要用户主动共享测试页。系统选择器、扬声器首声和系统置顶仍待人工。

|目标场景|US / UK 词典参考|需要听辨|
|---|---|---|
|read · My sister will read the schedule tomorrow.|/ɹid/ / /ɹiːd/|将来阅读；当前未确定路由，不保证裸词读音|
|read · She has already read the final report.|/ɹɛd/ / /ɹɛd/|已经读过；绑定过去式音素，核对重音和元音|
|record · Please record the number before you leave.|/ɹɪˈkɔɹd/ / /ɹɪˈkɔːd/|记录数字；动词重音，裸词尚未证实|
|record · My brother bought a record at the market.|/ˈɹɛk.ɚd/ / /ˈɹɛk.ɔːd/|买唱片；名词重音，与03共用裸词音频，尚未区分|
|lead · The metal pipe contains lead.|/lɛd/ / /lɛd/|金属铅；尚未明确绑定，不保证读音|
|lead · The guide will lead the group outside.|地区证据不足 / 地区证据不足|带领；证据不足时不保证控制|
|wind · Wind the small clock before dinner.|地区证据不足 / 地区证据不足|给钟上发条；核对双元音与重音|
|wind · The wind blew across the empty field.|/ˈwɪnd/ / /ˈwɪnd/|风；核对元音|
|present · She will present her work after lunch.|/pɹɪˈzɛnt/ / /pɹɪˈzɛnt/|展示作品；动词音素已绑定，仍待听辨|
|present · The present was wrapped in green paper.|地区证据不足 / 地区证据不足|礼物；当前首义错误，不能把名词IPA匹配当作语义正确|


## 留存音频

- [bank 美音](audio/after-article-bank-af_heart.wav)：原文河岸义；裸词无语义读音保证。
- [read 01 美音](audio/after-new-01-af_heart.wav) / [英音](audio/after-new-01-bf_emma.wav)：新将来句尚未确定。
- [read 02 美音](audio/after-new-02-af_heart.wav) / [英音](audio/after-new-02-bf_emma.wav)：过去式指定音素。
- [record 03 美音](audio/after-new-03-af_heart.wav) / [英音](audio/after-new-03-bf_emma.wav)：动词句。
- [record 04 美音](audio/after-new-04-af_heart.wav) / [英音](audio/after-new-04-bf_emma.wav)：名词句；与03同声线文件相同，是未消歧边界，不能算通过。
- 整句：In another moment down went Alice after it, never once considering how in the world she was to get out again. [美音](audio/after-article-sentence-af_heart.wav) / [英音](audio/after-article-sentence-bf_emma.wav)。核对连续性、句首、停顿、句尾、自然度。
- 常规词 beautiful 与其他完整句的 [V0.3.36 素材](../v0336/audio) 也可试听；属于前阶段夹具，不能充当新文章通过证据。

逐条记录声线、实际读音、重音、音节是否完整、机械感、切换和叠音。播放按钮反馈不等于扬声器首声。本轮未录制麦克风或系统音频。
