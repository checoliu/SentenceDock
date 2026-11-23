// @vitest-environment jsdom
import "fake-indexeddb/auto";
import "./dialog-test-support";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { Reader } from "../src/components/Reader";
import App from "../src/App";
import { LearningStore, learningStore } from "../src/storage";
import type { LearningDocument } from "../src/domain";
beforeEach(() => {
  vi.spyOn(window, "scrollTo").mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
describe("real learning interactions", () => {
  it("creates a new material without overwriting the open material", async () => {
    const store = new LearningStore("ui-" + crypto.randomUUID());
    const original: LearningDocument = {
      id: "old",
      title: "First reading",
      text: "Original sentence.",
      kind: "text",
      createdAt: 1,
      updatedAt: 1,
    };
    await store.saveDocument(original);
    render(
      <Reader
        documents={[original]}
        current={original}
        words={[]}
        busy={false}
        onDocument={() => {}}
        onSelect={() => {}}
        onSave={async (title, text, id) => {
          await store.saveDocument({
            id: id ?? "new",
            title,
            text,
            kind: "text",
            createdAt: 2,
            updatedAt: 2,
          });
          return true;
        }}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "新建材料" }));
    fireEvent.change(screen.getByLabelText(/材料标题/), {
      target: { value: "Second reading" },
    });
    fireEvent.change(screen.getByLabelText("英语文本"), {
      target: { value: "A second sentence." },
    });
    fireEvent.click(screen.getByRole("button", { name: "开始阅读" }));
    await waitFor(async () =>
      expect(await store.getDocuments()).toHaveLength(2),
    );
    expect((await store.getDocuments()).find((d) => d.id === "old")?.text).toBe(
      "Original sentence.",
    );
  });
  it("saves a word with meaning, survives remount, searches, reviews and deletes it", async () => {
    let app = render(<App />);
    await screen.findByLabelText("英语文本");
    fireEvent.change(screen.getByLabelText(/材料标题/), {
      target: { value: "Test reading" },
    });
    fireEvent.change(screen.getByLabelText("英语文本"), {
      target: { value: "Curiosity opens doors." },
    });
    fireEvent.click(screen.getByRole("button", { name: "开始阅读" }));
    fireEvent.click(
      await screen.findByRole("button", { name: "学习单词 Curiosity" }),
    );
    // The panel header reflects the in-flight reading save that also guards
    // the footer action, even before the selected word has finished loading.
    await waitFor(() => expect(screen.getByRole<HTMLButtonElement>("button", {name:"展开单词学习面板"}).disabled).toBe(false));
    fireEvent.click(screen.getByRole("button", {name:"展开完整词卡"}));
    fireEvent.change(await screen.findByLabelText(/中文释义/), {
      target: { value: "好奇心" },
    });
    // The source document transaction must finish before the globally disabled save action is available.
    await waitFor(()=>expect((screen.getByRole('button',{name:'收藏到词库'}) as HTMLButtonElement).disabled).toBe(false));
    fireEvent.click(screen.getByRole("button", { name: "收藏到词库" }));
    await waitFor(async () =>
      expect((await learningStore.getWords())[0]?.meaning).toBe("好奇心"),
    );
    app.unmount();
    app = render(<App />);
    fireEvent.click(await screen.findByRole("button", { name: /我的词库/ }));
    await screen.findByText("好奇心");
    fireEvent.change(screen.getByRole("textbox", { name: "搜索词库" }), {
      target: { value: "好奇" },
    });
    expect(screen.getByRole("button", { name: "Curiosity" })).toBeTruthy();
    fireEvent.change(screen.getByRole("textbox", { name: "搜索词库" }), {
      target: { value: "absent" },
    });
    expect(screen.getByText("没有找到匹配的单词")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /每日复习/ }));
    fireEvent.click(screen.getByRole("button", { name: /查看我的释义/ }));
    expect(screen.getByText("好奇心")).toBeTruthy();
    fireEvent.click(
      screen.getByRole("button", { name: /已掌握.*移出复习队列/ }),
    );
    await screen.findByText("暂无到期复习");
    expect((await learningStore.getWords())[0].status).toBe("mastered");
    fireEvent.click(screen.getByRole("button", { name: /我的词库/ }));
    fireEvent.click(screen.getByRole("button", { name: "删除 Curiosity" }));
    fireEvent.click(screen.getByRole("button", { name: "确认删除" }));
    await screen.findByRole("heading", { name: "词库为空" });
    expect(await learningStore.getWords()).toHaveLength(0);
    app.unmount();
  });
});

it("refreshes the currently open material after importing a newer version", async () => {
  const timestamp = Date.now() + 1000;
  const doc: LearningDocument = {
    id: "active-import-test",
    title: "Before import",
    text: "Original content.",
    kind: "text",
    createdAt: timestamp,
    updatedAt: timestamp,
  };
  await learningStore.saveDocument(doc);
  render(<App />);
  await screen.findByRole("heading", { name: "Before import" });
  fireEvent.click(screen.getByRole("button", { name: "数据与设置" }));
  const file = new File(["backup"], "backup.json", {
    type: "application/json",
  });
  Object.defineProperty(file, "text", {
    value: async () =>
      JSON.stringify({
        version: 1,
        exportedAt: timestamp + 1,
        words: [],
        documents: [
          {
            ...doc,
            title: "After import",
            text: "Updated content.",
            updatedAt: timestamp + 1,
          },
        ],
      }),
  });
  fireEvent.change(document.querySelector('input[type="file"]')!, {
    target: { files: [file] },
  });
  await screen.findByText("备份已校验，等待你确认");
  fireEvent.click(screen.getByRole("button", { name: "确认合并导入" }));
  await screen.findByText("备份已合并到本机");
  fireEvent.click(screen.getByRole("button", { name: "阅读空间" }));
  await screen.findByRole("heading", { name: "After import" });
  fireEvent.click(screen.getByRole("button", { name: "编辑文本" }));
  fireEvent.click(screen.getByRole("button", { name: "开始阅读" }));
  await waitFor(async () =>
    expect(
      (await learningStore.getDocuments()).find((d) => d.id === doc.id)?.text,
    ).toBe("Updated content."),
  );
});
it('returns to the same reading position after visiting another page without keeping audio components mounted',async()=>{
 const now=Date.now();await learningStore.saveDocument({id:'position-memory',title:'Position memory',text:'A readable sentence. Another useful sentence.',kind:'text',createdAt:now,updatedAt:now});
 let position=0;const descriptor=Object.getOwnPropertyDescriptor(window,'scrollY');Object.defineProperty(window,'scrollY',{configurable:true,get:()=>position});vi.mocked(window.scrollTo).mockImplementation((first?:number|ScrollToOptions,second?:number)=>{position=typeof first==='object'?first.top??position:second??position;});
 try{render(<App/>);await screen.findByRole('heading',{name:'Position memory'});position=360;fireEvent.click(screen.getByRole('button',{name:'数据与设置'}));await screen.findByRole('heading',{name:'数据与设置'});fireEvent.click(screen.getByRole('button',{name:'阅读空间'}));await screen.findByRole('heading',{name:'Position memory'});expect(position).toBe(360);}finally{if(descriptor)Object.defineProperty(window,'scrollY',descriptor);}
});
