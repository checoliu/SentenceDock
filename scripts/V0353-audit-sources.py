#!/usr/bin/env python3
"""Recompute V0353 source provenance and diagnostic labels from frozen V0352 files.

Standard library only. No model calls, network, imports of production code, or old
artifact writes. --check compares the deterministic outputs without writing.
"""
import argparse
import gzip
import hashlib
import json
from collections import Counter
from pathlib import Path

MISSING = ['h011', 'h016', 'h025', 'h026', 'h031', 'h036', 'h043', 'h045', 'h053']
CORE = {
    'h011': '某个人新出现的一例疾病，而非泛指发生或需要服务的人。',
    'h016': '有利于帆船航行的风；无云无雨不等同于风向、风力适宜。',
    'h025': '推迟到更晚时间；V0352候选中的放置、安排事件不完整。',
    'h026': '中性地拒绝工作邀约；不附加轻蔑、拒绝入会或否认真伪。',
    'h031': '偶然遇见某人；相聚或碰撞均不完整。',
    'h036': '通过接触非正式地学会语言技能；偶然获知消息不完整。',
    'h043': '缓解社交活动开始时的拘谨；仅开始交谈不完整。',
    'h045': '在承诺前因害怕紧张而不再继续；不能用get的词形说明代替。',
    'h053': '付出过高价格；付款、承担费用未包含过高核心。',
}
LOCAL_EXPRESSION = {
    'h025': ('put off', 'oewn-put_off__2.42.00..'),
    'h045': ('cold feet', 'oewn-cold_feet__1.12.00..'),
}
MWE_NOTES = {
    'h025': '分离的put ... off未进入候选，退回put放置义。',
    'h026': '识别出turn down但选择拒绝入会，缺少中性拒绝邀约义。',
    'h029': 'look into选中混合调查/考虑的通用义，未充分限定调查。',
    'h031': 'run into选中物理碰撞，未覆盖偶遇。',
    'h032': 'carry on with interview收窄成continue talking，活动范围不符。',
    'h035': 'set up选成计划/组织，未完整表达企业创立。',
    'h036': 'pick up选成收集，未覆盖通过接触习得语言。',
    'h043': 'break the ice未形成可采纳整体义，回退broke字面打破。',
    'h045': 'get cold feet未关联cold feet合法名词核心，回退get词形说明。',
    'h046': 'catch my eye选成感知者发现，颠倒引起注意的角色。',
    'h052': 'touch本身要求联系，中文扩大成整个lose touch的失联。',
    'h053': 'pay through the nose退成基本付款，丢失过高价格。',
    'h056': 'stand her ground中的ground选成字面地面，丢失坚持立场。',
}
SENTENCE_SCOPE = {
    'w08': 'whole_sentence', 'w09': 'whole_sentence', 'w10': 'whole_sentence',
    'w20': 'whole_sentence', 'w30': 'whole_sentence', 'w34': 'whole_sentence',
    'w42': 'whole_sentence', 'extra14': 'whole_sentence', 'extra15': 'whole_sentence',
    'extra26': 'whole_sentence', 'h001': 'full_definition_clause',
    'h003': 'whole_sentence', 'h006': 'whole_sentence', 'h007': 'whole_sentence',
    'h010': 'sentence_fragment', 'h018': 'whole_sentence',
    'h024': 'contextual_noun_phrase', 'h025': 'whole_sentence',
    'h027': 'sentence_fragment', 'h031': 'whole_sentence',
    'h051': 'whole_sentence', 'h066': 'contextual_event_phrase',
    'h068': 'whole_sentence', 'h098': 'whole_sentence', 'h104': 'whole_sentence',
}
CATEGORIES = {
    'data_missing_complete_licensed_sense': {
        'label': '数据缺已核验完整合法义',
        'rule': '旧missingSource=true，且本轮定向原始分片核查未找到完整义项/表达核心；不等于原通用来源违法，不等于证明全球无来源。',
    },
    'form_mismatch': {'label': '词形', 'rule': '原V0352-quality行form=false；原形不符另留observedMetrics.lemma，不把原形错误冒充词形。'},
    'pos_mismatch': {'label': '词性', 'rule': '原V0352-quality行pos=false。'},
    'mwe_misinterpretation': {'label': 'MWE误判/范围错误', 'rule': '脚本内MWE_NOTES显式开发复核表；非仅按表达类别或字符串匹配定错。'},
    'context_not_fully_respected': {
        'label': '上下文忽略/约束不足',
        'rule': '非mustAbstain、非missingSource、未拒答、sourceCorrect=false；表示有完整候选但输出未完整符合当前语境，不推断模型内部原因。',
    },
    'overconfident_without_abstention': {
        'label': '过度自信未拒答',
        'rule': '(mustAbstain=true且非correctRefusal)或(旧missingSource=true且uncertain=false)。后者仅为安全准入诊断，不把旧answerable改成mustAbstain，不给拒答补分。',
    },
    'sentence_translation': {
        'label': '整句翻译/带入情境短语',
        'rule': '脚本内SENTENCE_SCOPE显式开发复核表；scope区分整句、句子片段、具体情境短语及完整条件释义，分开统计。',
    },
    'source_incomplete': {
        'label': '来源不完整/候选链不完整',
        'rule': '全部9条旧missingSource（当前候选缺完整义，含2条本地已有但未关联），另含h101已选Simple定义lives in watch损坏；不判断未知来源违法。',
    },
    'chinese_expression_issue': {
        'label': '中文词义表达缺损/混义或多带情境',
        'rule': '原chinese为partial/wrong且非mustAbstain；或显式h097/h101/h109核心表达损坏。歧义中的忠实单义不因未拒答而自动判作字面错译。',
    },
}


def digest(data):
    return hashlib.sha256(data).hexdigest()


def stable_json(value):
    return json.dumps(value, ensure_ascii=False, indent=2) + '\n'


def base36(value):
    chars = '0123456789abcdefghijklmnopqrstuvwxyz'
    output = ''
    while value:
        value, remainder = divmod(value, 36)
        output = chars[remainder] + output
    return output or '0'


def english_candidate_id(entry, sense):
    text = json.dumps([entry['source'], entry['word'], entry['pos'], sense['id'], sense['definition']], ensure_ascii=False, separators=(',', ':'))
    value = 14695981039346656037
    for char in text:
        value = ((value ^ ord(char)) * 1099511628211) & ((1 << 64) - 1)
    return 'e-' + base36(value)


def generate(root):
    read_files = {}

    def read(path, compressed=False):
        raw = (root / path).read_bytes()
        read_files[path] = digest(raw)
        return json.loads(gzip.decompress(raw) if compressed else raw)

    def track(path):
        raw = (root / path).read_bytes()
        read_files[path] = digest(raw)
        return raw.decode()

    audit = read('docs/V0352-candidate-audit.json')
    run = read('docs/V0352-model-run.json')
    quality = read('docs/V0352-quality.json')
    remaining = read('docs/V0352-remaining-cases.json')
    gold_a = read('docs/V0352-gold-heldout-a.json')
    gold_reg = read('docs/V0352-gold-regression.json')
    gold_b = read('docs/V0352-gold-heldout-b.json')
    review = read('docs/V0352-chinese-review.json')
    word_manifest = read('public/word-details/manifest.json')
    zh_manifest = read('public/dictionary/manifest.json')
    track('public/word-details/NOTICE.md')
    track('public/dictionary/NOTICE.md')
    track('public/word-details/EWN-LICENSE.md')
    track('public/word-details/WordNet-LICENSE.txt')
    track('public/word-details/CC-BY-SA-4.0.txt')
    track('public/dictionary/CC-BY-SA-4.0.txt')
    track('docs/DICTIONARY.md')
    validation = track('docs/V0352-VALIDATION.md')
    by_a = {row['id']: row for row in audit['words']}
    by_m = {row['id']: row for row in run['words']}
    by_q = {row['id']: row for row in quality['rows']}
    by_r = {row['id']: row for row in remaining['rows']}
    gold = {row['id']: row for data in [gold_reg, gold_a, gold_b] for row in data['rows']}
    assert len(by_a) == len(by_m) == len(by_q) == len(gold) == 196
    assert set(by_a) == set(by_m) == set(by_q) == set(gold)
    assert [row['id'] for row in gold_a['rows'] if row['missingSource']] == MISSING
    assert sum(row['missingSource'] for row in gold.values()) == 9
    assert quality['runSHA'] == read_files['docs/V0352-model-run.json']
    assert quality['chineseReviewSHA'] == read_files['docs/V0352-chinese-review.json']
    expected_remaining = {row['id'] for row in quality['rows'] if (not row['correctRefusal'] if row['mustAbstain'] else not row['complete'])}
    assert set(by_r) == expected_remaining and remaining['total'] == len(by_r) == 97
    assert sum(row['group'] != 'heldout' for row in quality['rows']) == 76
    assert sum(row['group'] == 'heldout' for row in quality['rows']) == 120

    english_shards = {}
    chinese_shards = {}

    def english(word):
        path = f'public/word-details/{word[0].lower()}.json.gz'
        if path not in english_shards:
            english_shards[path] = read(path, True)
            assert read_files[path] == word_manifest['files'][Path(path).name], path
        return path, english_shards[path].get(word.lower(), [])

    def chinese(word):
        path = f'public/dictionary/{word[0].lower()}.json'
        if path not in chinese_shards:
            chinese_shards[path] = read(path)
        return path, chinese_shards[path].get(word.lower(), [])

    def raw_english(candidate):
        path, entries = english(candidate['lemma'])
        matches = []
        for entry in entries:
            for sense in entry['senses']:
                if english_candidate_id(entry, sense) == candidate['id']:
                    assert candidate['en'] == sense['definition']
                    matches.append({'path': path, 'headword': entry['word'], 'pos': entry['pos'], 'archiveSourceID': entry['source'], 'sourceSenseID': sense['id'], 'definition_en': sense['definition']})
        assert len(matches) == 1, candidate
        return matches[0]

    sources = {
        'ewn-2025': {
            'knownLicense': 'CC BY 4.0 + Princeton WordNet attribution/disclaimer',
            'attribution': 'Open English Wordnet / English WordNet contributors, Global Wordnet Association; derived from Princeton University WordNet',
            'record': next(row for row in word_manifest['sources'] if row['id'] == 'ewn'),
            'evidenceFiles': ['public/word-details/manifest.json', 'public/word-details/NOTICE.md', 'public/word-details/EWN-LICENSE.md', 'public/word-details/WordNet-LICENSE.txt'],
        },
        'simple-wikt': {
            'knownLicense': 'CC BY-SA 4.0', 'attribution': 'Simple Wiktionary contributors; extraction by Kaikki / Wiktextract',
            'record': next(row for row in word_manifest['sources'] if row['id'] == 'simple'),
            'evidenceFiles': ['public/word-details/manifest.json', 'public/word-details/NOTICE.md', 'public/word-details/CC-BY-SA-4.0.txt'],
        },
        'zh-wikt': {
            'knownLicense': 'CC BY-SA 4.0', 'attribution': 'Chinese Wiktionary contributors; extraction by Kaikki / Wiktextract',
            'record': {key: zh_manifest[key] for key in ['license', 'source', 'sourceSha256', 'dumpDate', 'extractedAt']},
            'evidenceFiles': ['public/dictionary/manifest.json', 'public/dictionary/NOTICE.md', 'public/dictionary/CC-BY-SA-4.0.txt'],
        },
    }
    cases = []
    for case_id in MISSING:
        item, g, model, q = by_a[case_id], gold[case_id], by_m[case_id], by_q[case_id]
        candidates = {row['id']: row for row in item['candidates']}
        selected_ids = [row['id'] for row in model['result'].get('context', {}).get('selected', [])]
        relevant = list(dict.fromkeys(g['partialIDs'] + selected_ids))
        evidence = []
        for candidate_id in relevant:
            candidate = candidates[candidate_id]
            record = {'candidateID': candidate_id, 'frozenGoldRelation': 'partial' if candidate_id in g['partialIDs'] else 'not_acceptable', 'lemma': candidate['lemma'], 'pos': candidate['pos'], 'gloss_zh': candidate['zh'], 'definition_en': candidate['en'], 'sourceIDs': candidate['sources']}
            assert all(source in sources for source in candidate['sources'])
            if candidate_id.startswith('e-'):
                record['rawRecord'] = raw_english(candidate)
            else:
                path, entries = chinese(candidate['lemma'])
                # Explicit inspected indices: raw Chinese is retained verbatim;
                # production simplification is not replayed or guessed here.
                index = 0
                entry = next(e for e in entries if e['word'].lower() == candidate['lemma'].lower())
                sense = entry['senses'][index]
                record['rawRecord'] = {'path': path, 'headword': entry['word'], 'pos': entry['pos'], 'senseIndex': index, 'sourceSenseID': sense.get('sourceSense'), 'rawGloss': sense['gloss'], 'normalizationNote': 'Source raw gloss retained; V0352 candidate contains existing simplified display. No invented upstream sense ID.'}
            evidence.append(record)
        local = []
        if case_id in LOCAL_EXPRESSION:
            word, source_sense = LOCAL_EXPRESSION[case_id]
            path, entries = english(word)
            for entry in entries:
                for sense in entry['senses']:
                    if sense['id'] == source_sense:
                        candidate_id = english_candidate_id(entry, sense)
                        assert candidate_id not in candidates
                        local.append({'candidateIDIfConstructed': candidate_id, 'presentInFrozenCandidates': False, 'path': path, 'headword': word, 'pos': entry['pos'], 'sourceID': 'ewn-2025', 'sourceSenseID': source_sense, 'definition_en': sense['definition'], 'clickedPOSCaution': 'cold feet为名词表达核心，不能篡改成got的动词义项；需独立整体表达/锚点关联审核。' if case_id == 'h045' else 'put off为完整动词短语；分离宾语后off的匹配/检索需独立修复和验证。'})
            assert len(local) == 1
        expression = item['reference'].get('contextualExpression')
        scope_words = list(dict.fromkeys([item['input']['word'].lower(), *item['reference']['lemmas'], *([expression] if expression else []), *(['cold feet'] if case_id == 'h045' else [])]))
        scope = []
        for word in scope_words:
            path, entries = english(word)
            scope.append({'path': path, 'headword': word, 'sourceSenseIDs': [sense['id'] for entry in entries for sense in entry['senses']]})
        zh_path, zh_entries = chinese(item['input']['word'])
        scope.append({'path': zh_path, 'headword': item['input']['word'], 'rawEntryCount': len(zh_entries)})
        case = {
            'id': case_id, 'input': item['input'], 'reference': item['reference'],
            'frozenGold': g, 'originalQuality': q,
            'sourceLegalityFinding': 'known_licensed_general_sources_present',
            'noKnownLegalSource': False,
            'coverageFinding': 'complete_local_expression_core_not_retrieved' if local else 'licensed_related_or_general_senses_only_in_reviewed_scope',
            'missingCore': CORE[case_id],
            'candidateSourceIDs': sorted({source for row in candidates.values() for source in row['sources']}),
            'frozenCandidateCount': len(candidates), 'frozenCandidateIDs': list(candidates),
            'relevantCandidateEvidence': evidence, 'localCompleteEvidence': local,
            'localInspectionScope': scope,
            'safeIsolation': {
                'retainLicensedGeneralSenses': True,
                'allowDeterminateContextSenseNow': False,
                'action': '保留现有合法通用词义及归属；本句无已核验、完整且可关联当前表达的来源前，仅显示来源候选和不确定状态，不生成/采纳确定当前义；不能以相关上位义、词形说明或AI补译冒充真实完整义。',
                'futureWork': '修复检索/表达关联后另行验证；不凭此次静态发现自动改变旧gold或分数。' if local else '只在取得可逐项核验、许可和义项都完整的真实来源后再补候选；未知来源先隔离核验，不称其违法。',
            },
        }
        cases.append(case)

    taxonomy_rows = []
    for q in quality['rows']:
        case_id = q['id']
        model = by_m[case_id]
        selected = model['result'].get('context', {}).get('selected', [])
        labels, reasons = [], {}

        def add(label, reason):
            labels.append(label)
            reasons[label] = reason

        if q['missingSource'] and case_id not in LOCAL_EXPRESSION:
            add('data_missing_complete_licensed_sense', CORE[case_id])
        if not q['form']:
            add('form_mismatch', '原quality.form=false；不重算或改写旧词形评分。')
        if not q['pos']:
            add('pos_mismatch', '原quality.pos=false；不重算或改写旧词性评分。')
        if case_id in MWE_NOTES:
            add('mwe_misinterpretation', MWE_NOTES[case_id])
        if not q['mustAbstain'] and not q['missingSource'] and not q['refused'] and not q['sourceCorrect']:
            add('context_not_fully_respected', by_r.get(case_id, {}).get('sourceAudit', gold[case_id]['note']))
        if (q['mustAbstain'] and not q['correctRefusal']) or (q['missingSource'] and not q['uncertain']):
            add('overconfident_without_abstention', '原参考要求保留语义歧义却未正确拒答。' if q['mustAbstain'] else '冻结候选缺完整源义，结果仍作确定选择；不改变该题原answerable分母。')
        if case_id in SENTENCE_SCOPE:
            add('sentence_translation', by_r.get(case_id, {}).get('chineseAudit') or '开发复核：词义输出带入了目标以外的情境信息。')
        if q['missingSource']:
            add('source_incomplete', '冻结当前句候选链无完整源义。' + ('本地另有合法完整表达核心，属于关联缺口。' if case_id in LOCAL_EXPRESSION else '定向词条审计仅有相关/通用义。'))
        elif case_id == 'h101':
            add('source_incomplete', '所选Simple原定义为A mammal that lives in watch.，语句损坏；中文水边属于无依据修补，其他合法seal义保留。')
        if (q['chinese'] in ['partial', 'wrong'] and not q['mustAbstain']) or case_id in ['h097', 'h101', 'h109']:
            add('chinese_expression_issue', by_r.get(case_id, {}).get('chineseAudit') or by_r.get(case_id, {}).get('sourceAudit') or '原中文审核未达full。')
        taxonomy_rows.append({
            'id': case_id, 'group': q['group'], 'input': model['input'],
            'oldRemaining': case_id in by_r, 'oldComplete': q['complete'],
            'oldCorrectRefusal': q['correctRefusal'], 'labels': labels, 'labelEvidence': reasons,
            'sentenceScope': SENTENCE_SCOPE.get(case_id), 'observedMetrics': q,
            'observedValue': model['result'].get('value'),
            'selectedSourceIDs': [{'candidateID': row['id'], 'sourceIDs': [source['id'] for source in row['sources']]} for row in selected],
            'frozenGold': gold[case_id],
            'existingSourceReview': by_r.get(case_id, {}).get('sourceAudit'),
            'existingChineseReview': by_r.get(case_id, {}).get('chineseAudit'),
            'caution': '此条为正确语义拒答；词性/词形标签只呈现旧指标未匹配，不表示应补作确定答案。' if q['correctRefusal'] else None,
        })
    assert all(row['labels'] for row in taxonomy_rows if row['oldRemaining'])
    assert all(case_id in by_r for case_id in [*MWE_NOTES, *SENTENCE_SCOPE])
    assert sum(not row['form'] for row in quality['rows']) == 30
    assert sum(not row['pos'] for row in quality['rows']) == 19
    assert sum(not row['lemma'] for row in quality['rows']) == 3
    totals = {}
    for label, definition in CATEGORIES.items():
        selected = [row for row in taxonomy_rows if label in row['labels']]
        totals[label] = {**definition, 'count': len(selected), 'old76': sum(row['group'] != 'heldout' for row in selected), 'heldout120': sum(row['group'] == 'heldout' for row in selected), 'oldRemainingCount': sum(row['oldRemaining'] for row in selected), 'ids': [row['id'] for row in selected]}
    inputs = dict(sorted(read_files.items()))
    source_output = {
        'version': 'V0353',
        'method': 'Offline development-assistant provenance/coverage audit of all 9 frozen V0352 missingSource cases; original on-disk lexical records + existing license manifests/NOTICE. No network/model/browser calls, no new sources, no re-scoring. Existing local source evidence only; licenses not independently re-verified online.',
        'scopeLimit': 'missingSource describes absence of an acceptable complete source in frozen contextual candidates, not unlawful data. Negative coverage findings apply only to inspected clicked word, reference lemma/expression and explicitly listed related expression records; no claim that all possible external/legal sources are absent.',
        'inputsSHA256': inputs, 'sourceRegistry': sources,
        'summary': {'frozenMissingSourceCases': 9, 'noKnownLegalGeneralSourceCases': 0, 'licensedRelatedOrGeneralOnlyInInspectedScope': 7, 'completeLocalExpressionCoreNotRetrieved': 2, 'completeLocalExpressionCoreNotRetrievedIDs': list(LOCAL_EXPRESSION), 'unchangedOldAnswerableDenominator': 103, 'unchangedOldRequiredSemanticRefusals': 17, 'originalGoldAndScoresChanged': False},
        'cases': cases,
    }
    classification = {
        'version': 'V0353',
        'method': 'Development diagnostic classification of all 196 V0352 recorded word cases. Structural labels copy old metrics; MWE/sentence scope use explicit reviewed annotations in this offline script; no keyword semantic scoring, model self-assessment, new predictions, or changes to old samples/gold/scores. Labels are observable symptom groupings, not proven internal causal explanations.',
        'inputsSHA256': inputs,
        'denominators': {'old76': 76, 'heldout120': 120, 'all': 196, 'oldRemaining': 97, 'oldRemainingWithLabels': sum(row['oldRemaining'] and bool(row['labels']) for row in taxonomy_rows), 'oldCorrectSemanticRefusals': 4, 'anyLabelRows': sum(bool(row['labels']) for row in taxonomy_rows)},
        'multiLabelWarning': 'Counts overlap and must not be added as a failure total. The 4 correct refusals retain old POS/form non-matches only; they are not newly declared semantic failures. The ninth Chinese-expression category prevents unrelated translation issues from being forced into the eight requested categories.',
        'categories': totals,
        'sentenceScopeCounts': dict(sorted(Counter(SENTENCE_SCOPE.values()).items())),
        'referenceOnlyLemmaMismatchIDs': [row['id'] for row in quality['rows'] if not row['lemma']],
        'reportConsistencyNotes': [{'id': 'old_report_w47_mismatch', 'evidence': 'V0352-VALIDATION.md labels the advance booking online error as old w47, while model-run/quality w47 is They paid an advance before the work began. and complete=true. The actual primary booking case is w49, We made an advance booking.; no old196 model-run sentence contains booking online.', 'action': 'Classify the actual 196 JSON rows. Do not invent a w47/booking-online failure or alter the old report.'}],
        'rows': taxonomy_rows,
    }
    assert '旧回归w47' in validation
    assert by_m['w49']['input']['sentence'] == 'We made an advance booking.'
    assert not any('booking online' in row['input']['sentence'].lower() for row in by_m.values())
    table = []
    for case in cases:
        relation = '本地完整表达核心已存在，未关联' if case['localCompleteEvidence'] else '本轮核查仅有相关/通用义'
        ids = ', '.join(row['candidateID'] for row in case['relevantCandidateEvidence'])
        if case['localCompleteEvidence']:
            ids += '; 本地 ' + ', '.join(row['sourceSenseID'] for row in case['localCompleteEvidence'])
        table.append(f"| {case['id']} | {case['input']['word']} | {relation} | {ids} |")
    count_lines = [f"| {value['label']} | {value['old76']} | {value['heldout120']} | {value['count']} |" for value in totals.values()]
    doc = f'''# V0353 来源与错误分类离线审计

审计保留全部9条旧missingSource。**0条可据此称为“完全没有合法通用来源”**；9条都有已记录许可的EWN、Simple或中文Wiktionary候选。7条在本轮定向词头/表达核查中未找到完整当前义，2条已有合法完整表达核心但未进入当前句候选。结论只针对本地已核验范围，不声称其他未知来源违法，也不声称世界上没有其他合法来源。

本轮只读既有分片、manifest、NOTICE、许可和V0352记录；未联网重验许可、调用模型或浏览器。已知许可是本地既有证据：EWN为CC BY 4.0并保留Princeton归属/免责，Simple与中文Wiktionary为贡献者CC BY-SA 4.0；抽取器程序许可不替代数据许可。逐条原sourceSense ID、候选ID、来源记录路径、原定义、许可归属及输入SHA见[V0353-source-audit.json](V0353-source-audit.json)。

| 案例 | 点词 | 覆盖发现 | 相关候选/原始义项ID |
| --- | --- | --- | --- |
{chr(10).join(table)}

h025的EWN `put off / oewn-put_off__2.42.00..` 原定义是“hold back to a later time”；合法完整“推迟”义已在`p.json.gz`，旧候选只有put。h045的`cold feet / oewn-cold_feet__1.12.00..` 原定义是“timidity that prevents the continuation of a course of action”，已覆盖胆怯而停止行动；它是名词表达核心，不能篡改成got的动词义。两条属于检索/表达锚点关联缺口，不能一律归成“词典没有数据”。

其余7条分别缺：h011疾病发生实例、h016有利航行、h026中性拒绝邀约、h031偶遇、h036接触习得语言、h043缓解社交拘谨、h053价格过高。相关上位义、过窄义或字面义继续保留；缺完整真实义项或无法验证时不得作为本句确定义。未取得可核验完整源义/关联前只显示候选与不确定状态。合法通用义及其归属均不删除。

全部76+120条逐条多标签分类见[V0353-error-classification.json](V0353-error-classification.json)。分类来自开发复核与旧指标，**不是模型自评、独立真人认证或新的质量分数**；97条旧remaining全保留、全有标签。标签可重叠，不能相加成错误数。4条正确语义拒答的旧词性/词形指标未匹配仍原样呈现，不能据此要求补作确定答案。

| 标签 | 原76条 | 独立120条 | 全196条 |
| --- | --- | --- | --- |
{chr(10).join(count_lines)}

“整句翻译/带入情境短语”分为{', '.join(f'{key}={value}' for key, value in sorted(Counter(SENTENCE_SCOPE.values()).items()))}，没有把所有情境短语都冒称完整整句。另列中文表达标签以容纳词义缺损、混义和多带时态/情境；未把忠实的某个可能义因为未拒答就重新称作字面错译。原形指标不匹配另列3条，不与词形标签混淆。

旧V0352-VALIDATION文本把advance booking online案例写作“旧w47”，但本次196条JSON中的w47实际是“They paid an advance before the work began.”且complete=true；主集booking题实际为w49的“We made an advance booking.”，全部旧196条没有booking online原句。本审计按JSON分类，不编造w47或booking online失败，不改旧报告。旧gold、76/120分母、103可判定分母、17应拒答分母、9条旧missingSource和旧分数完全不改。

复算：`python3 scripts/V0353-audit-sources.py --check`；只读并逐字比较三份新工件。重新生成仅使用`python3 scripts/V0353-audit-sources.py --write`，写入本三份V0353工件。脚本校验196条ID集合、97条remaining、模型/中文审核SHA、英文分片manifest哈希及相关候选到原义项的ID映射。无需模型、网络或第三方依赖。
'''
    return {
        'docs/V0353-source-audit.json': stable_json(source_output),
        'docs/V0353-error-classification.json': stable_json(classification),
        'docs/V0353-SOURCES.md': doc,
    }, inputs


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--root', type=Path, default=Path(__file__).resolve().parents[1])
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument('--write', action='store_true')
    mode.add_argument('--check', action='store_true')
    args = parser.parse_args()
    outputs, inputs = generate(args.root)
    for path, content in outputs.items():
        target = args.root / path
        if args.check:
            assert target.read_text() == content, f'Output differs: {path}'
        else:
            target.write_text(content)
    # Read-only inputs must stay byte-for-byte unchanged during the audit.
    for path, original in inputs.items():
        assert digest((args.root / path).read_bytes()) == original, path
    print(json.dumps({'mode': 'check' if args.check else 'write', 'outputs': list(outputs), 'readOnlyInputCount': len(inputs), 'oldCases': 196, 'oldRemaining': 97, 'missingSourceCases': 9, 'localExpressionGaps': 2, 'allInputHashesUnchanged': True}, ensure_ascii=False))


if __name__ == '__main__':
    main()
