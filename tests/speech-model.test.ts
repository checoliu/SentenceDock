import { afterEach, expect, it, vi } from "vitest";
import {
  downloadModel,
  MODEL_FILES,
  MODEL_ROOT,
  modelCached,
} from "../src/speech/model";
afterEach(() => vi.unstubAllGlobals());
it("cannot download a model before disclosure consent", async () => {
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  await expect(downloadModel(false, () => {})).rejects.toThrow(/说明/);
  expect(fetch).not.toHaveBeenCalled();
});
it("considers only a complete verified set ready for offline use", async () => {
  const entries = new Map<string, Response>();
  vi.stubGlobal("caches", {
    open: async () => ({ match: async (k: string) => entries.get(k) }),
  });
  expect(await modelCached()).toBe(false);
  for (const f of MODEL_FILES)
    entries.set(
      MODEL_ROOT + f.path,
      new Response(null, {
        headers: { "x-sentence-dock-verified": String(f.size) },
      }),
    );
  expect(await modelCached()).toBe(true);
  entries.delete(MODEL_ROOT + MODEL_FILES[3].path);
  expect(await modelCached()).toBe(false);
});
it("rejects truncated assets without caching them and uses only fixed asset URLs", async () => {
  const put = vi.fn();
  const fetch = vi.fn(async () => new Response("bad"));
  vi.stubGlobal("caches", {
    open: async () => ({ match: async () => undefined, put }),
  });
  vi.stubGlobal("fetch", fetch);
  await expect(downloadModel(true, () => {})).rejects.toThrow(/不完整/);
  expect(put).not.toHaveBeenCalled();
  const [url, options] = fetch.mock.calls[0] as unknown as [
    string,
    RequestInit,
  ];
  expect(url).toMatch(
    /^https:\/\/huggingface.co\/onnx-community\/Kokoro-82M-v1.0-ONNX\/resolve\/[a-f0-9]{40}\/config.json$/,
  );
  expect(options).toMatchObject({
    credentials: "omit",
    referrerPolicy: "no-referrer",
  });
});
