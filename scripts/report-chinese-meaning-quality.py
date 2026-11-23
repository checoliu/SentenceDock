"""Compare frozen SentenceDock audit outputs without rewriting old evidence."""
import csv
import json
import re
from collections import Counter
from pathlib import Path
import sys

OUT = Path("artifacts/chinese-meaning-quality")
ARCHIVE = Path("artifacts/dictionary-full-audit/run-20261114-final")


def load(path):
    return json.loads(path.read_text(encoding="utf-8"))


def save(name, payload):
    (OUT / name).write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def fingerprint(first):
    return tuple(first.get(key) for key in ("pos", "id", "text", "definition")) if first else None


def terms(value):
    return {x.strip(" 。") for x in re.split(r"[；;，,、/]", value) if x.strip(" 。")}


def sample_comparison():
    before = load(OUT / "sample-before.json")
    after = load(OUT / "sample-after.json")
    assert before["inputHash"] == after["inputHash"]
    starts = {row["id"]: row for row in before["rows"]}
    assert set(starts) == {row["id"] for row in after["rows"]}
    reviews = load(Path("src/chinese-meaning-reviews.json"))["reviews"]
    counters = {"historical": Counter(), "developerSourceChecks": Counter(), "fingerprintChanges": Counter()}
    records, default_changes = [], []
    for row in after["rows"]:
        base = starts[row["id"]]
        old, new = base["first"], row["first"]
        changed = fingerprint(old) != fingerprint(new)
        for key in row["fingerprints"]:
            if row["fingerprints"][key] != base["fingerprints"][key]:
                counters["fingerprintChanges"][key] += 1
        evidence = next((review for review in reviews if new and new["id"] == review["concept"]
                         and review["identity"] in new["sources"]), None)
        result = {"id": row["id"], "word": row["word"], "sentence": row["sentence"], "before": old, "after": new,
                  "firstChanged": changed, "reviewEvidence": evidence}
        if "historical" in row:
            old_reference = row["historical"]
            same_historical_id = old and old["id"] == old_reference.get("id") and old["pos"] == old_reference.get("pos")
            suitable = old_reference["status"] == "FIRST_MEANING_SUITABLE"
            expected_text = old_reference.get("expectedChinese") or []
            if isinstance(expected_text, str):
                expected_text = [expected_text]
            corroborated = bool(new and terms(new["text"]) & {t for gloss in expected_text for t in terms(gloss)})
            if not changed and same_historical_id:
                outcome = "maintainedSuitable" if suitable else "unresolvedUnchanged"
            elif changed and suitable:
                outcome = "potentialRegressionReview"
            elif changed and not suitable and same_historical_id and evidence and corroborated:
                outcome = "sourceSupportedRepair"
            else:
                outcome = "comparisonRequiresReview"
            counters["historical"][outcome] += 1
            records.append({**result, "historical": old_reference, "outcome": outcome})
        elif row["id"].startswith("checked:"):
            expected = row["expected"]
            if expected is None:
                outcome = "abstained" if row.get("context") != "confirmed" and not changed else "abstentionChanged"
            else:
                previous = bool(old and old["pos"] == row["pos"] and expected in old["text"])
                current = bool(new and new["pos"] == row["pos"] and expected in new["text"])
                outcome = {(False, False): "stillMissing", (True, True): "maintained",
                           (False, True): "improved", (True, False): "regression"}[previous, current]
            counters["developerSourceChecks"][outcome] += 1
            records.append({**result, "expected": expected, "expectedPOS": row["pos"], "outcome": outcome})
        elif changed:
            default_changes.append(result)
    save("case-comparison.json", {"totals": counters, "cases": records, "defaultChanges": default_changes,
                                 "queryPerformance": {"before": before["performance"], "after": after["performance"]}})
    print(json.dumps(counters, ensure_ascii=False))


def audit_english_senses():
    totals, issues = Counter(), []
    data = load(Path("src/chinese-meaning-reviews.json"))
    definitions = {(row["word"], row["pos"], row["sourceRecord"]): row for row in data["supplements"]}
    matched = set()
    path = ARCHIVE / "03-raw-english-senses.jsonl"
    with path.open(encoding="utf-8") as file:
        for line, value in enumerate(file, start=1):
            row = json.loads(value)
            sense = row["sense"]
            gloss = sense.get("definition", "")
            totals["records"] += 1
            totals["source:" + row["source"]] += 1
            key = (row["entryWord"], row["pos"], sense["id"])
            entry = definitions.get(key)
            if entry and row["source"] == entry["source"] and gloss == entry["definition"] and sense["tags"] == entry["sourceTags"]:
                matched.add(key)
            flags = []
            if not gloss.strip():
                flags.append("empty-definition")
            if re.search(r"[\x00-\x08\x0b\x0c\x0e-\x1f\ufffd]", gloss):
                flags.append("control-or-replacement")
            if re.search(r"Template:|\{\{|\}\}", gloss):
                flags.append("markup-candidate")
            if flags:
                totals.update(flags)
                issues.append({"line": line, "asset": row["asset"], "word": row["entryWord"], "id": sense["id"],
                               "pos": row["pos"], "source": row["source"], "value": gloss, "flags": flags})
    assert matched == set(definitions), sorted(set(definitions) - matched)
    save("english-sense-audit.json", {"count": totals, "verifiedSupplementAlignments": len(matched), "archive": str(path),
                                     "issues": issues, "semantics": "Structural flags; no automatic translation judgement."})
    print(json.dumps(totals))


def compare_coverage():
    csv.field_size_limit(16 * 1024 * 1024)
    previous, changes, missing = {}, [], []
    with (ARCHIVE / "02-words.csv").open(encoding="utf-8") as file:
        for row in csv.DictReader(file):
            word = row["word"]
            assert word not in previous
            previous[word] = int(row["chineseDefinitionCount"]) > 0
    expected_words = set(previous)
    frequencies = load(Path("docs/v0313/wordlists.json"))["lists"]["frequency10000"]
    rank = {w: i for i, w in enumerate(frequencies, start=1)}
    counts, frequencies_by_bucket = Counter(), Counter()
    absent = [{"word": w, "rank": i} for w, i in rank.items() if w not in expected_words]
    with (OUT / "word-coverage-after.tsv").open(encoding="utf-8") as file:
        for row in csv.DictReader(file, delimiter="\t"):
            word = row["word"]
            was = previous.pop(word)
            now, usable = bool(int(row["rawHan"])), bool(int(row["usableHan"]))
            counts["processed"] += 1
            counts["withChineseBefore"] += was
            counts["withChineseAfter"] += now
            counts["usableDisplayAfter"] += usable
            if was != now:
                changes.append({"word": word, "rank": rank.get(word), "before": was, "after": now})
            if word in rank:
                for band in (3000, 10000):
                    if rank[word] <= band:
                        frequencies_by_bucket[f"{band}:indexed"] += 1
                        frequencies_by_bucket[f"{band}:before"] += was
                        frequencies_by_bucket[f"{band}:after"] += now
                        frequencies_by_bucket[f"{band}:usableAfter"] += usable
                if not usable:
                    missing.append({"word": word, "rank": rank[word], "flags": row["issues"]})
    assert not previous and counts["processed"] == len(expected_words)
    save("coverage-comparison.json", {"counts": counts, "frequency": frequencies_by_bucket,
                                     "changes": changes, "missingByPriority": sorted(missing, key=lambda r: r["rank"]),
                                     "outsideFrozenInventory": absent, "definition": "Han in raw source records; separate usable display count."})
    print(json.dumps(counts))


for task in sys.argv[1:]:
    {"sample": sample_comparison, "english": audit_english_senses, "coverage": compare_coverage}[task]()
