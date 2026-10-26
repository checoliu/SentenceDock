"""Summarize only recorded local benchmark timings; never infer physical onset."""
import json
import math
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

def distribution(values):
    rows = sorted(values)
    if not rows:
        return {"n": 0, "p50": None, "p95": None, "max": None}
    return {"n": len(rows), **{name: round(rows[math.ceil(len(rows) * q) - 1], 3)
            for name, q in (("p50", .5), ("p95", .95), ("max", 1))}}

def summarize(data):
    samples = data["samples"]
    groups = {f"{voice}/{kind}": distribution([row["clickToStartMs"] for row in samples
              if row["voice"] == voice and row["kind"] == kind])
              for voice in ("am_michael", "bf_emma")
              for kind in ("word-miss", "word-memory", "sentence-miss", "sentence-memory", "word-disk", "sentence-disk")}
    misses = [r for r in samples if r["kind"].endswith("-miss")]
    stages = {key: distribution([r["metrics"]["workerTimings"][key] for r in misses])
              for key in ("preprocessMs", "tokenizeMs", "inferenceMs", "styleMs", "pcmMs")}
    for key in ("lookupMs", "queueMs", "workerRoundTripMs", "nativeBufferMs", "diskWriteMs"):
        stages[key] = distribution([r["metrics"]["pipeline"].get(key, 0) for r in misses])
    for key in ("loadMs", "resumeMs", "bufferMs", "clickToAudioMs", "estimatedSignalMs"):
        stages[key] = distribution([r["metrics"][key] for r in misses if key in r["metrics"]])
    return {"groups": groups, "stages": stages, "first": samples[0],
            "coldGenerations": sum(bool(r["metrics"]["cold"]) for r in misses),
            "cachedInference": [r.get("newInference") for r in samples if r["kind"].endswith(("memory", "disk"))],
            "chromeRSSMiB": distribution([r["rssMiB"] for r in data["resources"]]),
            "psCPUPercent": distribution([r["cpuPercent"] for r in data["resources"]]),
            "cachePeaks": {name: max((r.get("stats", {}).get(name, {}) or {}).get("bytes", 0) for r in samples)
                           for name in ("memory", "nativeBuffers", "disk")},
            "blocked": data["blocked"], "errors": data["errors"]}

if __name__ == "__main__":
    before = json.loads((ROOT / "docs/V036-before.json").read_text())
    after = json.loads((ROOT / "docs/V036-after.json").read_text())
    extra = json.loads((ROOT / "docs/V036-extra.json").read_text())
    result = {"boundary": "Click to AudioBufferSource.start scheduling, not physical audible onset. Nearest-rank percentiles; n=1 cannot establish a distribution.",
              "before": summarize(before), "after": summarize(after),
              "renderObserved": distribution([r["renderObservedMs"] for r in extra["render"]]),
              "extraCold": distribution([r["scheduleMs"] for r in extra["cold"]]),
              "acoustic": {"verified": False, "samples": 0, "p95": None}}
    observations = extra["ocr"]["after"]["capture"]["observations"]
    result["ocr"] = {"frames": len(observations), "recognitionMs": distribution([r["ms"] for r in observations]),
                     "intervalMs": distribution([b["at"] - a["at"] for a, b in zip(observations, observations[1:])]),
                     "fps": round((len(observations) - 1) * 1000 / (observations[-1]["at"] - observations[0]["at"]), 4),
                     "chromeRSSMiB": distribution([r["rssMiB"] for r in extra["resources"]]),
                     "psCPUPercent": distribution([r["cpuPercent"] for r in extra["resources"]])}
    (ROOT / "docs/V036-summary.json").write_text(json.dumps(result, indent=2, ensure_ascii=False) + "\n")
    print(json.dumps({"before": result["before"]["groups"], "after": result["after"]["groups"], "render": result["renderObserved"], "ocr": result["ocr"]}, indent=2))
