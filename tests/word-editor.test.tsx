// @vitest-environment jsdom
import "fake-indexeddb/auto";
import { afterEach, expect, it } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  act,
} from "@testing-library/react";
import { WordEditor } from "../src/components/WordEditor";
import { LearningStore } from "../src/storage";
import { createBackup, parseBackup, type WordCard } from "../src/domain";
import type { DictionaryResult } from "../src/dictionary";
afterEach(cleanup);
const selection = {
  word: "hospital",
  sentence: "The hospital is nearby.",
  sourceTitle: "My reading",
};
const result: DictionaryResult = {
  query: "hospital",
  entries: [
    {
      word: "hospital",
      pos: "noun",
      phonetics: ["/ˈhɒs.pɪ.tl̩/"],
      senses: [{ gloss: "医院", tags: [], topics: [] }],
    },
  ],
  lemmas: [],
  expansions: [],
  contextMatched: false,
  contextNote: "请核对原句。",
};
const card: WordCard = {
  id: "hospital",
  original: "hospital",
  lemma: "hospital",
  meaning: "我的手动笔记",
  sentence: "I work at a hospital.",
  sourceTitle: "Old source",
  status: "learning",
  createdAt: 1,
  updatedAt: 2,
  dueAt: 3,
  reviews: 4,
};
it("automatically displays a sourced dictionary result and saves it without changing the selected source", async () => {
  const store = new LearningStore("editor-" + crypto.randomUUID());
  render(
    <WordEditor
      selection={selection}
      busy={false}
      lookup={async () => result}
      onSave={async (w) => {
        await store.saveWord(w);
        return true;
      }}
    />,
  );
  await waitFor(() =>
    expect(
      (screen.getByLabelText(/中文释义/) as HTMLTextAreaElement).value,
    ).toContain("医院"),
  );
  expect(screen.getByText("/ˈhɒs.pɪ.tl̩/")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "收藏到我的词库" }));
  await waitFor(async () =>
    expect((await store.getWords())[0]?.sentence).toBe(
      "The hospital is nearby.",
    ),
  );
  expect((await store.getWords())[0].meaningOrigin).toBe("dictionary");
});
it("never lets a late automatic lookup overwrite hand-edited meaning or lemma", async () => {
  let resolve!: (value: DictionaryResult) => void;
  render(
    <WordEditor
      selection={selection}
      busy={false}
      lookup={() =>
        new Promise((r) => {
          resolve = r;
        })
      }
      onSave={async () => true}
    />,
  );
  fireEvent.change(screen.getByLabelText(/中文释义/), {
    target: { value: "用户先写的释义" },
  });
  fireEvent.change(screen.getByLabelText(/词形 \/ 原形/), {
    target: { value: "my-lemma" },
  });
  await act(async () => resolve(result));
  expect((screen.getByLabelText(/中文释义/) as HTMLTextAreaElement).value).toBe(
    "用户先写的释义",
  );
  expect(
    (screen.getByLabelText(/词形 \/ 原形/) as HTMLInputElement).value,
  ).toBe("my-lemma");
});
it("ignores stale responses after switching the selected word", async () => {
  let resolve!: (value: DictionaryResult) => void;
  const app = render(
    <WordEditor
      key="hospital"
      selection={selection}
      busy={false}
      lookup={() =>
        new Promise((r) => {
          resolve = r;
        })
      }
      onSave={async () => true}
    />,
  );
  app.rerender(
    <WordEditor
      key="unknown"
      selection={{
        ...selection,
        word: "unknown",
        sentence: "An unknown word.",
      }}
      busy={false}
      lookup={async () => ({ ...result, query: "unknown", entries: [] })}
      onSave={async () => true}
    />,
  );
  await screen.findByText(/未收录可靠中文释义/);
  await act(async () => resolve(result));
  expect(screen.queryByText("医院")).toBeNull();
  expect((screen.getByLabelText(/中文释义/) as HTMLTextAreaElement).value).toBe(
    "",
  );
});
it("keeps old manual notes and source until the user explicitly adopts the new context", async () => {
  const store = new LearningStore("sources-" + crypto.randomUUID());
  await store.saveWord(card);
  render(
    <WordEditor
      selection={selection}
      existing={card}
      busy={false}
      lookup={async () => result}
      onSave={async (w) => {
        await store.saveWord(w);
        return true;
      }}
    />,
  );
  await screen.findByText("医院");
  expect((screen.getByLabelText(/中文释义/) as HTMLTextAreaElement).value).toBe(
    "我的手动笔记",
  );
  fireEvent.click(screen.getByRole("button", { name: "保存词卡修改" }));
  await waitFor(async () =>
    expect((await store.getWords())[0].meaningOrigin).toBe("manual"),
  );
  expect((await store.getWords())[0]).toMatchObject({
    sentence: "I work at a hospital.",
    sourceTitle: "Old source",
    reviews: 4,
  });
  fireEvent.click(
    screen.getByRole("checkbox", { name: /将收藏来源更新为当前句子/ }),
  );
  fireEvent.click(screen.getByRole("button", { name: "保存词卡修改" }));
  await waitFor(async () =>
    expect((await store.getWords())[0].sentence).toBe(selection.sentence),
  );
  expect((await store.getWords())[0].sourceTitle).toBe(selection.sourceTitle);
});
it("still round trips an unmodified V0.1 word card", () => {
  const backup = createBackup([card], [], 10);
  expect(parseBackup(JSON.stringify(backup)).words[0]).toEqual(card);
});

it('preserves an unsaved manual draft when collapsing and expanding the panel',async()=>{
 const {WordPanel}=await import('../src/components/WordPanel');
 render(<WordPanel selection={selection} existing={card} busy={false} onSave={async()=>true} onClose={()=>{}}/>);
 await screen.findByText(/本地词典加载失败/);
 fireEvent.change(screen.getByLabelText(/中文释义/),{target:{value:'尚未保存的手动笔记'}});
 fireEvent.change(screen.getByLabelText(/词形 \/ 原形/),{target:{value:'my-draft'}});
 fireEvent.click(screen.getByRole('button',{name:'收起学习面板'}));
 fireEvent.click(screen.getByRole('button',{name:'展开迷你学习卡'}));
 fireEvent.click(screen.getByRole('button',{name:'展开完整学习'}));
 expect((screen.getByLabelText(/中文释义/) as HTMLTextAreaElement).value).toBe('尚未保存的手动笔记');
 expect((screen.getByLabelText(/词形 \/ 原形/) as HTMLInputElement).value).toBe('my-draft');
});
