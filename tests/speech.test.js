import { afterEach, expect, it, vi } from "vitest";
import { selectLocalEnglishVoice, speakLocalWord } from "../src/speech";
afterEach(() => vi.unstubAllGlobals());
it("never selects remote speech or non-English speech", () => {
  const local = { lang: "en-US", localService: true, name: "Local English" };
  expect(
    selectLocalEnglishVoice([
      { lang: "en-US", localService: false, name: "Remote" },
      { lang: "zh-CN", localService: true, name: "Chinese" },
      local,
    ]),
  ).toBe(local);
  expect(
    selectLocalEnglishVoice([{ lang: "en-US", localService: false }]),
  ).toBeUndefined();
});
it("sends only the selected word to a local voice", () => {
  let spoken;
  const local = { lang: "en-GB", localService: true, name: "Local" };
  vi.stubGlobal(
    "SpeechSynthesisUtterance",
    class {
      constructor(text) {
        this.text = text;
      }
    },
  );
  vi.stubGlobal("speechSynthesis", {
    getVoices: () => [local],
    cancel: () => {},
    speak: (utterance) => {
      spoken = utterance;
    },
  });
  speakLocalWord(
    "running",
    () => {},
    () => {},
  );
  expect(spoken.text).toBe("running");
  expect(spoken.voice).toBe(local);
  expect(spoken.lang).toBe("en-GB");
});
it("refuses synthesis when only remote voices exist", () => {
  let sent = false;
  vi.stubGlobal("SpeechSynthesisUtterance", class {});
  vi.stubGlobal("speechSynthesis", {
    getVoices: () => [{ lang: "en-US", localService: false }],
    speak: () => {
      sent = true;
    },
    cancel: () => {},
  });
  expect(() =>
    speakLocalWord(
      "private",
      () => {},
      () => {},
    ),
  ).toThrow(/本地/);
  expect(sent).toBe(false);
});
