# 本地 Qwen 接口与实验入口（V0.3.5）

本轮交付接口、模拟回归、固定参考评测和真实资源评估。**质量门槛未通过，正常词卡、OCR与朗读没有接入后台AI。** `NORMAL_FLOW_AI=false`，实验页仅在主动启用后逐次请求。AI结果不写学习库，不改词典/IPA、原始字幕、已保存释义、复习或备份结构。

## 使用

运行 `npm run dev`，打开 `http://127.0.0.1:5173/ai-lab.html`，或从“数据与设置 → 本地AI实验”进入。先检测服务与模型，再明确允许本页分析输入短句。关闭后取消请求、清空本页AI缓存与结果；设置页的关闭开关通过storage事件同步到实验页。没有自动下载模型、启动Ollama或云端回退。

固定地址 `http://127.0.0.1:11434`，固定模型 `qwen3:4b-instruct`。客户端每次推理前确认当前tags/digest及show，拒绝remote_host/remote_model；禁止重定向、凭据和referrer。默认关闭，没有跨域代理，也不修改OLLAMA_ORIGINS。实际本机原配置允许本项目4174 Origin；CORS/权限/服务/模型缺失时提示不可用，原有学习继续。

API参照 [Ollama Chat](https://docs.ollama.com/api/chat)、[Structured Outputs](https://docs.ollama.com/capabilities/structured-outputs)、[Running models](https://docs.ollama.com/api/ps)：stream=false、think=false、temperature=0、seed=42、num_ctx=4096、num_predict=384、num_thread=4、keep_alive=30s。每次总截止15s，覆盖检测、等待卸载、资源查询和生成；响应上限64KiB。

## 数据与来源边界

词义结果：原词、原形、POS、当前用法form、简体中文词义、语境解释、不确定标记；字段、类型、长度、枚举、原词一致性均检查。禁止IPA字段或任意额外字段。模型声称正确并不意味着语义正确，界面标注“AI生成 · Qwen · 待核对”。形容词/分词、同形异音、语境解释均可能误判，不用于决定音标或替代合法词典。

OCR接口只接受稳定疑难片段；普通帧跳过，自动请求冷却20s、同片段复用缓存。手动验收可以逐条检查，正常OCR当前没有AI调用。建议需符合保守字形、标点/空格规则并保持数字；新增剧情、改年份/人名等被拒绝。字形限制不能证明语义，所有建议仅展示，**没有自动应用或覆盖入口**。不确定/缺字不补剧情。输入编辑、关闭或离页会废弃迟到结果。

AI缓存仅在内存，最多80条/512KiB、30分钟TTL/LRU，按协议版本、模型digest、任务、原词及原句/原始片段区分；同任务并发合并，另一个任务不排无限队列。关闭即清空，和IndexedDB学习数据完全分离。未改数据库schema。

## 资源保护

实验页把真实语音准备/播放、活动OCR耗时和页面可见性传入调度器。发音优先；慢OCR>1000ms、页面隐藏、模型报告>4GiB或全部模型>6GiB时暂停/取消AI。推理中每秒检查资源，连续两次查询失败也暂停；单次超时取消。发音按钮不等待Qwen结果，不向Qwen同步请求词义。

只对本会话加载、有限租约尚有效且expires_at/digest复核一致的模型尝试卸载；卸载Promise与下一次推理串行。Ollama没有客户端所有权令牌，未知、过期或外部刷新租约不强制卸载，采用取消+暂停及30s TTL。因此取消后模型仍可能短暂驻留，不承诺立即释放Metal内存。不停止用户Ollama服务、不删除模型、不改配置。浏览器无法直接读取整机CPU/内存压力；当前策略使用上述可观察信号，不是完整系统资源管理器。

## 评测与重现

[完整结果](V035-VALIDATION.md)，[主50用法+50OCR输出](V035-quality.json)，[独立26用法补充](V035-supplement.json)，[资源原始记录](V035-resources.json)。样本为原创工程参考，未复制商业词典/影视字幕；不来自独立专家题库。参考答案从不发送给Qwen，评分不使用Qwen自评。详细语义/解释不能仅靠关键词计分。

Node22项目运行时支持下：

```sh
node --experimental-strip-types scripts/evaluate_local_ai.mjs
node --experimental-strip-types scripts/summarize_local_ai.mjs
npm test
npm run build
python3 -m unittest discover -s scripts -p 'test_*.py'
```

评测脚本固定读取项目原创样本，结果写docs，不读取用户学习库；重跑会更新该评测工件。summarize只重算既有记录，不调用模型。正式后台增强仍关闭，后续模型/提示/验证器修改应重新评测。

本机已安装GGUF元数据显示Apache License 2.0；本轮只调用本机，不分发Qwen模型或训练资料。安装信息/digest和限制见验收记录。应用代码与既有词典许可不变。

## V0.3.5.1 质量修复与门控

正常学习仍默认关闭。实验客户端使用sd-local-ai-3，在推理前读取既有词库的词性/词形/中文候选，推理后独立校验词头、屈折及有限句法线索；词汇化形容词、派生来源、原形和语法功能分开。相同拼写的时态、重复词位或缩减从句无法证实则不确定，绝不生成IPA。只有词形证据通过不代表中文语义已认证；错误词头不能转成“派生关联”。

疑难OCR先做本地缺损/技术文本保护，普通稳定文本不逐帧调用。原始文本不可改写；字符差异、原始坐标和证据在校对预览逐项显示。只有字母间重复ASCII空格的删除可自动预览，且至少保留一个空格；句点后插空格和字形替换必须主动确认，确认或自动项均可撤销。代码/域名、缺损年份和专名不猜。没有自动写入正常字幕历史或句子本。

[本轮完整结果](V0351-VALIDATION.md)、[30项不匹配分析](V0351-mismatch-audit.json)、[逐条语义参考核对](V0351-semantic-review.json)。完整真实模型运行、增量原始输出和最终离线校验分别保存，不把重放速度当模型响应速度。复现：`node --experimental-strip-types scripts/evaluate_local_ai_v0351.mjs`为真实本机评测；`scripts/recheck_local_ai_v0351.mjs`仅离线重验；`scripts/summarize_local_ai_v0351.mjs`仅重算已保存资源记录。真实重跑会更新本轮评测文件，模型版本变化必须重新验证；原V035记录与固定参考保留。
