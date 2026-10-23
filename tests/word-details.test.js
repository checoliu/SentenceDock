import { expect, it } from "vitest";
import { readFile } from "node:fs/promises";
import { gunzipSync } from "node:zlib";
import {
  createWordDetails,
  accentIPA,
  groupChineseSenses,
  contextEvidence,
} from "../src/word-details";
const load = async (name) =>
  JSON.parse(
    gunzipSync(
      await readFile(
        new URL("../public/word-details/" + name, import.meta.url),
      ),
    ).toString(),
  );
const dictionary = createWordDetails(load);
it.each([
  "preserve",
  "realize",
  "understood",
  "schedule",
  "record",
  "beautiful",
])("loads real offline entries for %s", async (word) => {
  const detail = await dictionary.lookup(
    word,
    word === "understood" ? ["understand"] : [],
  );
  expect(detail.entries.length).toBeGreaterThan(0);
  expect(detail.entries.some((e) => e.word.toLowerCase() === word)).toBe(true);
  expect(accentIPA(detail, word, "us").length).toBeGreaterThan(0);
  expect(accentIPA(detail, word, "gb").length).toBeGreaterThan(0);
});
it("keeps heteronym IPA attached to its POS and never assigns unlabelled IPA", async () => {
  const d = await dictionary.lookup("record");
  expect(
    accentIPA(d, "record", "us").some(
      (x) => x.pos === "noun" && x.ipa.includes("ˈrɛk"),
    ),
  ).toBe(true);
  expect(
    accentIPA(d, "record", "us").some(
      (x) => x.pos === "verb" && x.ipa.includes("ˈk"),
    ),
  ).toBe(true);
  expect(
    accentIPA(
      {
        entries: [
          {
            word: "test",
            pos: "noun",
            pronunciations: [{ ipa: "/x/", accent: "unknown" }],
            senses: [],
          },
        ],
      },
      "test",
      "us",
    ),
  ).toEqual([]);
  expect(accentIPA(d, "recorded", "us")).toEqual([]);
});
it("groups Chinese senses by the source's POS and transitivity without duplicates", () => {
  const entries = [
    {
      word: "record",
      pos: "verb",
      senses: [
        { gloss: "记录", tags: ["transitive"], topics: [] },
        { gloss: "记录", tags: ["transitive"], topics: [] },
      ],
    },
    {
      word: "record",
      pos: "noun",
      senses: [{ gloss: "唱片", tags: [], topics: [] }],
    },
  ];
  const groups = groupChineseSenses(entries);
  expect(groups.map((g) => g.label)).toEqual(["vt. 及物动词", "n. 名词"]);
  expect(groups[0].senses).toHaveLength(1);
});
it("uses exact sourced examples as evidence, never source order as a meaning decision", async () => {
  const d = await dictionary.lookup("realize");
  expect(
    contextEvidence(d, "I realized that learning English could be interesting.")
      .kind,
  ).not.toBe("exact");
  const row = d.entries.find((e) => e.source === "simple");
  const example = row.senses[0].examples[0].text;
  expect(contextEvidence(d, example).kind).toBe("exact");
  expect(contextEvidence(d, "I bought a ticket.").kind).toBe("uncertain");
});
it("does not leak results across words or cache failed fetches", async () => {
  let fail = true;
  let count = 0;
  const dictionary = createWordDetails(async (name) => {
    count++;
    if (fail) {
      fail = false;
      throw Error("offline");
    }
    return name === "forms.json.gz" ? {} : { test: [] };
  });
  await expect(dictionary.lookup("test")).rejects.toThrow("offline");
  expect((await dictionary.lookup("unknown")).entries).toEqual([]);
  expect(count).toBeGreaterThan(1);
});
it("rejects corrupt optional enrichment and keeps source-less contexts uncertain", async () => {
  const valid = (await dictionary.lookup("preserve")).entries[0];
  for (const entry of [
    {
      ...valid,
      phrases: [{ word: "keep", definition: "x", source: "invented" }],
    },
    { ...valid, forms: [{ word: "keeps", tags: [null] }] },
    { ...valid, pronunciations: [null] },
    { ...valid, senses: [null] },
  ]) {
    const broken = createWordDetails(async (name) =>
      name === "forms.json.gz" ? {} : { preserve: [entry] },
    );
    await expect(broken.lookup("preserve")).rejects.toThrow();
  }
  expect(contextEvidence(null, "").kind).toBe("uncertain");
});
it("ships every manifest shard unmodified with complete license notices", async () => {
  const { createHash } = await import("node:crypto");
  const root = new URL("../public/word-details/", import.meta.url);
  const manifest = JSON.parse(
    await readFile(new URL("manifest.json", root), "utf8"),
  );
  for (const [file, hash] of Object.entries(manifest.files))
    expect(
      createHash("sha256")
        .update(await readFile(new URL(file, root)))
        .digest("hex"),
    ).toBe(hash);
  for (const name of [
    "NOTICE.md",
    "EWN-LICENSE.md",
    "WordNet-LICENSE.txt",
    "CC-BY-SA-4.0.txt",
  ])
    expect(
      (await readFile(new URL(name, root), "utf8")).length,
    ).toBeGreaterThan(500);
});
