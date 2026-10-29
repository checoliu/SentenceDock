# 可选本地词典审核

## 实际环境与来源
已检测Apple M4、16GiB；原有Ollama0.40.11和qwen3:4b-instruct，GGUF Q4_K_M，4.0B，磁盘2,497,293,803字节；digest 0edcdef34593eac1aa2be9c7d06c432dcf81945adca5eca2f27662c18f168ba0。本地show元数据指向Qwen3-4B-Instruct-2507和Apache-2.0，官方[LICENSE](https://huggingface.co/Qwen/Qwen3-4B-Instruct-2507/blob/main/LICENSE)已只读核实。模型标签/元数据不等于独立逐字节证明本机量化权重与官方发布相同。local-model-environment.json保留元数据与license文本SHA。没有安装服务、拉模型、登录云或新增依赖。

[Ollama Structured Outputs](https://docs.ollama.com/capabilities/structured-outputs)的format JSON Schema用于限制输出；仍做独立程序验证，不能把schema当语义真值。[官方FAQ](https://docs.ollama.com/faq)用于资源/回环配置核对。本机lsof观察仅127.0.0.1:11434，不新建公开/局域网代理；保留daemon配置。现有Ollama无本应用专属鉴权，本轮没有冒称其他本机进程不能访问；应用层本页明确授权、CORS和固定回环访问生效。

## 入口与边界
/dictionary-audit.html（数据与设置实验入口可到达）；默认关闭，授权只在当前页内存，刷新/关闭撤销。关闭时不检测、不预热、不推理、不额外发送卸载请求。普通词卡/发音按钮不导入此审核器，不等待AI。

1. 只读离线证据：最多24条带HTTPS来源+license的现有词义，当前词形、词性、可选句子；不会读取私人笔记或学习历史。
2. 用户主动请求：已有候选的上下文排序或质量建议；candidateSense必须逐字来自引用候选；词形/POS/source必须同一元组。缺证据可abstain。不生成正式中文和IPA。
3. 独立维护批次：scripts/run_v0315_local_ai.mjs默认不运行模型，显式--run、--limit（≤24）/--offset/--set以确定性候选批次执行；不是对10k逐词无限推理。全部历史失败保留。
4. 所有AI都是待核验，没有正式词典/学习数据库写入路径；本页40条审核日志可撤销标记，刷新丢弃。批次JSON留存修改前证据、建议、校验及未采纳状态，实际正式采纳0。

单任务、同请求合并、30秒超时、64KiB响应/128KiB请求/24KiB证据限制；32项/256KiB/10分钟缓存（拒绝结果也缓存）。关闭清缓存。keep_alive0、2线程、4096上下文。/api/ps已有分配>5GiB则不提交。可见性/语音/OCR忙时取消或暂缓。BroadcastChannel仅传忙布尔，无原句；跨页信号过期清理。该门控不是系统级CPU/GPU监控，后台daemon对断开请求的最终释放时机由Ollama决定，不能保证立即回收；未改daemon全局策略。

## 真实模型记录（不同阶段不得混算）
- local-ai-initial.json：12条真实，结构验证0/12。原静态schema未约束候选对应关系。
- local-ai-membership.json：12条真实，6/12结构通过；枚举成员合法仍可互相错配。
- local-ai-tuples-initial.json：4条真实，0/4；Ollama的oneOf分支未重复声明完整schema，返回字段不完整。
- local-ai-results.json：修复完整分支合同后4/4结构通过；独立最终验证再次通过，但全为keep、拒答0。开发语义审核：完整可用0、错误3、部分1，正式采纳0。不是独立真人成绩，不满足正式自动增强准入。

具体：call把命名句选为叫喊；learn把获悉消息选为学习知识；run把经营公司选为机器运转，解释又引用不同sense；get只选宽泛“得”，不足证明明确的接收义。explanation自由文字仍可能错或被token预算截短，不能当新证据。没有继续按这4题调提示词刷分。

4条最终真实响应：11288–12866ms，中位（nearest-rank）11346ms，p95=12866ms（n=4）；重复缓存0.196–0.323ms是JS审核结果读取，不是声学延迟。浏览器另一次call真实14609ms，也选错；页面如实标未采纳。ai-browser.json保留。

## 安全与资源验收
真实浏览器：未启用0请求；模拟服务不可用仍离线查词；真实模型运行时5普通词均可查；忙信号中断pending；刷新授权清除。真实Tesseract运行时从实验页请求得到paused且0模型请求（不是模型与OCR双重推理benchmark）。Kokoro/ONNX/声线不改，单测/静态路径确保发音不请求AI。本轮未新下载语音模型、未做人耳试听/声学延迟或强行TTS+AI并行满载实验。

模型额外分配约2.96GiB，普通词查询有退化，正常学习继续AI关闭。无批量AI释义写回；保留原研究适配器及76/120历史集。
