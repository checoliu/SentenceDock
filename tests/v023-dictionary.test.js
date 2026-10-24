import { afterEach, expect, it, vi } from "vitest";
import { createDictionary } from "../src/dictionary";
import { createWordDetails, accentIPA } from "../src/word-details";
import { readFile } from "node:fs/promises";
import { gunzipSync } from "node:zlib";
afterEach(() => vi.unstubAllGlobals());
it("normalizes phrase-level Chinese only in dictionary copies, retaining source fields", async () => {
  const raw = {
    test: [
      {
        word: "test",
        pos: "noun",
        phonetics: ["/tɛst/"],
        senses: [
          {
            gloss:
              "愛；熱愛；親愛的；維護；保護；學習；頭髮與發展；乾隆著作；滑鼠與軟體",
            tags: [],
            topics: [],
          },
        ],
      },
    ],
  };
  const snapshot = JSON.stringify(raw);
  const d = createDictionary(async (name) =>
    name === "inflections.json" ? {} : raw,
  );
  const r = await d.lookup("test");
  expect(r.entries[0].senses[0].gloss).toBe(
    "爱；热爱；亲爱的；维护；保护；学习；头发与发展；乾隆著作；鼠标与软件",
  );
  expect(r.entries[0].word).toBe("test");
  expect(r.entries[0].phonetics).toEqual(["/tɛst/"]);
  expect(JSON.stringify(raw)).toBe(snapshot);
});
it("normalizes source translations consistently without touching English, IPA or provenance", async () => {
  const row = {
    word: "test",
    pos: "noun",
    source: "simple",
    pronunciations: [
      { ipa: "/test/", accent: "us", source: "simple", tags: ["US"] },
    ],
    forms: [],
    related: [],
    senses: [
      {
        id: "test",
        definition: "A test of OpenAI.",
        tags: [],
        examples: [{ text: "We love English.", translation: "我們熱愛學習。" }],
        synonyms: [],
        antonyms: [],
        derived: [],
        frames: [],
      },
    ],
  };
  const before = JSON.stringify(row);
  const d = createWordDetails(async (n) =>
    n === "forms.json.gz" ? {} : { test: [row] },
  );
  const r = await d.lookup("test");
  expect(r.entries[0].senses[0].examples[0].translation).toBe("我们热爱学习。");
  expect(r.entries[0].senses[0].definition).toBe("A test of OpenAI.");
  expect(JSON.stringify(row)).toBe(before);
});
it("displays sourced love US and UK IPA rather than inferring region from audio filenames", async () => {
  const d = createWordDetails(async (n) =>
    JSON.parse(
      gunzipSync(
        await readFile(new URL("../public/word-details/" + n, import.meta.url)),
      ).toString(),
    ),
  );
  const r = await d.lookup("love");
  expect(accentIPA(r, "love", "us").some((p) => p.ipa.includes("lʌv"))).toBe(
    true,
  );
  expect(accentIPA(r, "love", "gb").some((p) => p.ipa.includes("lʌv"))).toBe(
    true,
  );
});
it("accepts HTTP-transparently-decoded JSON as well as gzip instead of double-decompressing it", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(
      async () =>
        new Response("{}", { headers: { "Content-Encoding": "gzip" } }),
    ),
  );
  vi.resetModules();
  const { lookupWordDetails } = await import("../src/word-details");
  await expect(lookupWordDetails("test")).resolves.toMatchObject({
    query: "test",
    entries: [],
  });
});
it("protects inline code, English names and IPA during Chinese normalization", async () => {
  const { dictionaryChinese } = await import("../src/chinese");
  expect(dictionaryChinese("愛 OpenAI /lʌv/ `const 愛 = 1`")).toBe(
    "爱 OpenAI /lʌv/ `const 愛 = 1`",
  );
});
it("handles raw gzip, rejects missing assets and reports an unsupported decompressor honestly", async () => {
  const { gzipSync } = await import("node:zlib");
  vi.resetModules();
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(gzipSync("{}"))),
  );
  let local = await import("../src/word-details");
  await expect(local.lookupWordDetails("test")).resolves.toMatchObject({
    entries: [],
  });
  vi.resetModules();
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response("missing", { status: 404 })),
  );
  local = await import("../src/word-details");
  await expect(local.lookupWordDetails("test")).rejects.toThrow(/不可用/);
  vi.resetModules();
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(gzipSync("{}"))),
  );
  vi.stubGlobal("DecompressionStream", undefined);
  local = await import("../src/word-details");
  await expect(local.lookupWordDetails("test")).rejects.toThrow(/更新 Chrome/);
});
it("does not turn the canonical word love into the plural loves from a reverse form relation", async () => {
  const d = createWordDetails(async (n) =>
    JSON.parse(
      gunzipSync(
        await readFile(new URL("../public/word-details/" + n, import.meta.url)),
      ).toString(),
    ),
  );
  expect((await d.lookup("love", ["loves"])).lemmas).not.toContain("loves");
  expect((await d.lookup("realized")).lemmas).toContain("realize");
});

it("retains inflected lemmas across homographs instead of excluding other parts of speech", async () => {
  const d = createWordDetails(async (n) => JSON.parse(gunzipSync(await readFile(new URL("../public/word-details/" + n, import.meta.url))).toString()));
  for (const [word, root] of [["saw", "see"], ["bore", "bear"], ["better", "good"]]) {
    const result = await d.lookup(word);
    expect(result.lemmas).toContain(root);
    expect(result.entries.some(entry => entry.word === root)).toBe(true);
  }
});
