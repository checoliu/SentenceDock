import { describe, it, expect } from "vitest";
import {
  splitSentences,
  tokenize,
  normalizeWord,
  scheduleReview,
  dueWords,
  searchWords,
  parseBackup,
  createBackup,
  type WordCard,
} from "../src/domain";
const now = Date.parse("2026-10-23T08:00:00Z");
const card: WordCard = {
  id: "hello",
  original: "Hello",
  lemma: "hello",
  meaning: "你好",
  sentence: "Hello world.",
  sourceTitle: "Reading",
  status: "new",
  createdAt: now,
  updatedAt: now,
  dueAt: now,
  reviews: 0,
};
describe("text", () => {
  it("segments sentences without splitting common abbreviations or decimals", () => {
    expect(
      splitSentences(
        "Dr. Smith paid $3.50. He said, “Keep going!”\nOne more step.",
      ),
    ).toEqual([
      "Dr. Smith paid $3.50.",
      "He said, “Keep going!”",
      "One more step.",
    ]);
  });
  it("handles blank and punctuation-free text", () => {
    expect(splitSentences("  ")).toEqual([]);
    expect(splitSentences("A quiet morning")).toEqual(["A quiet morning"]);
  });
  it("preserves punctuation, contractions and hyphens", () => {
    expect(
      tokenize("Don't re-read! 42")
        .filter((t) => t.word)
        .map((t) => t.text),
    ).toEqual(["Don't", "re-read"]);
    expect(
      tokenize("Hello, world!")
        .map((t) => t.text)
        .join(""),
    ).toBe("Hello, world!");
  });
  it("normalizes case and curly apostrophes without guessing a lemma", () => {
    expect(normalizeWord("  RUNNING ")).toBe("running");
    expect(normalizeWord("Don’t")).toBe("don't");
  });
});
describe("learning", () => {
  it("schedules each review outcome and persists count", () => {
    expect(scheduleReview(card, "learning", now)).toMatchObject({
      status: "learning",
      dueAt: now + 86400000,
      reviews: 1,
    });
    expect(scheduleReview(card, "mastered", now)).toMatchObject({
      status: "mastered",
      dueAt: null,
      reviews: 1,
    });
    expect(scheduleReview(card, "new", now)).toMatchObject({
      dueAt: now + 600000,
    });
  });
  it("only queues due non-mastered cards in due order", () => {
    expect(
      dueWords(
        [
          card,
          { ...card, id: "later", dueAt: now + 1 },
          { ...card, id: "done", status: "mastered", dueAt: null },
        ],
        now,
      ).map((w) => w.id),
    ).toEqual(["hello"]);
  });
  it("searches original, lemma, meaning and source case insensitively", () => {
    expect(searchWords([card], "HEL")).toHaveLength(1);
    expect(searchWords([card], "你好")).toHaveLength(1);
    expect(searchWords([card], "absent")).toEqual([]);
  });
});
describe("backup validation", () => {
  it("round trips the versioned format", () => {
    const b = createBackup([card], [], now);
    expect(parseBackup(JSON.stringify(b))).toEqual(b);
  });
  it("rejects malformed records before import", () => {
    const b = createBackup([card], [], now);
    expect(() =>
      parseBackup(
        JSON.stringify({ ...b, words: [{ ...card, status: "bogus" }] }),
      ),
    ).toThrow();
    expect(() => parseBackup("{")).toThrow();
    expect(() => parseBackup('{"version":99}')).toThrow();
  });
  it("rejects duplicate IDs and invalid dates", () => {
    const b = createBackup([card], [], now);
    expect(() =>
      parseBackup(JSON.stringify({ ...b, words: [card, card] })),
    ).toThrow();
    expect(() =>
      parseBackup(JSON.stringify({ ...b, words: [{ ...card, dueAt: -1 }] })),
    ).toThrow();
  });
});

it("rejects imported card IDs that cannot be edited by normalized original word", () => {
  const b = createBackup([{ ...card, id: "custom-id" }], [], now);
  expect(() => parseBackup(JSON.stringify(b))).toThrow();
});

it("keeps dotted abbreviations and contractions as the clicked token", () => {
  expect(
    tokenize("Dr. Li lives in the U.S. He’s learning.")
      .filter((t) => t.word)
      .map((t) => t.text),
  ).toEqual(["Dr.", "Li", "lives", "in", "the", "U.S.", "He’s", "learning"]);
});
it("preserves optional dictionary attribution while keeping V0.1 metadata absent", () => {
  const sourced = {
    ...card,
    meaningOrigin: "dictionary" as const,
    dictionarySource: "Wiktionary / CC BY-SA 4.0",
  };
  expect(
    parseBackup(JSON.stringify(createBackup([sourced], [], now))).words[0],
  ).toEqual(sourced);
  expect(
    parseBackup(JSON.stringify(createBackup([card], [], now))).words[0],
  ).toEqual(card);
});
