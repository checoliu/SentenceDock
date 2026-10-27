import { afterEach, expect, it, vi } from "vitest";
import {
  CaptureSession,
  cleanSubtitle,
  cropPixels,
  captureError,
  type CaptureDependencies,
} from "../src/capture";
afterEach(() => vi.useRealTimers());
function fixture() {
  let ended = () => {};
  const track = {
    stop: vi.fn(),
    addEventListener: (_: string, fn: () => void) => {
      if (_ === "ended") ended = fn;
    },
    removeEventListener: vi.fn(),
  };
  const stream = {
    getTracks: () => [track],
    getVideoTracks: () => [track],
  } as unknown as MediaStream;
  const worker = {
    recognize: vi.fn(async () => ({
      text: "She went to the hospital.",
      confidence: 94,
    })),
    terminate: vi.fn(async () => {}),
  };
  const updates: any[] = [];
  const deps: CaptureDependencies = {
    request: async () => stream,
    attach: async () => {},
    detach: vi.fn(),
    createOcr: vi.fn(async () => worker),
    frame: () => ({ image: {} as HTMLCanvasElement, black: false }),
    isSelf: () => false,
  };
  const session = new CaptureSession(deps, (s) => updates.push(s));
  return { session, deps, worker, track, updates, ended: () => ended() };
}
it("filters empty, low confidence, symbols and obvious OCR noise without inventing text", () => {
  expect(cleanSubtitle("  She went\n to the hospital.  ", 90)).toBe(
    "She went to the hospital.",
  );
  for (const text of [
    "",
    "%%% | @ 9999",
    "aaaaaaaaaaa bbbbbbbbb",
    "拾句英语 学习面板",
    "x q z v",
  ])
    expect(cleanSubtitle(text, 90)).toBeNull();
  expect(cleanSubtitle("A readable sentence.", 20)).toBeNull();
});
it("clamps crop to frame bounds and rejects invalid dimensions", () => {
  expect(
    cropPixels({ x: 10, y: 70, width: 80, height: 25 }, 1000, 500),
  ).toEqual({ x: 100, y: 350, width: 800, height: 125 });
  expect(cropPixels({ x: 99, y: 99, width: 90, height: 90 }, 100, 100)).toEqual(
    { x: 99, y: 99, width: 1, height: 1 },
  );
  expect(() =>
    cropPixels({ x: 0, y: 0, width: 50, height: 50 }, 0, 0),
  ).toThrow();
});
it("reuses one worker, never overlaps slow OCR and filters repeated sentences", async () => {
  vi.useFakeTimers();
  const f = fixture();
  let resolve!: (v: any) => void;
  f.worker.recognize.mockImplementationOnce(
    () =>
      new Promise((r) => {
        resolve = r;
      }),
  );
  await f.session.start();
  await vi.advanceTimersByTimeAsync(0);
  await vi.advanceTimersByTimeAsync(8000);
  expect(f.worker.recognize).toHaveBeenCalledTimes(1);
  resolve({ text: "She went to the hospital.", confidence: 95 });
  await vi.advanceTimersByTimeAsync(0);
  await vi.advanceTimersByTimeAsync(2000);
  expect(f.deps.createOcr).toHaveBeenCalledTimes(1);
  expect(
    f.updates.filter((s) => s.text === "She went to the hospital.").length,
  ).toBeGreaterThan(0);
  expect(f.session.state.accepted).toBe(1);
  await f.session.stop();
});
it("freezes text and discards in-flight results, resumes with the same worker", async () => {
  vi.useFakeTimers();
  const f = fixture();
  let resolve!: (v: any) => void;
  f.worker.recognize.mockImplementationOnce(
    () =>
      new Promise((r) => {
        resolve = r;
      }),
  );
  await f.session.start();
  await vi.advanceTimersByTimeAsync(0);
  f.session.freeze();
  f.session.correct("A corrected hospital sentence.");
  resolve({ text: "Late wrong sentence.", confidence: 95 });
  await vi.advanceTimersByTimeAsync(5000);
  expect(f.session.state.text).toBe("A corrected hospital sentence.");
  expect(f.worker.recognize).toHaveBeenCalledTimes(1);
  f.session.resume();
  await vi.advanceTimersByTimeAsync(2000);
  expect(f.session.state.text).toBe("She went to the hospital.");
  expect(f.deps.createOcr).toHaveBeenCalledTimes(1);
  await f.session.stop();
});
it("stops stream and worker on browser sharing ended, ignores late OCR", async () => {
  vi.useFakeTimers();
  const f = fixture();
  await f.session.start();
  f.ended();
  await vi.advanceTimersByTimeAsync(0);
  expect(f.track.stop).toHaveBeenCalled();
  expect(f.worker.terminate).toHaveBeenCalledTimes(1);
  expect(f.deps.detach).toHaveBeenCalled();
  expect(f.session.state.phase).toBe("idle");
});
it("releases a stream if permission resolves after stop and never initializes OCR", async () => {
  const f = fixture();
  let resolve!: (s: MediaStream) => void;
  const original = await f.deps.request();
  f.deps.request = () =>
    new Promise((r) => {
      resolve = r;
    });
  const pending = f.session.start();
  await f.session.stop();
  resolve(original);
  await pending;
  expect(f.track.stop).toHaveBeenCalled();
  expect(f.deps.createOcr).not.toHaveBeenCalled();
});
it("terminates a worker that finishes initialization after stop", async () => {
  const f = fixture();
  let resolve!: (w: any) => void;
  f.deps.createOcr = () =>
    new Promise((r) => {
      resolve = r;
    });
  const pending = f.session.start();
  await Promise.resolve();
  await Promise.resolve();
  await f.session.stop();
  resolve(f.worker);
  await pending;
  expect(f.worker.terminate).toHaveBeenCalledTimes(1);
  expect(f.session.state.phase).toBe("idle");
});
it("rejects self-capture before OCR and explains permissions", async () => {
  const f = fixture();
  f.deps.isSelf = () => true;
  await f.session.start();
  expect(f.track.stop).toHaveBeenCalled();
  expect(f.deps.createOcr).not.toHaveBeenCalled();
  expect(f.session.state.error).toMatch(/自身/);
  expect(captureError(new DOMException("denied", "NotAllowedError"))).toMatch(
    /授权|权限/,
  );
});
it("reports black frame without running OCR and stops after repeated recognition failures", async () => {
  vi.useFakeTimers();
  const f = fixture();
  f.deps.frame = () => ({ image: {} as HTMLCanvasElement, black: true });
  await f.session.start();
  await vi.advanceTimersByTimeAsync(0);
  expect(f.session.state.notice).toMatch(/黑屏/);
  expect(f.worker.recognize).not.toHaveBeenCalled();
  f.deps.frame = () => ({ image: {} as HTMLCanvasElement, black: false });
  f.worker.recognize.mockRejectedValue(new Error("bad"));
  await vi.advanceTimersByTimeAsync(7000);
  expect(f.session.state.error).toMatch(/识别失败/);
  expect(f.track.stop).toHaveBeenCalled();
  expect(f.worker.terminate).toHaveBeenCalled();
});
it("aborts pending OCR initialization immediately when sharing stops", async () => {
  const f = fixture();
  let signal: AbortSignal | undefined;
  f.deps.createOcr = (value) => {
    signal = value;
    return new Promise(() => {});
  };
  void f.session.start();
  await Promise.resolve();
  await Promise.resolve();
  expect(signal?.aborted).toBe(false);
  await f.session.stop();
  expect(signal?.aborted).toBe(true);
});
it("clears a stale black-screen notice when the same readable subtitle returns", async () => {
  vi.useFakeTimers();
  const f = fixture();
  await f.session.start();
  await vi.advanceTimersByTimeAsync(0);
  f.deps.frame = () => ({ image: {} as HTMLCanvasElement, black: true });
  await vi.advanceTimersByTimeAsync(2000);
  expect(f.session.state.notice).toMatch(/黑屏/);
  f.deps.frame = () => ({ image: {} as HTMLCanvasElement, black: false });
  await vi.advanceTimersByTimeAsync(2000);
  expect(f.session.state.notice).not.toMatch(/黑屏/);
  expect(f.session.state.accepted).toBe(1);
  await f.session.stop();
});
it.each(["SENTENCEDOCK_CAPTURE_GUARD","SentenceDock Local Learning"])("rejects visual recursion marker %s rather than turning it into a learning sentence", async (marker) => {
  vi.useFakeTimers();
  const f = fixture();
  f.worker.recognize.mockResolvedValue({
    text: marker,
    confidence: 99,
  });
  await f.session.start();
  await vi.advanceTimersByTimeAsync(0);
  expect(f.session.state.phase).toBe("idle");
  expect(f.session.state.error).toMatch(/自身|递归/);
  expect(f.track.stop).toHaveBeenCalled();
});
it('auto-locates with the existing worker within three seconds and manual crop disables searches',async()=>{
 vi.useFakeTimers();const f=fixture();let scan={x:0,y:0,width:100,height:100};
 f.deps.frame=(r)=>{scan={...r};return {image:{width:100,height:100} as HTMLCanvasElement,black:false};};
 f.worker.recognize.mockImplementation(async(_image?:unknown,locate?:boolean)=>({text:'We preserve the forest.',confidence:95,lines:locate?[{text:'We preserve the forest.',confidence:95,x:(18-scan.x)/scan.width*100,y:(80-scan.y)/scan.height*100,width:64/scan.width*100,height:6/scan.height*100}]:undefined}));
 f.session.setAutoLocate(true);await f.session.start();await vi.advanceTimersByTimeAsync(1500);
 expect(f.deps.createOcr).toHaveBeenCalledOnce();expect(f.session.state.region?.y).toBeGreaterThan(70);expect(f.session.state.region?.y).toBeLessThan(80);expect(f.session.state.trackingNotice).toContain('已锁定');
 const searches=f.worker.recognize.mock.calls.filter(c=>(c as unknown[])[1]).length;f.session.setRegion({x:10,y:60,width:70,height:20});expect(f.session.state.autoLocate).toBe(false);await vi.advanceTimersByTimeAsync(6500);expect(f.worker.recognize.mock.calls.filter(c=>(c as unknown[])[1]).length).toBe(searches);await f.session.stop();
});
