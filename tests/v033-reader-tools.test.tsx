// @vitest-environment jsdom
import {afterEach,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen} from '@testing-library/react';
import {Reader} from '../src/components/Reader';
import {DEFAULT_SPEECH} from '../src/speech/preferences';
const player=vi.hoisted(()=>({speechRevision:()=>0,playSpeech:vi.fn(),stopSpeech:vi.fn(),prepareSpeech:vi.fn(async()=>{}),warmSpeechModel:vi.fn(),setSpeechPreferences:vi.fn(),useAudioReady:()=>false,useSpeech:()=>({preferences:{...DEFAULT_SPEECH,consent:true},cached:true,phase:'idle',activeText:'',message:''})}));
vi.mock('../src/speech/player',()=>player);
afterEach(()=>{cleanup();vi.clearAllMocks();});
it('keeps full sentence reading and collection available without duplicating the article source in a word card',()=>{
 const text='I realized that learning English could be interesting.',doc={id:'a',title:'Original',text,kind:'text' as const,createdAt:1,updatedAt:1},collect=vi.fn(async()=>true),save=vi.fn(async()=>true);
 render(<Reader documents={[doc]} current={doc} words={[]} busy={false} onSave={save} onSelect={vi.fn()} onDocument={vi.fn()} onCollectSentence={collect}/>);
 expect(screen.queryByRole('button',{name:'收藏句子'})).toBeNull();fireEvent.click(screen.getByLabelText('阅读句子1'));expect(document.querySelectorAll('.sentence-row p')).toHaveLength(1);expect(screen.getByRole('group',{name:'句子操作，可横向滚动'})).toBeTruthy();fireEvent.click(screen.getByRole('button',{name:'准备 '+text+' 的本地英语发音'}));expect(player.playSpeech).toHaveBeenLastCalledWith(text,undefined,{prepareOnly:true});fireEvent.click(screen.getByRole('button',{name:'收藏句子'}));expect(collect).toHaveBeenCalledWith(text,'Original');fireEvent.click(screen.getByRole('button',{name:'校正'}));expect((screen.getByLabelText('英语文本') as HTMLTextAreaElement).value).toBe(text);expect(save).not.toHaveBeenCalled();
});
