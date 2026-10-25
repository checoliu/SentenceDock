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
import App from "../src/App";
import type { CaptureDependencies } from "../src/capture";
let deps: CaptureDependencies;
vi.mock("../src/capture-browser", () => ({
  configureCaptureIdentity: () => {},
  browserCapture: () => deps,
}));
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
it("keeps frozen correction when clicking the already-active capture navigation", async () => {
  vi.spyOn(window, "scrollTo").mockImplementation(() => {});
  const track = {
    stop: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
  };
  const stream = {
    getTracks: () => [track],
    getVideoTracks: () => [track],
  } as unknown as MediaStream;
  deps = {
    request: async () => stream,
    attach: async () => {},
    detach: () => {},
    createOcr: async () => ({
      recognize: async () => ({
        text: "She went to the hospital.",
        confidence: 95,
      }),
      terminate: async () => {},
    }),
    frame: () => ({ image: {} as HTMLCanvasElement, black: false }),
    isSelf: () => false,
  };
  render(<App />);
  await waitFor(() =>
    expect(screen.queryByText("正在打开你的本地学习空间…")).toBeNull(),
  );
  fireEvent.click(screen.getByRole("button", { name: "字幕学习" }));
  fireEvent.click(screen.getByRole("button", { name: "开始共享画面" }));
  await waitFor(() =>
    expect(screen.getByRole("button", { name: "冻结当前字幕" })).toBeTruthy(),
  );
  await screen.findByText("She went to the hospital.");
  fireEvent.click(screen.getByRole("button", {name:"冻结当前字幕"}));
  fireEvent.click(screen.getByRole("button", {name:"字幕学习"}));
  expect(screen.getByRole("button",{name:"恢复实时识别"})).toBeTruthy();
  fireEvent.click(screen.getByRole("button",{name:"前往阅读空间 · 字幕摘录"}));
  fireEvent.click(await screen.findByRole("button",{name:"She went to the hospital."}));
  fireEvent.click(screen.getByRole("button",{name:"校正"}));
  fireEvent.change(screen.getByLabelText("校正历史句子"),{target:{value:"The hospital is nearby."}});
  fireEvent.click(screen.getByRole("button",{name:"保存校正"}));
  expect((screen.getByRole("button",{name:"学习字幕单词 hospital"}) as HTMLButtonElement).disabled).toBe(false);
});
