import { describe, expect, it, vi } from "vitest";
import {
  DEFAULT_SPEECH,
  parseSpeechPreferences,
  splitSpeechText,
  LatestSpeechQueue,
} from "../src/speech/preferences";
import { selectLocalEnglishVoice, speakLocalWord } from "../src/speech";

describe("speech preferences and exact text", () => {
  it("rejects corrupt preferences and arbitrary voice identifiers", () => {
    expect(parseSpeechPreferences("bad")).toEqual(DEFAULT_SPEECH);
    expect(
      parseSpeechPreferences(
        JSON.stringify({ voice: "remote", speed: 9, engine: "cloud" }),
      ),
    ).toEqual(DEFAULT_SPEECH);
    expect(
      parseSpeechPreferences(
        JSON.stringify({
          ...DEFAULT_SPEECH,
          voice: "bf_emma",
          accent: "gb",
          speed: "slow",
        }),
      ).voice,
    ).toBe("bf_emma");
  });
  it.each([
    "beautiful",
    "realize",
    "comfortable",
    "vocabulary",
    "schedule",
    "let's",
    "understood",
    "I realized that learning English could be interesting.",
  ])("keeps %s unchanged", (text) => {
    expect(splitSpeechText(text).join("")).toBe(text);
  });
  it("splits long sentences without dropping punctuation or whitespace", () => {
    const text =
      "I realized that learning English could be interesting. ".repeat(6);
    expect(splitSpeechText(text).join("")).toBe(text);
    expect(splitSpeechText(text).every((x) => x.length <= 360)).toBe(true);
    expect(() => splitSpeechText(" ")).toThrow();
    expect(() => splitSpeechText("a".repeat(1201))).toThrow();
  });
  it("honors browser-enumerated local voice, accent and saved URI", () => {
    const us = {
      localService: true,
      lang: "en-US",
      voiceURI: "us",
    } as SpeechSynthesisVoice;
    const gb = {
      localService: true,
      lang: "en-GB",
      voiceURI: "gb",
    } as SpeechSynthesisVoice;
    const remote = {
      localService: false,
      lang: "en-GB",
      voiceURI: "cloud",
    } as SpeechSynthesisVoice;
    expect(selectLocalEnglishVoice([remote, us, gb], "gb", "gb")).toBe(gb);
    expect(selectLocalEnglishVoice([remote, us, gb], "gb", "cloud")).toBe(gb);
  });
  it("uses neutral pitch, moderate volume and normal rate", () => {
    let spoken: SpeechSynthesisUtterance | undefined;
    vi.stubGlobal(
      "SpeechSynthesisUtterance",
      class {
        constructor(public text: string) {}
      },
    );
    vi.stubGlobal("speechSynthesis", {
      getVoices: () => [{ localService: true, lang: "en-US" }],
      cancel: vi.fn(),
      speak: (u: SpeechSynthesisUtterance) => {
        spoken = u;
      },
    });
    speakLocalWord(
      "let's",
      () => {},
      () => {},
    );
    expect(spoken).toMatchObject({
      text: "let's",
      rate: 1,
      pitch: 1,
      volume: 0.7,
    });
    vi.unstubAllGlobals();
  });
});

describe("one inference at a time, newest click wins", () => {
  it("discards old inference and replaces pending work without overlap", async () => {
    const queue = new LatestSpeechQueue();
    let resolve!: (s: string) => void;
    const old = queue.run(
      () =>
        new Promise<string>((r) => {
          resolve = r;
        }),
    );
    await Promise.resolve();
    await Promise.resolve();
    const middleJob = vi.fn(async () => "middle");
    const middle = queue.run(middleJob);
    const lastJob = vi.fn(async () => "last");
    const last = queue.run(lastJob);
    resolve("old");
    expect(await old).toBeUndefined();
    expect(await middle).toBeUndefined();
    expect(await last).toBe("last");
    expect(middleJob).not.toHaveBeenCalled();
    expect(lastJob).toHaveBeenCalledOnce();
  });
  it("cancel suppresses completion and errors do not poison the queue", async () => {
    const queue = new LatestSpeechQueue();
    const old = queue.run(async () => "old");
    queue.cancel();
    expect(await old).toBeUndefined();
    await expect(
      queue.run(async () => {
        throw new Error("failed");
      }),
    ).rejects.toThrow("failed");
    expect(await queue.run(async () => "ok")).toBe("ok");
  });
});

it("persists an explicitly selected official UK voice without changing the US preference", () => {
  const prefs = parseSpeechPreferences(
    JSON.stringify({
      ...DEFAULT_SPEECH,
      accent: "gb",
      gbVoice: "bf_lily",
      voice: "bf_lily",
      usVoice: "am_michael",
    }),
  );
  expect(prefs.gbVoice).toBe("bf_lily");
  expect(prefs.voice).toBe("bf_lily");
  expect(prefs.usVoice).toBe("am_michael");
});
it("keeps a complete normal-length sentence intact instead of cutting at the old character threshold", () => {
  const text =
    "We must preserve these historical documents for future generations, because every document helps us to understand how people lived and worked, what they believed, and how their ideas changed the world.";
  expect(splitSpeechText(text)).toEqual([text]);
});
