"""Developer review of published development cases; not independent gold grading."""
import gzip,json
from collections import Counter
from pathlib import Path
root=Path('.test-tools/v0341')
x=json.load(gzip.open(root/'comparison.json.gz'))
old=json.load(open('docs/v0338/DEVELOPER-REVIEW.json'))
# Exact existing source concepts, reviewed against sentence and full English definition.
accepted={'I005':('noun|pwn3:00189565-n','棒球跑者安全触垒得分，与句中得分事件一致。'),
'I019':('noun|pwn3:06490173-n','实际字面搭配与前科名单定义、PWN身份和EWN同义表达一致。'),
'I022':('noun|pwn3:05149325-n','询问插孔的功能，来源定义为what something is used for。'),
'I043':('verb|pwn3:02039413-v','飞机侧向倾斜，tip laterally与句中转弯一致。'),
'I053':('verb|pwn3:02738701-v','道路蜿蜒延伸，extend in curves and turns与主语道路一致。'),
'I065':('noun|pwn3:04468005-n','铁路列车，在边境站停车；不是训练。'),
'I075':('noun|pwn3:14449126-n','急需毯子的需求状态，a condition requiring relief。')}
rows=[]
for prev,b,a in zip(old['rows'],x['sets']['before']['development'],x['sets']['after']['development']):
 assert prev['id']==a['id']==b['id']
 fit=prev['firstMeaningFit'];reason=prev['reason']
 if a['id'] in accepted:
  concept,reason=accepted[a['id']];assert a['first']['id']==concept;assert fit is False;fit=True
 elif a['first']['id']!=b['first']['id']:
  assert fit is not True,'review changed previously suitable concept';reason+=' 本轮词性可改善，但当前首项完整来源定义仍不符合目标细义，不能计为修复。'
 category=prev['category']
 if a['match'] and a['match'].get('senseMatched'):category='correct-confirmed' if fit is True else 'wrong-confirmed' if fit is False else 'unverifiable'
 rows.append({'id':a['id'],'sentence':a['sentence'],'word':a['word'],'expectedPOS':prev['expectedPOS'],'before':b['first'],'after':a['first'],'beforeFit':prev['firstMeaningFit'],'afterFit':fit,'reason':reason,'category':category,'match':a['match'],'sourceRecords':a['sourceRecords'],'ipa':a['ipa'],'suggestedLemma':a['suggestedLemma'],'humanExpertReviewed':False})
summ=lambda key:dict(Counter('true' if r[key] is True else 'false' if r[key] is False else 'unresolved' for r in rows))
report={'reviewer':'primary development assistant, source-definition review; not human expert certification','baseline':x['baseline'],'n':len(rows),'improved':list(accepted),'before':summ('beforeFit'),'after':summ('afterFit'),'categories':dict(Counter(r['category'] for r in rows)),'rows':rows}
Path('docs/v0341').mkdir(exist_ok=True)
Path('docs/v0341/DEVELOPMENT-REVIEW.json.gz').write_bytes(gzip.compress(json.dumps(report,ensure_ascii=False).encode()))
lines=['# 原76条开发集逐项复核','开发助手复核；不是独立语言专家认证。词性偏好不等于语义确认。','', '| ID | 原句 | 修改前首义 | 修改后首义 | 前→后适合 | 判断 |','|---|---|---|---|---|---|']
for r in rows:lines.append('|'+ '|'.join(str(z).replace('|','/').replace('\n',' ') for z in [r['id'],r['sentence'],r['before']['text'],r['after']['text'],str(r['beforeFit'])+'→'+str(r['afterFit']),r['reason']])+'|')
Path('docs/v0341/DEVELOPMENT-REVIEW.md').write_text('\n'.join(lines)+'\n')
print({k:v for k,v in report.items() if k!='rows'})
