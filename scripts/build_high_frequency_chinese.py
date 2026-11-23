"""Build scoped subtitle-frequency lemma ranks from independent headwords and explicit inflections."""
import csv
import gzip
import hashlib
import json
import re
import tarfile
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "artifacts/high-frequency-chinese"
CACHE = ROOT / ".test-tools/v0313/sources"
FREQUENCY_SHA = "5351ff405b1126ef555791dd4d9798a48e3e9a501a9fc481a9da957752cfb458"
WORD = re.compile(r"[a-z][a-z'-]{0,79}$")
LEXICAL_POS = set("noun verb adj adv pron prep conj det article num intj particle".split())
INFLECTION = re.compile(r"^(?:the )?(?:simple past|past tense|past participle|present participle|third-person|comparative|superlative|plural(?: form)?|singular form)(?:[^.]{0,85})\bof\s", re.I)
FORM_TAGS = set("past participle present third-person singular plural comparative superlative".split())


def sha(data):
    return hashlib.sha256(data).hexdigest()


def norm(value):
    return value.strip().lower().replace("’", "'")


def dump(name, payload):
    OUT.mkdir(exist_ok=True, parents=True)
    (OUT / name).write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def band(rank):
    return "P0" if rank <= 3000 else "P1" if rank <= 10000 else "P2"


def inventory():
    freq_raw = (CACHE / "frequency-en.txt").read_bytes()
    if sha(freq_raw) != FREQUENCY_SHA:
        raise ValueError("FrequencyWords data hash differs from the archived 2018 source")
    counts = Counter()
    for line in freq_raw.decode().splitlines():
        word, count = line.rsplit(None, 1)
        counts[norm(word)] += int(count)
    independent, forms = defaultdict(set), defaultdict(dict)
    for shard in sorted((ROOT / "public/word-details").glob("[a-z].json.gz")):
        with gzip.open(shard, "rt", encoding="utf-8") as f:
            for key, entries in json.load(f).items():
                for e in entries:
                    word, pos = norm(e["word"]), e["pos"]
                    if pos not in LEXICAL_POS or not WORD.fullmatch(word) or e["source"] not in {"simple", "ewn"}:
                        continue
                    if e["word"] != e["word"].lower() and word != "i":
                        continue
                    tags = [{t.lower() for t in s["tags"]} for s in e["senses"]]
                    if any(s["definition"].strip() and not INFLECTION.search(s["definition"].strip()) and
                           not flags.intersection({"form-of", "alt-of", "abbreviation", "abbreviation-of"})
                           for s, flags in zip(e["senses"], tags)):
                        independent[word].add(pos)
                    if e["source"] != "simple":
                        continue
                    canonical = {norm(f["word"]) for f in e["forms"] if set(map(str.lower, f["tags"])) & {"canonical", "positive"} or
                                 pos == "noun" and set(map(str.lower, f["tags"])) == {"singular"}}
                    if len(canonical) != 1:
                        continue
                    root, = canonical
                    is_root = word == root
                    for f in e["forms"]:
                        form = norm(f["word"])
                        fs = set(map(str.lower, f["tags"]))
                        if form != root and WORD.fullmatch(form) and fs and fs <= FORM_TAGS and (is_root or form == word):
                            forms[form].setdefault((root, pos), {"root": root, "pos": pos, "tags": sorted(fs), "headword": e["word"],
                                                                         "source": "simple", "asset": str(shard.relative_to(ROOT))})
    coverage = {}
    with (ROOT / "artifacts/chinese-meaning-quality/word-coverage-after.tsv").open(encoding="utf-8") as f:
        for r in csv.DictReader(f, delimiter="\t"):
            coverage[r["word"]] = (int(r["rawHan"]), int(r["usableHan"]))
    ranks, families = Counter(), defaultdict(list)
    excluded = Counter()
    for token, count in counts.items():
        if not WORD.fullmatch(token):
            excluded["unsupported-token-shape"] += 1
            continue
        if token in independent:
            ranks[token] += count
            continue
        proofs = [f for f in forms.get(token, {}).values() if f["pos"] in independent.get(f["root"], ())]
        if len(proofs) == 1:
            proof, = proofs
            ranks[proof["root"]] += count
            families[proof["root"]].append({"word": token, "count": count, "proof": proof, "raw": coverage.get(token, (0, 0))[0],
                                               "usable": coverage.get(token, (0, 0))[1], "indexed": token in coverage})
        else:
            excluded["competing-form-roots" if proofs else "no-attested-lowercase-lexical-lemma"] += 1
    ordered = sorted(ranks, key=lambda w: (-ranks[w], w))
    if len(ordered) < 10000:
        raise ValueError(f"Only {len(ordered)} attested lemmas in the fixed corpus")
    inventory = []
    for rank, word in enumerate(ordered[:30000], start=1):
        raw, usable = coverage.get(word, (0, 0))
        inventory.append({"word": word, "rank": rank, "band": band(rank), "tokens": ranks[word], "pos": sorted(independent[word]),
                          "raw": raw, "usable": usable, "indexed": word in coverage,
                          "forms": sorted(families[word], key=lambda f: (-f["count"], f["word"]))})
    missing_surface = {w: coverage.get(w, (0, 0)) for w, _ in counts.most_common(10000)}
    stats = {}
    for name in ("P0", "P1", "P2"):
        rows = [r for r in inventory if r["band"] == name]
        wordforms = [f for r in rows for f in r["forms"]]
        stats[name] = {"lemmas": len(rows), "rawChinese": sum(r["raw"] for r in rows), "usableChinese": sum(r["usable"] for r in rows),
                       "rawMissing": sum(not r["raw"] for r in rows), "usableMissing": sum(not r["usable"] for r in rows),
                       "wordforms": len(wordforms), "wordformsMissing": sum(not f["usable"] for f in wordforms),
                       "unindexedLemmas": sum(not r["indexed"] for r in rows)}
    dump("inventory.json", {"frequencySHA256": FREQUENCY_SHA, "method": "2018 English subtitle token counts, with separately attested lower-case lexical headwords; only unique source-declared inflection-only forms are aggregated. Homographs with standalone meanings remain separate headwords.",
                            "excludedTokens": excluded, "unfilledP2Slots": max(0,30000-len(ordered)), "counts": stats, "rows": inventory,
                            "historicalTokenCheck": {n: {"total": n, "rawMissing": sum(not v[0] for v in list(missing_surface.values())[:n]),
                                                        "usableMissing": sum(not v[1] for v in list(missing_surface.values())[:n])} for n in (3000, 10000)}})
    print(json.dumps({"baseline": stats, "excludedTokens": excluded}))


def cow_candidates():
    """Join declared COW 1.0 translations to the same PWN 3.0 ILI and lexical POS."""
    import xml.etree.ElementTree as xml
    from build_v0313_cow import POS, sid, REVIEW

    def open_xml(path, member, expected_sha, lexicon_id, version):
        if sha(path.read_bytes()) != expected_sha:
            raise ValueError(f"Unexpected source hash: {path.name}")
        with tarfile.open(path) as archive, archive.extractfile(member) as stream:
            for event, entry in xml.iterparse(stream, events=("start", "end")):
                if event == "start" and entry.tag == "Lexicon":
                    if entry.get("id") != lexicon_id or entry.get("version") != version:
                        raise ValueError(f"Unexpected lexicon version: {path.name}")
                if event == "end" and entry.tag in {"LexicalEntry", "Synset"}:
                    yield entry
                    entry.clear()

    rows = json.loads((OUT / "inventory.json").read_text())["rows"]
    gaps = {r["word"]: r for r in rows if not r["usable"] and r["indexed"]}
    old_terms = defaultdict(set)
    for line in (CACHE / "cow.tab").read_text().splitlines():
        cells = line.split("\t")
        if len(cells) == 3 and cells[1] == "cmn:lemma":
            old_terms[sid(cells[0])].add(cells[2])
    blocked = {(r["sourceSynset"], r["term"]) for r in REVIEW["excludedAliases"]}
    cow = ROOT / ".test-tools/high-frequency-chinese/sources/cow-1.0.tar.xz"
    terms, chinese_ilis = defaultdict(dict), {}
    for entry in open_xml(cow, "cow/cow-1.0.xml", "cdfa3ad70ab8f076355075636f977ba629b95adcde7fa3ea3f7c7277ce763acf", "cow", "1.0"):
        if entry.tag == "Synset":
            chinese_ilis[entry.get("id")] = (entry.get("ili"), entry.get("partOfSpeech"))
            continue
        lemma = entry.find("Lemma")
        term, pos = lemma.get("writtenForm"), lemma.get("partOfSpeech")
        if pos not in POS or not re.fullmatch(r"[\u3400-\u9fff]{1,14}", term):
            continue
        for sense in entry.findall("Sense"):
            terms[sense.get("synset")][term] = (sense.get("id"), POS[pos])

    english, synsets = [], {}
    for entry in open_xml(CACHE / "omw-en.tar.xz", "omw-en/omw-en.xml", "0e09dfb7f096bc3f10b9de68ffecf13839fa22ae46fd9b227cec890d204ca1dc", "omw-en", "2.0"):
        if entry.tag == "Synset":
            synsets[entry.get("id")] = (entry.get("ili"), entry.get("partOfSpeech"), entry.findtext("Definition", "").strip(), entry.get("lexfile"))
            continue
        lemma = entry.find("Lemma")
        word, pos = lemma.get("writtenForm"), POS.get(lemma.get("partOfSpeech"))
        if word not in gaps or pos not in gaps[word]["pos"]:
            continue
        for sense in entry.findall("Sense"):
            english.append((word, pos, sense.get("id"), sense.get("synset"), int(sense.get("n", "0")), int(sense.findtext("Count", "0"))))
    cow_index = defaultdict(list)
    for cid, (ili, pos) in chinese_ilis.items():
        if ili and ili.startswith("i") and POS.get(pos):
            cow_index[ili, POS[pos]].append(cid)

    candidates = defaultdict(list)
    for word, pos, sense, synset, order, count in english:
        ili, synset_pos, definition, domain = synsets[synset]
        chinese = cow_index.get((ili, pos), [])
        if len(chinese) != 1 or not definition or POS.get(synset_pos) != pos:
            continue
        cid, = chinese
        if sid(cid.removeprefix("cow-")) != sid(synset):
            continue
        translations = [{"id": cid_sense, "text": term} for term, (cid_sense, term_pos) in sorted(terms[cid].items())
                        if term_pos == pos and (sid(synset), term) not in blocked]
        if translations:
            candidates[word].append({"pos": pos, "synset": sid(synset), "ili": ili, "sense": sense, "definition": definition,
                                     "domain": domain, "order": order, "count": count, "terms": translations,
                                     "newTerms": [t["text"] for t in translations if t["text"] not in old_terms[sid(synset)]]})
    dump("cow-candidates.json", {word: sorted(items, key=lambda c: (c["pos"], c["order"], c["synset"])) for word, items in candidates.items()})
    result = Counter(gaps[word]["band"] for word in candidates)
    print(json.dumps({"cowCandidateLemmas": result, "candidateSenses": sum(map(len, candidates.values()))}))



COW_URL = "https://github.com/bond-lab/cow/releases/tag/v1.0"
COW_SHA = "cdfa3ad70ab8f076355075636f977ba629b95adcde7fa3ea3f7c7277ce763acf"
PWN_URL = "https://github.com/omwn/omw-data/releases/tag/v2.0"
PWN_SHA = "0e09dfb7f096bc3f10b9de68ffecf13839fa22ae46fd9b227cec890d204ca1dc"
KAIKKI_SHA = {"ooh": "685ddda36fe99e3965aad4455012fe48005c6d4e0ce2664a2443093c6d4903c5", "ahem": "f34c06c222b5ffcf7c7cfa84ed3320d479e1f631468cac90f32feabfa9ffa1b8"}


def review_rows(name):
    with (ROOT / "scripts" / name).open(encoding="utf-8") as stream:
        return list(csv.DictReader(stream, delimiter="\t"))


def pack():
    rows = json.loads((OUT / "inventory.json").read_text())["rows"]
    lemmas = {r["word"]: r for r in rows if not r["usable"] and r["indexed"]}
    forms = {f["word"]: (f, r) for r in rows for f in r["forms"] if not f["usable"] and f["indexed"]}
    fixes = review_rows("high-frequency-chinese-reviews.tsv")
    cow = json.loads((OUT / "cow-candidates.json").read_text())
    seen_words = {r["headword"] for r in fixes}
    details, local_hashes = {}, {}
    for initial in sorted({word[0] for word in seen_words}):
        path = ROOT / f"public/word-details/{initial}.json.gz"
        raw = path.read_bytes()
        local_hashes[initial] = sha(raw)
        details.update({w: records for w, records in json.loads(gzip.decompress(raw)).items() if w in seen_words})
    output = defaultdict(list)
    audit = []
    seen = set()

    def append(target, pos, url, license_text, sense, band_name, method):
        key = (target, pos, sense["sourceRecord"])
        if key in seen or not sense["gloss"].strip() or not sense["sourceSense"].strip():
            raise ValueError(f"Invalid or duplicate translation: {key}")
        seen.add(key)
        entry = next((e for e in output[target] if (e["pos"], e["sourceUrl"]) == (pos, url)), None)
        if entry is None:
            entry = {"word": target, "pos": pos, "sourceUrl": url, "license": license_text, "phonetics": [], "senses": []}
            output[target].append(entry)
        entry["senses"].append(sense)
        audit.append({"word": target, "band": band_name, "pos": pos, "method": method, "source": url, "license": license_text, **sense})

    for fix in fixes:
        target, root, sense_id, gloss, tags = (fix[k] for k in ("target", "headword", "sense", "gloss", "tags"))
        if target == root and target in lemmas:
            row, form = lemmas[target], None
        elif target in forms and forms[target][0]["proof"]["root"] == root:
            form, row = forms[target]
        else:
            raise ValueError(f"Target is outside the verified coverage gaps: {target} / {root}")
        if sense_id.startswith("kaikki:"):
            blob = (ROOT / f".test-tools/v0313/kaikki/{root}.jsonl").read_bytes()
            if sha(blob) != KAIKKI_SHA.get(root):
                raise ValueError(f"Unexpected Kaikki source hash: {root}")
            _, _, pos, index = sense_id.split(":")
            entry, = [e for e in map(json.loads, blob.splitlines())
                      if e["word"] == root and e["lang_code"] == "en" and e["pos"] == pos]
            order = int(index)
            sense = entry["senses"][order]
            definition, = sense["glosses"]
            lexical_tags = sense.get("tags", [])
            url, license_text = f"https://kaikki.org/dictionary/English/meaning/{root[0]}/{root[:2]}/{root}.jsonl", "CC-BY-SA-4.0"
            source_hash = sha(blob)
        else:
            entry, sense, order = next((e, s, i) for e in details.get(root, []) if e["word"] == root and e["source"] in {"simple", "ewn"}
                                       for i, s in enumerate(e["senses"]) if s["id"] == sense_id)
            pos, definition, lexical_tags = entry["pos"], sense["definition"], sense["tags"]
            url = f"https://simple.wiktionary.org/wiki/{root}" if entry["source"] == "simple" else "https://en-word.net/"
            license_text = "CC-BY-SA-4.0" if entry["source"] == "simple" else "CC-BY-4.0 + WordNet attribution"
            source_hash = local_hashes[root[0]]
            if form and (pos != form["proof"]["pos"] or entry["source"] != "simple"):
                raise ValueError(f"Mismatched inflection POS or source: {target}")
            if form and not any(f["word"] == target and sorted(map(str.lower, f["tags"])) == form["proof"]["tags"] for f in entry["forms"]):
                raise ValueError(f"Base entry does not declare exact target form: {target}")
        method = "declared-inflection-editorial-translation" if form else "exact-definition-editorial-translation"
        proof = {"url": url, "sha256": source_hash, "license": license_text, "original": definition}
        if form:
            proof["original"] = f"{definition} [{target}: {', '.join(form['proof']['tags'])}]"
        sense = {"gloss": gloss, "tags": list(dict.fromkeys([*lexical_tags, *filter(None, (tags or "").split(","))])), "topics": [],
                 "sourceSense": definition, "sourceRecord": sense_id, "sourceOrder": order,
                 "reviewStatus": "developer-source-translation-not-independently-reviewed",
                 "sourceDerivation": {"kind": method, "root": root, "references": [proof]}}
        append(target, pos, url, license_text, sense, row["band"], method)

    for selection in review_rows("high-frequency-chinese-cow.tsv"):
        target, synset, term = (selection[k] for k in ("word", "synset", "term"))
        row, = [c for c in cow[target] if c["synset"] == synset]
        translation, = [t for t in row["terms"] if t["text"] == term]
        method, license_text = "matching-pwn3-offset-and-ili", "WordNet-COW-and-PWN3"
        references = [{"url": COW_URL, "sha256": COW_SHA, "license": "WordNet-COW", "original": translation["id"]},
                      {"url": PWN_URL, "sha256": PWN_SHA, "license": "WordNet-PWN3", "original": f"{row['sense']} / {row['ili']}"}]
        sense = {"gloss": term, "tags": ["botany"] if row["domain"] == "noun.plant" else [], "topics": [],
                 "sourceSense": row["definition"], "sourceSynset": synset, "sourceRecord": translation["id"],
                 "sourceTerms": [term], "sourceOrder": row["order"], "taggedCount": row["count"],
                 "rankingBasis": "Published Princeton WordNet 3.0 tagged corpus count; not modern sense frequency",
                 "reviewStatus": "developer-cross-checked-source-translation-not-independently-reviewed",
                 "sourceDerivation": {"kind": method, "root": target, "references": references}}
        append(target, row["pos"], COW_URL, license_text, sense, lemmas[target]["band"], method)

    with tarfile.open(ROOT / ".test-tools/high-frequency-chinese/sources/cow-1.0.tar.xz") as archive:
        license_lines = archive.extractfile("cow/LICENSE").read().decode().splitlines()
    (ROOT / "public/dictionary/licenses-v0313/COW-1.0-LICENSE.txt").write_text("\n".join(line.rstrip() for line in license_lines) + "\n")
    (ROOT / "src/high-frequency-chinese.json").write_text(
        "{\n" + ",\n".join(f"  {json.dumps(key)}: {json.dumps(output[key], ensure_ascii=False, separators=(',', ':'))}" for key in sorted(output)) + "\n}\n",
        encoding="utf-8")
    dump("accepted.json", audit)
    print(json.dumps({"acceptedWords": len(output), "acceptedSenses": len(audit), "byMethod": Counter(r["method"] for r in audit)}))


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser()
    parser.add_argument("--pack-only", action="store_true", help="Reuse the already captured inventory and COW candidate scan")
    args = parser.parse_args()
    if not args.pack_only:
        inventory()
        cow_candidates()
    pack()
