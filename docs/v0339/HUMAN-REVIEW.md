# 人工复核清单

本表由主实现开发助手审核，未通过独立真人语言专家/人耳验收。原始许可定义与实际输出在article-evidence及v0338冻结结果中；参考仅含英文时不编造中文。所有截图来自独立本地Chrome。

## 新文章（探索性，不是预标金标准确率）

来源：[Arthur Conan Doyle原文](https://www.gutenberg.org/files/1661/1661-h/1661-h.htm)。8词：2首义可相容、5不适合、1词性/语法待审；V0338→39没有语义改善。

### she
To Sherlock Holmes she is always the woman.

实际首义：她。

合法候选：她。
代词她适合；来源没有把句首当族名。
[真实词卡](screenshots/after-article-she.png) · 待真人复核
[候选来源](https://zh.wiktionary.org/ (CC BY-SA 4.0; Kaikki 2026-10-01))；记录 None；synset None；英文 None

### heard
I have seldom heard him mention her under any other name.

实际首义：以声音传递的，听觉的

合法候选：听；听到；听见；听说
have seldom heard 是完成态听闻，形容词首义不适合。
[真实词卡](screenshots/after-article-heard.png) · 待真人复核
[候选来源](https://github.com/DanielGregorini/koreader-dicts/releases)；记录 910d8fc3bf054f7a36f5db134f0624619711e5b414ebf7de45a3c0e04e98232c:hear:verb:1；synset None；英文 perceive (sound) via the auditory sense
[候选来源](https://omwn.org/omw1.html)；记录 None；synset 02169702-v；英文 perceive (sound) via the auditory sense

### him
I have seldom heard him mention her under any other name.

实际首义：他（he 的宾格）

合法候选：他（he 的宾格）
hear 的宾语him，宾格释义适合。
[真实词卡](screenshots/after-article-him.png) · 待真人复核
[候选来源](https://zh.wiktionary.org/w/index.php?title=him&oldid=8446218)；记录 0c0b110931dc20c64e5b2b5121ee8beab7028c9f8fe13b6dfd217ad0a18a36ae:d6572b2e9fde1df72b032786a20fa23fad7901b5dda4cbc27baf9d721a445259:objective-reference；synset None；英文 *[[he]] 的賓格

### love
It was not that he felt any emotion akin to love for Irene Adler.

实际首义：享受；喜爱；欣赏；爱好

合法候选：爱，热爱
akin to love 的love是情感名词，首组享受动词不适合。
[真实词卡](screenshots/after-article-love.png) · 待真人复核
[候选来源](https://zh.wiktionary.org/ (CC BY-SA 4.0; Kaikki 2026-10-01))；记录 None；synset None；英文 None
[候选来源](https://zh.wiktionary.org/ (CC BY-SA 4.0; Kaikki 2026-10-01))；记录 None；synset None；英文 None

### cold
All emotions, and that one particularly, were abhorrent to his cold, precise but admirably balanced mind.

实际首义：冰冷的；冰冻的；冷；凉的；寒；寒冷的；气温低的；温度不足的；温度没有达到要求的

合法候选：不友好的；冷淡的；扫兴的
修饰心智的无情感/冷淡比喻用法，不是物理温度；候选不是唯一确认。
[真实词卡](screenshots/after-article-cold.png) · 待真人复核
[候选来源](https://github.com/DanielGregorini/koreader-dicts/releases)；记录 910d8fc3bf054f7a36f5db134f0624619711e5b414ebf7de45a3c0e04e98232c:cold:adj:2；synset None；英文 extended meanings; especially of psychological coldness; without human warmth or emotion
[候选来源](https://omwn.org/omw1.html)；记录 None；synset 01257612-a；英文 extended meanings; especially of psychological coldness; without human warmth or emotion

### mind
All emotions, and that one particularly, were abhorrent to his cold, precise but admirably balanced mind.

实际首义：介意；反对

合法候选：头；头脑；脑海；脑袋
his…mind 是名词心智，首组介意动词不适合。
[真实词卡](screenshots/after-article-mind.png) · 待真人复核
[候选来源](https://github.com/DanielGregorini/koreader-dicts/releases)；记录 910d8fc3bf054f7a36f5db134f0624619711e5b414ebf7de45a3c0e04e98232c:mind:noun:1；synset None；英文 that which is responsible for one's thoughts and feelings; the seat of the faculty of reason
[候选来源](https://omwn.org/omw1.html)；记录 None；synset 05611302-n；英文 that which is responsible for one's thoughts and feelings; the seat of the faculty of reason

### reasoning
He was, I take it, the most perfect reasoning and observing machine that the world has seen, but as a lover he would have placed himself in a false position.

实际首义：推理, 推论

合法候选：推理, 推论
推理的中文方向可相容；与observing并列修饰machine，具体词性/语法功能待人工复核。
[真实词卡](screenshots/after-article-reasoning.png) · 待真人复核
[候选来源](https://github.com/DanielGregorini/koreader-dicts/releases)；记录 910d8fc3bf054f7a36f5db134f0624619711e5b414ebf7de45a3c0e04e98232c:reasoning:noun:1；synset None；英文 The deduction of inferences or interpretations from premises, abstract thought, ratiocination; (countable) any instance of this, especially as a process leading to an action, motive.

### position
He was, I take it, the most perfect reasoning and observing machine that the world has seen, but as a lover he would have placed himself in a false position.

实际首义：见解；观点

合法候选：本轮未确认可直接推荐的中文；不得新造译义。
false position 在此为不合适/尴尬的处境，首组见解不适合；不新造正式中文义项。
[真实词卡](screenshots/after-article-position.png) · 待真人复核

## 冻结76中的重点15条（只复核，不按答案改规则）

### I002 run
Although the founder lives abroad and visits only in spring, her two daughters run the small coastal clinic together and decide how its budget is spent.

实际：奔跑；跑；跑步

管理诊所而非身体奔跑；复杂主语与组织宾语未被安全绑定。

参考：操作；管理；[来源](https://omwn.org/omw1.html)；记录 None；synset 02443849-v
[真实截图](screenshots/after-I002-full.png) · 待真人复核

### I016 record
At noon, record the freezer temperature in the paper log beside the door.

实际：最高纪录

写入纸质日志是动词，默认最高纪录为名词。

参考：尚无核实中文，参考英文：To make a written record about something.；[来源](https://kaikki.org/simplewiktionary/raw-wiktextract-data.jsonl.gz)；记录 simple:record:verb:0；synset None
[真实截图](screenshots/after-I016-full.png) · 待真人复核

### I024 used
My aunt used to cycle to the observatory before the new bus route opened.

实际：使用的；应用的

used to 为过去习惯，不能用应用的形容词覆盖。

参考：惯常；曾经习惯；[来源](https://omwn.org/omw1.html)；记录 None；synset 02370131-v
[真实截图](screenshots/after-I024-full.png) · 待真人复核

### I034 lead
The laboratory found traces of lead in the old ceramic glaze.

实际：领先

陶釉中的金属铅被竞技领先遮盖。

参考：铅；[来源](https://omwn.org/omw1.html)；记录 None；synset 14643467-n
[真实截图](screenshots/after-I034-full.png) · 待真人复核

### I039 bank
The bank rejected the loan because the business had no repayment plan.

实际：岸；河边

拒绝贷款的银行不是河岸。

参考：存放款金融机构；银行；[来源](https://omwn.org/omw1.html)；记录 None；synset 08420278-n
[真实截图](screenshots/after-I039-full.png) · 待真人复核

### I045 present
Inside the parcel was a present for the retiring nurse.

实际：当今；现在；目前

包裹中的礼物不是现在。

参考：礼物；[来源](https://omwn.org/omw1.html)；记录 None；synset 13268842-n
[真实截图](screenshots/after-I045-full.png) · 待真人复核

### I052 wind
Remember to wind the kitchen timer before you start kneading.

实际：卷绕；弯曲；盘绕

给定时器上发条不是 extend in curves and turns 的弯曲。

参考：上发条；[来源](https://omwn.org/omw1.html)；记录 None；synset 01522052-v
[真实截图](screenshots/after-I052-full.png) · 待真人复核

### I055 wound
Grandfather wound the pocket watch, then placed it beside the lamp.

实际：伤口；伤害；损伤；损害

wound 手表为 wind 过去式，首组伤口名词不符。

参考：上发条；[来源](https://omwn.org/omw1.html)；记录 None；synset 01522052-v
[真实截图](screenshots/after-I055-full.png) · 待真人复核

### I061 in
The spare batteries are in the lower cabinet.

实际：（表示位置）在…里面、在、于、在…部位上

柜内位置的介词释义可相容。

参考：尚无核实中文，参考英文：Used to show that something is inside something else.；[来源](https://kaikki.org/simplewiktionary/raw-wiktextract-data.jsonl.gz)；记录 simple:in:prep:0；synset None
[真实截图](screenshots/after-I061-full.png) · 待真人复核

### I062 to
The courier walked to the loading bay with two empty crates.

实际：给

walked to 目的地不是间接宾语给。

参考：尚无核实中文，参考英文：To shows where something goes, the goal of movement.；[来源](https://kaikki.org/simplewiktionary/raw-wiktextract-data.jsonl.gz)；记录 simple:to:prep:0；synset None
[真实截图](screenshots/after-I062-full.png) · 待真人复核

### I065 train
The overnight train stopped briefly at the border station.

实际：培养；培训；训练

过夜火车名词被培训动词遮盖。

参考：尚无核实中文，参考英文：A long vehicle with many cars that are joined together. A train runs on a track.；[来源](https://kaikki.org/simplewiktionary/raw-wiktextract-data.jsonl.gz)；记录 simple:train:noun:0；synset None
[真实截图](screenshots/after-I065-full.png) · 待真人复核

### I070 can
The written rules say visitors can enter the garden after sunrise.

实际：听头；罐头；马口铁器

书面规则允许进入是情态动词，首组金属罐名词不符。

参考：尚无核实中文，参考英文：If someone can do something, they are allowed to do it.；[来源](https://kaikki.org/simplewiktionary/raw-wiktextract-data.jsonl.gz)；记录 simple:can:verb:1；synset None
[真实截图](screenshots/after-I070-full.png) · 待真人复核

### I071 can
An empty can of tomato soup rolled beneath the bench.

实际：听头；罐头；马口铁器

原始英文确为金属容器，但听头/马口铁器的中文自然度待审，不以英文身份正确认定中文完全正确。

参考：尚无核实中文，参考英文：A can is a metal container, usually for holding food or drink.；[来源](https://kaikki.org/simplewiktionary/raw-wiktextract-data.jsonl.gz)；记录 simple:can:noun:0；synset None
[真实截图](screenshots/after-I071-full.png) · 待真人复核

### I074 need
You need not unlock the rear gate; the delivery has been cancelled.

实际：必要；要；要求；需；需求；需要

参考将 need not 的否定义映射到单词 need，原始 modal 定义为 have to；评价单位有争议，不能更改gold或按缺少不字判错。

参考：尚无核实中文，参考英文：If you need do something, you have to do it.；[来源](https://kaikki.org/simplewiktionary/raw-wiktextract-data.jsonl.gz)；记录 simple:need:verb:0；synset None
[真实截图](screenshots/after-I074-full.png) · 待真人复核

### I075 need
There is an urgent need for blankets at the temporary shelter.

实际：必要；要；要求；需；需求；需要

urgent need 为需求名词，首组需要动词不符。

参考：尚无核实中文，参考英文：If you have a need for something, you must have it; something necessary or required.；[来源](https://kaikki.org/simplewiktionary/raw-wiktextract-data.jsonl.gz)；记录 simple:need:noun:0；synset None
[真实截图](screenshots/after-I075-full.png) · 待真人复核

## 可亲自试听（全部仍待人耳）

- 新文章mind，美音af_heart /maɪnd/、英音bf_emma /maɪnd/；完整词卡各自喇叭。实际PCM已生成；中文默认动词不合本句，个人笔记与词典候选分开。
- 自制字幕lead：本句指金属。PiP先展开其他词典候选可见铅；读音尚未绑定，本次输出为独立词试听，**不能保证所听是/led/**。展开音标核对合法/liːd/与/led/，不要以音频能播作语境读音确认。
- 既有read现在/过去、lead带领/铅、record名/动、present名/动、wind风/上弦的44条音素/PCM回归保留，仍需对照docs/v0322/cases.json逐条听辨。
- 完整句双口音材料和原有试听入口保留在v0338/real-flows.json.gz及v0337文档；没有物理首声测量。

新音频文件见audio/after-article-mind-af_heart.wav、audio/after-article-mind-bf_emma.wav、audio/after-pip-lead-af_heart.wav、audio/after-pip-lead-bf_emma.wav。只包含公开原著词语及自制字幕，不是私人音频。
