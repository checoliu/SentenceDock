// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { DEFAULT_SPEECH } from "../src/speech/preferences";
const player = vi.hoisted(() => ({
  speechRevision:()=>0,playSpeech: vi.fn(),
  prepareSpeech: vi.fn(async()=>{}),
  warmSpeechModel:vi.fn(async()=>{}),
  useAudioReady:vi.fn(()=>false),
  speechCacheStats: vi.fn(async()=>({memory:{entries:0,bytes:0,limit:0},disk:null})),
  clearSpeechAudioCache: vi.fn(async()=>{}),
  stopSpeech: vi.fn(),
  setSpeechPreferences: vi.fn(),
  refreshModelCache: vi.fn(),
  enableKokoro: vi.fn(),
  cancelModelDownload: vi.fn(),
  useSpeech: vi.fn(),
}));
vi.mock("../src/speech/player", () => player);
import { SpeechSettings } from "../src/components/SpeechSettings";
import { PronounceButton } from "../src/components/PronounceButton";
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});
function state(overrides = {}) {
  player.useSpeech.mockReturnValue({
    preferences: DEFAULT_SPEECH,
    phase: "idle",
    cached: false,
    progress: 0,
    metrics: null,
    message: "",
    activeText: "",
    ...overrides,
  });
}
it("shows size and source, requires acknowledgement, and never auto plays", () => {
  state();
  render(<SpeechSettings />);
  expect(screen.getByText(/92.4 MB/).textContent).toContain("Hugging Face");
  const download = screen.getByRole("button", {
    name: "下载并启用 Kokoro",
  }) as HTMLButtonElement;
  expect(download.disabled).toBe(true);
  fireEvent.click(screen.getByRole("checkbox", { name: /我了解下载/ }));
  expect(download.disabled).toBe(false);
  expect(player.enableKokoro).not.toHaveBeenCalled();
  expect(player.playSpeech).not.toHaveBeenCalled();
  fireEvent.click(download);
  expect(player.enableKokoro).toHaveBeenCalledOnce();
});
it("enumerates only actual local English voices and auditions selected content on click", () => {
  state({ cached: true });
  vi.stubGlobal("speechSynthesis", {
    getVoices: () => [
      {
        localService: true,
        name: "Samantha",
        lang: "en-US",
        voiceURI: "local",
      },
      {
        localService: false,
        name: "Remote",
        lang: "en-US",
        voiceURI: "remote",
      },
    ],
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  });
  render(<SpeechSettings />);
  expect(screen.getByRole("option", { name: "Samantha · en-US" })).toBeTruthy();
  expect(screen.queryByRole("option", { name: /Remote/ })).toBeNull();
  fireEvent.change(screen.getByLabelText("试听内容"), {
    target: { value: "let's" },
  });
  expect(player.playSpeech).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "试听 Emma" }));
  expect(player.playSpeech).toHaveBeenCalledWith("let's", "bf_emma");
});
it("word and source-sentence buttons preserve exact text and expose only compact controls", () => {
  state({preferences:{...DEFAULT_SPEECH,consent:true},cached:true});
  const sentence = "I realized that learning English could be interesting.";
  render(
    <>
      <PronounceButton word="understood" />
      <PronounceButton word={sentence} compact />
    </>,
  );
  expect(screen.getAllByLabelText("发音口音")).toHaveLength(1);
  fireEvent.click(
    screen.getByRole("button", { name: "准备 understood 的本地英语发音" }),
  );
  expect(player.playSpeech).toHaveBeenLastCalledWith("understood",undefined,{prepareOnly:true});
  fireEvent.click(
    screen.getByRole("button", { name: `准备 ${sentence} 的本地英语发音` }),
  );
  expect(player.playSpeech).toHaveBeenLastCalledWith(sentence,undefined,{prepareOnly:true});
});
it("keeps a failed playback notice visible", () => {
  state({ activeText: "schedule", message: "本地系统英语声音不可用" });
  render(<PronounceButton word="schedule" />);
  expect(screen.getByRole("status").textContent).toContain("不可用");
});

it("cached model with missing preferences can be explicitly enabled again", () => {
  state({ cached: true });
  render(<SpeechSettings />);
  const enable = screen.getByRole("button", {
    name: "启用已缓存的 Kokoro",
  }) as HTMLButtonElement;
  expect(enable.disabled).toBe(true);
  fireEvent.click(screen.getByRole("checkbox", { name: /我了解下载/ }));
  fireEvent.click(enable);
  expect(player.enableKokoro).toHaveBeenCalledOnce();
});
it("does not mislabel an unavailable or Australian system voice as American", () => {
  state({
    activeText: "test",
    diagnostic: { engine: "system", language: "en-AU" },
  });
  render(<PronounceButton word="test" compact />);
  expect(document.querySelector(".speech-engine-badge")).toBeNull();
  expect(screen.queryByText("美音 · 系统语音")).toBeNull();
});

it("disabled local AI routes to settings without starting audio or a download",()=>{state();const open=vi.fn();window.addEventListener("sentence-dock:open-speech-settings",open);render(<PronounceButton word="learning"/>);fireEvent.click(screen.getByRole("button",{name:"启用本地发音：learning 的本地英语发音"}));expect(open).toHaveBeenCalledOnce();expect(player.playSpeech).not.toHaveBeenCalled();expect(player.enableKokoro).not.toHaveBeenCalled();window.removeEventListener("sentence-dock:open-speech-settings",open);});

it('an unenabled sentence voice stays in the subtitle window without navigating or downloading',()=>{state();const open=vi.fn();window.addEventListener('sentence-dock:open-speech-settings',open);try{render(<PronounceButton word="We preserve our notes." controls={false} stayInWindow/>);fireEvent.click(screen.getByRole('button',{name:/启用本地发音：We preserve/}));expect(screen.getByText('本地发音未启用')).toBeTruthy();expect(open).not.toHaveBeenCalled();expect(player.playSpeech).not.toHaveBeenCalled();expect(player.enableKokoro).not.toHaveBeenCalled();}finally{window.removeEventListener('sentence-dock:open-speech-settings',open);}});

it('both unenabled word accents stay inside the subtitle document',async()=>{state();const {AccentPronunciation}=await import('../src/components/AccentPronunciation');const open=vi.fn();window.addEventListener('sentence-dock:open-speech-settings',open);try{render(<AccentPronunciation word="running" details={null} compact stayInWindow/>);fireEvent.click(screen.getByRole('button',{name:/running 的美音/}));fireEvent.click(screen.getByRole('button',{name:/running 的英音/}));expect(screen.getByText('本地发音未启用')).toBeTruthy();expect(open).not.toHaveBeenCalled();expect(player.playSpeech).not.toHaveBeenCalled();}finally{window.removeEventListener('sentence-dock:open-speech-settings',open);}});

it('a PiP playback failure keeps its real error but offers no owner-page settings jump',()=>{state({activeText:'running',message:'Kokoro 模型缓存暂不可用，请检查声音设置。'});render(<PronounceButton word="running" stayInWindow controls={false}/>);expect(screen.getByText(/Kokoro 模型缓存暂不可用/)).toBeTruthy();expect(screen.queryByRole('button',{name:'声音设置'})).toBeNull();});

it("uses the verified source IPA of the selected read variant when the user clicks an accent", async () => {
  const { default: cases } = await import("../docs/v0322/cases.json");
  const { AccentPronunciation } = await import("../src/components/AccentPronunciation");
  const reading = cases.find(sample => sample.id === "read-perfect")?.reading;
  state({ preferences: { ...DEFAULT_SPEECH, consent: true }, cached: true });
  render(<AccentPronunciation word="read" details={null} contextReading={reading as NonNullable<Parameters<typeof AccentPronunciation>[0]["contextReading"]>} card />);
  fireEvent.click(screen.getByRole("button", { name: /read 的美音/ }));
  expect(player.playSpeech).toHaveBeenLastCalledWith("read", "af_heart", { phonemes: "ɹˈɛd" });
});

it("waits for a bound spelling's context even when standalone audio is ready",async()=>{
  const {AccentPronunciation}=await import('../src/components/AccentPronunciation');
  const {default:cases}=await import('../docs/v0322/cases.json');
  const reading=cases.find(sample=>sample.id==='read-perfect')?.reading as NonNullable<Parameters<typeof AccentPronunciation>[0]['contextReading']>;
  state({preferences:{...DEFAULT_SPEECH,consent:true},cached:true});
  player.useAudioReady.mockReturnValueOnce(true).mockReturnValueOnce(true);
  const view=render(<AccentPronunciation word="read" details={null} contextPending loading card/>);
  const accent=screen.getByRole('button',{name:/read 的美音/}) as HTMLButtonElement;
  expect(accent.disabled).toBe(true);
  expect(accent.dataset.speechMode).toBe('pending');
  expect(accent.dataset.audioReady).toBe('false');
  fireEvent.click(accent);
  expect(player.playSpeech).not.toHaveBeenCalled();
  view.rerender(<AccentPronunciation word="read" details={null} contextReading={reading} card/>);
  fireEvent.click(screen.getByRole('button',{name:/read 的美音/}));
  expect(player.playSpeech).toHaveBeenCalledExactlyOnceWith('read','af_heart',{phonemes:'ɹˈɛd'});
});

it("does not delay ordinary spellings while contextual dictionary data loads",async()=>{
  const {AccentPronunciation}=await import('../src/components/AccentPronunciation');
  state({preferences:{...DEFAULT_SPEECH,consent:true},cached:true});
  render(<AccentPronunciation word="garden" details={null} contextPending loading card/>);
  expect((screen.getByRole('button',{name:/garden 的美音/}) as HTMLButtonElement).disabled).toBe(false);
});

it("does not advertise a cached citation recording while the original sentence is being checked",async()=>{
  const {LocalSpeechPreparation}=await import('../src/components/LocalSpeechPreparation');
  state({preferences:{...DEFAULT_SPEECH,consent:true},cached:true});
  player.refreshModelCache.mockResolvedValueOnce(undefined);
  player.useAudioReady.mockReturnValueOnce(true).mockReturnValueOnce(true);
  render(<LocalSpeechPreparation word="read" contextPending/>);
  expect(screen.getByRole('status').textContent).toBe('正在核对原句读音');
  expect(screen.queryByText('本地发音已就绪')).toBeNull();
});

it("compact cards wait for sentence evidence but not for citation-only words",async()=>{
  const {MiniWordCard}=await import('../src/components/MiniWordCard');
  state({preferences:{...DEFAULT_SPEECH,consent:true},cached:true});
  const props={
    lookup:()=>new Promise<never>(()=>{}),
    detailsLookup:()=>new Promise<never>(()=>{}),
    compact:true, allowReturn:false, busy:false, onSave:async()=>true, onReturn:()=>{},
  };
  const view=render(<MiniWordCard {...props} selection={{word:'read',sentence:'We have already read the report.',sourceTitle:'字幕'}}/>);
  const accent=()=>screen.getByRole('button',{name:/read 的美音/}) as HTMLButtonElement;
  expect(accent().disabled).toBe(true);
  fireEvent.click(accent());
  expect(player.playSpeech).not.toHaveBeenCalled();
  view.rerender(<MiniWordCard {...props} selection={{word:'read',sentence:'read',sourceTitle:'词库'}}/>);
  expect(accent().disabled).toBe(false);
});

it('offers an accessible retry when weights exist but background runtime preparation failed',()=>{
 player.useSpeech.mockReturnValue({preferences:{...DEFAULT_SPEECH,consent:true},phase:'idle',cached:true,progress:99,metrics:null,message:'',activeText:'',assetStatus:'error',modelError:'运行资源下载失败'});
 render(<SpeechSettings/>);expect(screen.getByRole('alert').textContent).toContain('运行资源下载失败');fireEvent.click(screen.getByRole('button',{name:'重新准备朗读文件'}));expect(player.enableKokoro).toHaveBeenCalledOnce();
});
it('keeps cancellation available while background runtime files follow already cached weights',()=>{
 player.useSpeech.mockReturnValue({preferences:{...DEFAULT_SPEECH,consent:true},phase:'idle',cached:true,progress:99,metrics:null,message:'',activeText:'',assetStatus:'downloading',modelPreparing:true});
 render(<SpeechSettings/>);fireEvent.click(screen.getByRole('button',{name:'取消下载'}));expect(player.cancelModelDownload).toHaveBeenCalledOnce();
});
