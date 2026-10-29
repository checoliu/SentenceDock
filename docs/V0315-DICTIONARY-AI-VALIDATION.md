# SentenceDock V0.3.15 验收报告

2026-10-29。实际基线66e92749d10c88cec349cd8d92105265a6e4c14a，ui-hints-wip，开始时工作区干净。本轮仅本地开发/提交，不推送、不部署。最终Commit SHA见本轮交付消息；此报告与所有证据随该提交存档。

## 实质结果

1. **中文显示/来源保护**：严格UTF-8加载与可复现扫描；修复call把带实体的来源例句混成基本义的问题，例句完整保留在可展开区。源简体列逐行SHA验证，阻止“智慧齿→智能齿”“登出→注销”“子程序→子进程”这类错误地区词汇转换；不使用中文替换表，不删罕见汉字。
2. **多义词**：继续保留POS/概念分组全部可靠义；新增5条现有词典间显式概念关联，未新编中文。184个源/693758个完整记录独立哈希检查0丢失或改写（仅允许源已验证简体标签）；原始词库与许可文件Git字节变化0。
3. **AI**：已安装Ollama和Qwen真实运行；独立默认关闭审核页、结构与来源元组校验、超时取消、缓存、资源优先级实现。真实语义错选仍存在，**不允许进入正式词卡或自动改写**，正式采纳0。不是付费API或云功能。
4. **IPA**：修复单候选外部说明误包裹、缺失/重复斜线，以及scanner完整候选解析。3条澳洲IPA不冒充US/GB，整词英美覆盖没有虚增；所有缺项如实保留。
5. **性能**：新512桶共享8桶LRU，按词加载、不删数据；冷查询p95 293.44→73.70ms，热p95 1.85→1.83ms；20词后存活JS堆 325.45→18.19MiB。索引额外63.50MiB磁盘，原分片保留。

## 编码类型与已核验修复

全量可访问11524文件记录；568129构建文本字段、530736原始文本字段、1571987XML行。严格解码失败/U+FFFD/意外ASCII控制/所列mojibake命中均0，不声称世界上无乱码。10条候选：call2种源污染×构建2份+原始各1份共6行（2独立污染文本）；其余4条为合法实体/HTML示例。前者生产查询复核修复显示，后者原样保留。源中的vigin疑似拼写不由程序猜修，字体全Unicode、中文错别字和全部语义未获人工真值。

87216条新简体来源标签，经精确源简体列+英文义+行SHA验证；包括旧标签总87290，233条记录显示与旧地区转换有差异。**233不是已证实错误数**，其中许多只是合法变体。3类上述语义变化已作开发来源核对。行程→进程旧回归保留，无新造词义。详见[ENCODING-AUDIT](v0315/ENCODING-AUDIT.md)、[SEMANTIC-QUALITY](v0315/SEMANTIC-QUALITY.md)。

## 多义词对照

以下是展示层来源义项记录数，不是独立核心含义数。分组因补充概念证据而保留额外来源表达，不得宣传为同数量新词义。完整细节见before/after-samples.json。

| 词 | 记录前→后 |
| --- | --- |
| learn | 21→22 |
| run | 58→61 |
| get | 27→27 |
| take | 53→53 |
| set | 37→37 |
| make | 42→42 |
| hold | 89→89 |
| keep | 46→46 |
| mean | 32→32 |
| light | 90→90 |
| right | 39→39 |
| bank | 30→30 |
| spring | 22→22 |
| present | 38→38 |
| record | 31→31 |
| object | 26→26 |
| preserve | 28→28 |
| English | 39→39 |

learn不仅“学习”：学习/习得、学会、得知获悉/意识到、熟记、研习等；仍不冒补无来源的“吸取教训”。run动名词义保留奔跑、经营、运行、执行程序、流动、延伸、持续、运营、竞选、播放及行程、时期、测试、产量、得分等；挤兑/生产批次/举办等旧缺义仍列待核对。此前30语义面向仍19支持/5部分/6缺失，不能当整个词库准确率。

## 固定词表与IPA

沿用v0313冻结FrequencyWords2018 token前3000/10000、NGSL2809、NAWL957及旧CET样本，保留缩约碎片/专名，不改分母。并集10874个拼写，查询错误0/10874、中文存在性丢失0。前后中文、US/GB整词数量均相同。

| 词表 | 中文 | US IPA | 英国地区 IPA |
| --- | --- | --- | --- |
| frequency3000 | 2919/3000 (97.30%) | 2958/3000 (98.60%) | 2012/3000 (67.07%) |
| frequency10000 | 9276/10000 (92.76%) | 9755/10000 (97.55%) | 5310/10000 (53.10%) |
| ngsl | 2803/2809 (99.79%) | 2809/2809 (100.00%) | 2111/2809 (75.15%) |
| nawl | 951/957 (99.37%) | 955/957 (99.79%) | 649/957 (67.82%) |

GB包括明确英国子地区，不等同全RP。IPA合法单词候选不等同每个时态/义项都已匹配。24个词最终构建浏览器逐项来源/地区检查通过，hatred实际卡片成功显示修复后的RP，scanner澳洲数据保持unknown。所有缺中文/US/GB项在v0315/after-summary.json，逐词在after-full.jsonl.gz。未以非空中文或模型自评报告常用义准确率/POS语言正确率。

全源结构扫描132文件/398705词条/561305义项，保留资产级来源需核对、未定词性及同中文不同概念候选清单（structure-audit.json与完整gz），无自动删除。100确定性词初步开发审核97有中文，缺's、't、anymore；12项排序/POS疑点保留待审。不是独立真人认证，也没有逐样本硬编码答案。

## 本地AI真实结果

Apple M4/16GiB，Ollama0.40.11；既有qwen3:4b-instruct Q4_K_M，元数据Qwen3-4B-Instruct-2507/Apache2；未装服务、未下载模型。官方许可证/版本证据见[LOCAL-AI](v0315/LOCAL-AI.md)、local-model-environment.json。

12条初始结构0/12；12条成员枚举6/12；4条不完整oneOf分支0/4；修复完整schema合同后4/4结构合格。所有失败raw保留，不合并成虚假成绩。最终4条开发语境审核：完整可用0、错误3、部分1、拒答0、正式采纳0。call把命名选成叫喊，learn把获悉选成学习，run把经营选成机器运行，get只给泛义“得”。结构合格不能证明释义正确，普通学习继续完全独立。

4条最终响应11.29–12.87秒，重复内存缓存0.196–0.323ms。浏览器另一次真实call14.61秒仍错选，只标AI未采纳。模型额外分配约2.96GiB，与JS堆分开；5个模型推理期间普通冷词约135–276ms，仍返回中文但确有资源影响。OCR实跑忙时AI paused且0模型请求。未执行Kokoro+AI满载/原生声学延迟、系统GPU总占用；父daemon CPU不当整个推理CPU。默认关闭，不更换声线，不在点播同步路径加入AI。

## 浏览器验收

专用无头Chrome156.0.8078.48、全新临时contexts，仅任务本地4186/4188及明确启用的127.0.0.1 Ollama。未接管私人Chrome/ChatGPT，未操作桌面、未开用户Profile。外网请求0、pageerror0。

| 检查 | 实际结果 |
| --- | --- |
| 320/390/768/1100/1440 | 阅读迷你/完整learn、run真实数据截图，中文16px/400，scrollWidth≤innerWidth |
| 200%Chrome缩放 | DPR2、1440窗口有效720CSSpx，无横向溢出；不是CSS模拟缩放 |
| call来源修复 | 390/1440基本义无实体，来源内嵌例句可展开，不与学习原句混合 |
| 24词IPA | 明确地区+行内或包级source/license/SHA可追溯；hatredRP显示成功 |
| AI关闭/服务不存在 | 0模型请求/普通离线查词正常（断网失败分支为明确mock） |
| AI真实运行 | 已安装模型实际推理、普通查词可用；结果保留待审核 |
| AI取消/关闭 | 忙信号中断、刷新撤销授权；可控pending用mock验证，明确与真实模型分开 |
| Tesseract/OCR/PiP | 自制Canvas真实worker，freeze/resume、重启worker、停止轨道、跨页状态、Escape、3次native PiP开关、pagehide关闭、无API内面板降级 |
| 个人学习记录保护 | 仅临时context合成测试数据：单词/句子收藏、刷新持久性通过；用户真实IndexedDB从未打开或清空 |

PiP是隔离无头Chrome原生API文档行为，未证明用户桌面原生窗口可见/置顶；OS共享选择器、DRM站点、实体VoiceOver、人耳自然度/出声延迟仍需人工。JSON导入导出、复习、TTS缓存/取消和OCR拼接旧回归由全量测试覆盖，本轮不假称重新全手工验收全部流程。

## 真实截图

- [call修改前390](screenshots/v0315/before/call-390.png) / [修改后基本义390](screenshots/v0315/after/call-basic-390.png)
- [call保留来源例句1440](screenshots/v0315/after/call-1440.png)
- [learn桌面](screenshots/v0315/after/full-learn-1440.png) / [320](screenshots/v0315/after/full-learn-320.png)
- [run390](screenshots/v0315/after/full-run-390.png) / [200%](screenshots/v0315/after/full-zoom200.png)
- [hatredIPA修复390](screenshots/v0315/after/hatred-390.png)
- [真实本地模型页](screenshots/v0315/after/local-ai-live.png)
- OCR/PiP与各宽度capture/full截图在screenshots/v0315/regression，逐项JSON见v0315/browser-regression.json。

## 工程验证

最终全量108测试文件，**792通过、0失败**；应用与speech两套TypeScript检查通过；正式npm run build通过；git diff --check通过。源码回归包括UTF8损坏拒绝、未知实体/罕见汉字、原始数据保留、来源例句可访问、IPA分隔符/注释、屈折多步关系、索引有界/合并请求、AI默认关闭/缓存/取消/无证据拒绝、原生fetch接收者。jsdom既有scrollTo未实现提示不是Chrome脚本报错。详细实际状态final-verification.json。

## 修改范围

- src/dictionary-text.ts、chinese.ts、dictionary-assets.ts：词典文本显示拷贝/严格字节处理，个人记录不处理。
- src/lexicon-assets.ts、dictionary.ts、word-details.ts：统一按词索引/有界共享、原图词形回退、源等价metadata。
- src/ipa.ts：可靠源串格式解析，不接触TTS。
- src/components/WordEditor.tsx：保留分离的来源例句可见入口。
- src/ai/dictionary-audit.ts、audit-evidence.ts、dictionary-audit-lab.tsx、dictionary-audit.html、ai-lab.tsx、vite.config.ts：独立实验入口/证据结构/安全门控，无正式数据writer。
- src/learning-priority.ts、LearningActivity.tsx及App/CaptureStudio两处只读活动观察；不改OCR算法、PiP核心或语音实现。
- package/lock仅版本0.3.15，无新增依赖；原主题、SD图标、所有原词库与许可、学习DB结构均不改。
- scripts/*v0315*与scripts/lib/v0315-query.mjs：确定性构建/全表审计/真实本地AI与隔离浏览器验收；tests/v0315-*新增回归，原安全测试只精确允许新增本地索引路径，仍拒绝模型和外网。
- public/lexicon-v0315：512完整静态衍生桶、NOTICE、manifest；docs/v0315报告/证据与截图。全文件清单changed-files.txt。

## 未完成与限制

中文缺义并未全部补齐；高频10000仍724个拼写缺中文、245缺US、4690缺GB，其中含碎片/专名，也有真实普通词。全库核心语义完整率/首义及POS语言正确率无独立逐项真值，不能声称100%。来源标签较粗和未定词性候选仍需审校；233显示差异不是233次真误译。

AI语境不合格，**不作为正式解释来源**，无自动写回，保留拒绝与错误。实验页每次只审核前24来源候选，可能缺相关义；自由解释不可当证据。现有本机Ollama不是本应用专属鉴权服务，未擅改daemon；只观察回环监听和应用授权，未声称阻止所有本机程序访问。取消推理后的真正释放时机由daemon负责。

冷查询改善明显，但热p95 1.83ms仍略高历史1.73ms。额外索引磁盘成本63.50MiB；不因好看数字删除正确义项。原生声音/总CPU/GPU、长时温控、真实共享桌面与全库字体缺字未完整验证。固定原始快照可能日后无法下载；重建缺缓存须明确报错，已提交索引可离线用。

没有推送或公开部署；Git未重置。提交完成后以交付消息提供SHA和最终干净状态。
