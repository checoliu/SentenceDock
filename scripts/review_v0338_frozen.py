"""Materialize explicit primary-developer judgments; never a keyword accuracy scorer."""
import json, gzip, hashlib
from collections import Counter
from pathlib import Path
root=Path('docs/v0338')
gold=json.loads((root/'independent-60.json').read_text())
facts=json.load(gzip.open('.test-tools/v0338/frozen-results.json.gz','rt'))
assert len(gold['rows'])==76 and facts['changes']==[]
assert hashlib.sha256((root/'independent-60.json').read_bytes()).hexdigest()==facts['goldHash']
fit={1,3,9,11,12,13,15,18,21,26,28,33,37,40,47,49,51,57,58,59,60,61,63,64,66,69,73}
unknown={8,14,20,32,38,44,50,68,71,72,74,76}
reasons='''身体奔跑，与合法运动义相符。
管理诊所而非身体奔跑；复杂主语与组织宾语未被安全绑定。
checksum program 明确计算机执行；既有精确来源规则有效。
雨水流动，首组却为棒球得分，词性及语义均不符。
scored a run 是棒球名词，首组为跑步动词。
test run 为试运行名词，首组仍为跑步。
否定和OCR噪声下诊断程序义未绑定；不能用跑步代替。
孤立命令保留候选合理；参考的奔跑/逃跑并非所有可能用法，不据此强定。
had learned how 表习得技能，现有习得可接受。
从公告得知消息，首组习得技能过宽；from 插入结构未覆盖。
by heart 与原始 commit to memory 对应，中文中记住等义保留。
learned 修饰 historian，博学形容词符合来源。
从失败尝试习得经验，习得为相容的宽泛核心义，不意味着唯一确认。
残句没有补语内容，保留候选；不把默认习得评为确定正确。
在平板记录声音，与 register electronically 直接相符。
写入纸质日志是动词，默认最高纪录为名词。
唱片不是体育最高纪录；候选存在但首义错误。
全国跳跃纪录符合 best performance 来源。
criminal record 是犯罪记录，非最高成绩。
孤立 record 可为名词或命令，保留候选。
工具的使用动词与来源 To employ 相符。
practical use 是功能名词，默认使用动词不符。
use of pesticides 为使用行为，不等于 what something is used for 的功能。
used to 为过去习惯，不能用应用的形容词覆盖。
被当作无偿劳力为剥削用法，应用的形容词未表达此义。
did not use 工具仍是使用；否定作用于谓词，不要求把词义改为不用。
双手拿杯需要抓持义；保持状态不能准确代替。
Hold still 要求保持状态，当前义相符。
hall holds 容纳人数，非保持状态。
hold breath 是屏息，不是泛指保持某状态。
hold seats 是预留，不是保持状态。
缺失补语，动词/货舱名词未能排除；保留候选。
带参观者经过档案室与 take somebody somewhere 相符，但系统未确认语义。
陶釉中的金属铅被竞技领先遮盖。
led 委员会为带领过去式，默认LED名词错误。
侦探线索不是竞技领先。
eight seconds 为比赛领先，与现有来源相符。
孤立 lead 缺少词性与读音依据，保留多个合法候选。
拒绝贷款的银行不是河岸。
溪边泥岸与 sloping land 来源相符。
bank takings 为存入银行，不是飞机倾斜。
bank on 为依赖，不是倾斜飞行；短语未绑定。
aircraft banks 为动词倾斜，默认河岸名词不符。
孤立 Bank 可指多种词性和义项，保留候选。
包裹中的礼物不是现在。
陪审员到场是形容词，默认时间名词不符。
at present 与当前时间相符。
提交护照不等于向观众演示；中文展示表面相近不能充当独立语义证据。
向观众演示技术，与 give an exhibition 来源相符。
残句可能为礼物、现在或形容词开头，保留候选。
摇动百叶窗的风与气流名词相符。
给定时器上发条不是 extend in curves and turns 的弯曲。
道路蜿蜒应为动词，首组气流名词不符。
绕线缆是动词，首组风名词不符。
wound 手表为 wind 过去式，首组伤口名词不符。
句法确定为动词但细义不清；保留候选合理，风名词首义仍错误。
将来朗读邀请函与阅读义相符；读音另核对。
过去读铭文与阅读义相符；不能因此声称PCM经过人耳确认。
完成态读手册与阅读义相符。
阅读义可相容，时态和读音仍歧义；不把读音不确定算作语义确定。
柜内位置的介词释义可相容。
walked to 目的地不是间接宾语给。
she 主语代词为她，已修复义保持。
with him 为宾格代词，原始来源与显示一致。
过夜火车名词被培训动词遮盖。
培训志愿者与现有动词来源相符。
OCR噪声中的火车名词仍被培训动词遮盖。
孤立 Train 的火车/培训歧义保留。
练习后辨鸟的能力与能够相符。
书面规则允许进入是情态动词，首组金属罐名词不符。
原始英文确为金属容器，但听头/马口铁器的中文自然度待审，不以英文身份正确认定中文完全正确。
残缺 Can 保留容器与情态候选；其中英文资料无中文时单独记录缺口。
植物需水与需要核心义相容。
参考将 need not 的否定义映射到单词 need，原始 modal 定义为 have to；评价单位有争议，不能更改gold或按缺少不字判错。
urgent need 为需求名词，首组需要动词不符。
残缺 Need 缺词性及补语，保留候选。'''.splitlines()
assert len(reasons)==76
rows=[]
for i,(g,a,b,reason) in enumerate(zip(gold['rows'],facts['sets']['after'],facts['sets']['before'],reasons),1):
 assert a==b
 category='unverifiable' if i==74 else 'reasonable-candidates' if g['expectedSense']['status']=='uncertain' else 'insufficient-evidence'
 anchors=[]
 for e in g['sourceEvidence']:
  matches=[r for r in a['sourceRecords'] if e.get('sourceIdentity') and r['identity']==e['sourceIdentity']]
  anchor='exact-identity' if matches else 'explicit-synset' if e.get('sourceSynset') and any(r.get('sourceSynset')==e['sourceSynset'] and r['pos']==e['pos'] for r in a['sourceRecords']) else 'english-only' if e['kind']=='licensed-english-definition' else 'not-found'
  anchors.append({'key':e['evidenceKey'],'status':anchor,'sourceId':e['sourceId'],'definition':e['definition'],'licensedChinese':e.get('licensedChinese')})
 rows.append({'id':g['id'],'sentence':g['sentence'],'word':g['surface'],'expectedPOS':g['expectedPOS'],'first':a['first'],'contextMatch':a['match'],'category':category,'firstMeaningFit':None if i in unknown else i in fit,'reason':reason,'targetEnglish':g['expectedSense']['meaningEnglish'],'referenceAnchors':anchors,'beforeAfterEqual':True,'humanExpertReviewed':False})
summary={'n':76,'categories':dict(Counter(r['category'] for r in rows)),'firstMeaningFit':dict(Counter('unresolved' if r['firstMeaningFit'] is None else str(r['firstMeaningFit']).lower() for r in rows)),
 'firstPOS':dict(Counter('not-single-gold' if r['expectedPOS']=='uncertain' else 'matches' if r['first']['pos']==r['expectedPOS'] else 'mismatch' for r in rows)),
 'referenceAnchors':dict(Counter(a['status'] for r in rows for a in r['referenceAnchors'])),'changed':0}
out={'reviewer':'primary implementation assistant; explicit developer judgments, not independent human language review','independentAuthoring':'another assistant froze sentences before implementation; authoring had access to old source outputs; no completed independent grading artifact','gradingInterruption':'separate grading assistant stopped at tool usage limit; primary implementer completed the judgments after freeze','goldHash':facts['goldHash'],'codeFreeze':'code-freeze.sha256','rulesChangedAfterUnsealing':False,'method':'Compare sentence meaning and POS against complete licensed definitions and displayed Chinese. Category and first-meaning fit are separate. Source identity matches are coverage, not correctness. I071 wording and I074 evaluation scope explicitly unresolved. Neither abstention nor English-source presence counts as semantic success.','summaryBefore':summary,'summaryAfter':summary,'rows':rows}
(root/'DEVELOPER-REVIEW.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n')
md=['# 76条独立构样的开发审核','',out['reviewer'],'',out['method'],'','前后完全相同：'+json.dumps(summary,ensure_ascii=False),'','|ID|原句/词|实际首义|首义适合|分类|开发审核理由|','|---|---|---|---|---|---|']
for r in rows:md.append('|'+ '|'.join([r['id'],r['sentence']+' / '+r['word'],r['first']['pos']+' '+r['first']['text'],str(r['firstMeaningFit']),r['category'],r['reason']])+'|')
md+=['','I074 保留参考答案不变，原始modal定义与句子否定的评价范围需要复核；没有将其算成通过。I071 英文金属容器身份成立，不能据此认证中文自然度。I060仅读音歧义，阅读义首义可相容，但系统未确认语义。','', '全部音标与来源事实见 frozen-results.json.gz；本表不进行人耳认证。']
(root/'DEVELOPER-REVIEW.md').write_text('\n'.join(md)+'\n')
print(json.dumps(summary,ensure_ascii=False))
