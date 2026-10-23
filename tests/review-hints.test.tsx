// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { Review } from "../src/components/Review";
import type { WordCard } from "../src/domain";
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});
it("does not reveal the answer through hovering before the user reveals it", async () => {
  vi.useFakeTimers();
  const word: WordCard = {
    id: "hospital",
    original: "hospital",
    lemma: "hospital",
    meaning: "用户复习答案",
    sentence: "The hospital is nearby.",
    sourceTitle: "Test",
    status: "new",
    reviews: 0,
    dueAt: 1,
    createdAt: 1,
    updatedAt: 1,
  };
  render(
    <Review
      queue={[word]}
      words={[word]}
      busy={false}
      onReview={async () => {}}
      onRead={() => {}}
    />,
  );
  fireEvent.pointerEnter(screen.getByText("hospital", { exact: true }));
  await act(() => vi.advanceTimersByTimeAsync(1000));
  expect(screen.queryByRole("tooltip")).toBeNull();
  expect(screen.queryByText("用户复习答案")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: /查看我的释义/ }));
  expect(screen.getByText("用户复习答案")).toBeTruthy();
});
