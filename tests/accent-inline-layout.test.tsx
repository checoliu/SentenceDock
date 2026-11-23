// @vitest-environment jsdom
import {afterEach,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen} from '@testing-library/react';
import {DEFAULT_SPEECH} from '../src/speech/preferences';
const player=vi.hoisted(()=>({revision:0,useSpeech:vi.fn(),useAudioReady:vi.fn(),playSpeech:vi.fn(),stopSpeech:vi.fn(),setSpeechPreferences:vi.fn()}));
vi.mock('../src/speech/player',()=>({...player,speechRevision:()=>player.revision}));
import {AccentPronunciation} from '../src/components/AccentPronunciation';
const idle={preferences:{...DEFAULT_SPEECH,consent:true},phase:'idle',activeText:'',message:'',cached:true};
function setup(ready:boolean){
 player.useSpeech.mockReturnValue(idle);
 player.useAudioReady.mockReturnValue(ready);
 player.playSpeech.mockImplementation(()=>{player.revision++;return Promise.resolve();});
}
afterEach(()=>{cleanup();vi.clearAllMocks();});
it('uses one button per accent and plays once from every part of the box',()=>{
 setup(true);
 render(<AccentPronunciation word="sample" card band details={{query:'sample',entries:[],lemmas:[],pronunciations:[{word:'sample',pos:'noun',accent:'gb',ipa:'/ˈsɑːmpəl/',tags:['UK'],source:'en-wikt'},{word:'sample',pos:'noun',accent:'us',ipa:'/ˈsæmpəl/',tags:['US'],source:'en-wikt'}]}}/>);
 const groups=[...document.querySelectorAll('.accent-play')];
 expect(groups.map(g=>g.querySelector('.accent-label')?.textContent)).toEqual(['英','美']);
 for(const [label,voice] of [['英音','bf_emma'],['美音','af_heart']]){
  const button=screen.getByRole('button',{name:`播放 sample 的${label}`});
  expect(button).toBe(groups[label==='英音'?0:1]);
  expect(button.querySelector('button,[tabindex]')).toBeNull();
  expect([...button.children].map(node=>node.className)).toEqual(['accent-audio-icon','accent-label','ipa-reading']);
  for(const target of [button,button.querySelector('svg')!,screen.getByText(label[0]),button.querySelector('.ipa-reading')!]){
   const before=player.playSpeech.mock.calls.length;
   fireEvent.click(target);
   expect(player.playSpeech).toHaveBeenCalledTimes(before+1);
   expect(player.playSpeech).toHaveBeenLastCalledWith('sample',voice);
  }
 }
});

it('plays a cold request, switches accents, and stops only the active request owned by this card',()=>{
 setup(false);
 const view=render(<AccentPronunciation word="sample" band details={null}/>);
 const gb=screen.getByRole('button',{name:'播放 sample 的英音'});
 const us=screen.getByRole('button',{name:'播放 sample 的美音'});
 fireEvent.click(gb);
 expect(player.playSpeech).toHaveBeenLastCalledWith('sample','bf_emma');
 player.useSpeech.mockReturnValue({...idle,phase:'generating',activeText:'sample',activeVoice:'bf_emma'});
 view.rerender(<AccentPronunciation word="sample" band details={null}/>);
 expect(gb.getAttribute('aria-label')).toBe('停止发音 sample 的英音');
 expect(gb.getAttribute('aria-busy')).toBe('true');
 expect(screen.queryByText(/停止发音|播放中/)).toBeNull();
 fireEvent.click(gb);
 expect(player.stopSpeech).toHaveBeenCalledTimes(1);
 expect(player.playSpeech).toHaveBeenCalledTimes(1);
 fireEvent.click(us);
 expect(player.playSpeech).toHaveBeenLastCalledWith('sample','af_heart');
 player.useSpeech.mockReturnValue({...idle,phase:'playing',activeText:'sample',activeVoice:'af_heart'});
 view.rerender(<AccentPronunciation word="sample" band details={null}/>);
 expect(us.dataset.playing).toBe('true');
 fireEvent.click(us);
 expect(player.stopSpeech).toHaveBeenCalledTimes(2);
 player.revision++;
 view.rerender(<AccentPronunciation word="sample" band details={null}/>);
 expect(us.getAttribute('aria-label')).toBe('播放 sample 的美音');
 expect(us.dataset.playing).toBeUndefined();
 expect(screen.queryByText(/停止发音|播放中/)).toBeNull();
});

it('keeps download and request errors in the existing controls and live region',()=>{
 setup(false);
 player.useSpeech.mockReturnValue({...idle,phase:'downloading',cached:false});
 const view=render(<AccentPronunciation word="sample" card band details={null}/>);
 const gb=screen.getByRole('button',{name:'正在下载模型 sample 的英音'}) as HTMLButtonElement;
 expect(gb.getAttribute('aria-disabled')).toBe('true');
 expect(gb.querySelector('.speech-spinner')).toBeTruthy();
 expect(screen.queryByText('正在下载模型')).toBeNull();
 player.useSpeech.mockReturnValue(idle);
 view.rerender(<AccentPronunciation word="sample" card band details={null}/>);
 fireEvent.click(gb);
 player.useSpeech.mockReturnValue({...idle,activeText:'sample',activeVoice:'bf_emma',message:'发音暂不可用。'});
 view.rerender(<AccentPronunciation word="sample" card band details={null}/>);
 expect(gb.title).toBe('发音暂不可用。');
 expect(gb.disabled).toBe(false);
 expect(screen.getByRole('status').className).toBe('sr-only');
 expect(screen.getByRole('status').textContent).toBe('发音暂不可用。');
});
