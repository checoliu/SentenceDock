#!/usr/bin/env python3
"""Offline V0342 developer semantic review; no matcher/browser/API execution.
Run --write to produce reports, --check to reproduce and validate existing ones.
The explicit 100-row judgments are not a Chinese-keyword/anchor-hit classifier.
"""
import argparse
from collections import Counter
import gzip
import hashlib
import json
from pathlib import Path
GOLD_SHA='a2d694554cdcf9ed9a15ec3939944d23dd5bd670a9104ceede629a7f3d935157'
RAW_SHA='a1a77cd2ec993c06f21c36b403cddf146fb12af7e02834a9ceda71d90bec8fa0'
COLLECTOR_PATH='.test-tools/v0342/evaluate-independent.mjs'
COLLECTOR_SHA='af7255ae7de2841963ada3522b236204bf31fbb09403f4a2e8b3ebacfd48f4ba'
COLLECTOR_SOURCE="import assert from 'node:assert/strict';import{readFile,writeFile}from'node:fs/promises';import{gzipSync}from'node:zlib';import{createHash}from'node:crypto';import{createServer}from'vite';import{queries}from'../../scripts/lib/v0316-query.mjs';\nconst sha=v=>createHash('sha256').update(typeof v==='string'||Buffer.isBuffer(v)?v:JSON.stringify(v)).digest('hex');const goldBytes=await readFile('docs/v0342/independent-gold.json'),gold=JSON.parse(goldBytes);const frozen=(await readFile('docs/v0342/independent-gold.sha256','utf8')).split(/\\s+/)[0];assert.equal(sha(goldBytes),frozen);const freeze=JSON.parse(await readFile('docs/v0341/CODE-FREEZE.json'));for(const[p,h]of Object.entries(freeze.files))assert.equal(sha(await readFile(p)),h,p+' frozen implementation');const s=await createServer({configFile:false,server:{middlewareMode:true,ws:false},appType:'custom'});const out={baseline:'e4e14f413095e3c8da1d7088a0d91688a1f6ebda',implementation:'9a8e49eacf2cf444493dfc4d4191bf9a73399660',goldSha256:frozen,implementationFreeze:freeze,authoringDisclosure:'Developer assistant authoring and grading, not independent human language-expert certification.',sets:{},changes:[]};\nfunction concepts(p){return ['core','common','special'].flatMap(tier=>p.precision[tier].flatMap(g=>g.concepts.map(c=>({tier,pos:g.pos,id:c.id,text:c.text,definition:c.definition,senses:c.senses,sourceIdentities:c.senses.map(s=>s.sourceIdentity)}))));}\ntry{for(const[phase,src]of[['before','/.test-tools/v0340/baseline/src'],['after','/src']]){const {dict,details}=await queries(s,src),{buildWordPresentation,suggestedLemma}=await s.ssrLoadModule(src+'/word-presentation.ts'),{dictionaryPronunciations}=await s.ssrLoadModule(src+'/word-details.ts'),{contextualPhonemes}=await s.ssrLoadModule(src+'/speech/contextual-phonemes.ts');const rows=[];for(const x of gold.items){const raw=await dict.lookup(x.target,x.sentence),detail=await details.lookup(x.target,raw.lemmas),p=buildWordPresentation(raw,detail,x.sentence,'独立验收保留笔记');const rawDefault=await dict.lookup(x.target),detailDefault=await details.lookup(x.target,rawDefault.lemmas),pd=buildWordPresentation(rawDefault,detailDefault,'','独立验收保留笔记');const cs=concepts(p),members=cs.flatMap(c=>c.sourceIdentities).concat(p.precision.review.flatMap(c=>c.senses.map(s=>s.sourceIdentity))).sort();rows.push({id:x.id,word:x.target,sentence:x.sentence,lemmas:raw.lemmas,suggestedLemma:suggestedLemma(p)??null,first:cs[0]??null,concepts:cs,defaultFirst:concepts(pd)[0]??null,match:p.contextMatch??null,candidatePOS:p.candidatePos??null,note:p.meaningContextNote,sourceRecords:p.sourceRecords,semanticAssociations:p.semanticAssociations,ipa:dictionaryPronunciations(detail,x.target),routes:Object.fromEntries(['us','gb'].map(a=>[a,contextualPhonemes(x.target,p.contextMatch?.reading,a)??null])),raw,detail,presentation:p,invariants:{raw:sha(raw),details:sha(detail),source:sha(p.sourceRecords),links:sha(p.semanticAssociations),members:sha(members),ipa:sha(dictionaryPronunciations(detail,x.target)),manual:p.manual,review:sha(p.precision.review)}});}out.sets[phase]=rows;console.log(JSON.stringify({phase,cases:rows.length}));}\nfor(const [i,a]of out.sets.after.entries()){const b=out.sets.before[i];assert.equal(a.id,b.id);if(sha([a.first,a.match,a.candidatePOS,a.suggestedLemma])!==sha([b.first,b.match,b.candidatePOS,b.suggestedLemma]))out.changes.push({id:a.id,word:a.word,sentence:a.sentence,before:{first:b.first,match:b.match,candidatePOS:b.candidatePOS,suggestedLemma:b.suggestedLemma},after:{first:a.first,match:a.match,candidatePOS:a.candidatePOS,suggestedLemma:a.suggestedLemma},changedInvariants:Object.keys(a.invariants).filter(k=>a.invariants[k]!==b.invariants[k])});}\nawait writeFile('.test-tools/v0342/independent-real-outputs.json.gz',gzipSync(JSON.stringify(out)));await writeFile('.test-tools/v0342/independent-changes.json',JSON.stringify(out.changes,null,2)+'\\n');assert.equal(sha(await readFile('docs/v0342/independent-gold.json')),frozen);console.log(JSON.stringify({total:gold.items.length,changes:out.changes.map(x=>x.id),rawOutputSha256:sha(await readFile('.test-tools/v0342/independent-real-outputs.json.gz'))}));}finally{await s.close()}\n"
CATEGORIES=['correct-confirmed','wrong-confirmed','reasonable-candidates','insufficient-evidence','unverifiable']
# id|before lexical fit|after lexical fit|complete-definition/context review.
# POS is a separate measurement; ? never forces a unique answer on pending gold.
LEDGER='''N001|1|1|The imperative requests leakage-tight jar closure; make tight/secure against leakage and 密封 agree.
N002|0|1|Before is the sealing action. After defines a pinniped and gives 海豹/海狗, the same marine-animal sense as gold despite a different source record.
N003|0|0|A parcel must be labelled with an address. A computer storage code is neither this action nor the delivery destination.
N004|0|0|The courier checks a delivery location; a computer information-storage code is a different address sense.
N005|0|0|The numbered potted item is a living organism; industrial buildings mean a factory, not that organism.
N006|1|1|Setting tomato seedlings into the ground agrees with the planting definition and 种植.
N007|0|0|A contest is about to begin; a combustible wood/cardboard lighter is a different match noun sense.
N008|0|0|The fabrics harmonize in properties; a friction lighter does not express compatibility.
N009|1|1|A portable timepiece stops at a stated time; 手表 and the full definition agree.
N010|1|1|Attentive viewing of birds agrees with look attentively and 观看.
N011|1|1|Passing current into a battery before use agrees with the battery-energizing definition and 充电.
N012|0|1|Before demands payment as an action. After gives the price of a service, 费用, the delivery charge.
N013|0|0|Making a drawing of a map is intended; causing movement by pulling is a different action.
N014|1|1|The horses cause the wagon to move by pulling; 拉/拖 and the full definition agree.
N015|0|0|The command prohibits letting a bowl fall, not a small spherical liquid shape.
N016|1|1|The water on a leaf is a droplet; 小滴/液滴 and the source small-shape definition fit.
N017|0|0|A mechanical elastic latch component is intended; the growing season is a different noun sense.
N018|1|1|The orchard's early flowering season fits the season-of-growth definition and 春季.
N019|0|0|Rail transport departs from a platform; training/teaching does not denote that railway train.
N020|1|1|The instructor teaches recruits; create by training and teaching agrees with 培训/训练.
N021|1|1|An apple tree's secondary stem fits the full definition. Chinese 树枝 fits but 支部 adds an organizational association.
N022|0|0|The cooperative opens a local organizational office; a plant's secondary stem is a different sense.
N023|0|0|A financial institution approves a loan; sloping waterside land does not denote the lender.
N024|1|1|Grassy sloping land beside a river agrees with the full waterside-land definition and 岸/河边.
N025|0|1|Before is sound frequency/pitch. After is throwing/tossing lightly, the ball command's meaning.
N026|1|1|Matching a sung note to a tuning fork concerns sound frequency, 音高.
N027|1|1|Receipts kept together form related written records; 文档 and the full definition fit.
N028|0|0|A toothed steel smoothing tool is intended, not a collection of written/electronic records.
N029|1|1|Bending paper so one part covers another agrees with folding and 折叠.
N030|0|1|Before is the folding action. After denotes the crease/shape made by folding, 折痕, the map noun's sense.
N031|0|1|Before is the rose shrub. After move upward expresses rising water; 上升/上涨 fit while 出现 is overly broad.
N032|1|1|The apple descends freely under gravity; 掉/落下 and the source definition fit.
N033|0|0|Before is a cricket-dismissal adjective, not the goalkeeper's action. After fixes POS but defines sudden sensory perception, not physically stopping/seizing a ball. Chinese 抓住 alone is not equivalence.
N034|1|1|Selecting one fabric from alternatives agrees with the choice definition and 挑选/选择.
N035|1|1|Taking a hot meal to neighbours agrees with bringing something with oneself and 带来.
N036|0|0|The target is transitive operation of the delivery van, causing the vehicle to move. The first source describes travelling/being transported in a vehicle, including passengers. 开车 overlaps but the predicate/argument meaning differs; gold's operate-vehicle sense is separately retained.
N037|1|1|Taking the sign without its owner's consent agrees with stealing and 盗窃.
N038|1|1|Preventing the key from being discovered agrees with hiding. 躲藏 is less suitable for this transitive key object than 藏/隐藏.
N039|1|1|The physically cracked/split vase agrees with broken and 破碎了的.
N040|1|1|The coat is damaged by long use; 用旧的/磨损的 and the full definition fit.
N041|1|1|Having undergone freezing/being in frozen form and not thawed denote the same relevant state of these peas. This is contextual equivalence of the compilation and COW definitions, not source identity.
N042|1|1|The complete first Chinese definition describes damage by fire/heat, 烧坏/烧伤, which includes overheated toast, although 烧伤 is awkward for food. Raw zh-burnt-en-adj-ISnGMGwX retains this complete Chinese definition; gold separately supplies food-specific 碳化/焦 and EWN ruined-by-overcooking. Broader lexical agreement is accepted without inventing a shared English definition or source identity.
N043|1|1|Going away from a village agrees with the departure definition and 离开.
N044|0|0|Equitable opportunity is intended; pale skin/hair colour does not express fairness of treatment.
N045|0|0|Small powder particles are intended; satisfactory condition is a different fine sense.
N046|0|0|Gold is horizontally level. Before defines lateral flattening along an entire leafstalk/flatfish, so superficially suitable 平坦的 is not strict source-semantic success. After means a shallow seedling box, 浅箱/浅苗床, with noun POS: explicit visible/POS regression despite false-to-false strict meaning scores.
N047|0|0|A timber frame free of structural defects is intended; financially secure/资金充实的 is a different sound sense.
N048|1|1|An updated edition belongs to the present time; 当前的/最近的 and the definition fit.
N049|0|0|The queue continues moving; not in physical motion/静止的 contradicts the intended temporal adverb.
N050|0|0|The code is correct; the bodily/directional right side is a different sense.
N051|1|1|在...之上 expresses placement above/covering the bowl; gold and a separate licensed compilation record explicitly define this relation. The legacy first lacks an English definition/record and wrongly labels it noun: accept lexical meaning only, preserve the provenance gap, and fail POS/combined fit.
N052|1|1|From one side of an opening to the other exactly describes cycling through the tunnel. Compilation and gold Wikt records differ but complete definitions agree.
N053|1|1|Since September gives a starting time, 自从. The legacy first lacks English/record linkage; raw zh-since-en-prep--p5kdZHN preserves its full Chinese definition, while gold separately supplies from (time). This is lexical agreement, not a shared-record assertion.
N054|1|1|Except on a specified condition and 除非 express the gate's exception clause. The complete same-URL legacy definition agrees with the separately retained gold record, although the first projection lacks an ID.
N055|1|1|Not as of the referenced time/还 fits not arrived yet. Compilation and gold Wikt definitions express the same temporal meaning.
N056|0|0|The opening clause means because the bridge is unsafe, not a starting time 自从.
N057|1|1|All/every singular individual agrees with each participant. The complete compilation/Wikt definitions agree; 每隔 adds an inapplicable periodic-interval gloss.
N058|1|1|Plural of that and 那些 fit the determiner. The first legacy English-Wikt projection lacks a record ID, but complete definition/Chinese and explicit Wikt f16412230c6b9a772e69 remain in raw data. No compilation identity is invented.
N059|1|1|The cable is spatially below the floorboards. Legacy 在……以下 lacks English/record linkage; separate licensed Wikt 66c34311602a5a15f5c0 defines beneath the surface of with that exact Chinese. Lexical agreement supports meaning, while 以下 is less natural than 底下/下面; no same-source identity is asserted.
N060|1|1|Not having the key prevents opening; not having/没有 fit. The complete legacy same-URL definition agrees with the separately retained Wikt anchor despite no first-record ID.
N061|1|1|关/关掉 fits deactivating the lamp. Gold deliberately anchors this same licensed literal turn/off cross-reference; this is lexical closure agreement, not an invented detailed English definition.
N062|0|0|The first is a literal-use cross-reference, not the reference-book retrieval sense needed for consulting a glossary.
N063|0|0|Removing a coat is intended; leave/出发 is a different take-off sense.
N064|1|1|Holding the inspection back to a later time agrees with postponing and 推迟/延期.
N065|0|0|A pump stopping functioning is intended; mathematical/chemical/grammatical analysis into components is a different break-down sense.
N066|0|0|Giving up after a mistake means admitting defeat. The first full definition is forfeiting a thing/right through error/offense/crime, not surrender. Shared 放弃 does not establish equivalence.
N067|1|1|CEDICT explicitly glosses 实施 as to carry out. Performing/fulfilling safety checks is within that meaning and gold's To fulfill. This is contextual lexical equivalence across sources, not exact synset identity or exhaustive phrasal-verb disambiguation.
N068|1|1|Founding a cooperative agrees with set up or found. 确立 is less natural for an organization than 创办/成立/设立.
N069|0|0|A transaction/balance statement is intended, not a narrative description of historical events.
N070|0|0|A written-report version is intended, not a bank payment order/汇票.
N071|1|1|The microscope shows a biological structural unit in tissue; 细胞 and the complete biology definition fit.
N072|0|0|The prisoner's room is intended, not a biological cell.
N073|0|0|Lowering sound magnitude is intended, not three-dimensional occupied space.
N074|0|0|A book in a publication series is intended, not three-dimensional occupied space.
N075|0|0|A harbour with a berth is intended, not an adjective locating a ship's left side.
N076|0|0|Before is a left-side adjective and after a left-side noun; neither denotes a computer peripheral interface. Correcting POS does not repair the first meaning.
N077|0|0|An interest-paying financial obligation is intended, not a kinship/marriage/common-interest connection.
N078|1|1|A borrowing charge agrees with the full interest definition and 利息.
N079|1|1|Working storage is an electronic memory device; 内存/存储器 and the full definition fit.
N080|1|1|Salt dissolved in water is a homogeneous mixture; 溶液 and the full definition fit.
N081|0|0|A computer cursor-control device is intended, not a small rodent.
N082|1|1|An optical device forming focused images agrees with lens and 镜头/透镜.
N083|0|0|Satellite/weather measurements concern Earth's air mass. The first source defines a particular environment/surrounding influence. Mixed Chinese 大气层 does not repair this English-definition/source alignment failure.
N084|1|1|An electrical-current path is interrupted; 电路 and the complete electrical-device definition fit.
N085|1|1|A line limiting an area can denote the perimeter of the table surface, the same spatial boundary as gold's outside limit of an object/area/surface here. This local equivalence does not collapse all boundary/edge senses. 分界线/界限/范围/边界 is understandable but less natural than 边缘.
N086|1|1|Dividing the path into two routes forms a fork; 分叉/分岔 and the complete definition fit.
N087|0|0|The trees produce apples; 付款/支付 does not express agricultural production.
N088|1|1|Depositing a vote in a ballot agrees with the deposit sense and 投.
N089|1|1|An act of stretching/伸展 denotes the same stretching action as extending the arms. Accept lexical meaning through nominalization only; displayed noun fails required verb POS and combined fit. This does not certify a contextual grammatical choice.
N090|0|0|Financially settling/paying a hotel bill is intended, not sediment settling onto a surface/ground.
N091|1|1|The suitcase has little physical weight; 轻的 and the complete definition fit.
N092|0|0|The adjective concerns a cutting edge. The first noun's English pointed-object definition and Chinese 升号 conflict with each other, and 升号 does not fit a knife adjective. This source pair is not certified.
N093|?|?|The frozen reference is pending: her duck may be an owned bird or the action of ducking. Both licensed alternatives remain; abstention is justified, with no unique first-fit truth.
N094|?|?|Isolated Saw permits a tool, sawing command, or past see reading. All licensed alternatives remain; no unique first-fit truth is available.
N095|?|?|Isolated May does not establish month, given name, or modal use. Retained alternatives justify abstention; permission as first gloss cannot be forced correct/wrong from this fragment.
N096|?|?|The gates were closed permits a result-state adjective or passive closing event. Both licensed alternatives remain; no unique first-fit truth is forced.
N097|?|?|It is light lacks the referent needed to distinguish weight, colour, and illumination. All allowed adjective alternatives remain; POS preference alone does not settle the sense.
N098|?|?|Isolated Sound permits sound noun, adjective, verb, or proper name. Licensed alternatives remain; the financial adjective first is not certified as intended.
N099|0|0|May is a person who signed a guest book; permission/可以 is not a given name.
N100|0|0|In May after spring exams denotes the calendar month; permission/可以 is not a month.
'''
EQUIV=set('N002 N041 N042 N051 N052 N053 N054 N055 N057 N058 N059 N060 N067 N085 N089'.split())
MIXED=set('N021 N031 N033 N036 N038 N042 N057 N059 N066 N068 N083 N085'.split())
sha=lambda b:hashlib.sha256(b).hexdigest()
tri=lambda v:{'1':True,'0':False,'?':None}[v]
anchor=lambda s:s.get('sourceSynset') or s.get('sourceRecord')
serial=lambda v:json.dumps(v,ensure_ascii=False,separators=(',',':')).encode()

def cov(g,r):
    ranks=[[i+1 for i,c in enumerate(r['concepts']) if any(anchor(s)==anchor(a) for s in c['senses'])] for a in g['allowedSenses']]
    method='exact-source-anchor'
    if g['id']=='N058' and not any(ranks):
        ranks=[[i+1 for i,c in enumerate(r['concepts']) if any(s.get('sourceRecord')=='f16412230c6b9a772e69' for s in c['senses'])]]
        method='explicit-full-definition-equivalence-review'
    return {'anyAllowed':any(ranks),'allAllowed':all(ranks),'allowedAnchorRanks':ranks,'method':method,'conceptCount':len(r['concepts']),'notFirstOrDecisionSuccess':True}

def grade(g,r,phase,j):
    fit=tri(j[0 if phase=='before' else 1]);f=r['first'];pos=f['pos'] in g['allowedPartsOfSpeech'] if g['reliableReference'] else None
    exact=any(anchor(s) in {anchor(a) for a in g['allowedSenses']} for s in f['senses'])
    if fit and not exact:assert g['id'] in EQUIV,('Unreviewed equivalence',g['id'])
    coverage=cov(g,r);assert coverage['anyAllowed']
    if not g['reliableReference']:assert coverage['allAllowed']
    confirmed=(r['match'] or {}).get('senseMatched') is True
    if confirmed:
        category='unverifiable' if not g['reliableReference'] or fit is None else 'correct-confirmed' if fit else 'wrong-confirmed'
        reason='Actual sense-confirmation claim evaluated against full reviewed source meaning.'
    elif not g['reliableReference']:
        category='reasonable-candidates';reason='Pending ambiguous/context-poor reference; all allowed licensed alternatives remain, no unique sense is asserted, and first-fit remains unresolved.'
    else:
        category='insufficient-evidence';reason='A clear intended meaning exists but the application has not reliably confirmed it. Candidate coverage, a fitting default first gloss, and POS-only evidence are not confirmed sense decisions.'
    quality='unresolved' if fit is None else 'mixed-or-awkward' if g['id'] in MIXED else 'natural-for-context' if fit else 'wrong-for-context'
    if g['id']=='N033' and phase=='before':quality='wrong-for-context'
    if g['id']=='N046' and phase=='before':quality='natural-for-context'
    reading=(r['match'] or {}).get('reading') or {};reading_fit=None
    if reading.get('status')=='matched':
        assert g['id']=='N037'
        assert all(reading.get(a,{}).get('reading')=='past participle of steal' for a in ['us','gb'])
        reading_fit=True
    keys=['gloss','sourceSense','sourceGloss','sourceTerms','sourceRecord','sourceSynset','semanticGroup','sourceSensePath','sourceId','sourcePos','sourceLicense','tags','topics','reviewStatus']
    return {'first':{**{k:f.get(k) for k in ['tier','pos','id','text','definition']},'senses':[{k:s[k] for k in keys if k in s} for s in f['senses']]},
        'firstFit':fit,'firstFitReason':j[2],'firstExactGoldAnchor':exact,
        'firstFitMethod':'exact-source-anchor-and-full-definition-reviewed' if exact else 'explicit-written-equivalence' if fit else 'full-definition-Chinese-mismatch-reviewed' if fit is False else 'pending-no-forced-verdict',
        'legacyFirstEnglishDefinitionAndRecordMissing':not f.get('definition') and not any(anchor(s) for s in f['senses']),
        'firstPOSFit':pos,'combinedMeaningAndPOSFit':None if fit is None or pos is None else fit and pos,
        'candidatePOS':r['candidatePOS'],'candidatePOSFit':None if not r['candidatePOS'] or not g['reliableReference'] else r['candidatePOS'] in g['allowedPartsOfSpeech'],
        'decisionCategory':category,'decisionReason':reason,'contextMatch':r['match'],'contextNote':r['note'],'candidateCoverage':coverage,
        'chineseNaturalness':{'status':quality,'reason':j[2],'reviewType':'Subjective developer text review, not human expert certification'},
        'ipa':{'dictionaryAvailable':bool(r['ipa']),'recordCount':len(r['ipa']),'records':r['ipa'],'dictionaryUnchangedFromBaseline':True,
            'contextReadingStatus':reading.get('status','not-selected'),'contextReading':reading or None,'contextReadingFit':reading_fit,
            'contextPhonemeRoutes':r['routes'],'humanListening':'not-performed','audibleNaturalness':'unverified',
            'limitation':'Dictionary availability/preservation is not contextual IPA/audio accuracy. Null contextual phoneme routes are not successful rendering.'},'invariants':r['invariants']}

def tally(rows,phase,reliable=False):
    rs=[r[phase] for r in rows if not reliable or r['reliableReference']]
    def triples(key):return {n:sum(r[key] is v for r in rs) for n,v in [('true',True),('false',False),('unresolved',None)]}
    return {'denominator':len(rs),'firstFit':triples('firstFit'),'firstPOSFit':triples('firstPOSFit'),'combinedMeaningAndPOSFit':triples('combinedMeaningAndPOSFit'),
        'decisions':{c:sum(r['decisionCategory']==c for r in rs) for c in CATEGORIES},
        'candidateCoverageAny':sum(r['candidateCoverage']['anyAllowed'] for r in rs),'candidateCoverageAll':sum(r['candidateCoverage']['allAllowed'] for r in rs),
        'explicitPOS':{'issued':sum(r['candidatePOS'] is not None for r in rs),'correct':sum(r['candidatePOSFit'] is True for r in rs),'wrong':sum(r['candidatePOSFit'] is False for r in rs),'pending':sum(r['candidatePOS'] is not None and r['candidatePOSFit'] is None for r in rs)},
        'chineseNaturalness':dict(Counter(r['chineseNaturalness']['status'] for r in rs)),
        'ipa':{'dictionaryAvailable':sum(r['ipa']['dictionaryAvailable'] for r in rs),'dictionaryUnchanged':len(rs),'matchedContextReadingReviewed':sum(r['ipa']['contextReadingFit'] is True for r in rs),
        'contextReadingUncertain':sum(r['ipa']['contextReadingStatus']=='uncertain' for r in rs),'USPhonemeRouteAvailable':sum(r['ipa']['contextPhonemeRoutes']['us'] is not None for r in rs),
        'GBPhonemeRouteAvailable':sum(r['ipa']['contextPhonemeRoutes']['gb'] is not None for r in rs),'humanListeningTested':0}}

def build(root,raw_path):
    assert sha(COLLECTOR_SOURCE.encode())==COLLECTOR_SHA
    gb=(root/'docs/v0342/independent-gold.json').read_bytes();rb=raw_path.read_bytes();assert sha(gb)==GOLD_SHA;assert sha(rb)==RAW_SHA
    g=json.loads(gb);o=json.loads(gzip.decompress(rb));assert o['goldSha256']==GOLD_SHA
    assert (root/'docs/v0342/independent-gold.sha256').read_text().split()[0]==GOLD_SHA
    freeze=json.loads((root/'docs/v0341/CODE-FREEZE.json').read_text());assert freeze==o['implementationFreeze']
    for p,h in freeze['files'].items():assert sha((root/p).read_bytes())==h,p
    for s in g['evidenceInventory']['sourceLicenses'].values():
        for p in s['licenseFiles']:assert (root/p).is_file(),p
    ledger={}
    for line in LEDGER.strip().splitlines():
        key,*j=line.split('|',3);assert key not in ledger;ledger[key]=j
    assert len(ledger)==len(g['items'])==len(o['sets']['before'])==len(o['sets']['after'])==100
    assert set(ledger)=={r['id'] for r in g['items']};assert sum(r['reliableReference'] for r in g['items'])==94
    rows=[]
    for gold,b,a in zip(g['items'],o['sets']['before'],o['sets']['after']):
        assert gold['id']==b['id']==a['id'];assert gold['sentence']==b['sentence']==a['sentence'];assert gold['target']==b['word']==a['word']
        assert b['invariants']==a['invariants'],gold['id']
        for key in ['raw','detail','ipa','sourceRecords','semanticAssociations']:assert b[key]==a[key],(gold['id'],key)
        assert b['presentation']['manual']==a['presentation']['manual'];assert b['presentation']['precision']['review']==a['presentation']['precision']['review']
        assert sorted(s['sourceIdentity'] for c in b['concepts'] for s in c['senses'])==sorted(s['sourceIdentity'] for c in a['concepts'] for s in c['senses'])
        j=ledger[gold['id']];assert (j[0]=='?')==(not gold['reliableReference']);assert (j[1]=='?')==(not gold['reliableReference'])
        signature=lambda r:tuple(r['first'].get(k) for k in ['id','pos','text','definition'])
        rows.append({'id':gold['id'],'target':gold['target'],'sentence':gold['sentence'],'reliableReference':gold['reliableReference'],'frozenReference':gold,'reviewReason':j[2],
            'firstChanged':signature(a)!=signature(b),'stateChanged':gold['id'] in {c['id'] for c in o['changes']},'before':grade(gold,b,'before',j),'after':grade(gold,a,'after',j)})
    assert sum(r['firstChanged'] for r in rows)==8;assert sum(r['stateChanged'] for r in rows)==30
    return {'schemaVersion':'v0342-independent-developer-review-v1','reviewMode':'Offline full-definition/source/Chinese developer review; not independent human language-expert certification',
        'humanExpertCertification':False,'humanListeningPerformed':False,'goldSha256':GOLD_SHA,'rawOutputGzipSha256':RAW_SHA,'baseline':o['baseline'],'implementation':o['implementation'],
        'implementationFreeze':freeze,'evidenceInventory':g['evidenceInventory'],
        'collectionEvidence':{'originalScriptPath':COLLECTOR_PATH,'originalScriptSha256':COLLECTOR_SHA,'originalScriptSource':COLLECTOR_SOURCE,'originalCollectionNotRerunByGrader':True,'sourceLocationDependentImports':True},
        'policy':{'firstFit':'Lexical meaning with full source definition/Chinese, POS separate. Pending unique meanings unresolved.',
        'decision':'Sense-confirmation required for correct/wrong-confirmed. Clear unanswered contexts are insufficient-evidence even with fitting first gloss/candidate coverage.',
        'equivalence':'Only explicit contextual review; no shared identity inferred from Chinese similarity. Legacy missing definition/ID is disclosed.',
        'ipa':'Dictionary availability/preservation and one matched reading, not audible naturalness/rendering.','noGoldOrProductionChanges':True},
        'summary':{p:{'all':tally(rows,p),'reliable':tally(rows,p,True)} for p in ['before','after']},
        'changes':{'stateChangedIDs':[r['id'] for r in rows if r['stateChanged']],'firstChangedIDs':[r['id'] for r in rows if r['firstChanged']],
        'meaningImprovedIDs':[r['id'] for r in rows if r['before']['firstFit'] is False and r['after']['firstFit'] is True],
        'meaningRegressedIDs':[r['id'] for r in rows if r['before']['firstFit'] is True and r['after']['firstFit'] is False],
        'visibleRegressedIDs':['N046'],'visibleRegressionReason':ledger['N046'][2],'allInspectedInvariantsEqualRows':100},'rows':rows}

def md(report):
    b=report['summary']['before'];a=report['summary']['after'];esc=lambda s:str(s).replace('|','\\|').replace('\n',' ');fmt=lambda v:'unresolved' if v is None else str(v).lower()
    lines=['# V0.3.42 independent-set developer review','','Frozen independent developer-authored gold and explicit developer semantic/source review. **Not independent human language-expert certification. No true human listening.**',
    '', 'All 100 frozen rows are retained: 94 reliable single-reference rows and 6 pending ambiguous/context-poor rows. Existing real application outputs were graded offline. This grader did not rerun the matcher, browser, models, or APIs; did not modify gold or production; and did not access learning data.',
    '', '## Definitions','','- **First-fit** means lexical meaning fits after the full English source definition (where present), complete Chinese gloss, and sentence are reviewed. POS is separate; a nominalized action may share meaning and still fail POS. Pending unique meanings remain unresolved.',
    '- **Combined fit** requires both lexical meaning and displayed first POS. Favourable Chinese cannot override a conflicting source definition.',
    '- **correct-confirmed / wrong-confirmed** require an actual `senseMatched:true` assertion. A fitting default first gloss or POS-only rule does not qualify.',
    '- **reasonable-candidates** is reserved for legitimately ambiguous/context-poor references with retained licensed alternatives and justified abstention. It is not used as success for a clear unanswered sentence.',
    '- **insufficient-evidence** means a clear intended sense exists, but the app has not reliably confirmed it. Candidate coverage remains a separate measurement.',
    '- **unverifiable** means the asserted decision/reference or source evidence cannot support a verdict. Pending rows never receive a forced unique first-fit answer.',
    '- Chinese naturalness is a separate subjective developer text review, not expert certification, source-ID accuracy, or audio naturalness.',
    '', '## Exact denominators','','| Metric | Before | After | Denominator |','|---|---:|---:|---|']
    for title,key in [('First lexical meaning true','firstFit'),('Displayed first POS true','firstPOSFit'),('Lexical meaning and POS both true','combinedMeaningAndPOSFit')]:lines.append(f"| {title} | {b['reliable'][key]['true']}/94 | {a['reliable'][key]['true']}/94 | 94 reliable |")
    for c in CATEGORIES:lines.append(f"| {c} | {b['all']['decisions'][c]}/100 | {a['all']['decisions'][c]}/100 | All 100 |")
    lines+= [f"| Allowed sourced candidate retained | {b['reliable']['candidateCoverageAny']}/94 | {a['reliable']['candidateCoverageAny']}/94 | Coverage only, not first/decision accuracy |",'| Pending unique first-fit | 6 unresolved | 6 unresolved | Retained in all 100 |','',
        f"Full-set first-fit: before {b['all']['firstFit']}; after {a['all']['firstFit']}. No forced 100-row correctness percentage.",'',
        '## All changed first candidates','','30 contextual-state changes include eight changed first concepts; the other 22 do not change the first lexical concept. Every changed first is reviewed here.','',
        '| ID | Before first | After first | Meaning fit | POS fit | Review |','|---|---|---|---|---|---|']
    for r in report['rows']:
        if r['firstChanged']:
            p=r['before'];q=r['after'];lines.append(f"| {r['id']} | {esc(p['first']['text'])} | {esc(q['first']['text'])} | {fmt(p['firstFit'])} → {fmt(q['firstFit'])} | {fmt(p['firstPOSFit'])} → {fmt(q['firstPOSFit'])} | {esc(r['reviewReason'])} |")
    lines+=['','**N046 is a visible regression.** Its baseline adjective 平坦的/扁平的 had the wrong complete definition (lateral flattening of leafstalks/flatfish rather than horizontal level). After it becomes noun 浅箱/浅苗床, a seedling box. Strict first meaning stays false→false, while POS changes true→false and Chinese quality natural→wrong. An unchanged strict score must not hide the degradation.','',
        '**Source conflicts preserved:** N033 catching a ball vs sudden sensory perception; N036 operating a van vs travelling/being transported; N046 horizontal level vs lateral flattening; N066 surrender vs forfeiture; N083 Earth atmosphere vs surrounding influence; N092 Chinese 升号 vs English pointed object. These are not passed by a favourable Chinese token.','',
        '## Explicit equivalence and provenance limits','','Different anchors are accepted only after the written definition/context review below. The JSON preserves complete first definitions, all gold source references, per-row reasons, and raw pronunciation evidence. Shared Chinese alone is not proof of source identity.','']
    lines += [f"- **{r['id']}**: {r['reviewReason']}" for r in report['rows'] if r['id'] in EQUIV]
    lines+=['','N042/N051/N053/N059 first legacy projections lack English definitions and individual record IDs. Lexical fit is supported by the complete retained Chinese definition and separately licensed explanatory records; the source-identity gap remains explicit. N054/N058/N060 retain a complete English definition/source URL but no first-projection record ID. These reviews do not invent a source identity.','',
        '## POS, IPA, Chinese text quality','',
        f"After: {a['all']['explicitPOS']['issued']}/100 explicit POS suggestions; among {a['reliable']['explicitPOS']['issued']} reliable issued suggestions, {a['reliable']['explicitPOS']['correct']} fit and {a['reliable']['explicitPOS']['wrong']} fail, plus one pending adjective suggestion (N097). This differs from displayed first POS: {a['reliable']['firstPOSFit']['true']}/94 fit.",'',
        'Dictionary IPA exists for 93/100 rows; seven phrasal expressions lack it (N061–N066, N068). All 100 before/after IPA inventories are unchanged. Availability is not contextual pronunciation correctness. Only N037 stolen has a matched source-backed contextual reading (US/GB past participle of steal); N045 is uncertain and 98 have no selected reading. All recorded US/GB contextual phoneme routes are null. No successful phoneme rendering, browser playback, human listening, or audible naturalness is claimed.','',
        f"Chinese naturalness before: {b['all']['chineseNaturalness']}. After: {a['all']['chineseNaturalness']}. These subjective developer text judgments remain separate from source meaning and POS.",'',
        '## Reproduce and verify','',f'- Gold SHA-256: `{GOLD_SHA}`.',f'- Full real-output gzip SHA-256: `{RAW_SHA}`.',
        f"- Baseline `{report['baseline']}`; frozen semantic implementation `{report['implementation']}`.",
        '- Full collected outputs: `independent-real-outputs.json.gz` beside this report. Complete review: `INDEPENDENT-REVIEW.json.gz`.',
        f'- Original real-output collector: `{COLLECTOR_PATH}`, SHA-256 `{COLLECTOR_SHA}`. Its complete original source is preserved in the JSON `collectionEvidence.originalScriptSource` and embedded in this grader; it was not rerun for grading. Its baseline-snapshot paths/imports are location-dependent.',
        '- Validate/reproduce: `python3 scripts/report_v0342_quality.py --check`; explicitly regenerate with `--write`. Offline assertions check input hashes, all 100 IDs/target/sentence bytes, the four frozen rule hashes, local source-license files, retained alternatives, and actual/saved invariant equality.',
        '- All 100 preserve raw lookups, details, source inventory, links, candidate membership, manual notes, review inventory, and dictionary IPA. Grading changes only report artifacts and this grader.',
        '- Dictionary-derived report/evidence adaptations retain CC BY-SA 4.0 and original WordNet/COW/EWN terms. Attribution/license paths are preserved in unchanged gold `evidenceInventory.sourceLicenses` and copied into the JSON report. Application code license is unchanged.','',
        '## All 100 rows','','| ID | Target | Reliable | Before meaning | After meaning | After POS | After decision | After Chinese | Review |','|---|---|---|---|---|---|---|---|---|']
    for r in report['rows']:
        p=r['after'];lines.append(f"| {r['id']} | {esc(r['target'])} | {r['reliableReference']} | {fmt(r['before']['firstFit'])} | {fmt(p['firstFit'])} | {fmt(p['firstPOSFit'])} | {p['decisionCategory']} | {p['chineseNaturalness']['status']} | {esc(r['reviewReason'])} |")
    lines+=['','Pending references remain pending. Browser/PiP consistency, application tests/build, and actual audio experience are separate root-task evidence, not results of this offline grader.','']
    return '\n'.join(lines).encode()

def main():
    parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--project',type=Path,default=Path(__file__).resolve().parents[1]);parser.add_argument('--raw',type=Path);parser.add_argument('--write',action='store_true');parser.add_argument('--check',action='store_true');args=parser.parse_args()
    root=args.project.resolve();dest=root/'docs/v0342';raw=args.raw or dest/'independent-real-outputs.json.gz'
    if not raw.exists():raw=root/'.test-tools/v0342/independent-real-outputs.json.gz'
    report=build(root,raw);body=serial(report);text=md(report)
    if args.write:
        assert not args.check;dest.mkdir(exist_ok=True)
        (dest/'independent-real-outputs.json.gz').write_bytes(raw.read_bytes());(dest/'INDEPENDENT-REVIEW.json.gz').write_bytes(gzip.compress(body,mtime=0));(dest/'INDEPENDENT-REVIEW.md').write_bytes(text)
    if args.check:
        assert gzip.decompress((dest/'INDEPENDENT-REVIEW.json.gz').read_bytes())==body;assert (dest/'INDEPENDENT-REVIEW.md').read_bytes()==text;assert sha((dest/'independent-real-outputs.json.gz').read_bytes())==RAW_SHA
    print(json.dumps({'mode':'write' if args.write else 'check' if args.check else 'validate','summary':report['summary'],'changes':report['changes']},ensure_ascii=False,indent=2))
if __name__=='__main__':main()
