import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import { LearningStore } from "../src/storage";
import { createBackup, type WordCard } from "../src/domain";
let store: LearningStore;
const now = 1792742400000;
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
beforeEach(() => {
  store = new LearningStore("test-" + crypto.randomUUID());
});
describe("IndexedDB learning store", () => {
  it("saves, queries, updates and deletes a word", async () => {
    await store.saveWord(card);
    expect((await store.getWords())[0].meaning).toBe("你好");
    await store.saveWord({ ...card, status: "learning", reviews: 1 });
    expect(await store.getWords()).toHaveLength(1);
    expect((await store.getWords())[0].status).toBe("learning");
    await store.deleteWord("hello");
    expect(await store.getWords()).toEqual([]);
  });
  it("retains words and documents across connections", async () => {
    await store.saveWord(card);
    await store.saveDocument({
      id: "doc",
      title: "My article",
      text: "Hello world.",
      createdAt: now,
      updatedAt: now,
      kind: "text",
    });
    const reopened = new LearningStore(store.name);
    expect(await reopened.getWords()).toHaveLength(1);
    expect((await reopened.getDocuments())[0].text).toBe("Hello world.");
  });
  it("merges backups without deleting unrelated data and keeps newer edits", async () => {
    await store.saveWord({
      ...card,
      meaning: "本地新编辑",
      updatedAt: now + 100,
    });
    await store.importBackup(
      createBackup(
        [card, { ...card, id: "world", original: "World" }],
        [],
        now,
      ),
    );
    expect(await store.getWords()).toHaveLength(2);
    expect(
      (await store.getWords()).find((w) => w.id === "hello")?.meaning,
    ).toBe("本地新编辑");
  });
  it("rejects invalid imports without partial writes", async () => {
    await store.saveWord(card);
    await expect(
      store.importBackup({
        version: 1,
        words: [
          { ...card, id: "another" },
          { ...card, id: "bad", status: "bad" },
        ],
        documents: [],
        exportedAt: now,
      }),
    ).rejects.toThrow();
    expect(await store.getWords()).toEqual([card]);
  });
});

describe("recoverable backup limits", () => {
  it("rejects a merge that would make the local export impossible to restore", async () => {
    const documents = Array.from({ length: 500 }, (_, i) => ({
      id: "doc-" + i,
      title: "Reading " + i,
      text: "A sentence.",
      kind: "text" as const,
      createdAt: now,
      updatedAt: now,
    }));
    await store.importBackup(createBackup([], documents, now));
    await expect(
      store.importBackup(
        createBackup([], [{ ...documents[0], id: "overflow" }], now),
      ),
    ).rejects.toThrow();
    expect(await store.getDocuments()).toHaveLength(500);
  });
  it("rejects oversized merged data atomically even when each import is small enough", async () => {
    const documents = Array.from({ length: 60 }, (_, i) => ({
      id: "large-" + i,
      title: "Reading " + i,
      text: "x".repeat(100000),
      kind: "text" as const,
      createdAt: now,
      updatedAt: now,
    }));
    await store.importBackup(createBackup([], documents, now));
    const others = documents.map((d) => ({ ...d, id: "other-" + d.id }));
    await expect(
      store.importBackup(createBackup([], others, now)),
    ).rejects.toThrow();
    expect(await store.getDocuments()).toHaveLength(60);
  });
});
