// @vitest-environment jsdom
import {afterEach,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
import {AccentPronunciation} from '../src/components/AccentPronunciation';
import {WordEditor} from '../src/components/WordEditor';
import {DEFAULT_SPEECH} from '../src/speech/preferences';
const player=vi.hoisted(()=>({speechRevision:()=>0,useSpeech:vi.fn(),useAudioReady:()=>true,prepareSpeech:vi.fn(),warmSpeechModel:vi.fn(),refreshModelCache:vi.fn(async()=>true),enableKokoro:vi.fn(),cancelModelDownload:vi.fn(),stopSpeech:vi.fn(),setSpeechPreferences:vi.fn(),playSpeech:vi.fn()}));
vi.mock('../src/speech/player',()=>player);
afterEach(()=>{cleanup();localStorage.clear();});
const selected={word:'running',sentence:'Children are running beside the river.',sourceTitle:'Private video title'};
const lookup=async()=>({query:'running',entries:[{word:'run',pos:'verb',phonetics:[],senses:[{gloss:'奔跑',tags:[],topics:[]},{gloss:'走向',tags:[],topics:[]}]}],lemmas:['run'],expansions:[],contextMatched:false,contextNote:''});
const detailsLookup=async()=>({query:'running',entries:[],lemmas:['run']});
function setup(){player.useSpeech.mockReturnValue({preferences:{...DEFAULT_SPEECH,consent:true},phase:'idle',activeText:'',message:'',cached:true});}
it('keeps the fixed hierarchy, all Chinese senses, one open example and a separate save footer',async()=>{
 setup();render(<WordEditor selection={selected} busy={false} onSave={vi.fn()} lookup={lookup} detailsLookup={detailsLookup}/>);
 await screen.findByText('奔跑');
 expect(screen.queryByRole('button',{name:/填入释义|选用/})).toBeNull();
 expect(screen.getByText('走向')).toBeTruthy();
 const example=screen.getByText('例句').closest('details')!;expect(example.open).toBe(true);
 expect(example.querySelector('mark')?.textContent).toBe('running');
 expect(screen.queryByText(selected.sourceTitle)).toBeNull();
 expect(screen.queryByText('词典出处与版权')).toBeNull();
 expect(screen.queryByText('孩子们正在河边奔跑。')).toBeNull();
 expect(screen.getByText('更多学习').closest('details')?.open).toBe(false);
 expect(screen.getByRole('button',{name:'收藏到词库'}).closest('footer')).toBeTruthy();
 const card=document.querySelector('.full-word-card')!;
 const order=['h2','.word-form-note','.accent-pronunciation','.local-speech-preparation','.chinese-definitions','.primary-example','.more-learning'];
 const nodes=order.map(s=>card.querySelector(s)!);expect(nodes.every(Boolean)).toBe(true);
 nodes.slice(1).forEach((node,i)=>expect(nodes[i].compareDocumentPosition(node)&Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy());
});
it('keeps a historical selected meaning and its original sentence without recreating sense-choice buttons',async()=>{
 setup();const save=vi.fn(async(_card:unknown)=>true),existing={id:'running',original:'running',lemma:'run',meaning:'v. 我先前选择的意思',meaningOrigin:'dictionary' as const,dictionarySource:'https://zh.wiktionary.org/wiki/run',sentence:'Old running example.',sourceTitle:'Old source',status:'learning' as const,createdAt:1,updatedAt:2,reviews:7,dueAt:3};
 render(<WordEditor selection={selected} existing={existing} busy={false} onSave={save} lookup={lookup} detailsLookup={detailsLookup}/>);
 await screen.findByText('奔跑');fireEvent.click(screen.getByRole('button',{name:'保存修改'}));
 await waitFor(()=>expect(save).toHaveBeenCalledOnce());expect(save.mock.calls[0][0]).toMatchObject({meaning:existing.meaning,sentence:existing.sentence,dictionarySource:existing.dictionarySource,reviews:7});
 fireEvent.click(screen.getByRole('button',{name:'查看资料与来源'}));
});
it('opens a real dictionary example when there is no source sentence and never duplicates it in more learning',async()=>{
 setup();const sentence='I like running.',translation='我喜欢跑步。';
 const details=async()=>({query:'running',lemmas:[],entries:[{word:'running',pos:'noun',source:'simple' as const,forms:[],related:[],pronunciations:[],senses:[{id:'example',definition:'Running as an activity.',tags:[],examples:[{text:sentence,translation}],synonyms:[],antonyms:[],derived:[],frames:[]}]}]});
 render(<WordEditor selection={{word:'running',sentence:'',sourceTitle:''}} busy={false} onSave={vi.fn()} lookup={lookup} detailsLookup={details}/>);
 await screen.findByText(translation);expect(screen.getByText('例句').closest('details')?.open).toBe(true);expect(screen.getAllByText(translation)).toHaveLength(1);expect(document.querySelector('.dictionary-examples')).toBeNull();
});
it('retains multiple real contraction expansions even without extra lexical data or a unique lemma',async()=>{
 setup();render(<WordEditor selection={{word:"I'd",sentence:"I'd like to learn.",sourceTitle:'Reading'}} busy={false} onSave={vi.fn()} lookup={async()=>({query:"I'd",entries:[],lemmas:[],expansions:['I had','I would'],contextMatched:false,contextNote:''})} detailsLookup={async()=>({query:"I'd",entries:[],lemmas:[]})}/>);
 await screen.findByText('缩写展开：I had / I would（存在歧义）');expect(screen.getByText('原形与拓展')).toBeTruthy();expect(screen.getByLabelText(/词形 \/ 原形/).getAttribute('value')).toBe("i'd");
});

it('compact pronunciation hides the speed selector but retains an explicit stop action',()=>{setup();player.stopSpeech.mockClear();player.useSpeech.mockReturnValue({preferences:{...DEFAULT_SPEECH,consent:true},phase:'playing',activeText:'running',message:'',cached:true});render(<AccentPronunciation word="running" details={null} compact/>);expect(screen.queryByRole('combobox',{name:'单词发音语速'})).toBeNull();fireEvent.click(screen.getByRole('button',{name:'停止发音'}));expect(player.stopSpeech).toHaveBeenCalledOnce();});
