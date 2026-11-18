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
  expect(screen.queryByText("/ˈhɒs.pɪ.tl̩/")).toBeNull(); // Unscoped IPA is in Settings, never passed off as US/GB.
  expect(result.entries[0].phonetics).toEqual(["/ˈhɒs.pɪ.tl̩/"]);
  fireEvent.click(screen.getByRole("button", { name: "收藏到词库" }));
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
  fireEvent.click(screen.getByRole("button", { name: "保存修改" }));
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
  fireEvent.click(screen.getByRole("button", { name: "保存修改" }));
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
it('keeps polysemy candidates and saves an explicitly edited meaning without restoring sense-use controls',async()=>{
 const store=new LearningStore('choice-'+crypto.randomUUID());const source='https://zh.wiktionary.org/w/index.php?title=fixture&oldid=1';
 const data={...result,query:'fixture',entries:[{word:'fixture',pos:'adj',sourceUrl:source,phonetics:[],senses:[{gloss:'细微的',tags:[],topics:[]}]},{word:'fixture',pos:'noun',phonetics:[],senses:[{gloss:'时间单位',tags:[],topics:[]}]}]};const snapshot=JSON.stringify(data);
 const chosen={...selection,word:'fixture',sentence:'A fixture distinction.'};
 const view=render(<WordEditor selection={chosen} busy={false} lookup={async()=>data} detailsLookup={async()=>({query:'fixture',entries:[],lemmas:[]})} onSave={async w=>{await store.saveWord(w);return true;}}/>);
 await screen.findByText('细微的');expect(screen.queryByRole('button',{name:/填入释义/})).toBeNull();fireEvent.change(screen.getByLabelText(/中文释义/),{target:{value:'adj. 细微的'}});
 fireEvent.click(screen.getByRole('button',{name:'收藏到词库'}));await waitFor(async()=>expect((await store.getWords())[0]?.meaning).toBe('adj. 细微的'));
 const saved=(await store.getWords())[0];expect(saved.sentence).toBe(chosen.sentence);expect(saved.dictionarySource).toBeUndefined();expect(saved.meaningOrigin).toBe('manual');expect(JSON.stringify(data)).toBe(snapshot);
 view.unmount();render(<WordEditor selection={chosen} existing={saved} busy={false} lookup={async()=>data} detailsLookup={async()=>({query:'fixture',entries:[],lemmas:[]})} onSave={async()=>true}/>);expect((screen.getByLabelText(/中文释义/)as HTMLTextAreaElement).value).toBe('adj. 细微的');
 const backup=parseBackup(JSON.stringify(createBackup([saved],[])));expect(backup.words[0].meaningOrigin).toBe('manual');expect(backup.words[0].meaning).toBe('adj. 细微的');
});
it('preserves a manually edited POS when two legal candidates have the same Chinese gloss',async()=>{
 let saved:WordCard|undefined;const data={...result,entries:['noun','verb'].map(pos=>({word:'hospital',pos,phonetics:[],senses:[{gloss:'共同义',tags:[],topics:[]}]}))};
 render(<WordEditor selection={selection} busy={false} lookup={async()=>data} detailsLookup={async()=>({query:'hospital',entries:[],lemmas:[]})} onSave={async w=>{saved=w;return true;}}/>);
 await screen.findAllByText('共同义');expect(screen.getByText('n.')).toBeTruthy();expect(screen.getByText('v.')).toBeTruthy();fireEvent.change(screen.getByLabelText(/中文释义/),{target:{value:'v. 共同义'}});fireEvent.click(screen.getByRole('button',{name:'收藏到词库'}));await waitFor(()=>expect(saved?.meaning).toBe('v. 共同义'));
});
it('keeps every available source when saving the general candidate list without a unique choice',async()=>{
 let saved:WordCard|undefined;const data={...result,entries:[{...result.entries[0],sourceUrl:'https://zh.wiktionary.org/a'},{...result.entries[0],sourceUrl:'https://en.wiktionary.org/b',senses:[{gloss:'另一义',tags:[],topics:[]}]}]};
 render(<WordEditor selection={selection} busy={false} lookup={async()=>data} detailsLookup={async()=>({query:'hospital',entries:[],lemmas:[]})} onSave={async w=>{saved=w;return true;}}/>);await screen.findByText('另一义');fireEvent.click(screen.getByRole('button',{name:'收藏到词库'}));await waitFor(()=>expect(saved?.dictionarySource).toContain('https://en.wiktionary.org/b'));expect(saved?.dictionarySource).toContain('https://zh.wiktionary.org/a');
});
it('does not turn a rough grammar hint into a determined pronunciation',async()=>{
 const data={...result,query:'span',entries:[{word:'span',pos:'noun',phonetics:[],senses:[{gloss:'时间单位',tags:[],topics:[]}]},{word:'span',pos:'adj',phonetics:[],senses:[{gloss:'细微的',tags:[],topics:[]}]}]};const entries=['noun','adj'].map((pos,i)=>({word:'span',pos,source:'simple' as const,pronunciations:[{ipa:i?'/adj/':'/noun/',accent:'us' as const,source:'simple',tags:[]}],forms:[],related:[],senses:[]}));
 render(<WordEditor selection={{...selection,word:'span',sentence:'A span ago.'}} busy={false} lookup={async()=>data} detailsLookup={async()=>({query:'span',entries,lemmas:[]})} onSave={async()=>true}/>);
 await screen.findByText('时间单位');expect(screen.getByRole('button',{name:/span 的美音/}).getAttribute('data-pronunciation-state')).toBe('unconfirmed');expect(screen.getByRole('button',{name:/span 的美音/}).parentElement?.textContent).toContain('/noun/');fireEvent.change(screen.getByLabelText(/中文释义/),{target:{value:'n. 时间单位'}});expect(screen.getByRole('button',{name:/span 的美音/}).parentElement?.textContent).toContain('/noun/');
});
