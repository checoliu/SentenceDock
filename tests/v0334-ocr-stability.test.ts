import {afterEach, expect, it, vi} from 'vitest';
import {CaptureSession, type CaptureDependencies} from '../src/capture';
import {OcrFailure} from '../src/ocr-errors';

afterEach(() => vi.useRealTimers());

function fixture() {
  vi.useFakeTimers({toFake: ['setTimeout', 'clearTimeout', 'Date', 'performance']});
  let frame = 0;
  let hidden = false;
  const workers: ReturnType<typeof createWorker>[] = [];
  const watchers: ReturnType<typeof vi.fn>[] = [];
  const track = {readyState: 'live', addEventListener: vi.fn(), removeEventListener: vi.fn(), stop: vi.fn()};
  const stream = {getTracks: () => [track], getVideoTracks: () => [track]} as unknown as MediaStream;
  function createWorker() {
    let alive = true;
    return {
      available: () => alive,
      crash: () => { alive = false; },
      terminate: vi.fn(async () => { alive = false; }),
      recognize: vi.fn(async () => {
        if (!alive) throw new OcrFailure('worker', 'Worker stopped');
        return {text: 'The train arrived early.', confidence: 96};
      }),
    };
  }
  const deps: CaptureDependencies = {
    request: async () => stream,
    attach: async () => {},
    detach: vi.fn(),
    createOcr: vi.fn(async () => {
      const worker = createWorker();
      workers.push(worker);
      return worker;
    }),
    isSelf: () => false,
    frame: () => ({image: {width: 8, height: 8} as HTMLCanvasElement, black: hidden, signature: String(frame++)}),
    watchFrames: () => {
      const cancel = vi.fn();
      watchers.push(cancel);
      return cancel;
    },
  };
  return {session: new CaptureSession(deps, () => {}), deps, workers, watchers, track,
    blackFrame: () => { hidden = true; },
    crash: () => workers.at(-1)!.crash()};
}

it('automatically rebuilds after a later independent crash, then stops a rapid failure burst', async () => {
  const f = fixture();
  await f.session.start();
  await vi.advanceTimersByTimeAsync(0);
  f.crash();
  await vi.advanceTimersByTimeAsync(14_000);
  expect(f.workers).toHaveLength(2);
  expect(f.workers[1].recognize.mock.calls.length).toBeGreaterThan(3);
  f.crash();
  await f.session.checkEnvironment();
  await vi.advanceTimersByTimeAsync(0);
  expect(f.workers).toHaveLength(3);
  f.crash();
  await vi.advanceTimersByTimeAsync(6_000);
  expect(f.workers).toHaveLength(3);
  expect(f.session.state.ocrStatus).toBe('failed');
  expect(f.session.state.text).toBe('The train arrived early.');
  expect(f.session.state.accepted).toBe(1);
  expect(f.watchers.every(cancel => cancel.mock.calls.length === 1)).toBe(true);
  expect(f.track.stop).not.toHaveBeenCalled();
  await f.session.stop();
  expect(f.track.stop).toHaveBeenCalledOnce();
});

it('does not rearm recovery merely because time passed without a fresh OCR result', async () => {
  const f = fixture();
  await f.session.start();
  await vi.advanceTimersByTimeAsync(0);
  f.crash();
  await vi.advanceTimersByTimeAsync(2_000);
  expect(f.workers).toHaveLength(2);
  f.blackFrame();
  await vi.advanceTimersByTimeAsync(15_000);
  f.crash();
  await f.session.checkEnvironment();
  await vi.advanceTimersByTimeAsync(0);
  expect(f.workers).toHaveLength(2);
  expect(f.session.state.ocrStatus).toBe('failed');
  await f.session.stop();
});

it('cancels frame sampling before reinitialization and leaves a failed init available for manual retry', async () => {
  const f = fixture();
  await f.session.start();
  vi.mocked(f.deps.createOcr).mockRejectedValueOnce(new OcrFailure('timeout', 'OCR initialization timed out'));
  f.crash();
  await f.session.checkEnvironment();
  expect(f.watchers[0]).toHaveBeenCalledOnce();
  expect(f.session.state.ocrStatus).toBe('failed');
  await vi.advanceTimersByTimeAsync(60_000);
  expect(f.deps.createOcr).toHaveBeenCalledTimes(2);
  await f.session.retryOcr();
  await vi.advanceTimersByTimeAsync(0);
  expect(f.session.state.text).toBe('The train arrived early.');
  await f.session.stop();
  expect(f.watchers[1]).toHaveBeenCalledOnce();
});
