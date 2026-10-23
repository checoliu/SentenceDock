import { expect, it } from "vitest";
import { SpeechAudioCache } from "../src/speech/audio-cache";
it("evicts by memory size and LRU without persisting audio", () => {
  const cache = new SpeechAudioCache(2, 16);
  const audio = { audio: new Float32Array(2) };
  cache.set("a", audio);
  cache.set("b", audio);
  expect(cache.get("a")).toBe(audio);
  cache.set("c", audio);
  expect(cache.get("b")).toBeUndefined();
  expect(cache.get("a")).toBe(audio);
  cache.set("huge", { audio: new Float32Array(10) });
  expect(cache.get("huge")).toBeUndefined();
  cache.clear();
  expect(cache.get("a")).toBeUndefined();
});
it("expires cached audio at its bounded lifetime", () => {
  let time = 0;
  const cache = new SpeechAudioCache(2, 64, 100, () => time);
  cache.set("word", { audio: new Float32Array(1) });
  time = 101;
  expect(cache.get("word")).toBeUndefined();
});
