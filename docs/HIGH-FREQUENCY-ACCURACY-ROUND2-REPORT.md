# V0.4 高频语境准确性第二轮验收

基线 `d081c9f192f97416ea1f9b2b578f867baf0ddf7f`，分支 `ui-hints-wip`。正式 API 逐条复现 13 个旧问题，冻结原有 62 条计分标准。下表记录输入词形、改前实际显示、证据和改后结果。目标词性与可接受释义均沿用固定参考，具体可接受译词列表见 `tests/fixtures/high-frequency-accuracy.tsv`。

| ID | 原句 | 点击词形 | 修改前 POS 和首义 | 修改后 POS 和首义 | 本地英文定义及记录 | 根因与选择证据 |
| --- | --- | --- | --- | --- | --- | --- |
| 25 | We can the peaches every summer. | `can` | verb · 能够 | verb · 装罐保存；制成罐头 | `oewn-can__2.30.00..` · preserve in a can or tin | 有限主语后接实义动词和食物直接宾语。 |
| 37 | The tool is used to cut metal. | `used` | adj · 使用的；应用的 | verb · 用；使用 | `simple:used:verb:0` · The past tense and past participle of use. | 器具主语加被动助词与目的补语；需确认 to 后是动词原形。 |
| 39 | She bought a used car. | `used` | adj · 使用的；应用的 | adj · 二手的；用过的 | `oewn-used__5.00.00.old.01` · previously used or owned by another | 买卖等支配的可转手名词短语，used 位于定语槽。 |
| 41 | They finally realized their dream. | `realized` | adj · 完成的, 实现的, 达到的 | verb · 实现 | `simple:realize:verb:1` · If something is realized, it is made real. | 有限主语加可实现的直接宾语，并有过去词形来源。 |
| 43 | She played an old record on the turntable. | `record` | noun · 最高纪录 | noun · 唱片 | `oewn-record__1.06.00..` · sound recording consisting of a disk with a continuous groove; used to reproduce music by rotating while a phonograph needle tracks in the groove | 播放动作与播放设备共同确定唱片实体。 |
| 46 | He wrapped the present. | `present` | noun · 当今；现在；目前 | noun · 礼物 | `simple:present:noun:0` · A present is a gift; something that someone gives to someone else. | 包装动作的直接宾语是可包装的名词实体。 |
| 49 | The ship returned to port. | `port` | adj · 左舷的, 左舷方向的 | noun · 港口 | `oewn-port__1.15.00..` · a place (seaport or airport) where people and merchandise can enter or leave a country | 船舶主语加航行动词与目的地介词。 |
| 50 | The cable plugs into a USB port. | `port` | adj · 左舷的, 左舷方向的 | noun · 端口；接口 | `simple:port:noun:1` · A port is a socket in a computer where a device can be plugged in. | 连接动作加接口标准定语，端口是介词宾语的中心词。 |
| 51 | The driver must yield to oncoming traffic. | `yield` | verb · 引起；给予 | verb · 让行；让路 | `simple:yield:verb:0` · To yield is to give way to someone or something else | 驾驶参与者加 yield to 的道路交通对象。 |
| 52 | These seeds yield more grain in dry years. | `yield` | noun · 付款，支付 | verb · 出产；产生 | `oewn-yield__2.40.00..` · bring in | 农作物主语加产物直接宾语。 |
| 53 | Could you spare a minute? | `spare` | verb · 避免伤害 | verb · 抽出；腾出（时间等） | `simple:spare:verb:0` · If you spare (somebody) something, you make it available even though you don't have much of it. | 实义动词支配时间数量短语，可有间接宾语。 |
| 57 | They want to book a room. | `book` | verb · 登记, 预订, 控告 | verb · 预订 | `simple:book:verb:0` · If you book something or someone, you reserve them for a certain time. | 动词原形位置加可预约的服务直接宾语；剥离不同原记录的混列。 |
| 59 | The spring broke inside the watch. | `spring` | noun · 春天；春；春季 | noun · 弹簧；发条 | `oewn-spring__1.06.00..` · a metal elastic device that returns to its shape or position when pushed or pulled or pressed | 机械部件作主语、部件故障和装置所在位置互相印证。 |

## 选择机制和边界

复用现有来源绑定优选。新增证据必须同时符合句法位置、词组角色和精确英文来源身份；需要屈折证据的 `used`、`realized` 还要求本地同词性已声明形态。两条结构若指向同一义项、同一身份及同一显示，允许共同支持选择；真正冲突仍弃选。防止 `be used to` 将 `string` 等以 ing 收尾的动词原形误认为动名词。其他情态及习惯结构保留。没有建立通用单关键词翻译规则。

原 13 条的优选状态均为 `candidate`。孤立 `record` 回退为名词「记录」。`The port was busy all morning.` 的主体和上下文不够区分词义，保留词典候选，测试标记 `UNVERIFIED`。完整卡仍保留来源支持的其他读法。开发者只核对了本轮语境和译文；译文尚未经过独立语言审校。补充译义采用本地 Simple English Wiktionary 和 Open English WordNet 许可数据。外部参考用于核对区分。 [Cambridge · Can](https://dictionary.cambridge.org/dictionary/english/can) · [Cambridge · Spare](https://dictionary.cambridge.org/dictionary/english/spare)

## 定向质量审查与覆盖

按上一轮 85 条分层抽查 28 条。包括全部 11 条语法译义，另选 17 条覆盖 `ahem` 两义、`coined`、`termed`、`briefed`、`gutted`、`tripled`、`paychecks`、`tee` 三义、`freshen` 两义、`git`、`shavings`。逐条检查词性、来源定义、译文自然度和使用范围。发现 1 条语境优先级缺陷，抽样问题率 1/28（3.57%）。这是 `be used to` 的错误升权，底层「习惯于」译文在正确结构中合法；测试用被动目的和真正动名词两侧复验。未发现其他明确错译或词性错配。样本均为开发者来源复核，证据与评语见 `supplement-review.json`。例如 `gutted` 的字面动词译义可核对，英国口语形容词及其默认频率尚未核验。

实查 36 个剩余高频词元和 87 个屈折词形缺口。词元补齐 0，仍缺 36（前 3,000 个仍缺 3，前 10,000 覆盖仍为 99.64%）。`ben`、`terry`、`beth` 的大小写词频与专名竞争证据不足，保留待核。新增可追溯屈折译义 `mommies`、`preying`、`preyed` 共 3 条，剩余 84，覆盖从 98.33% 到 98.39%（5,221 个关联形）。另补 `can` 装罐、`spare` 抽时间两个细义。未进行全库扫描。

## 回归与真实验收

| 固定 62 条已核对语境 | 修改前 | 修改后 |
| --- | ---: | ---: |
| 词性正确 | 57 | 62 |
| 首项中文合适 | 49 | 62 |
| 明确错义 | 7 | 0 |
| 合适义夹带不合语境表达 | 2 | 0 |

上一轮 49 条合适首义无退化。额外 17 条对照中 16 条已核对，首义合适从 9/16 增至 16/16，无负向回归；1 条不确定排除计分。原 66 条全量对照仍保留 2 条 `PARTIALLY_VERIFIED` 与 2 条 `UNVERIFIED`。结果仅代表指定样本。

279 条历史语境的词性、首义、可见 IPA 不变。4 条 `can` 和 2 条 `spare` 仅因新增合法原始来源条目而改变候选数量、来源身份集合及关联集合。其余 273 条全部对照一致。更早 `meaning-round2` 冻结快照的 DQ2-005、017、019、020、027、032 已确认是同类误义。原快照保留，回归登记这 6 条经核对的新 POS、首义及原始记录 ID。其他断言及原 62 条标准保持原样。

隔离 Chromium 在 320px、1100px 实测 72 张词卡，含全部 13 条的迷你及完整卡、同词异义切换、屈折形、单词无语境回退和双 IPA 区域。无页面异常或横向溢出。使用本地测试模型另复验英美音标整框点击，24 次区域及键盘激活、40 次非零 PCM 调度；两种正常词卡和两种下载测试状态都保持测量边界 **0px** 变化。未使用私人 Chrome、未进行真人听感认证。

定向 97 项通过。正式 167 个测试文件、1,631 项通过。TypeScript 两套配置、正式构建和 `git diff --check` 通过，构建保留原有分块体积告警。

## 性能与复现

| 同机同负载 p95 | 冷查前 → 后 | 热查前 → 后 |
| --- | ---: | ---: |
| 无语境 | 70.19 → 67.45 ms | 3.34 → 3.39 ms |
| 有语境 | 72.28 → 70.72 ms | 4.19 → 3.63 ms |

同机 Node 22.23.2 和相同本地词库。每版本、每模式各 51 次冷查与 255 次立即重复热查，交替前后顺序，操作系统文件缓存共享。无语境热查 p95 小幅增加，不据此推断页面首开。

完整证据见 `artifacts/high-frequency-accuracy-round2/`。包括原 13 条的词典来源、66 条及 17 条的逐句对照、279 条历史对照、覆盖、抽样、前后测试日志、浏览器截图、音标几何测量和性能原始值。

```sh
mkdir -p .test-tools/high-frequency-accuracy-round2/baseline artifacts/high-frequency-accuracy-round2
git archive d081c9f192f97416ea1f9b2b578f867baf0ddf7f src | tar -xf - -C .test-tools/high-frequency-accuracy-round2/baseline
node scripts/check-high-frequency-accuracy-round2.mjs
npm test
npm run build
git diff --check
```
