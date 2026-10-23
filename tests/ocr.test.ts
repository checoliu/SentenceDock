import { afterEach, expect, it, vi } from "vitest";
import { createLocalOcr } from "../src/ocr";
class NativeWorkerBoundary {
  static current: NativeWorkerBoundary;
  onmessage: ((event: { data: unknown }) => void) | null = null;
  onerror: (() => void) | null = null;
  sent: { id: number; action: string; image?: ArrayBuffer }[] = [];
  terminate = vi.fn();
  constructor() {
    NativeWorkerBoundary.current = this;
  }
  postMessage(data: { id: number; action: string; image?: ArrayBuffer }) {
    this.sent.push(data);
  }
  reply(data: unknown) {
    this.onmessage?.({ data });
  }
}
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});
it("cancels native worker immediately even before OCR initialization resolves", async () => {
  vi.stubGlobal("Worker", NativeWorkerBoundary);
  const abort = new AbortController();
  const pending = createLocalOcr(abort.signal);
  const worker = NativeWorkerBoundary.current;
  abort.abort();
  await expect(pending).rejects.toThrow(/初始化失败|停止/);
  expect(worker.terminate).toHaveBeenCalledTimes(1);
});
it("cancels in-flight recognition and rejects later requests after termination", async () => {
  vi.stubGlobal("Worker", NativeWorkerBoundary);
  const abort = new AbortController();
  const pending = createLocalOcr(abort.signal);
  const worker = NativeWorkerBoundary.current;
  worker.reply({ id: 1, ready: true });
  const engine = await pending;
  const canvas = {
    toBlob: (done: (b: Blob) => void) => done(new Blob(["ephemeral fixture"])),
  } as unknown as HTMLCanvasElement;
  const result = engine.recognize(canvas);
  await Promise.resolve();
  await Promise.resolve();
  const assertion = expect(result).rejects.toThrow(/停止/);
  abort.abort();
  await assertion;
  worker.reply({ id: 2, text: "Stale subtitle.", confidence: 99 });
  await expect(engine.recognize(canvas)).rejects.toThrow(/停止/);
  expect(worker.terminate).toHaveBeenCalledTimes(1);
});
it("bounds a stalled initializer and releases its worker without leaking a pending job", async () => {
  vi.useFakeTimers();
  vi.stubGlobal("Worker", NativeWorkerBoundary);
  const pending = createLocalOcr(new AbortController().signal);
  const assertion = expect(pending).rejects.toThrow(/45/);
  await vi.advanceTimersByTimeAsync(45000);
  await assertion;
  expect(NativeWorkerBoundary.current.terminate).toHaveBeenCalledTimes(1);
});
