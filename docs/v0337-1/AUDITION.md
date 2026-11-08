# V0.3.37.1 人工试听与设备验收

未进行真人听辨；以下是本轮实际Kokoro生成的本地材料。相同af_heart/bf_emma、语速1、q8模型，非商业预录音频。点击链接试听，不自动播放。两声线及其实际IPA路由见browser-final.json.gz，不能用文件存在证明发音正确。

|入口/原句|预期/核对|US / UK音频|
|---|---|---|
|My sister will read the schedule tomorrow. → read|目标现在/将来/riːd/，本例运行时仍保留候选，试听不能冒充已绑定成功|[US](audio/after-new-01-af_heart.wav) / [UK](audio/after-new-01-bf_emma.wav)|
|She has already read the final report. → read|目标过去分词/red/；核对实际听到的元音，不能只凭IPA文字通过|[US](audio/after-new-02-af_heart.wav) / [UK](audio/after-new-02-bf_emma.wav)|
|Please record the number before you leave. → record|本轮通用命令式选择verb及词典动词读音；应核对动词后重音，实际音素绑定不等于人耳认证|[US](audio/after-new-03-af_heart.wav) / [UK](audio/after-new-03-bf_emma.wav)|
|My brother bought a record at the market. → record|仍有名词语义/读音候选；核对名词首重音，不能认为排在前的词义已自动选中|[US](audio/after-new-04-af_heart.wav) / [UK](audio/after-new-04-bf_emma.wav)|
|In another moment down went Alice after it, never once considering how in the world she was to get out again.|整句完整、不裁开头/结尾、停顿自然；US与UK独立声线，提前准备耗时约5.2秒后点击，不是首个陌生句零等待|[US](audio/after-article-sentence-af_heart.wav) / [UK](audio/after-article-sentence-bf_emma.wav)|

在本机Chrome打开应用，粘贴legacy-nine-review.json中的原句，点击目标词→展开→美音/英音，使用正常及慢速对比。对use、close、read强弱/时态差异另沿用docs/v0337/AUDITION.md；不要求重新下载已缓存模型。若取消发音应停止，连续点击不能叠音；不确定时保留候选与听感待核对说明。

Mac人工项目：真实屏幕选择器授权的自制字幕页；PiP原生置顶且切到视频标签；真实后台节流；8GB设备；扬声器首声需另获明确录音/回环授权再测。本轮未录音，不以start或ended冒充声学延迟/人耳质量。
