// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
const model = vi.hoisted(() => ({
  MODEL_REVISION: "test-model-v1",
  modelCached: vi.fn(async () => true),
  downloadModel: vi.fn(),
}));
vi.mock("../src/speech/model", () => model);
const frames: {
  data: { id: number; text: string; voice: string; speed: number };
  worker: FakeWorker;
}[] = [];
class FakeWorker {
  onmessage: ((e: { data: unknown }) => void) | null = null;
  onerror: (() => void) | null = null;
  postMessage(data: (typeof frames)[number]["data"]) {
    frames.push({ data, worker: this });
  }
  terminate = vi.fn();
}
let starts: number;
function complete(index: number) {
  const f = frames[index];
  f.worker.onmessage?.({
    data: {
      id: f.data.id,
      audio: new Float32Array(2400),
      sampleRate: 24000,
      loadMs: 1,
      generateMs: 2,
      cold: index === 0,
    },
  });
}
async function settle() {
  for (let i = 0; i < 15; i++) await Promise.resolve();
}
beforeEach(() => {
  vi.resetModules();
  frames.length = 0;
  starts = 0;
  localStorage.setItem(
    "sentence-dock.speech.v1",
    JSON.stringify({ consent: true, preload: true }),
  );
  model.modelCached.mockResolvedValue(true);
  vi.stubGlobal("AudioBuffer",class{copyToChannel=vi.fn();});
  vi.stubGlobal("Worker", FakeWorker);
  vi.stubGlobal(
    "AudioContext",
    class {
      destination = {};
      resume = async () => {};
      close = async () => {};
      createBuffer() {
        return { copyToChannel: vi.fn(), duration: 0.1 };
      }
      createBufferSource() {
        return {
          connect: vi.fn(),
          disconnect: vi.fn(),
          stop: vi.fn(),
          start: () => {
            starts++;
          },
          onended: null,
        };
      }
      createGain() {
        return { gain: { value: 0 }, connect: vi.fn(), disconnect: vi.fn() };
      }
    },
  );
});
afterEach(async () => {
  const player = await import("../src/speech/player");
  player.stopSpeech();
  vi.unstubAllGlobals();
  localStorage.removeItem("sentence-dock.speech.v1");
});
it("does not initialize the worker until a user requests playback", async () => {
  const player = await import("../src/speech/player");
  expect(frames).toHaveLength(0);
  const play = player.playSpeech("let's");
  await settle();
  expect(frames).toHaveLength(1);
  expect(frames[0].data).toMatchObject({
    text: "let's",
    voice: "af_heart",
    speed: 1,
  });
  complete(0);
  await play;
  expect(starts).toBe(1);
});
it("serializes generation, suppresses stale audio and reuses one worker", async () => {
  const player = await import("../src/speech/player");
  const first = player.playSpeech("beautiful");
  await settle();
  const last = player.playSpeech("understood");
  await settle();
  expect(frames).toHaveLength(1);
  complete(0);
  await first;
  await settle();
  expect(starts).toBe(0);
  expect(frames).toHaveLength(2);
  expect(frames[0].worker).toBe(frames[1].worker);
  complete(1);
  await last;
  expect(starts).toBe(1);
});
it("stopping during generation never starts audio afterwards", async () => {
  const player = await import("../src/speech/player");
  const play = player.playSpeech("schedule");
  await settle();
  player.stopSpeech();
  complete(0);
  await play;
  expect(starts).toBe(0);
});
it("no consent prevents inference and falls back only to an enumerated local voice", async () => {
  const player = await import("../src/speech/player");
  player.setSpeechPreferences({ consent: false });
  const speak = vi.fn();
  vi.stubGlobal("SpeechSynthesisUtterance", class {});
  vi.stubGlobal("speechSynthesis", {
    getVoices: () => [{ lang: "en-US", localService: true, name: "Samantha" }],
    cancel: vi.fn(),
    speak,
  });
  await player.playSpeech("realize");
  expect(frames).toHaveLength(0);
  expect(speak).toHaveBeenCalledOnce();
});
it("a generation error invokes fallback without replaying stale AI samples", async () => {
  const player = await import("../src/speech/player");
  const speak = vi.fn();
  vi.stubGlobal("SpeechSynthesisUtterance", class {});
  vi.stubGlobal("speechSynthesis", {
    getVoices: () => [{ lang: "en-GB", localService: true, name: "Daniel" }],
    cancel: vi.fn(),
    speak,
  });
  const play = player.playSpeech("comfortable");
  await settle();
  frames[0].worker.onmessage?.({
    data: { id: frames[0].data.id, error: "failed" },
  });
  await play;
  expect(starts).toBe(0);
  expect(speak).toHaveBeenCalledOnce();
});

it("stop while AudioContext resumes cannot restart generation", async () => {
  let resume!: () => void;
  vi.stubGlobal(
    "AudioContext",
    class {
      resume = () =>
        new Promise<void>((r) => {
          resume = r;
        });
    },
  );
  const player = await import("../src/speech/player");
  const play = player.playSpeech("vocabulary");
  await settle();
  player.stopSpeech();
  resume();
  await play;
  expect(frames).toHaveLength(0);
});
it("invalid oversized text is rejected rather than spoken by fallback", async () => {
  const player = await import("../src/speech/player");
  const speak = vi.fn();
  vi.stubGlobal("speechSynthesis", {
    cancel: vi.fn(),
    speak,
    getVoices: () => [{ lang: "en-US", localService: true }],
  });
  await player.playSpeech("a".repeat(1201));
  expect(speak).not.toHaveBeenCalled();
  expect(frames).toHaveLength(0);
});

it("cache access failure still exposes the playing fallback text", async () => {
  model.modelCached.mockRejectedValue(new Error("Cache unavailable"));
  const player = await import("../src/speech/player");
  const speak = vi.fn();
  vi.stubGlobal("SpeechSynthesisUtterance", class {});
  vi.stubGlobal("speechSynthesis", {
    getVoices: () => [{ lang: "en-US", localService: true, name: "Samantha" }],
    cancel: vi.fn(),
    speak,
  });
  await player.playSpeech("beautiful");
  expect(speak).toHaveBeenCalledOnce();
  // The UI shares this store; use a real hook subscriber to verify the visible stop action.
  const React = await import("react");
  const { render, screen, cleanup } = await import(
    "@testing-library/react/pure"
  );
  function Probe() {
    const state = player.useSpeech();
    return React.createElement("p", null, state.activeText + " " + state.phase);
  }
  render(React.createElement(Probe));
  expect(screen.getByText("beautiful playing")).toBeTruthy();
  cleanup();
});

it("preference changes keep an in-progress model download visible", async () => {
  let finish!: () => void;
  model.downloadModel.mockImplementationOnce(
    () =>
      new Promise<void>((resolve) => {
        finish = resolve;
      }),
  );
  const player = await import("../src/speech/player");
  const downloading = player.enableKokoro();
  player.setSpeechPreferences({ accent: "gb" });
  const React = await import("react");
  const { render, screen, cleanup } = await import(
    "@testing-library/react/pure"
  );
  function Probe() {
    return React.createElement("p", null, player.useSpeech().phase);
  }
  render(React.createElement(Probe));
  try {
    expect(screen.getByText("downloading")).toBeTruthy();
  } finally {
    finish();
    await downloading;
    cleanup();
  }
});

it("starting a model download invalidates the preceding system utterance", async () => {
  let finish!: () => void;
  let utterance!: SpeechSynthesisUtterance;
  model.downloadModel.mockImplementationOnce(
    () =>
      new Promise<void>((resolve) => {
        finish = resolve;
      }),
  );
  vi.stubGlobal("SpeechSynthesisUtterance", class {});
  vi.stubGlobal("speechSynthesis", {
    getVoices: () => [{ lang: "en-US", localService: true, name: "Samantha" }],
    cancel: vi.fn(),
    speak: (value: SpeechSynthesisUtterance) => {
      utterance = value;
    },
  });
  const player = await import("../src/speech/player");
  player.setSpeechPreferences({ engine: "system" });
  await player.playSpeech("beautiful");
  const downloading = player.enableKokoro();
  utterance.onend?.({} as SpeechSynthesisEvent);
  const React = await import("react");
  const { render, screen, cleanup } = await import(
    "@testing-library/react/pure"
  );
  function Probe() {
    return React.createElement("p", null, player.useSpeech().phase);
  }
  render(React.createElement(Probe));
  try {
    expect(screen.getByText("downloading")).toBeTruthy();
  } finally {
    finish();
    await downloading;
    cleanup();
  }
});

it("reuses audio only for the exact text, voice and speed", async () => {
  const player = await import("../src/speech/player");
  const first = player.playSpeech("beautiful", "af_bella");
  await settle();
  complete(0);
  await first;
  await player.playSpeech("beautiful", "af_bella");
  expect(frames).toHaveLength(1);
  expect(starts).toBe(2);
  const british = player.playSpeech("beautiful", "bf_emma");
  await settle();
  expect(frames).toHaveLength(2);
  expect(frames[1].data.voice).toBe("bf_emma");
  complete(1);
  await british;
  player.setSpeechPreferences({ speed: "slow" });
  const slow = player.playSpeech("beautiful", "bf_emma");
  await settle();
  expect(frames).toHaveLength(3);
  expect(frames[2].data.speed).toBe(0.8);
  complete(2);
  await slow;
});
it("keeps independent accent voice preferences when switching accents", async () => {
  const player = await import("../src/speech/player");
  player.setSpeechPreferences({ accent: "us", voice: "am_michael" });
  player.setSpeechPreferences({ accent: "gb", voice: "bf_emma" });
  player.setSpeechPreferences({ accent: "us" });
  expect(
    JSON.parse(localStorage.getItem("sentence-dock.speech.v1")!).voice,
  ).toBe("am_michael");
});

it("sentence playback resolves the saved US voice and emits actual engine diagnostics", async () => {
  const player = await import("../src/speech/player");
  player.setSpeechPreferences({ usVoice: "am_michael" });
  const text = "I realized that learning English could be interesting.";
  const playing = player.playSpeech(text);
  await settle();
  expect(frames[0].data).toMatchObject({ text, voice: "am_michael", speed: 1 });
  complete(0);
  await playing;
  const React = await import("react");
  const { render, screen, cleanup } = await import(
    "@testing-library/react/pure"
  );
  function Probe() {
    return React.createElement(
      "p",
      null,
      JSON.stringify(player.useSpeech().diagnostic),
    );
  }
  render(React.createElement(Probe));
  try {
    const diagnostic = JSON.parse(screen.getByText(/"engine"/).textContent!);
    expect(diagnostic).toMatchObject({
      engine: "kokoro",
      voice: "am_michael",
      language: "en-us",
      speed: 1,
      cacheHit: false,
      fallback: false,
    });
  } finally {
    cleanup();
  }
});
it("all three sentence texts use the chosen British voice intact and reuse cached audio", async () => {
  const player = await import("../src/speech/player");
  player.setSpeechPreferences({ accent: "gb", gbVoice: "bm_fable" });
  const texts = [
    "I realized that learning English could be interesting.",
    "We must preserve these historical documents for future generations.",
    "For all our scientific advances, we still have a lot to learn.",
  ];
  for (const [index, text] of texts.entries()) {
    const p = player.playSpeech(text);
    await settle();
    expect(frames[index].data).toMatchObject({
      text,
      voice: "bm_fable",
      speed: 1,
    });
    complete(index);
    await p;
  }
  await player.playSpeech(texts[0]);
  expect(frames).toHaveLength(3);
  expect(starts).toBe(4);
});
it("reports the actual system voice and a truthful consent fallback reason rather than a Kokoro label", async () => {
  const player = await import("../src/speech/player");
  player.setSpeechPreferences({ consent: false, accent: "gb" });
  vi.stubGlobal("SpeechSynthesisUtterance", class {});
  vi.stubGlobal("speechSynthesis", {
    getVoices: () => [
      { lang: "en-GB", localService: true, name: "Daniel", voiceURI: "daniel" },
    ],
    cancel: vi.fn(),
    speak: vi.fn(),
  });
  await player.playSpeech(
    "We must preserve these historical documents for future generations.",
  );
  const React = await import("react");
  const { render, screen, cleanup } = await import(
    "@testing-library/react/pure"
  );
  function Probe() {
    return React.createElement(
      "p",
      null,
      JSON.stringify(player.useSpeech().diagnostic),
    );
  }
  render(React.createElement(Probe));
  try {
    const d = JSON.parse(screen.getByText(/"engine"/).textContent!);
    expect(d).toMatchObject({
      engine: "system",
      voice: "daniel",
      language: "en-GB",
      fallback: true,
    });
    expect(d.reason).toContain("尚未确认");
  } finally {
    cleanup();
  }
});
it("does not pretend to play when neither AI nor browser speech is available", async () => {
  const player = await import("../src/speech/player");
  player.setSpeechPreferences({ consent: false });
  vi.stubGlobal("speechSynthesis", undefined);
  vi.stubGlobal("SpeechSynthesisUtterance", undefined);
  await player.playSpeech("love");
  const React = await import("react");
  const { render, screen, cleanup } = await import(
    "@testing-library/react/pure"
  );
  function Probe() {
    const state = player.useSpeech();
    return React.createElement(
      "p",
      null,
      state.message + " " + JSON.stringify(state.diagnostic),
    );
  }
  render(React.createElement(Probe));
  try {
    expect(screen.getByText(/本地系统英语声音也不可用/).textContent).toContain(
      '"engine":"unavailable"',
    );
    expect(starts).toBe(0);
  } finally {
    cleanup();
  }
});
it("updates diagnostics when system synthesis fails asynchronously after accepting playback", async () => {
  let utterance!: SpeechSynthesisUtterance;
  vi.stubGlobal("SpeechSynthesisUtterance", class {});
  vi.stubGlobal("speechSynthesis", {
    getVoices: () => [{ lang: "en-US", localService: true, name: "Samantha" }],
    cancel: vi.fn(),
    speak: (u: SpeechSynthesisUtterance) => {
      utterance = u;
    },
  });
  const player = await import("../src/speech/player");
  player.setSpeechPreferences({ consent: false });
  await player.playSpeech("love");
  utterance.onerror?.({
    error: "synthesis-failed",
  } as SpeechSynthesisErrorEvent);
  const React = await import("react");
  const { render, screen, cleanup } = await import(
    "@testing-library/react/pure"
  );
  function Probe() {
    return React.createElement(
      "p",
      null,
      JSON.stringify(player.useSpeech().diagnostic),
    );
  }
  render(React.createElement(Probe));
  try {
    const d = JSON.parse(screen.getByText(/"engine"/).textContent!);
    expect(d).toMatchObject({ engine: "unavailable", segments: 0 });
    expect(d.reason).toContain("失败");
  } finally {
    cleanup();
  }
});
it('coalesces repeated clicks on the same in-flight voice and text without duplicate synthesis',async()=>{
 const player=await import('../src/speech/player');
 const a=player.playSpeech('beautiful');await settle();
 const b=player.playSpeech('beautiful');await settle();
 complete(0);await settle();const generated=frames.length;
 if(frames[1])complete(1);
 await Promise.all([a,b]);expect(generated).toBe(1);expect(starts).toBe(1);
});
it('plays cached audio immediately even while obsolete inference is still running',async()=>{
 const player=await import('../src/speech/player');
 const a=player.playSpeech('love');await settle();complete(0);await a;
 const b=player.playSpeech('A different sentence.');await settle();
 const cached=player.playSpeech('love');await settle();const audibleBeforeOldCompletes=starts;
 complete(1);await Promise.all([b,cached]);
 expect(audibleBeforeOldCompletes).toBe(2);expect(frames).toHaveLength(2);
});
it('prepares only consented cached content without creating audible output, then reuses it on click',async()=>{
 const visible=vi.spyOn(document,'visibilityState','get').mockReturnValue('visible');
 const player=await import('../src/speech/player');
 const preparation=player.prepareSpeech(['love']);
 await vi.waitFor(()=>expect(frames).toHaveLength(1));complete(0);await preparation;
 expect(starts).toBe(0);
 await player.playSpeech('love');expect(starts).toBe(1);expect(frames).toHaveLength(1);
 visible.mockRestore();
});
it('never prepares hidden pages, disabled preparation or unconsented models',async()=>{
 const player=await import('../src/speech/player');
 player.setSpeechPreferences({preload:false});await player.prepareSpeech(['love']);expect(frames).toHaveLength(0);
 player.setSpeechPreferences({preload:true,consent:false});await player.prepareSpeech(['love']);expect(frames).toHaveLength(0);
});
it('does not refill cleared memory from an already-running obsolete generation',async()=>{
 const {IDBFactory}=await import('fake-indexeddb');vi.stubGlobal('indexedDB',new IDBFactory());
 const player=await import('../src/speech/player');
 const play=player.playSpeech('obsolete');await vi.waitFor(()=>expect(frames).toHaveLength(1));
 await player.clearSpeechAudioCache();complete(0);await play;
 expect((await player.speechCacheStats()).memory.entries).toBe(0);expect(starts).toBe(0);
});
it('a delayed idle cache lookup cannot cancel a queued foreground click',async()=>{
 const {IDBFactory}=await import('fake-indexeddb');vi.stubGlobal('indexedDB',new IDBFactory());
 vi.stubGlobal('crypto',{subtle:{digest:async()=>new ArrayBuffer(32)}});
 const {PersistentAudioCache}=await import('../src/speech/persistent-audio');
 const get=vi.spyOn(PersistentAudioCache.prototype,'get').mockResolvedValue(undefined);
 const visible=vi.spyOn(document,'visibilityState','get').mockReturnValue('visible');
 const player=await import('../src/speech/player');
 const obsolete=player.playSpeech('obsolete');await vi.waitFor(()=>expect(frames).toHaveLength(1));player.stopSpeech();
 let resolve!:(value:undefined)=>void;get.mockImplementationOnce(()=>new Promise(r=>{resolve=r;}));
 const warm=player.prepareSpeech(['warm']);await vi.waitFor(()=>expect(resolve).toBeTypeOf('function'));
 const foreground=player.playSpeech('foreground');await settle();resolve(undefined);await settle();complete(0);
 await vi.waitFor(()=>expect(frames).toHaveLength(2));expect(frames[1].data.text).toBe('foreground');complete(1);
 await Promise.all([obsolete,warm,foreground]);get.mockRestore();visible.mockRestore();
});
it('prepares selected word in both saved accents and its sentence without playing',async()=>{
 const visible=vi.spyOn(document,'visibilityState','get').mockReturnValue('visible');
 const player=await import('../src/speech/player');player.setSpeechPreferences({usVoice:'am_michael',gbVoice:'bm_fable'});
 const prep=player.prepareSpeech(['beautiful'],{sentence:'Learning beautiful English sentences can be interesting.',bothAccents:true});
 await vi.waitFor(()=>expect(frames).toHaveLength(1));expect(frames[0].data.voice).toBe('am_michael');complete(0);
 await vi.waitFor(()=>expect(frames).toHaveLength(2));expect(frames[1].data.voice).toBe('bm_fable');complete(1);
 await vi.waitFor(()=>expect(frames).toHaveLength(3));expect(frames[2].data.text).toBe('Learning beautiful English sentences can be interesting.');complete(2);
 await prep;expect(starts).toBe(0);visible.mockRestore();
});
it('material cancellation drops remaining idle preparation but preserves the running cache',async()=>{
 vi.spyOn(document,'visibilityState','get').mockReturnValue('visible');const player=await import('../src/speech/player');const controller=new AbortController();
 const prep=player.prepareSpeech(['preserve','realize'],{signal:controller.signal,bothAccents:true});await vi.waitFor(()=>expect(frames).toHaveLength(1));
 controller.abort();complete(0);await prep;expect(frames).toHaveLength(1);expect(starts).toBe(0);
 const play=player.playSpeech('preserve');await play;expect(starts).toBe(1);expect(frames).toHaveLength(1);
});
it('prepares both complete-sentence accents and a nearby word, and ready playback never re-infers',async()=>{
 vi.spyOn(document,'visibilityState','get').mockReturnValue('visible');const player=await import('../src/speech/player');
 const prep=player.prepareSpeech(['beautiful','truth'],{sentence:'We meet again.',bothAccents:true,sentenceAccents:true});
 for(let i=0;i<6;i++){await vi.waitFor(()=>expect(frames).toHaveLength(i+1));complete(i);}
 await prep;expect(player.speechReadiness('We meet again.','af_heart')).toBe(true);expect(player.speechReadiness('We meet again.','bf_emma')).toBe(true);
 await player.playSpeech('We meet again.','bf_emma');expect(frames).toHaveLength(6);expect(starts).toBe(1);player.setSpeechPreferences({speed:'slow'});expect(player.speechReadiness('We meet again.','bf_emma')).toBe(false);
});
it('model warmup is consent/cache-only and reuses the same worker without sound',async()=>{
 const player=await import('../src/speech/player');const warm=player.warmSpeechModel();await vi.waitFor(()=>expect(frames).toHaveLength(1));expect(frames[0].data).toMatchObject({action:'warm'});complete(0);await warm;expect(starts).toBe(0);await player.warmSpeechModel();expect(frames).toHaveLength(1);
});
it('an idle model warmup cannot supersede foreground speech generation',async()=>{
 const player=await import('../src/speech/player');const play=player.playSpeech('foreground speech');await vi.waitFor(()=>expect(frames).toHaveLength(1));const warm=player.warmSpeechModel();await settle();complete(0);await Promise.all([play,warm]);expect(starts).toBe(1);
});
it('explicit prepare-first never autoplays and the next prepared click bypasses inference',async()=>{
 const player=await import('../src/speech/player');const prepare=player.playSpeech('interesting','bf_emma',{prepareOnly:true});await vi.waitFor(()=>expect(frames).toHaveLength(1));complete(0);await prepare;expect(starts).toBe(0);expect(player.speechReadiness('interesting','bf_emma')).toBe(true);await player.playSpeech('interesting','bf_emma');expect(starts).toBe(1);expect(frames).toHaveLength(1);
});
it('prepare-first with no model reports the missing model without system fallback or audio',async()=>{
 model.modelCached.mockResolvedValue(false);const player=await import('../src/speech/player');await player.playSpeech('interesting','bf_emma',{prepareOnly:true});expect(frames).toHaveLength(0);expect(starts).toBe(0);expect(player.speechReadiness('interesting','bf_emma')).toBe(false);
});
it('awakens an authorized audio output without synthesis or automatic playback',async()=>{
 const player=await import('../src/speech/player');await player.wakeSpeechOutput();expect(frames).toHaveLength(0);expect(starts).toBe(0);
});
it('prepare-only cannot speak even when the selected engine is system TTS',async()=>{
 const speak=vi.fn();vi.stubGlobal('SpeechSynthesisUtterance',class{constructor(public text:string){}});vi.stubGlobal('speechSynthesis',{getVoices:()=>[{name:'Local',voiceURI:'local',lang:'en-US',localService:true}],speak,cancel:vi.fn()});const player=await import('../src/speech/player');player.setSpeechPreferences({engine:'system'});await player.playSpeech('word',undefined,{prepareOnly:true});expect(speak).not.toHaveBeenCalled();
});
it('retains a nearby sentence inside the bounded six-job plan rather than dropping it behind both keyword accents',async()=>{
 vi.spyOn(document,'visibilityState','get').mockReturnValue('visible');const player=await import('../src/speech/player');const prep=player.prepareSpeech(['interesting','realized'],{sentence:'Current sentence.',bothAccents:true,sentenceAccents:true,adjacentSentences:['Nearby sentence.']});for(let i=0;i<6;i++){await vi.waitFor(()=>expect(frames).toHaveLength(i+1));complete(i);}await prep;expect(frames.map(f=>f.data.text)).toContain('Nearby sentence.');expect(starts).toBe(0);
});
it('does not advertise ready until a native AudioBuffer exists, and restores an evicted buffer without inference',async()=>{
 vi.stubGlobal('AudioBuffer',class{constructor(){throw Error('native buffer capacity');}});
 const player=await import('../src/speech/player'),prep=player.playSpeech('beautiful','bf_emma',{prepareOnly:true});await vi.waitFor(()=>expect(frames).toHaveLength(1));complete(0);await prep;expect(player.speechReadiness('beautiful','bf_emma')).toBe(false);
 vi.stubGlobal('AudioBuffer',class{copyToChannel=vi.fn();});await player.playSpeech('beautiful','bf_emma',{prepareOnly:true});expect(player.speechReadiness('beautiful','bf_emma')).toBe(true);expect(frames).toHaveLength(1);expect(starts).toBe(0);await player.playSpeech('beautiful','bf_emma');expect(starts).toBe(1);expect(frames).toHaveLength(1);
});
it('hands prepared PCM to the player without waiting for optional disk persistence',async()=>{
 const {IDBFactory}=await import('fake-indexeddb');vi.stubGlobal('indexedDB',new IDBFactory());vi.stubGlobal('crypto',{subtle:{digest:async()=>new ArrayBuffer(32)}});
 const {PersistentAudioCache}=await import('../src/speech/persistent-audio');let finish!:()=>void;
 const put=vi.spyOn(PersistentAudioCache.prototype,'put').mockImplementation(()=>new Promise<void>(r=>{finish=r;}));
 const player=await import('../src/speech/player'),play=player.playSpeech('prepared');await vi.waitFor(()=>expect(frames).toHaveLength(1));complete(0);await settle();
 try{expect(starts).toBe(1);}finally{finish?.();await play;put.mockRestore();}
});
it('does not start stale inference when stopped during the queued disk lookup',async()=>{
 const {IDBFactory}=await import('fake-indexeddb');vi.stubGlobal('indexedDB',new IDBFactory());vi.stubGlobal('crypto',{subtle:{digest:async()=>new ArrayBuffer(32)}});
 const {PersistentAudioCache}=await import('../src/speech/persistent-audio');let finish!:(value:undefined)=>void;
 const get=vi.spyOn(PersistentAudioCache.prototype,'get').mockResolvedValueOnce(undefined).mockImplementationOnce(()=>new Promise(r=>{finish=r;}));
 const player=await import('../src/speech/player'),play=player.playSpeech('stopped');await vi.waitFor(()=>expect(finish).toBeTypeOf('function'));player.stopSpeech();finish(undefined);await settle();
 try{expect(frames).toHaveLength(0);}finally{if(frames.length)complete(0);await play;get.mockRestore();}
});
it('does not make a foreground miss wait for the OCR background cooldown',async()=>{
 vi.useFakeTimers();vi.spyOn(document,'visibilityState','get').mockReturnValue('visible');const player=await import('../src/speech/player');player.setSpeechCaptureLoad(true,100);
 const prep=player.prepareSpeech(['background']);await settle();expect(frames).toHaveLength(1);complete(0);await settle();
 const play=player.playSpeech('foreground');await settle();
 try{expect(frames).toHaveLength(2);}finally{await vi.advanceTimersByTimeAsync(400);if(frames.length>1)complete(1);await Promise.all([play,prep]);vi.useRealTimers();}
});
it('keeps selected preparation ahead of a later speculative viewport plan',async()=>{
 vi.spyOn(document,'visibilityState','get').mockReturnValue('visible');const player=await import('../src/speech/player');
 const selected=player.prepareSpeech(['selected'],{bothAccents:true,priority:10});await vi.waitFor(()=>expect(frames).toHaveLength(1));
 const viewport=player.prepareSpeech(['viewport'],{priority:0});complete(0);await vi.waitFor(()=>expect(frames).toHaveLength(2));
 try{expect(frames[1].data).toMatchObject({text:'selected',voice:'bf_emma'});}finally{complete(1);await Promise.all([selected,viewport]);}
});
it('reports cache hits as zero current inference rather than inheriting old worker timings',async()=>{
 const player=await import('../src/speech/player');const play=player.playSpeech('cached');await settle();complete(0);await play;await player.playSpeech('cached');
 const {renderHook}=await import('@testing-library/react');const hook=renderHook(()=>player.useSpeech());
 expect(hook.result.current.metrics?.pipeline?.workerRoundTripMs).toBe(0);expect(hook.result.current.metrics?.pipeline?.diskWriteMs).toBe(0);hook.unmount();
});
it('reserves selected preparation priority while the first model lookup is pending',async()=>{
 vi.spyOn(document,'visibilityState','get').mockReturnValue('visible');let finish!:(value:boolean)=>void;model.modelCached.mockImplementationOnce(()=>new Promise(r=>{finish=r;}));
 const player=await import('../src/speech/player'),selected=player.prepareSpeech(['selected'],{priority:10});await settle();const viewport=player.prepareSpeech(['viewport'],{priority:0});await settle();finish(true);await vi.waitFor(()=>expect(frames).toHaveLength(1));
 try{expect(frames[0].data.text).toBe('selected');}finally{complete(0);await Promise.all([selected,viewport]);}
});
it('marks a foreground intent before async lookups so canceled warmup cannot overtake it',async()=>{
 let warm!:(v:boolean)=>void,foreground!:(v:boolean)=>void;model.modelCached.mockImplementationOnce(()=>new Promise(r=>{warm=r;})).mockImplementationOnce(()=>new Promise(r=>{foreground=r;}));
 const player=await import('../src/speech/player'),warming=player.warmSpeechModel();await settle();const play=player.playSpeech('foreground');await settle();warm(true);await warming;
 const prep=player.prepareSpeech(['background']);await settle();foreground(true);await vi.waitFor(()=>expect(frames).toHaveLength(1));
 try{expect(frames[0].data.text).toBe('foreground');}finally{complete(0);await Promise.all([prep,play]);}
});
it('does not claim playing or infer when resume resolves with a suspended output',async()=>{
 vi.stubGlobal('AudioContext',class{state='suspended';resume=async()=>{};close=async()=>{};});
 const player=await import('../src/speech/player');const play=player.playSpeech('quiet');await settle();
 try{expect(frames).toHaveLength(0);}finally{if(frames.length)complete(0);await play;}
 const {renderHook}=await import('@testing-library/react');const h=renderHook(()=>player.useSpeech());expect(h.result.current.phase).toBe('idle');expect(h.result.current.message).toContain('音频输出');h.unmount();
});
it('completing a model download never stops or relabels newer foreground playback',async()=>{
 let finish!:()=>void;model.downloadModel.mockImplementationOnce(()=>new Promise<void>(r=>{finish=r;}));
 const player=await import('../src/speech/player');const loading=player.enableKokoro({background:true});await settle();
 const play=player.playSpeech('new foreground','bf_emma');await settle();complete(0);await play;
 const {renderHook}=await import('@testing-library/react');const hook=renderHook(()=>player.useSpeech());expect(hook.result.current.phase).toBe('playing');const revision=player.speechRevision();
 finish();await loading;expect(player.speechRevision()).toBe(revision);expect(hook.result.current.phase).toBe('playing');expect(hook.result.current.activeText).toBe('new foreground');expect(hook.result.current.preferences.gbVoice).toBe('bf_emma');hook.unmount();
});
it('merges simultaneous model requests and never grants background speech consent',async()=>{
 const player=await import('../src/speech/player');player.setSpeechPreferences({consent:false});model.downloadModel.mockClear();await player.enableKokoro({background:true});expect(model.downloadModel).not.toHaveBeenCalled();
 let finish!:()=>void;model.downloadModel.mockImplementationOnce(()=>new Promise<void>(r=>{finish=r;}));const first=player.enableKokoro(),second=player.enableKokoro();expect(first).toBe(second);await settle();expect(model.downloadModel).toHaveBeenCalledOnce();finish();await Promise.all([first,second]);
});
it('an old explicit download cannot re-enable an engine the user disabled during download',async()=>{
 let finish!:()=>void;model.downloadModel.mockImplementationOnce(()=>new Promise<void>(r=>{finish=r;}));const player=await import('../src/speech/player');const loading=player.enableKokoro();player.setSpeechPreferences({engine:'system',consent:false});finish();await loading;
 const {renderHook}=await import('@testing-library/react');const hook=renderHook(()=>player.useSpeech());expect(hook.result.current.preferences.engine).toBe('system');expect(hook.result.current.preferences.consent).toBe(false);expect(hook.result.current.cached).toBe(true);hook.unmount();
});

it("isolates selected readings from each other and the ordinary word cache", async () => {
  const player = await import("../src/speech/player");
  for (const [index, phonemes] of [undefined, "ɹˈɛd", "ɹˈiːd"].entries()) {
    const play = player.playSpeech("read", "af_heart", phonemes ? { phonemes } : {});
    await vi.waitFor(() => expect(frames).toHaveLength(index + 1));
    expect(frames[index].data).toMatchObject({ text: "read", voice: "af_heart" });
    expect(Reflect.get(frames[index].data, "phonemes")).toBe(phonemes);
    complete(index);
    await play;
  }
  await player.playSpeech("read", "af_heart", { phonemes: "ɹˈɛd" });
  expect(frames).toHaveLength(3);
  expect(starts).toBe(4);
});

it("does not play a stale pronunciation after switching to another reading of the same spelling", async () => {
  const player = await import("../src/speech/player");
  const past = player.playSpeech("read", "af_heart", { phonemes: "ɹˈɛd" });
  await vi.waitFor(() => expect(frames).toHaveLength(1));
  const present = player.playSpeech("read", "af_heart", { phonemes: "ɹˈiːd" });
  complete(0);
  await past;
  expect(starts).toBe(0);
  await vi.waitFor(() => expect(frames).toHaveLength(2));
  expect(Reflect.get(frames[1].data, "phonemes")).toBe("ɹˈiːd");
  complete(1);
  await present;
  expect(starts).toBe(1);
});

it("does not substitute an uncontrolled system reading after an explicit phoneme failure", async () => {
  const speak=vi.fn(),getVoices=vi.fn(()=>[]);
  vi.stubGlobal("speechSynthesis",{speak,cancel:vi.fn(),getVoices});
  const player=await import("../src/speech/player");
  const play=player.playSpeech("read","af_heart",{phonemes:"ɹˈɛd"});
  await vi.waitFor(()=>expect(frames).toHaveLength(1));
  frames[0].worker.onmessage?.({data:{id:frames[0].data.id,error:"tokenizer rejected the request"}});
  await play;
  expect(starts).toBe(0);
  expect(speak).not.toHaveBeenCalled();
  expect(getVoices).not.toHaveBeenCalled();
  expect(player.speechReadiness("read","af_heart","ɹˈɛd")).toBe(false);
});

it.each(["missing model", "no consent"])("does not substitute system audio for a bound reading with %s", async (unavailable) => {
  const speak = vi.fn();
  vi.stubGlobal("SpeechSynthesisUtterance", class { constructor(public text: string) {} });
  vi.stubGlobal("speechSynthesis", {
    speak,
    cancel: vi.fn(),
    getVoices: () => [{ name: "Local", voiceURI: "local", lang: "en-US", localService: true }],
  });
  if (unavailable === "missing model") model.modelCached.mockResolvedValue(false);
  else localStorage.setItem("sentence-dock.speech.v1", JSON.stringify({ consent: false }));
  const player = await import("../src/speech/player");
  await player.playSpeech("read", "af_heart", { phonemes: "ɹˈɛd" });
  expect(speak).not.toHaveBeenCalled();
  expect(starts).toBe(0);
  expect(frames).toHaveLength(0);
  const { renderHook } = await import("@testing-library/react");
  const { result, unmount } = renderHook(() => player.useSpeech());
  expect(result.current.message).toContain("语境发音未播放");
  unmount();
});
it('defers model-only idle initialization while OCR capture is active',async()=>{
 const player=await import('../src/speech/player');
 player.setSpeechCaptureLoad(true,80);
 const blocked=player.warmSpeechModel();
 await settle();
 if(frames.length)complete(0);
 await blocked;
 expect(frames).toHaveLength(0);
 player.setSpeechCaptureLoad(false);
 const warm=player.warmSpeechModel();
 await vi.waitFor(()=>expect(frames).toHaveLength(1));
 complete(0);await warm;
 expect(starts).toBe(0);
});
it('does not warm merely because download consent exists without an explicit idle-preparation choice',async()=>{
 localStorage.setItem('sentence-dock.speech.v1',JSON.stringify({consent:true}));
 const player=await import('../src/speech/player'),warm=player.warmSpeechModel();
 await settle();if(frames.length)complete(0);await warm;
 expect(frames).toHaveLength(0);
});
it('releases the resident runtime when idle preparation is disabled but preserves ready audio',async()=>{
 const player=await import('../src/speech/player');
 const first=player.playSpeech('preserve');await settle();complete(0);await first;
 const previous=frames[0].worker;
 player.setSpeechPreferences({preload:false});
 expect(previous.terminate).toHaveBeenCalledOnce();
 expect(player.speechReadiness('preserve','af_heart')).toBe(true);
 await player.playSpeech('preserve','af_heart');expect(frames).toHaveLength(1);expect(starts).toBe(2);
 const next=player.playSpeech('different word');await settle();expect(frames[1].worker).not.toBe(previous);complete(1);await next;
 expect(starts).toBe(3);
});
it('can stop an idle initialization and ignores errors from its disposed worker after reopening',async()=>{
 const player=await import('../src/speech/player');player.setSpeechPreferences({preload:true});
 const warm=player.warmSpeechModel();await vi.waitFor(()=>expect(frames).toHaveLength(1));
 const previous=frames[0].worker;
 player.setSpeechPreferences({preload:false});
 if(!previous.terminate.mock.calls.length)complete(0);
 await warm;expect(previous.terminate).toHaveBeenCalledOnce();
 player.setSpeechPreferences({preload:true});
 const next=player.warmSpeechModel();await vi.waitFor(()=>expect(frames).toHaveLength(2));
 previous.onerror?.();complete(0);
 expect(frames[1].worker.terminate).not.toHaveBeenCalled();complete(1);await next;
 expect(starts).toBe(0);
});
it.each([{consent:false},{engine:'system' as const}])('releases model residency when access changes: %j',async update=>{
 const player=await import('../src/speech/player');player.setSpeechPreferences({preload:true});
 const warm=player.warmSpeechModel();await vi.waitFor(()=>expect(frames).toHaveLength(1));complete(0);await warm;
 player.setSpeechPreferences(update);
 expect(frames[0].worker.terminate).toHaveBeenCalledOnce();expect(starts).toBe(0);
});
