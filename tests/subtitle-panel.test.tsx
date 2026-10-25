// @vitest-environment jsdom
import "fake-indexeddb/auto";
import { afterEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { WordPanel } from "../src/components/WordPanel";
import { createDictionary } from "../src/dictionary";
import { LearningStore } from "../src/storage";
// @ts-expect-error Test-only Node I/O; application TypeScript targets browser APIs.
import { readFile } from "node:fs/promises";
// Real lookup data and IndexedDB; browser media/OCR is covered separately at its boundary.
const dictionary = createDictionary(async (name) =>
  JSON.parse(
    await readFile(
      new URL("../public/dictionary/" + name, import.meta.url),
      "utf8",
    ),
  ),
);
vi.mock("../src/dictionary", async (original) => ({
  ...(await original<typeof import("../src/dictionary")>()),
  lookupWord: (word: string, sentence: string) =>
    dictionary.lookup(word, sentence),
}));
afterEach(cleanup);
it("only permits frozen subtitle words and supplies the exact containing sentence and explicit source", () => {
  const onSelect = vi.fn();
  const props = {
    selection: null,
    busy: false,
    onSave: async () => true,
    onClose: () => {},
    onSubtitleSelect: onSelect,
  };
  const app = render(
    <WordPanel
      {...props}
      subtitle={{
        text: "She went to the hospital. Children are running.",
        frozen: false,
        sourceTitle: "Shared lesson",
      }}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "展开迷你学习卡" }));
  const live = screen.getByRole("button", { name: "学习字幕单词 hospital" });
  expect((live as HTMLButtonElement).disabled).toBe(true);
  fireEvent.click(live);
  expect(onSelect).not.toHaveBeenCalled();
  app.rerender(
    <WordPanel
      {...props}
      subtitle={{
        text: "She went to the hospital. Children are running.",
        frozen: true,
        sourceTitle: "Shared lesson",
      }}
    />,
  );
  fireEvent.click(
    screen.getByRole("button", { name: "学习字幕单词 hospital" }),
  );
  expect(onSelect).toHaveBeenCalledWith({
    word: "hospital",
    sentence: "She went to the hospital.",
    sourceTitle: "Shared lesson",
  });
});
it("saves a frozen corrected subtitle through the existing dictionary card without storing other sentence text", async () => {
  const store = new LearningStore("ocr-panel-" + crypto.randomUUID());
  function Host() {
    const [selection, setSelection] = requireReact.useState<any>(null);
    return (
      <WordPanel
        selection={selection}
        busy={false}
        onSave={async (w) => {
          await store.saveWord(w);
          return true;
        }}
        onClose={() => setSelection(null)}
        onSubtitleSelect={setSelection}
        subtitle={{
          text: "The hospital is nearby. We can walk.",
          frozen: true,
          sourceTitle: "My subtitle session",
        }}
      />
    );
  }
  render(<Host />);
  fireEvent.click(screen.getByRole("button", { name: "展开迷你学习卡" }));
  fireEvent.click(
    screen.getByRole("button", { name: "学习字幕单词 hospital" }),
  );
  await waitFor(() =>
    expect(
      (screen.getByLabelText(/中文释义/) as HTMLTextAreaElement).value,
    ).toContain("医院"),
  );
  fireEvent.click(screen.getByRole("button", { name: "收藏到我的词库" }));
  await waitFor(async () =>
    expect((await store.getWords())[0]?.sentence).toBe(
      "The hospital is nearby.",
    ),
  );
  expect((await store.getWords())[0]).toMatchObject({
    id: "hospital",
    lemma: "hospital",
    sourceTitle: "My subtitle session",
    meaningOrigin: "dictionary",
  });
});
import * as requireReact from "react";
