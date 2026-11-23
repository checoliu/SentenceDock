// @vitest-environment jsdom
import {afterEach,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen} from '@testing-library/react';
import {DEFAULT_SPEECH} from '../src/speech/preferences';
const play=vi.hoisted(()=>vi.fn());
vi.mock('../src/speech/use-owned-playback',()=>({useOwnedPlayback:()=>play}));
vi.mock('../src/speech/player',()=>({useSpeech:()=>({preferences:{...DEFAULT_SPEECH,consent:true},phase:'idle',activeText:'',message:'',cached:true}),useAudioReady:()=>true,stopSpeech:vi.fn(),setSpeechPreferences:vi.fn()}));
import {AccentPronunciation} from '../src/components/AccentPronunciation';
afterEach(()=>{cleanup();play.mockClear();});
it('shows British then American, with only a short label, IPA and separate button in each group',()=>{
 render(<AccentPronunciation word="sample" card band details={{query:'sample',entries:[],lemmas:[],pronunciations:[{word:'sample',pos:'noun',accent:'gb',ipa:'/ˈsɑːmpəl/',tags:['UK'],source:'en-wikt'},{word:'sample',pos:'noun',accent:'us',ipa:'/ˈsæmpəl/',tags:['US'],source:'en-wikt'}]}}/>);
 const groups=[...document.querySelectorAll('.accent-play')];
 expect(groups.map(g=>g.querySelector('.accent-label')?.textContent)).toEqual(['英','美']);
 for(const g of groups){expect(g.tagName).toBe('DIV');expect([...g.children].map(n=>n.className)).toEqual(['accent-audio-button','accent-label','ipa-reading']);expect(g.querySelector('button')?.textContent).toBe('');}
 fireEvent.click(screen.getByRole('button',{name:'播放 sample 的英音'}));expect(play).toHaveBeenLastCalledWith('sample','bf_emma');
 fireEvent.click(screen.getByRole('button',{name:'播放 sample 的美音'}));expect(play).toHaveBeenLastCalledWith('sample','af_heart');
});
