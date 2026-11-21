# 已知问题 · V0.3 封存 / V0.4 Daily Use Alpha

基线：95a3a254f6e29b42fd146493610e4be07ff73076。V0.3专项在此正式收尾，保留全部原始审计与历史标签。以下为已有证据登记，不是重新语言审校；待核不等于已确认错误。除启动、基本查词、数据损坏或隐私安全阻断外，不以这些项目阻断V0.4。

严重程度：P0=启动/数据/安全阻断；P1=主要流程阻断；P2=局部质量问题；P3=证据或人工验收不足。后续只凭用户反馈、可靠来源或新的独立证据安排修复，不再追求历史POS100%。

## 原A类剩余14条POS（P2，不阻断Alpha）

后续条件：真实使用可复现且有可靠语法/来源证据；不得固定词头POS或删除合法候选。完整原句/来源见对应CSV caseId及原始行号。

| 原caseId | 词 | 类别 | 现有原因 | 回查 |
|---|---|---|---|---|
| d0bf51047187b35b8bc8fea86f5f1563d33cc65229dae046e0c5a00b0077c35a | can | A2 | Even with her eyes closed 是带分词补语的前置结构，现有 localPrefix 不识别；不移除保护边界来猜测主语。 | 04-sentences.csv:20699 |
| b91ab33dd5d0a67d13ff71f177982e4e2511ec23ad1f01e7a1a61cba4e0cac4c | down | A2 | 及物谓语后宾语与方向副词边界尚未建立可靠证据，单凭 slowly 不能强选词性。 | 04-sentences.csv:44437 |
| 08cdda65856a386787af9c5d41a8ee7cee5dcb66abe4a17a819b1fa2cb5506b2 | firm | A2 | 带 to keep…的长主语和 remained 系词需独立边界证据，不能把所有过去式动词当系词。 | 04-sentences.csv:56310 |
| f179ec5e304702db19ac0ccd53c9f454e1fa3a0af1b71a8650546302f7522d7b | Grace | A4 | 有合法 name 候选但句首大小写不能证明实体身份；不生成 name ID。 | 04-sentences.csv:64374 |
| c05d30d29677727feb13cd49a9f519c7d3a46fc04c1e4cdc6c371cc5de36d6d2 | lighter | A2 | 已有 light comparative 词形证据，但多句原文与 ten pounds 度量补语超出现有边界；不把打火机名词统一重排。 | 04-sentences.csv:82742 |
| 61f6388f872d426771576627292cc6cfd23dd6145f58c92c748c72bdde31547e | May | A4 | 人名与月份以及 modal 候选都需来源身份区分；三条句子保留独立案例，不统一按首字母大写确认。 | 04-sentences.csv:88442 |
| c871dc8f5023c00a36b493ad78bab56fafea2bf277e2eb05ab384df1d0feea3d | May | A4 | 人名与月份以及 modal 候选都需来源身份区分；三条句子保留独立案例，不统一按首字母大写确认。 | 04-sentences.csv:88444 |
| e7c47a108dc22db4b4e08969c73d31e3d11866cb895dc4929f6d1574bdf384c5 | May | A4 | 人名与月份以及 modal 候选都需来源身份区分；三条句子保留独立案例，不统一按首字母大写确认。 | 04-sentences.csv:88446 |
| d446f5224312c58bd70b0d6c8a82a15d1821df313edd42c4d53ab22bfbd31154 | round | A2 | one 数量词已支持，但 unused 不在当前紧凑索引中；定语词性证据仍不足，不猜测。 | 04-sentences.csv:141296 |
| f2eb154dcb582a7d3bffc596dcba0d472b00f4ebbd5233b3b16a32246c805a56 | sharp | A2 | 已有 sharp knife 形容词来源例句；现有规则没有经过来源复核的定语／名词复合词区分机制，不能仅凭后接名词强制 adj（如 light switch）。本轮未接入该新机制。 | 04-sentences.csv:146913 |
| 6dae13ea2ab0b9e6cb41973a51b9f28af343246fa54de704efa04f99de1d4a7a | still | A2 | be 与进行时分词间副词槽尚未建立可靠验证；不能把所有 still 固定为 adv。 | 04-sentences.csv:156745 |
| ecec9283b37a60a1e8216b627213c9d0a3bd17720b82c153a110343f8353ef02 | used | A2 | to be used as 被动证据与分词形容词、used to 等仍需独立判别；不无条件覆盖 adjective。 | 04-sentences.csv:173753 |
| 2be6797ed5937e8e35d973c1b2a14bc10689862e2b581f909e309373c3667a7b | While | A2 | 真实主句 catalogued 缺少紧凑索引的有限动词证据；新规则在简单已知谓语正例通过，但本句仍保留原候选。 | 04-sentences.csv:178349 |
| 14d629bbc6a820fd070c5fd880a45b7d8595d6bd77a208bd99fadc31c07f8427 | Will | A4 | 人名／情态冲突需来源身份与谓语边界联合证据；不按大写一律选 name。 | 04-sentences.csv:179166 |

## 84条D类细义待核（P2，冻结）

不宣称全部错译；同词性细义/语境首义尚未核准。后续条件为实际反馈加精确来源细义证据，不凭中文相同融合身份。原登记保留在 artifacts/semantic-targeted-review/01-review-120.csv。

| 原caseId | 词 | 原始行号 | 状态 |
|---|---|---|---|
| c4f4b8fcdb98b86da17438253cf57b19bc2faebdd33af5d1431431847f367d2c | account | 1294 | 待核；不自动改词典 |
| ea97acf268c4af2ff1401c1cdc6a7c762d8bca92dc8db5e33ceb0d8dbbc15b30 | address | 2193 | 待核；不自动改词典 |
| dfb638f1736a0fbb90c32f8c9e9a3936e54ecea1e0a5bc8a9a97bd1f317010ca | atmosphere | 7902 | 待核；不自动改词典 |
| 110c8ecc341bf3f347766603f2404784ffcdbe3875839a1b0c7e2bd3391c6e3f | bank | 10096 | 待核；不自动改词典 |
| 552dab550d22200da6a180e2538960e399ec000612b6c84e975c6fe7cdf94c94 | bank | 10109 | 待核；不自动改词典 |
| 5bf2724c27b55890eb5be14d419a181823551c727089a7f5f19d49930d771fac | bank | 10112 | 待核；不自动改词典 |
| 63820cebbe9f532b215e0f4c0313d21a38a57c3c61f9a752f8bdab902bf333c8 | bank | 10117 | 待核；不自动改词典 |
| 996a22983db3bd4c9e87c3565e08ed582422b3ea61a3a844e12c6fee3dd86dd3 | bank | 10135 | 待核；不自动改词典 |
| 6f1652ab2d82c572b54a84b03d68d0052ff9a444a25b788163718dd0572335ba | bond | 15672 | 待核；不自动改词典 |
| 81f622d886cf9757c0dccf66764cb684d86424b1905551ad8211d8187355d9bd | branch | 16905 | 待核；不自动改词典 |
| a1109d8c7e077bb4454bd95385843907ba81cb37de0867ea7923b13257e580d4 | break down | 17139 | 待核；不自动改词典 |
| b212e7941af1b75cc155530d0bfdbc58701a97050f6f3d65bd08e29bdb64c572 | bring up | 17791 | 待核；不自动改词典 |
| 88b5357cb381c4be26dc6a6bb29aeb3ed0876c40a6bbcb3465fe70aaad3d0918 | caught | 22630 | 待核；不自动改词典 |
| ba880a498cd925c00016d166635c41f589636fdab9a31e16fe5dd7e264856ea9 | caught | 22638 | 待核；不自动改词典 |
| c41bd7b2e9bfbb8c1c771a9db53147790e921ff4f1cb0154e270b5713a309959 | caught | 22640 | 待核；不自动改词典 |
| 1a11e29c2eb63d09971df7f794bab2186733d38bc72824c18f1b93092a72c42f | cell | 22840 | 待核；不自动改词典 |
| 8b7fc766ca271d94f1395c091e77f8b1e56d1dd2487d1cd100c396a750fe6523 | charge | 23720 | 待核；不自动改词典 |
| 67f886f0caf8aa8b676b2da0f1bd5eb57cf3289214559ea5b7682ab46faa2cbb | clear | 26405 | 待核；不自动改词典 |
| 26d9483483359f45be2fbe06690bf4285cee1ebae67d6d4709133a3770728be2 | cover | 34317 | 待核；不自动改词典 |
| ba4586a1374f23886ba4346647349c350acb5d4805df49665687939b5cba86a6 | current | 36315 | 待核；不自动改词典 |
| c6cf44f0893d2c0075c8345d5712cb01c1d1122443061f9f9051d4aed90808c4 | draft | 44696 | 待核；不自动改词典 |
| c73bec6cea71fe36980a6027feaee406ea7f15f96f1917b9897df1340ee06c7d | draw | 44923 | 待核；不自动改词典 |
| 20f0618166a5cb6405531fd55b72394e503f37540464a4f2500f7cf50701df29 | fair | 53037 | 待核；不自动改词典 |
| 0506e6b5a0ed102dc93591724f43e794fcf4c77f412ab052ade0dd1da575804a | field | 55257 | 待核；不自动改词典 |
| 769b3afbb1fed4c04b639fb5e0bee242e97e6ce006cbab42b9cec9387009886f | file | 55500 | 待核；不自动改词典 |
| 3ac0bec1be1f22ff64bec347258ebb5032ddc405e12cc43ad90e9212624d02d1 | fine | 55822 | 待核；不自动改词典 |
| f6c06a8996de9b21092f45881f68f2102dd79c9343dc7a830f43103587dcfc98 | fine | 55852 | 待核；不自动改词典 |
| 799b48d9eb576f94aa71077fc13d1a6393b63d4266b48cfcd4fe06fe8dd8235c | give up | 62813 | 待核；不自动改词典 |
| 716887e26b77c23b98b20b814745d7541270be2b790a19cf8d0625ea51485a5b | held | 68652 | 待核；不自动改词典 |
| 26b8ae69da1cfed97f161d21efb4b4eaffbfd43011da35979cc44d373f742649 | hold | 69785 | 待核；不自动改词典 |
| 5c2339882b863ba1aebc0eb1e4079c0ebb62fc3b51f72f2a81e67ce58518d5cd | hold | 69799 | 待核；不自动改词典 |
| 57e4b8fb13f5c9ee60c108e0610aef9f52b14a18e987b656a19785e463c11323 | holds | 69960 | 待核；不自动改词典 |
| 8ba197e9370499750686ad96677127a185630d362cd5d0ea96a34a5eb3719004 | issue | 77034 | 待核；不自动改词典 |
| fc2b767244fce8f6201eef7f39af926f266294ab2c0e3dc53715686d217a37ff | lain | 79844 | 待核；不自动改词典 |
| bc31672331ae030e0a9d7b6d183f9276fc3b7f80140cad845cf95bb612c28246 | lay | 80835 | 待核；不自动改词典 |
| 7bb2d6588082fb9a640cd911ca33a4619ff595b2a3b75789819b73cdff6fd6ac | lead | 80954 | 待核；不自动改词典 |
| a1cc4c42721985ff465de9b37bfe233f1f0a8e38654488ec6bbeab1d4b99e5d2 | lead | 80967 | 待核；不自动改词典 |
| fed5bdc05f8bb297d28c14295644ff3ffb972207951ec95f635047622c69b016 | learned | 81264 | 待核；不自动改词典 |
| 6d046d1d493c6edc22450826f8c3d9035474b5e3548ee984e05f9f80dbb45ff0 | light | 82529 | 待核；不自动改词典 |
| a598e7e075645ea8a7a49e569c03dde3714b936bbc9176e48c9c43ef686e63f0 | look up | 85040 | 待核；不自动改词典 |
| 802ca885c1cdfc8f40c76f2de6a24e92c7a983ce8374c908232982bb7562b3ae | make up | 86786 | 待核；不自动改词典 |
| 1311f49c848f101806eca484d498c8f66ec35da9ca61d9adb9722125c0e523e6 | match | 88016 | 待核；不自动改词典 |
| e38099ca8ea56795a9cf86c4c65050528c35e81a477beb1963dbe046f51d5e85 | match | 88033 | 待核；不自动改词典 |
| 39a6c97e8c869cc0e5ce13ce303d62dca10b418ed4b01cd9f971974397d01e01 | may | 88436 | 待核；不自动改词典 |
| 3aa16351be922812eac2064a7d5f876125063510a9545096987391c97cf1a8ee | mouse | 112847 | 待核；不自动改词典 |
| 47829490efb3974916b0c73bb6ebb4015a42298d8ffb83fc9b81dbe6c507b0d3 | plant | 125520 | 待核；不自动改词典 |
| ab1c84b5b3396d5a42112c008873bcdee1cf7d7a25e18d26d66ac1b2b0453588 | plant | 125525 | 待核；不自动改词典 |
| e4f69a178e964efa07d92aa2bd0a072412281460a77fe5da177aafc370b007e0 | port | 127075 | 待核；不自动改词典 |
| 15347a49c723ac4d5f3b25bd550d2fbb0ee50b4a7091746b171899e98dfb1e9c | present | 128414 | 待核；不自动改词典 |
| 571421955da8ad8bd24bf1f65999ee0084dfe20f438a6ee0b4816ee1eb93de71 | present | 128431 | 待核；不自动改词典 |
| 9c121e60e1d9c774461557735b59c7918c4573ea39b047a266892bcf1bfdae4e | present | 128440 | 待核；不自动改词典 |
| d0642dc2ee7ea363300b30582e2ac4fd8e4e9cc1bf934fe86262d695a69d5ece | present | 128446 | 待核；不自动改词典 |
| f53ac2257cd07948646f7cf41cbf38c5bad337e0874f2dc946de20862faa4463 | present | 128453 | 待核；不自动改词典 |
| 82f6d6f349e46d34c29be0a8c98d10f15e29c7df79376cb72c234212902ccffa | record | 135085 | 待核；不自动改词典 |
| b6c755928de9c9b941bd2c5278dbafe5f57876593f2b6cc3ccf727e962e440a0 | right | 139945 | 待核；不自动改词典 |
| cd7b67375ed604831f74a21af7a7e28589c4f8941bc588678989d48c44ec094b | ring | 140298 | 待核；不自动改词典 |
| 5026f88e4fb152ad691cd2eb9b8b88eeb9abf4a50794da545730ecf4f79795ee | round | 141291 | 待核；不自动改词典 |
| 7244d78b0a33a2703930d7b73e67f7276adc35bf8bef300641557003afb19f50 | run | 141838 | 待核；不自动改词典 |
| c43ddcbae2db961fccd73af9b8f863a336168fa5763054bb8b1213115530d9b3 | run | 141855 | 待核；不自动改词典 |
| f1f2cf7dcf3431c6e659a9e638dd9db9fcc3fbea75abd4bd048bc954d0e4a323 | run | 141873 | 待核；不自动改词典 |
| 8657be7d419b5e741b5cd9c66d2acc3f7228d6947ff92a712dd11a693c4c1e97 | run out | 141884 | 待核；不自动改词典 |
| 15adaf070bfda6efefcaa7939b51250c81a00f45c00ca099eb12e2582228503d | runs | 141992 | 待核；不自动改词典 |
| 6e1e32b519270858fdeb8e5dc4feb37b4ef4f5f8b6e54a6a524e791d09b900e6 | scale | 143130 | 待核；不自动改词典 |
| 77b70e3f50e3753e171a7ea0c188d8444e00008ccf006099cbdcbf74120966f5 | scale | 143131 | 待核；不自动改词典 |
| 39ef560b4dfba3726213c0b81fd7b15cd189de9474e09cf8bd5a8af901d223bb | settle | 146255 | 待核；不自动改词典 |
| b5f745fd0dc2127df6462e2c2c55a9cb1dabfb679946e5b93124e128448bcfc1 | shallow | 146751 | 待核；不自动改词典 |
| 02a9f085c9527258a2cbd6ce124cae648e016040bc6ed59d10f0bcf421eb4244 | sound | 152519 | 待核；不自动改词典 |
| 65aa0d02d5e5378c0c9dc27b0568bb12d0a038651a4750b9d779c150e47ef3cc | spare | 152985 | 待核；不自动改词典 |
| 362c97e43b6b4d7227adcffdaf178c125cbd0ebf8f53a34c357d5df44d9c89e2 | spring | 154503 | 待核；不自动改词典 |
| 3feecc744e340cac07578986a17063082936aa3b6416a4a53d36cd710f37cb6f | spring | 154504 | 待核；不自动改词典 |
| 81cc8c5d6f90b0625328ce255f27c8de924c3c8da9eeecb50e690110cbb6d1b3 | spring | 154507 | 待核；不自动改词典 |
| 4a9400572c8f9479100710e435f98c69256ebcd65caa00364d6e7c0cd4c63e45 | take off | 162082 | 待核；不自动改词典 |
| b59eefe9392ebdb7dfea65b74813ce5ef3ddf2a41cc5acde8ce415eb626f4540 | take off | 162084 | 待核；不自动改词典 |
| 06b98d6ecce7f66cf570a32b9ae5b72efd0400098eaa675289dae0eb1a1eb0e6 | Take off | 162086 | 待核；不自动改词典 |
| 6b7e1f994f56efa6f0f814507f4ea4a558957551b2fba2d71edd0f149221827f | take over | 162098 | 待核；不自动改词典 |
| e6a84c87102f0f5cc50d7794587d448393a0cfd829955a75ddcc6da01df925c6 | tender | 163523 | 待核；不自动改词典 |
| 918a20000d0629d93f013eedb44db4f7215e88e5017e835b65991281efe76b23 | torn | 167075 | 待核；不自动改词典 |
| c33448f82d3fd90b75644ba919b2f4eabf8c67ba0ae5ae2b627d470c0a79dafc | until | 173011 | 待核；不自动改词典 |
| 5638730b7ee45529231a2071b573e9dc56278d25969e9877455389f292d02802 | use | 173710 | 待核；不自动改词典 |
| a0eca882013faa818279f5d6ad9800fb3a3c906619f2500ea1447aa6e61226b4 | used | 173746 | 待核；不自动改词典 |
| 5780515cce27e620453ea0138b78b75671b01d47d5ccf91330dc293c9126dfc9 | volume | 175631 | 待核；不自动改词典 |
| d1e698aa79b01223fd2265f807b8e971b7b1225ccdc58fb42f6ef9e154f426ff | volume | 175640 | 待核；不自动改词典 |
| 1a3d901a5d7b36226254680d1c195696dfc6483363cf3ac65e0e3d482e960522 | wind | 179221 | 待核；不自动改词典 |
| 9736c2d06f7ef2be26c6ebeabe606b74cdb9e1506b868699d07d171ac658f2d5 | wound | 180690 | 待核；不自动改词典 |

## 7条疑似错误审核参考（P3，历史标签不变）

词面合适不等于严格来源细义相同。后续条件：独立复核参考标准及来源身份；不得将重分类计为产品改善。完整证据见 artifacts/semantic-pos-review/02-reference-review.csv。

| 原caseId | 词 | 原始行号 | 状态 |
|---|---|---|---|
| 6ca3f36cfd7529ae29668c6e90cd3ae15fc07fd4e047b6d28cf8187499748df1 | can | 20686 | 审核参考待复核 |
| b14a6d1ffc6e30e5e80ee11a46a05babe48052c1643df26b26aea47b9d2e8c4f | driven | 45706 | 审核参考待复核 |
| cd4a6abd5d9cca443b02d34e661f32ff7fdcafbda236dea6260237e47e2dda01 | give up | 62814 | 审核参考待复核 |
| 093758593b1a0e82db0f3506132fd6beec56991882df0981dc76371445647a19 | led | 81474 | 审核参考待复核 |
| 93476f96a0c895a82b5422dc07f8cae09e6e4bd4e9cd527d7814a369d1b6d8e1 | mean | 88510 | 审核参考待复核 |
| 31cf523c89e6ffe304191084816b486f732e31a0d5c472b8580cd8774fad8dea | record | 135074 | 审核参考待复核 |
| 0509fe382b2452dc4fd12849d89962a77f530e4dc3c4716232a79c3d3ab4792b | Wind | 179262 | 审核参考待复核 |

## 已恢复POS但细义未完成（P2）

| 原caseId | 词 | 实际情况 | 后续条件 |
|---|---|---|---|
| 1106a7396d7187aa3fd8bbe5820c2d5a85f89d58123a1abdbfabcb5b51b78039 | port | 左舷；左舷侧；当前首义不适合原句 | 精确细义来源证据及用户场景复现 |
| cdb6e94082826884edc07ac1555c113ae342c83cace318b51863ec6c0584aca6 | spare | 备件；上位义与备用轮细义待核 | 精确细义来源证据及用户场景复现 |
| d3e134121d74a02eeaf1c287fa8aa2858250c79be0bcebe55e4c98b162490e7a | yield | 引起；给予；当前首义不适合原句 | 精确细义来源证据及用户场景复现 |

## 其他质量与能力边界

- P3：新30条冻结来源例句未证明集合泛化改善；来源POS标签相符20/30→20/30，不是语义准确率。冻结集合SHA256：05c9e2e95bf189a3bde6fab8e5ca59944598f6329224ea6c036454f6197e716b。回查 artifacts/semantic-pos-mechanisms/02-mechanism-tests.json。后续需可靠独立语境真值；不得反改参考。
- P2：over/stretch 是279参考中的其他POS错配，未混入原A类14条；回查同目录03-regression-results.json。
- P2/P3：英文OCR可能误读混合字幕中的中文；物理扬声器首声、人耳自然度、macOS共享选择器及系统置顶仍需人工验收，沿用历史报告，不视为本轮新通过。
- P3：现有manifest不等于完整离线PWA。未实现Service Worker；本机服务器保持运行时可不依赖互联网查词，关停服务器后的离线冷启动不保证。已授权并缓存的Kokoro资源与未准备模型须分开判断。
- P2：浏览器数据与地址/端口/Profile绑定；换地址不会迁移记录。学习备份、句子本备份、反馈JSON分别导出。清理站点数据可能丢失本地记录，请定期备份。
- P3：反馈本地容量200条或2MiB，满后拒绝新增并保留原记录；不提供云同步，导出不自动清理。

本次登记未重跑279/619、35万词或18万句语义普查；未修改参考、词典、IPA或学习数据。

- P3：鼠标收藏会按现有策略重挂载词卡，焦点可能回到body；Escape仅在词卡获得焦点时处理，关闭按钮仍可用。后续有实际反馈再改焦点策略；本轮不因此扩展焦点/语音生命周期。

- P2 `V04-COULD-20261121`：`We could finish the work tomorrow.` 当前 could 虽显示 v.，首项仍为“不会, 不要, 不能, 不行, e.g.: ...不了”，另含 n.可能性；来源词形表混有 can/cannot/can't/couldn't 的过去式候选。UK 栏当前也可能无可用语境音标。本轮只把未核定词形移入标明待核对的详情，不修正中文、POS、词形或IPA数据，不将其记为语境正确。回查 `.test-tools/wordcard-reorder/could-source.json`、`before.json` 和对应 could 前后截图；需后续独立的功能词来源/语境修复及反例验证。
