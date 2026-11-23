// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import {createPortal} from "react-dom";
import { Hint, HelpTip } from "../src/components/Hint";
import { WordButton } from "../src/components/WordButton";
import { WordPanel } from "../src/components/WordPanel";
import type { DictionaryResult } from "../src/dictionary";
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});
const dictionary: DictionaryResult = {
  query: "went",
  entries: [
    {
      word: "go",
      pos: "verb",
      phonetics: [],
      senses: [{ gloss: "去", tags: [], topics: [] }],
    },
  ],
  lemmas: ["go"],
  expansions: [],
  contextMatched: false,
  contextNote: "候选",
};
it("delays a hint by 700ms and closes immediately on pointer leave", async () => {
  vi.useFakeTimers();
  render(
    <Hint content="功能说明">
      <button>操作</button>
    </Hint>,
  );
  const button = screen.getByRole("button", { name: "操作" });
  fireEvent.pointerEnter(button);
  await act(() => vi.advanceTimersByTimeAsync(699));
  expect(screen.queryByRole("tooltip")).toBeNull();
  await act(() => vi.advanceTimersByTimeAsync(1));
  expect(screen.getByRole("tooltip").textContent).toBe("功能说明");
  fireEvent.pointerLeave(button);
  expect(screen.queryByRole("tooltip")).toBeNull();
});
it("cancels pending hover, supports focus description and Escape without losing focus", async () => {
  vi.useFakeTimers();
  render(
    <Hint content="键盘说明">
      <button>操作</button>
    </Hint>,
  );
  const button = screen.getByRole("button");
  fireEvent.pointerEnter(button);
  fireEvent.pointerLeave(button);
  await act(() => vi.advanceTimersByTimeAsync(800));
  expect(screen.queryByRole("tooltip")).toBeNull();
  act(() => button.focus());
  await act(() => vi.advanceTimersByTimeAsync(700));
  expect(button.getAttribute("aria-describedby")).toBe(
    screen.getByRole("tooltip").id,
  );
  fireEvent.keyDown(button, { key: "Escape" });
  expect(screen.queryByRole("tooltip")).toBeNull();
  expect(document.activeElement).toBe(button);
  fireEvent.blur(button);
  await act(() => vi.advanceTimersByTimeAsync(800));
  expect(screen.queryByRole("tooltip")).toBeNull();
});
it("allows tap/click help and dismisses on outside pointer down", () => {
  render(<HelpTip label="冻结说明">冻结不会停止共享。</HelpTip>);
  const button = screen.getByRole("button", { name: "冻结说明" });
  fireEvent.click(button);
  expect(screen.getByRole("tooltip").textContent).toContain("冻结不会");
  expect(button.getAttribute("aria-expanded")).toBe("true");
  fireEvent.pointerDown(document.body);
  expect(screen.queryByRole("tooltip")).toBeNull();
  fireEvent.click(button);
  fireEvent.click(button);
  expect(screen.queryByRole("tooltip")).toBeNull();
});
it("only queries the dictionary after the delay and keeps click as the full-card action", async () => {
  vi.useFakeTimers();
  const lookup = vi.fn(async () => dictionary),
    onClick = vi.fn();
  render(
    <WordButton
      word="went"
      sentence="She went home."
      lookup={lookup}
      onClick={onClick}
    >
      went
    </WordButton>,
  );
  const button = screen.getByRole("button", { name: "went" });
  fireEvent.pointerEnter(button);
  await act(() => vi.advanceTimersByTimeAsync(699));
  expect(lookup).not.toHaveBeenCalled();
  await act(() => vi.advanceTimersByTimeAsync(1));
  expect(lookup).toHaveBeenCalledWith("went", "She went home.");
  expect(screen.getByRole("tooltip").textContent).toMatch(/v\..*去/);
  expect(screen.getByRole("tooltip").textContent).toContain("go");
  fireEvent.click(button);
  expect(onClick).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole("tooltip")).toBeNull();
});
it("prefers the saved manual meaning and preserves touch click with no hover", async () => {
  vi.useFakeTimers();
  const onClick = vi.fn();
  render(
    <WordButton
      word="went"
      sentence="She went home."
      saved={{ meaning: "我的释义", lemma: "go" }}
      lookup={async () => dictionary}
      onClick={onClick}
    >
      went
    </WordButton>,
  );
  const button = screen.getByRole("button");
  fireEvent.focus(button);
  await act(() => vi.advanceTimersByTimeAsync(700));
  expect(screen.getByRole("tooltip").textContent).toContain("我的释义");
  fireEvent.blur(button);
  fireEvent.click(button);
  expect(onClick).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole("tooltip")).toBeNull();
});
it("does not show a late dictionary result after the pointer leaves", async () => {
  vi.useFakeTimers();
  let resolve!: (r: DictionaryResult) => void;
  render(
    <WordButton
      word="went"
      sentence="She went home."
      lookup={() =>
        new Promise((r) => {
          resolve = r;
        })
      }
    >
      went
    </WordButton>,
  );
  const button = screen.getByRole("button");
  fireEvent.pointerEnter(button);
  await act(() => vi.advanceTimersByTimeAsync(700));
  fireEvent.pointerLeave(button);
  await act(async () => resolve(dictionary));
  expect(screen.queryByRole("tooltip")).toBeNull();
});
it("starts an empty desktop panel collapsed, opens a selected card and collapses when it closes", () => {
  Object.defineProperty(window, "innerWidth", {
    value: 1440,
    configurable: true,
  });
  const props = { busy: false, onSave: async () => true, onClose: () => {} };
  const app = render(<WordPanel {...props} selection={null} />);
  expect(screen.getByRole("button", { name: "展开迷你学习卡" })).toBeTruthy();
  app.rerender(
    <WordPanel
      {...props}
      selection={{
        word: "zzunknown",
        sentence: "An unknown word.",
        sourceTitle: "Test",
      }}
    />,
  );
  expect(screen.getByRole("button", { name: "收起学习面板" })).toBeTruthy();
  app.rerender(<WordPanel {...props} selection={null} />);
  expect(screen.getByRole("button", { name: "展开迷你学习卡" })).toBeTruthy();
});
it("cancels a pending hint when scrolling before the delay expires", async () => {
  vi.useFakeTimers();
  render(
    <Hint content="说明">
      <button>操作</button>
    </Hint>,
  );
  fireEvent.pointerEnter(screen.getByRole("button"));
  fireEvent.scroll(window);
  await act(() => vi.advanceTimersByTimeAsync(700));
  expect(screen.queryByRole("tooltip")).toBeNull();
});
it("keeps one short dictionary definition and also caps long manual notes", async () => {
  vi.useFakeTimers();
  const long = "很长的中文释义".repeat(30);
  const data = {
    ...dictionary,
    entries: [
      {
        ...dictionary.entries[0],
        senses: [
          { gloss: long, tags: [], topics: [] },
          { gloss: "不应出现在简略预览", tags: [], topics: [] },
        ],
      },
    ],
  };
  const app = render(
    <WordButton word="went" sentence="She went home." lookup={async () => data}>
      went
    </WordButton>,
  );
  fireEvent.focus(screen.getByRole("button"));
  await act(() => vi.advanceTimersByTimeAsync(700));
  expect(
    screen.getByRole("tooltip").querySelector("p")!.textContent!.length,
  ).toBeLessThanOrEqual(80);
  expect(screen.getByRole("tooltip").textContent).not.toContain(
    "不应出现在简略预览",
  );
  app.unmount();
  render(
    <WordButton
      word="went"
      sentence="She went home."
      saved={{ meaning: long, lemma: "go" }}
      lookup={async () => dictionary}
    >
      went
    </WordButton>,
  );
  fireEvent.focus(screen.getByRole("button"));
  await act(() => vi.advanceTimersByTimeAsync(700));
  expect(
    screen.getByRole("tooltip").querySelector("p")!.textContent!.length,
  ).toBeLessThanOrEqual(80);
});
it("keeps the hint inside a narrow viewport and flips below a top-edge trigger", async () => {
  vi.useFakeTimers();
  const width = window.innerWidth,
    height = window.innerHeight;
  Object.defineProperty(window, "innerWidth", {
    value: 390,
    configurable: true,
  });
  Object.defineProperty(window, "innerHeight", {
    value: 844,
    configurable: true,
  });
  const geometry = vi
    .spyOn(HTMLElement.prototype, "getBoundingClientRect")
    .mockImplementation(function (this: HTMLElement) {
      return this.classList.contains("hint-bubble")
        ? {
            left: 0,
            top: 0,
            width: 280,
            height: 100,
            right: 280,
            bottom: 100,
            x: 0,
            y: 0,
            toJSON: () => ({}),
          }
        : {
            left: 350,
            top: 5,
            width: 30,
            height: 20,
            right: 380,
            bottom: 25,
            x: 350,
            y: 5,
            toJSON: () => ({}),
          };
    });
  try {
    render(
      <Hint content="边缘说明">
        <button>操作</button>
      </Hint>,
    );
    fireEvent.focus(screen.getByRole("button"));
    await act(() => vi.advanceTimersByTimeAsync(700));
    const bubble = screen.getByRole("tooltip");
    expect(bubble.style.left).toBe("98px");
    expect(bubble.style.top).toBe("35px");
  } finally {
    geometry.mockRestore();
    Object.defineProperty(window, "innerWidth", {
      value: width,
      configurable: true,
    });
    Object.defineProperty(window, "innerHeight", {
      value: height,
      configurable: true,
    });
  }
});
it("does not open a hover preview on touch but keeps the direct full-card action", async () => {
  vi.useFakeTimers();
  const lookup = vi.fn(async () => dictionary),
    onClick = vi.fn();
  render(
    <WordButton
      word="went"
      sentence="She went home."
      lookup={lookup}
      onClick={onClick}
    >
      went
    </WordButton>,
  );
  const button = screen.getByRole("button");
  for (const type of ["pointerover", "pointerdown"]) {
    const event = new Event(type, { bubbles: true });
    Object.defineProperty(event, "pointerType", { value: "touch" });
    fireEvent(button, event);
  }
  fireEvent.focus(button);
  await act(() => vi.advanceTimersByTimeAsync(1000));
  expect(screen.queryByRole("tooltip")).toBeNull();
  expect(lookup).not.toHaveBeenCalled();
  fireEvent.click(button);
  expect(onClick).toHaveBeenCalledTimes(1);
});
it("keeps touch help visible until another tap and does not require hover", () => {
  render(<HelpTip label="触屏说明">操作说明</HelpTip>);
  const button = screen.getByRole("button");
  const event = new Event("pointerdown", { bubbles: true });
  Object.defineProperty(event, "pointerType", { value: "touch" });
  fireEvent(button, event);
  fireEvent.click(button);
  const leave = new Event("pointerout", { bubbles: true });
  Object.defineProperty(leave, "pointerType", { value: "touch" });
  fireEvent(button, leave);
  expect(screen.getByRole("tooltip").textContent).toBe("操作说明");
  fireEvent.click(button);
  expect(screen.queryByRole("tooltip")).toBeNull();
});

it('keeps tooltip portal and dismissal events in the owning document',()=>{
 vi.useFakeTimers();const frame=document.createElement('iframe');document.body.append(frame);const foreign=frame.contentDocument!;
 const view=render(createPortal(<Hint content="own document meaning"><button>foreign word</button></Hint>,foreign.body));
 fireEvent.focus(within(foreign.body).getByRole('button',{name:'foreign word'}));act(()=>vi.advanceTimersByTime(700));
 expect(within(foreign.body).getByRole('tooltip').textContent).toBe('own document meaning');expect(document.body.querySelector('[role="tooltip"]')).toBeNull();
 fireEvent.pointerDown(foreign.body);expect(within(foreign.body).queryByRole('tooltip')).toBeNull();view.unmount();frame.remove();
});
it('uses the same grammatical ranking as the full card instead of raw dictionary order',async()=>{
 vi.useFakeTimers();const sense=(gloss:string)=>({gloss,tags:[],topics:[]});const data={query:'record',entries:[{word:'record',pos:'noun',phonetics:[],senses:[sense('记录')]},{word:'record',pos:'verb',phonetics:[],senses:[sense('录制')]}],lemmas:[],expansions:[],contextMatched:false,contextNote:''};
 render(<WordButton word="record" sentence="We record music." lookup={async()=>data} detailsLookup={async()=>({query:'record',entries:[],lemmas:[]})}/>);fireEvent.focus(screen.getByRole('button'));await act(()=>vi.advanceTimersByTimeAsync(700));expect(screen.getByRole('tooltip').textContent).toMatch(/v\..*录制/);
});

it('a closed tooltip does not swallow Escape intended for its containing subtitle card',()=>{const close=vi.fn();render(<div onKeyDown={e=>{if(e.key==='Escape')close();}}><Hint content="说明"><button>字幕词</button></Hint></div>);fireEvent.click(screen.getByRole('button',{name:'字幕词'}));fireEvent.keyDown(screen.getByRole('button',{name:'字幕词'}),{key:'Escape'});expect(close).toHaveBeenCalledOnce();});

it("cancels a pending tooltip without intercepting Escape meant for its parent", () => {
  vi.useFakeTimers();
  const close = vi.fn();
  render(<div onKeyDown={close}><Hint content="字幕说明"><button>字幕词</button></Hint></div>);
  const word = screen.getByRole("button", { name: "字幕词" });
  act(() => word.focus());
  expect(screen.queryByRole("tooltip")).toBeNull();
  fireEvent.keyDown(word, { key: "Escape" });
  expect(close).toHaveBeenCalledOnce();
  act(() => vi.advanceTimersByTime(700));
  expect(screen.queryByRole("tooltip")).toBeNull();
});
