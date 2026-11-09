# -*- coding: utf-8 -*-
"""Explicit developer audit, not automatic language correctness or human certification."""
import json,gzip
from pathlib import Path
root=Path('.test-tools/v0339');d=Path('docs/v0339')
b=json.load(open(root/'experience-before/before-audio.json'));a=json.load(open(root/'experience-after/after-audio.json'))
assert b['pass'] and a['pass']
for key in ['article','priority']:
 assert [(r['word'],r['first'],r['core'],r['ipa'],r['note']) for r in b['experience'][key]]==[(r['word'],r['first'],r['core'],r['ipa'],r['note']) for r in a['experience'][key]]
facts=json.load(gzip.open(root/'article-evidence.json.gz','rt'))
notes={
 'she':(True,'代词她适合；来源没有把句首当族名。', '她。','pron'),
 'heard':(False,'have seldom heard 是完成态听闻，形容词首义不适合。','听；听到；听见；听说','verb'),
 'him':(True,'hear 的宾语him，宾格释义适合。','他（he 的宾格）','pron'),
 'love':(False,'akin to love 的love是情感名词，首组享受动词不适合。','爱，热爱','noun'),
 'cold':(False,'修饰心智的无情感/冷淡比喻用法，不是物理温度；候选不是唯一确认。','不友好的；冷淡的；扫兴的','adj'),
 'mind':(False,'his…mind 是名词心智，首组介意动词不适合。','头；头脑；脑海；脑袋','noun'),
 'reasoning':(None,'推理的中文方向可相容；与observing并列修饰machine，具体词性/语法功能待人工复核。','推理, 推论','noun'),
 'position':(False,'false position 在此为不合适/尴尬的处境，首组见解不适合；不新造正式中文义项。',None,None),
}
article=[]
for ui in a['experience']['article']:
 w=ui['word'];fact=next(f for f in facts if f['word']==w);fit,reason,target,pos=notes[w]
 found=[c for group in fact['presentation']['precision']['core']+fact['presentation']['precision']['common']+fact['presentation']['precision']['special'] if group['pos']==pos for c in group['concepts'] if c['text']==target]
 assert target is None or found,(w,target)
 article.append({'word':w,'sentence':ui['example'],'first':ui['first'],'firstMeaningFit':fit,'reason':reason,'sourceBackedCandidate':target,'candidateSources':found[0]['senses'] if found else [],'screenshot':'screenshots/after-article-'+w+'.png','status':'primary developer review; human pending'})
gold=json.load(open('docs/v0338/independent-60.json'));judged=json.load(open('docs/v0338/DEVELOPER-REVIEW.json'))
results=json.load(gzip.open('docs/v0338/frozen-results.json.gz','rt'))['sets']['after'];priorities=[]
for ui in a['experience']['priority']:
 ref=next(r for r in gold['rows'] if r['id']==ui['id']);old=next(r for r in results if r['id']==ui['id']);review=next(r for r in judged['rows'] if r['id']==ui['id'])
 recommendations=[]
 for e in ref['sourceEvidence']:
  if e.get('licensedChinese'):recommendations.append({'chinese':e['licensedChinese'],'source':e['sourceId'],'record':e.get('sourceRecord'),'synset':e.get('sourceSynset'),'definition':e['definition']})
  else:recommendations.append({'chinese':None,'status':'reference contains licensed English only; no invented Chinese','source':e['sourceId'],'record':e.get('sourceRecord'),'definition':e['definition']})
 priorities.append({'id':ui['id'],'word':ui['word'],'sentence':ui['sentence'],'actualFirst':ui['first'],'target':recommendations,'review':review['reason'],'firstMeaningFit':review['firstMeaningFit'],'screenshot':'screenshots/after-'+ui['id']+'-full.png','status':'primary developer review; human pending'})
report={'article':article,'articleSample':'Exploratory public-domain paragraph, not a pre-labelled accuracy benchmark. No tuning after observation.','counts':{'examined':8,'compatible':2,'unsuitable':5,'needsGrammarReview':1,'beforeAfterChange':0},'priority':priorities,'pip':a['experience']['pip'],'backup':a['experience']['backup'],'humanLanguageExpert':False,'humanListening':'pending','noNewDictionaryMeanings':True}
(d/'DEVELOPER-EXPERIENCE-REVIEW.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
lines=['# 人工复核清单','','本表由主实现开发助手审核，未通过独立真人语言专家/人耳验收。原始许可定义与实际输出在article-evidence及v0338冻结结果中；参考仅含英文时不编造中文。所有截图来自独立本地Chrome。','','## 新文章（探索性，不是预标金标准确率）','','来源：[Arthur Conan Doyle原文](https://www.gutenberg.org/files/1661/1661-h/1661-h.htm)。8词：2首义可相容、5不适合、1词性/语法待审；V0338→39没有语义改善。']
for r in article:
 lines+=['', '### '+r['word'],r['sentence'],'', '实际首义：'+r['first'],'', '合法候选：'+(r['sourceBackedCandidate'] or '本轮未确认可直接推荐的中文；不得新造译义。'),r['reason'],'[真实词卡]('+r['screenshot']+') · 待真人复核']
 for source in r['candidateSources'][:2]:lines+=['[候选来源]('+source['sourceId']+')；记录 '+str(source.get('sourceRecord'))+'；synset '+str(source.get('sourceSynset'))+'；英文 '+str(source.get('sourceSense'))]
lines+=['','## 冻结76中的重点15条（只复核，不按答案改规则）']
for r in priorities:
 lines+=['','### '+r['id']+' '+r['word'],r['sentence'],'', '实际：'+r['actualFirst'],'',r['review']]
 for t in r['target']:lines+=['', '参考：'+(t['chinese'] or '尚无核实中文，参考英文：'+t['definition'])+'；[来源]('+t['source']+')；记录 '+str(t.get('record'))+'；synset '+str(t.get('synset'))]
 lines+=['[真实截图]('+r['screenshot']+') · 待真人复核']
lines+=['','## 可亲自试听（全部仍待人耳）','','- 新文章mind，美音af_heart /maɪnd/、英音bf_emma /maɪnd/；完整词卡各自喇叭。实际PCM已生成；中文默认动词不合本句，个人笔记与词典候选分开。','- 自制字幕lead：本句指金属。PiP先展开其他词典候选可见铅；读音尚未绑定，本次输出为独立词试听，**不能保证所听是/led/**。展开音标核对合法/liːd/与/led/，不要以音频能播作语境读音确认。','- 既有read现在/过去、lead带领/铅、record名/动、present名/动、wind风/上弦的44条音素/PCM回归保留，仍需对照docs/v0322/cases.json逐条听辨。','- 完整句双口音材料和原有试听入口保留在v0338/real-flows.json.gz及v0337文档；没有物理首声测量。','', '新音频文件见audio/after-article-mind-af_heart.wav、audio/after-article-mind-bf_emma.wav、audio/after-pip-lead-af_heart.wav、audio/after-pip-lead-bf_emma.wav。只包含公开原著词语及自制字幕，不是私人音频。']
(d/'HUMAN-REVIEW.md').write_text('\n'.join(lines)+'\n')
print(report['counts'])
