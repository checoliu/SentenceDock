# -*- coding: utf-8 -*-
"""Summarize frozen developer annotations, never grade semantics by keyword overlap."""
import collections,json,hashlib
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
review=json.loads((ROOT/'tests/fixtures/v0311-developer-review.json').read_text());annotations={r['id']:r for r in review['rows']}
report={'reviewer':review['reviewer'],'method':review['method'],'denominator':'130 real dictionary selections, 10 intentional nonexistent tokens, 10 manual notes; not a full common/CET vocabulary list','phases':{}}
lines=['# V0.3.11 150 例词典质量开发审核','',review['reviewer'],'','这是开发助手审核，没有独立真人认证；不以中文关键词命中率冒充语义准确率。原始输出和每项开发审核判定均保留。','', '| ID | 词 | 修改前首义 | 修改后首义 | 判定（前→后） |','| --- | --- | --- | --- | --- |']
phases={p:json.loads((ROOT/f'docs/V0311-quality-{p}.json').read_text())['rows'] for p in ['before','after']}
for p,rows in phases.items():
 for row in rows:
  assert hashlib.sha256(json.dumps(row,ensure_ascii=False,sort_keys=True).encode()).hexdigest()==annotations[row['id']][p+'EvidenceSha256'],'Outputs changed; developer review required before republishing scores'
 real=[r for r in rows if r['stratum'] not in ['缺失与安全拒答','用户手动释义']];stats=collections.Counter(annotations[r['id']][p+'Primary'] for r in real)
 def match(r):
  expected=r['expectedPos'];actual={g['pos'] for g in r['groups']}
  return expected in actual or expected in ('noun','name') and bool(actual&{'noun','name'}) or expected=='adv' and 'prep_phrase' in actual or expected=='contraction' and 'verb' in actual and "'" in r['word']
 report['phases'][p]={'dictionaryDenominator':len(real),'hasChinese':sum(bool(r['groups']) for r in real),'referenceMeaningAvailable':sum(annotations[r['id']][p+'ReferenceMeaningAvailable'] for r in real),'referencePosAvailable':sum(match(r) for r in real),'primaryCategories':dict(stats),'rankingErrors':stats['secondary-first'],'missingWords':[r['word'] for r in real if not r['groups']],'safeMissing':sum(not r['groups'] for r in rows if r['expectedPos']=='none'),'manualUnchanged':sum(r['manual']=='我的繁體筆記：'+r['referenceMeaning'] for r in rows if r['stratum']=='用户手动释义')}
for before,after in zip(phases['before'],phases['after']):
 def first(r):return (r['groups'][0]['pos']+' · '+r['groups'][0]['senses'][0]['gloss']).replace('\n',' ').replace('|','/')[:95] if r['groups'] else '未收录'
 a=annotations[before['id']];lines.append(f"| {before['id']} | {before['word']} | {first(before)} | {first(after)} | {a['beforePrimary']} → {a['afterPrimary']} |")
lines.extend(['','## 分类与限制','','basic：开发审核首义为可理解基础义或合法常见替代义。form-supported：基础译词与明确屈折关系共同解释当前词形，不冒称来源已有独立完整译词。secondary-first：合法但不适合一般学习首选的义先出现。weak-translation：源译词不自然。unusable：格式/语言不适合正式中文释义。missing：没有可靠中文。','', '参考词性可用率检查是否保留了分层参考所需的词性；proper noun/name 与名词、介词短语与副词性功能、缩约形态与动词类别有开发标注的对应关系。这不是所有义项词性无误的证明。','', '基本义覆盖只审核样本参考含义，不等于枚举所有常见义项。present 的礼物义等仍可能缺失。新增无来源义项为 0（来源哈希测试），不等于所有新增翻译都正确；源字段隔离情况以 manifest 为准。','', '中文原文衍生部分：Wiktionary contributors, CC BY-SA 4.0；来源与转换见 public/dictionary/NOTICE.md、v0311-manifest.json。'])
(ROOT/'docs/V0311-QUALITY.md').write_text('\n'.join(lines)+'\n');(ROOT/'docs/V0311-quality-summary.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n');print(json.dumps(report,ensure_ascii=False,indent=2))
