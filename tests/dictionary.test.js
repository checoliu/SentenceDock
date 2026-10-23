import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import { createDictionary } from "../src/dictionary";
const dictionary = createDictionary(async (name) =>
  JSON.parse(
    await readFile(
      new URL("../public/dictionary/" + name, import.meta.url),
      "utf8",
    ),
  ),
);
describe("bundled offline dictionary", () => {
  it("returns sourced Chinese senses, IPA and POS for common words", async () => {
    const r = await dictionary.lookup("hospital", "The hospital is nearby.");
    expect(
      r.entries.some(
        (e) =>
          e.word === "hospital" &&
          e.pos === "noun" &&
          e.phonetics.some((p) => p.includes("hɒs")) &&
          e.senses.some((s) => /医院|醫院/.test(s.gloss)),
      ),
    ).toBe(true);
  });
  it.each([
    ["children", "child"],
    ["went", "go"],
    ["running", "run"],
    ["studies", "study"],
    ["stopped", "stop"],
    ["boxes", "box"],
  ])("restores %s only to a recorded lemma %s", async (word, lemma) => {
    const r = await dictionary.lookup(word, "");
    expect(r.lemmas).toContain(lemma);
    expect(r.entries.some((e) => e.word === lemma)).toBe(true);
  });
  it("expands common contractions and never fabricates an unknown translation", async () => {
    expect((await dictionary.lookup("don’t", "")).expansions).toContain(
      "do not",
    );
    expect((await dictionary.lookup("she’s", "")).expansions).toEqual([
      "she is",
      "she has",
    ]);
    const missing = await dictionary.lookup("zzqvnonexistentword", "");
    expect(missing.entries).toEqual([]);
    expect(missing.lemmas).toEqual([]);
  });
  it("preserves alternative senses when context is inconclusive", async () => {
    const r = await dictionary.lookup("bank", "This is a bank.");
    expect(r.entries.flatMap((e) => e.senses).length).toBeGreaterThan(1);
    expect(r.contextMatched).toBe(false);
  });
  it("uses explicit context clues to rank sourced senses without removing alternatives", async () => {
    const r = await dictionary.lookup(
      "bank",
      "I deposit money into my bank account.",
    );
    expect(r.contextMatched).toBe(true);
    expect(
      r.entries
        .flatMap((e) => e.senses)
        .some((s) => s.contextPreferred && /銀行|银行/.test(s.gloss)),
    ).toBe(true);
    expect(
      r.entries.flatMap((e) => e.senses).some((s) => !s.contextPreferred),
    ).toBe(true);
  });
});

it("shows recorded expansion words for negated contractions instead of only a homographic noun", async () => {
  const r = await dictionary.lookup("don't", "I don't know.");
  expect(r.entries.some((e) => e.word === "do")).toBe(true);
  expect(
    r.entries.some(
      (e) => e.word === "not" && e.senses.some((s) => /不|非/.test(s.gloss)),
    ),
  ).toBe(true);
});

it.each([['news','new'],['bored','bor'],['ties','ty'],['hated','hat']])('does not mistake %s for the unrelated headword %s',async(word,falseLemma)=>{
 const r=await dictionary.lookup(word,'');
 expect(r.lemmas.map(w=>w.toLowerCase())).not.toContain(falseLemma);
 expect(r.entries.map(e=>e.word.toLowerCase())).not.toContain(falseLemma);
});

it('expands cannot without inventing a combined Chinese translation',async()=>{
 const r=await dictionary.lookup("can't",'I cannot go.');
 expect(r.expansions).toEqual(['cannot']);
 expect(r.entries.some(e=>e.word==='can')).toBe(true);
 expect(r.entries.some(e=>e.word==='not')).toBe(true);
});
