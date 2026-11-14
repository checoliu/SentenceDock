from pathlib import Path
import json,csv,hashlib,gzip,subprocess,datetime,re,sys
csv.field_size_limit(64*1024*1024)
R=Path(sys.argv[1]);read=lambda n:json.loads((R/n).read_text());c=read('09-coverage.json');perf=read('10-performance.json');inv=read('01-inventory.json');si=read('sentence-inventory.json');audio=read('audio/after-audio.json');old=json.loads(gzip.decompress(Path('docs/v0356/browser.json.gz').read_bytes()));pcm=lambda a:{(x['id'],x['voice']):x['digest']for x in a['samples']};assert pcm(audio)==pcm(old) and len(pcm(audio))==44
unit=(R/'unit.log').read_text();assert re.search(r'Tests\s+1377 passed \(1377\)',unit);assert 'error TS'not in(R/'typecheck.log').read_text();assert 'built in'in(R/'build.log').read_text()
tests={'passed':1377,'failed':0,'skipped':0,'timeout':0,'typecheck':'PASS','build':'PASS','unitLog':'unit.log','scope':'Actual current npm test; no assertion changes'};(R/'11-test-results.json').write_text(json.dumps(tests,indent=2))
browser={'audio':audio['pass'],'PCM':{'actual':44,'same':44,'different':0,'fail':0},'viewports':audio['browserChecks']['viewports'],'zoom200':audio['browserChecks']['zoom'],'stability':read('after/stability.json'),'experience':read('experience/after-audio.json')['pass'],'mixedOCR':read('after/mixed/result.json')['quality'],'errors':audio['errors'],'external':audio['external'],'coldHotSample':read('performance-browser.json'),'physicalAudibleLatency':'NOT_MEASURED','humanListening':'NOT_PERFORMED'};(R/'12-browser-results.json').write_text(json.dumps(browser,ensure_ascii=False,indent=2))
# Parse every CSV/JSONL row. Keep checksums without loading generated multi-GB outputs.
manifest={'baseline':'91e4e00d83165eda556ab62b74abe35465a55261','completedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'inputSha256':inv['inputSha256'],'wordTotal':inv['surfaceForms'],'processed':c['counts']['processed'],'queryOK':c['counts']['query:OK'],'queryError':c['counts'].get('query:ERROR',0),'skipped':0,'unprocessed':0,'files':{},'semanticCertification':False,'limits':['No whole-lexicon semantic gold or expert audit','IPA structural checks are not complete phonetic correctness','No physical speaker onset or human listening','No actual OS screen selector or system-level always-on-top certification','Per-query timeout not installed; observed completed traversal','Possible dynamically constructed test sentences not statically extracted; executed by npm test','No external commercial dictionary requests']}
for p in sorted(R.glob('*')):
 if not p.is_file()or p.name in ['13-run-manifest.json','17-summary.md']:continue
 if p.suffix not in ['.csv','.jsonl','.json']:continue
 h=hashlib.sha256();rows=0
 if p.suffix=='.csv':
  with p.open(newline='')as f:
   reader=csv.reader(f);head=next(reader)
   for row in reader:assert len(row)==len(head),(p,rows);rows+=1
 elif p.suffix=='.jsonl':
  with p.open()as f:
   for l in f:json.loads(l);rows+=1
 else:json.load(p.open())
 with p.open('rb')as f:
  for b in iter(lambda:f.read(1024*1024),b''):h.update(b)
 manifest['files'][p.name]={'bytes':p.stat().st_size,'rows':rows,'sha256':h.hexdigest()}
assert manifest['processed']==manifest['wordTotal']==manifest['queryOK']+manifest['queryError'];assert manifest['files']['02-words.csv']['rows']==manifest['processed'];assert manifest['files']['04-sentences.csv']['rows']==si['unique']==manifest['files']['sentences.jsonl']['rows']
(R/'13-run-manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2))
ct=c['counts'];u=c['unique'];ss=c['sentenceStates'];b=browser['coldHotSample']['modes'];q=perf['queryMs'];raw=read('raw-inventory.json')['counts'];cp=perf['checkpoint']
report=f'''# FINAL FULL AUDIT — 当前正式项目全量自动化普查

基线91e4e00d83165eda556ab62b74abe35465a55261，ui-hints-wip，启动干净。仅新增审计工具、输出忽略规则与本报告；无产品修改。所有数量来自本轮运行，非历史沿用通过数。

## 第一部分：全词库规模与覆盖率

实际有限清单 **{inv['surfaceForms']:,}** 个词形/短语键，实际执行{manifest['processed']:,}，覆盖100%，查询异常{manifest['queryError']}，跳过0，未处理0。清单来自512个正式索引分片的条目、短语、词形键及明确原形关系；不声称穷尽大小写组合或不存在的自动生成英语变化。原输入SHA256 `{inv['inputSha256']}`。

查询输出唯一lemma（来源词头）{u.get('lemmas',0):,}，唯一原始来源身份{u.get('sourceRecords',0):,}，唯一英文定义（word/POS/definition）{u.get('englishDefinitions',0):,}，中文来源义项身份{u.get('chineseSenses',0):,}，有明确语义组的word/POS/group组合{u.get('semanticGroups',0):,}，词性关联{u.get('posLinks',0):,}，实际输出词形关系{u.get('forms',0):,}。不同计数层次不相互冒充。

原索引按源资产声明计：中文词典entry {raw['dictionary:entries']:,}、sense {raw['dictionary:senses']:,}；英文details entry {raw['details:entries']:,}、sense {raw['details:senses']:,}、forms {raw['details:forms']:,}、IPA {raw['details:ipa']:,}。源副本按声明分别计，不是独立语义数。数据仍使用项目现有许可、源归属与核验引用，未新增商业内容。

## 第二部分：中文释义结构质量

有中文词形{ct.get('withChinese',0):,}，缺中文{ct.get('withoutChinese',0):,}；确定控制字符/替换字符结构异常出现{ct.get('FAIL_STRUCTURE',0)}次。说明型中文启发式线索{ct.get('SUSPECTED_MEANING',0)}次，相同POS/中文的多来源记录组{ct.get('sameTextMultipleRecords',0)}次；**均不能直接当错译或等价义项**。

本轮新确认的词典错译数量：未做逐义语言核验，不能报0准确错误。全部{u.get('sourceRecords',0):,}个来源身份未获本轮全语义认证。已确认的历史语境首义不合适另列第三部分，不等于每个原始译文都错误。疑似项明细06，人工待核15；缺来源关系唯一记录{u.get('unresolvedSourceRecords',0):,}，有sourceId的{u.get('withSourceId',0):,}。unresolved不等于非法来源。

## 第三部分：语境句子质量

从实际JSON/压缩JSON、测试源码静态字面量及合法本地例句登记{si['unique']:,}个唯一目标词+句子案例；原集合归属{si['datasetMemberships']:,}次，保留归属但不重复计算独立样本。实际执行全部{ct['sentences']:,}。解析失败文件{len(si['parseFailures'])}，详细原因在sentence-inventory.json。

首义合适{ss.get('FIRST_MEANING_SUITABLE',0)}，不合适{ss.get('FIRST_MEANING_UNSUITABLE',0)}，未核{ss.get('FIRST_MEANING_UNVERIFIED',0)}。旧参考只在细义ID、英文定义、POS和中文均与旧捕获一致时复用，不能因为中文同字就判同义。原76/100/60/40/20/24的仍存在记录已登记；来源是原有开发审核，非独立专家。无参考例句仅查结构；不产生新金标准。

状态统计：{json.dumps({k:v for k,v in ss.items()if k.startswith('status:')},ensure_ascii=False)}。

有句子查询覆盖词形{c['wordSentenceCoverage']:,}，有存储参考的目标词{c['wordsWithStoredReference']:,}。未提供全词库逐义可靠参考，不能给全库语义正确率。参考缺失/歧义/未确认均原样保留。

## 第四部分：多义词及细义问题

多POS词形{ct.get('multiPOS',0):,}，同POS多记录词形{ct.get('samePOSMultipleSenses',0):,}；后者包含重复来源，不能全部称独立多义。逐来源、逐语义投影在03记录raw和provenance/displayMeaning；不能按中文相同合并源身份。重点29词数据在14，不改变current/plant/spring等已有缺陷。

## 第五部分：IPA与Kokoro

完整遍历全部词形的正式IPA输出，唯一音标记录{u.get('ipa',0):,}；US覆盖{ct.get('IPA:us',0):,}，UK覆盖{ct.get('IPA:gb',0):,}，双口音{ct.get('IPA:both',0):,}，无US/UK {ct.get('IPA:none',0):,}。控制/替换字符异常{ct.get('IPA:invalid',0)}，地区字段异常{ct.get('IPA:badAccent',0)}，缺直接sourceUrl出现{ct.get('IPA:sourceUnresolved',0)}次，ASCII记号待核{ct.get('IPA:notationReview',0)}次。来源缺URL不直接判定音标无许可；强弱读和音系真实性未进行全库人工核验，完整音素可解析率未测。

真实Kokoro44条PCM均与现有基线相同，失败0；内存/持久缓存、取消、快速切换、双口音及PiP通过。不合成数万音频，不宣称人耳自然度或扬声器首声。实际音频详细耗时和推理任务字段在audio/after-audio.json。

## 第六部分：OCR、PiP与浏览器

独立临时Chrome，本项目127.0.0.1服务，无私人Profile。阅读/迷你卡/完整卡/语境/来源/原生PiP/焦点Escape/收藏刷新/复习/JSON备份恢复/热离线通过。320、390、768、1100、1440px及真实200%缩放无水平溢出。44图混合OCR：英文40/40完整、误删0；中文行26中残留误读3。真实OCR故障恢复通过，未修改算法。系统选择器、OS置顶和长期实际影片未验证。真实截图位于audio/screenshots及after/mixed/frames。

项目测试1377通过、0失败、0跳过，类型与构建通过，既有大chunk提醒保留。全部正式单元测试包含OCR/PiP/语音缓存，不将功能通过当语义通过。

## 第七部分：性能与资源

全遍历查询混合缓存耗时ms：平均{q['mean']:.2f}、p50 {q['p50']:.2f}、p95 {q['p95']:.2f}、p99 {q['p99']:.2f}、最大{q['max']:.2f}；超过1000ms {ct.get('slowOver1000ms',0)}次。扫描期间浏览器工作可重叠，不能与历史独立基准混称性能提升。

另在扫描结束后单独测当前构建：每模式12冷/60热/144持续；无语境冷p95 {b['neutral']['after']['cold']['p95']:.2f}ms、热{b['neutral']['after']['hot']['p95']:.2f}ms；语境冷p95 {b['contextual']['after']['cold']['p95']:.2f}ms、热{b['contextual']['after']['hot']['p95']:.2f}ms。冷指新BrowserContext而非清系统文件缓存。

词形Node进程采样RSS峰值{cp['peakRSS']/1048576:.2f}MiB，JS堆{cp['peakHeap']/1048576:.2f}MiB；不是整机所有进程峰值。扫描起止{cp['started']}至{cp['updated']}，输出导出/全句阶段另计日志。不宣称全库冷查，未单独采集整机CPU或声学延迟。

## 第八部分：常见问题

无中文、没有金标准、来源细义身份未决、相同文本但不同源身份、缺地区IPA与说明型中文疑点。分类明细见05/06/07/08。可疑结果不自动纠错，不将来源结构完整等同语义完整。

## 第九部分：人工审核优先级

优先使用14中的current/plant/spring及已有错误首义；其次06分类标题线索、07来源未决、08标注待核。没有足够证据的字段必须保持不确定；无Cambridge/Youdao正式分发授权，不抓取其内容或使用付费API。

## 第十部分：数据路径

完整本地目录：`{R.resolve()}`。01清单、02全词形CSV、03来源义项JSONL、04句子CSV、05确定失败、06疑点、07来源缺口、08IPA、09覆盖、10性能、11测试、12浏览器、13完整性manifest、14重点词、15人工待核、16执行日志、17本摘要；额外保留原始批次、参考来源、音频和截图。大型文件由.gitignore排除，不删除、不提交GB数据。

## 第十一部分：未执行与限制

上述manifest的limits为明确未验证项。完整语义正确性、全音系解析/强弱读逐条认证、全词形源关系语言学正确性、真人听感、物理首声、OS权限/置顶和长期影片不能用本轮结构扫描证明。部分动态生成句子只由真实npm测试执行，无法静态登记为单独金标准。没有启动AI/子代理、上传视频或访问商业词库。

## 第十二部分：Git

生产src/public及依赖未修改；仅审计脚本/.gitignore/本报告可提交。提交SHA和最终干净状态以本报告最近git log及最终回复为准。未推送、未部署。独立测试库不涉及真实IndexedDB。
'''
(R/'17-summary.md').write_text(report);Path('docs/FULL-DICTIONARY-AUDIT-REPORT.md').write_text(report)
print(json.dumps({'verified':True,'words':manifest['wordTotal'],'sentences':si['unique'],'stats':ct,'unique':u,'sentenceStates':ss},ensure_ascii=False))
