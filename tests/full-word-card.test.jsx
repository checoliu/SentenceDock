// @vitest-environment jsdom
import React from "react";
import { afterEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { readFile } from "node:fs/promises";
import { gunzipSync } from "node:zlib";
import { createWordDetails } from "../src/word-details";
import { DEFAULT_SPEECH } from "../src/speech/preferences";
const player = vi.hoisted(() => ({
  refreshModelCache:vi.fn(async()=>true),enableKokoro:vi.fn(),cancelModelDownload:vi.fn(),
  speechRevision:()=>0,playSpeech: vi.fn(),
  prepareSpeech: vi.fn(async()=>{}),
  warmSpeechModel:vi.fn(async()=>{}),
  useAudioReady:vi.fn(()=>false),
  speechCacheStats: vi.fn(async()=>({memory:{entries:0,bytes:0,limit:0},disk:null})),
  clearSpeechAudioCache: vi.fn(async()=>{}),
  stopSpeech: vi.fn(),
  setSpeechPreferences: vi.fn(),
  useSpeech: vi.fn(),
}));
vi.mock("../src/speech/player", () => player);
import { AccentPronunciation } from "../src/components/AccentPronunciation";
import { WordEditor } from "../src/components/WordEditor";
const details = createWordDetails(async (name) =>
  JSON.parse(
    gunzipSync(
      await readFile(
        new URL("../public/word-details/" + name, import.meta.url),
      ),
    ).toString(),
  ),
);
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});
function prefs() {
  player.useAudioReady.mockReturnValue(true);
  player.useSpeech.mockReturnValue({
    preferences: {
      ...DEFAULT_SPEECH,
      consent:true,
      usVoice: "am_michael",
      gbVoice: "bf_emma",
    },
    cached:true,
    phase: "idle",
    activeText: "",
    message: "",
  });
}
it("independent accent buttons use different saved voices and independently sourced IPA", async () => {
  prefs();
  const data = await details.lookup("record");
  render(<AccentPronunciation word="record" details={data} />);
  const us = screen.getByRole("button", { name: "播放 record 的美音" });
  const gb = screen.getByRole("button", { name: "播放 record 的英音" });
  expect(us.parentElement.textContent).toContain("/ˈrɛkɚd/");
  expect(gb.parentElement.textContent).toContain("/ˈrɛkɔːd/");
  expect(gb.parentElement.textContent).not.toContain("/ˈrɛkɚd/");
  fireEvent.click(us);
  fireEvent.click(gb);
  expect(player.playSpeech.mock.calls).toEqual([
    ["record", "am_michael"],
    ["record", "bf_emma"],
  ]);
});
it("missing regional IPA remains missing even if a generic IPA is available", () => {
  prefs();
  render(
    <AccentPronunciation
      word="test"
      details={{
        query: "test",
        lemmas: [],
        entries: [
          {
            word: "test",
            pos: "noun",
            pronunciations: [{ ipa: "/generic/", accent: "unknown" }],
            senses: [],
          },
        ],
      }}
    />,
  );
  expect(screen.getAllByText("未标注此地区")).toHaveLength(2);
  expect(screen.getByText("/generic/")).toBeTruthy();
  expect(
    screen.getByRole("button", { name: "播放 test 的美音" }).textContent,
  ).not.toContain("/generic/");
  expect(player.playSpeech).not.toHaveBeenCalled();
});
it("full card presents sourced sections while preserving manual meaning and the exact source", async () => {
  prefs();
  const selection = {
    word: "preserve",
    sentence: "We preserve food.",
    sourceTitle: "Personal reading",
  };
  const existing = {
    id: "preserve",
    original: "preserve",
    lemma: "preserve",
    meaning: "我的保留筆記與學習",
    sentence: "Old source sentence.",
    sourceTitle: "Old source",
    status: "learning",
    createdAt: 1,
    updatedAt: 2,
    reviews: 3,
    dueAt: 4,
  };
  const save = vi.fn(async () => true);
  render(
    <WordEditor
      selection={selection}
      existing={existing}
      busy={false}
      onSave={save}
      detailsLookup={(w, l) => details.lookup(w, l)}
      lookup={async () => ({
        query: "preserve",
        lemmas: [],
        expansions: [],
        entries: [
          {
            word: "preserve",
            pos: "verb",
            phonetics: [],
            senses: [{ gloss: "保存", tags: ["transitive"], topics: [] }],
          },
        ],
        contextMatched: false,
        contextNote: "",
      })}
    />,
  );
  await screen.findByText("词典详细释义");
  expect(screen.getByText("例句").closest("details").open).toBe(true);
  expect(screen.getByText("更多词典例句")).toBeTruthy();
  expect(screen.getByText("拓展学习").closest("details").open).toBe(false);
  expect(screen.getByLabelText(/中文释义/).value).toBe("我的保留筆記與學習");
  fireEvent.click(screen.getByRole("button", { name: "保存修改" }));
  await waitFor(() => expect(save).toHaveBeenCalled());
  expect(save.mock.calls[0][0]).toMatchObject({
    original: "preserve",
    meaning: "我的保留筆記與學習",
    sentence: "Old source sentence.",
    reviews: 3,
  });
  expect(screen.queryByText("应用原创例句")).toBeNull();
});
it("does not mistake equivalent noun/verb IPA variants for a heteronym", async () => {
  prefs();
  render(
    <AccentPronunciation
      word="preserve"
      details={await details.lookup("preserve")}
    />,
  );
  expect(screen.queryByText(/该词存在异读/)).toBeNull();
  expect(
    screen
      .getByRole("button", { name: "播放 preserve 的美音" })
      .parentElement.querySelectorAll(".ipa-reading"),
  ).toHaveLength(1);
});
it("uses a sourced inflection lemma without losing the clicked spelling or saving unexpanded template noise", async () => {
  prefs();
  render(
    <WordEditor
      selection={{
        word: "realized",
        sentence: "I realized that it was true.",
        sourceTitle: "Reading",
      }}
      busy={false}
      onSave={vi.fn()}
      detailsLookup={(w, l) => details.lookup(w, l)}
      lookup={async () => ({
        query: "realized",
        lemmas: [],
        expansions: [],
        entries: [
          {
            word: "realized",
            pos: "verb",
            phonetics: [],
            senses: [{ gloss: ":Template:之過去式", tags: [], topics: [] }],
          },
        ],
        contextMatched: false,
        contextNote: "",
      })}
    />,
  );
  await waitFor(() =>
    expect(screen.getByLabelText(/词形 \/ 原形/).value).toBe("realize"),
  );
  expect(
    screen.getByRole("heading", { name: "realized", exact: true }),
  ).toBeTruthy();
  expect(screen.getByLabelText(/中文释义/).value).toBe("");
  expect(screen.getByText("未收录可靠中文释义，请手动填写。")).toBeTruthy();
});
it("shows loading/error separately from missing IPA, keeping unlabelled dictionary IPA visible without inventing a region", () => {
  prefs();
  const view = render(
    <AccentPronunciation word="test" details={null} loading />,
  );
  expect(screen.getAllByText("正在读取音标…")).toHaveLength(2);
  view.rerender(<AccentPronunciation word="test" details={null} error />);
  expect(screen.getAllByText("音标加载失败")).toHaveLength(2);
  view.rerender(
    <AccentPronunciation
      word="test"
      details={{
        query: "test",
        lemmas: [],
        entries: [
          {
            word: "test",
            pos: "noun",
            pronunciations: [
              {
                ipa: "/generic/",
                accent: "unknown",
                source: "simple",
                tags: [],
              },
            ],
            senses: [],
          },
        ],
      }}
    />,
  );
  expect(screen.getByText(/词典未标地区/)).toBeTruthy();
  expect(screen.getByText("/generic/")).toBeTruthy();
  expect(
    screen.getByRole("button", { name: "播放 test 的美音" }).textContent,
  ).not.toContain("/generic/");
});

it("keeps an ambiguous homograph and shows its related lemma instead of deciding its part of speech", async () => {
  prefs();
  render(<WordEditor selection={{word: "saw", sentence: "I saw a saw.", sourceTitle: "Reading"}} busy={false} onSave={vi.fn()}
    detailsLookup={(w,l)=>details.lookup(w,l)} lookup={async()=>({query:"saw",lemmas:[],expansions:[],entries:[],contextMatched:false,contextNote:""})} />);
  await waitFor(()=>expect(screen.getByText(/词典原形候选/).textContent).toContain("see"));
  expect(screen.getByLabelText(/词形 \/ 原形/).value).toBe("saw");
});
it('shows one primary IPA per accent and keeps variants and roots behind details without ready copy',async()=>{
 prefs();player.useAudioReady.mockReturnValue(true);const data=await details.lookup('interesting');render(<AccentPronunciation word="interesting" details={data}/>);
 expect(screen.getByRole('button',{name:'播放 interesting 的美音'}).parentElement.querySelectorAll('.ipa-reading')).toHaveLength(1);
 expect(screen.getByRole('button',{name:'播放 interesting 的美音'}).textContent).not.toMatch(/adj\.|v\.|就绪/);
 expect(screen.queryByText('就绪')).toBeNull();player.useAudioReady.mockReturnValue(false);
});
it('lets the user explicitly adopt a corrected current-form meaning without silently rewriting a saved note',async()=>{
 prefs();const save=vi.fn(async()=>true),existing={id:'interesting',original:'interesting',lemma:'interest',meaning:'动词：使感兴趣',meaningOrigin:'dictionary',sentence:'It is interesting.',sourceTitle:'Old',status:'learning',createdAt:1,updatedAt:2,reviews:7,dueAt:4};
 render(<WordEditor selection={{word:'interesting',sentence:'It is interesting.',sourceTitle:'Old'}} existing={existing} busy={false} onSave={save} detailsLookup={async()=>({query:'interesting',entries:[],lemmas:[]})} lookup={async()=>({query:'interesting',entries:[{word:'interesting',pos:'adj',phonetics:[],senses:[{gloss:'有趣的',tags:[],topics:[]}]}],lemmas:['interest'],expansions:[],contextMatched:false,contextNote:''})}/>);
 await screen.findByRole('button',{name:'采用当前词形释义'});expect(screen.getByLabelText(/中文释义/).value).toBe('动词：使感兴趣');expect(save).not.toHaveBeenCalled();expect(existing.meaning).toBe('动词：使感兴趣');fireEvent.click(screen.getByRole('button',{name:'采用当前词形释义'}));expect(screen.getByLabelText(/中文释义/).value).toBe('形容词：有趣的');fireEvent.click(screen.getByRole('button',{name:'保存修改'}));await waitFor(()=>expect(save).toHaveBeenCalled());expect(save.mock.calls[0][0]).toMatchObject({meaning:'形容词：有趣的',meaningOrigin:'dictionary',reviews:7,sentence:'It is interesting.'});
});
