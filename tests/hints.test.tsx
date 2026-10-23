// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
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
  expect(screen.getByRole("tooltip").textContent).toMatch(/动词.*去/);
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
  expect(screen.getByRole("button", { name: "展开学习面板" })).toBeTruthy();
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
  expect(screen.getByRole("button", { name: "展开学习面板" })).toBeTruthy();
});
