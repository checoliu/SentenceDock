// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { CaptureStudio } from "../src/components/CaptureStudio";
import type { CaptureDependencies } from "../src/capture";
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});
it("freezes a reader snapshot, resumes live text and releases resources on unmount", async () => {
  const stop = vi.fn(),
    terminate = vi.fn(async () => {}),
    onSubtitle = vi.fn(),
    onFreeze = vi.fn();
  const track = {
    stop,
    addEventListener: () => {},
    removeEventListener: () => {},
  };
  const stream = {
    getTracks: () => [track],
    getVideoTracks: () => [track],
  } as unknown as MediaStream;
  const deps: CaptureDependencies = {
    request: async () => stream,
    attach: async () => {},
    detach: () => {},
    createOcr: async () => ({
      recognize: async () => ({ text: "A small discovery.", confidence: 99 }),
      terminate,
    }),
    frame: () => ({ image: {} as HTMLCanvasElement, black: false }),
    isSelf: () => false,
  };
  const app = render(
    <CaptureStudio onSubtitle={onSubtitle} onFreeze={onFreeze} createDependencies={() => deps} />,
  );
  fireEvent.click(screen.getByRole("button", { name: "开始共享画面" }));
  await waitFor(() =>
    expect(screen.getByRole("button", { name: "冻结当前字幕" })).toBeTruthy(),
  );
  await waitFor(()=>expect(onSubtitle).toHaveBeenLastCalledWith(expect.objectContaining({text:"A small discovery."})));
  fireEvent.click(screen.getByRole("button", { name: "冻结当前字幕" }));
  expect(onFreeze).toHaveBeenCalledOnce();
  expect(screen.queryByLabelText("修正冻结字幕")).toBeNull();
  await waitFor(() =>
    expect(onSubtitle).toHaveBeenLastCalledWith(
      expect.objectContaining({
        text: "A small discovery.",
        frozen: true,
      }),
    ),
  );
  fireEvent.click(screen.getByRole("button", { name: "恢复实时识别" }));
  await waitFor(() =>
    expect(onSubtitle).toHaveBeenLastCalledWith(
      expect.objectContaining({ frozen: false }),
    ),
  );
  app.unmount();
  expect(stop).toHaveBeenCalled();
  expect(terminate).toHaveBeenCalledTimes(1);
});
it("reports capture denial without pretending to recognize subtitles", async () => {
  const deps = {
    request: () =>
      Promise.reject(new DOMException("denied", "NotAllowedError")),
    detach: () => {},
  } as unknown as CaptureDependencies;
  render(
    <CaptureStudio onSubtitle={() => {}} createDependencies={() => deps} />,
  );
  fireEvent.click(screen.getByRole("button", { name: "开始共享画面" }));
  await waitFor(() =>
    expect(screen.getByRole("alert").textContent).toMatch(/权限|授权/),
  );
  expect(screen.queryByRole("button", { name: "冻结当前字幕" })).toBeNull();
});
