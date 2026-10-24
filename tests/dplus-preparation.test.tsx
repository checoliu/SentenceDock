// @vitest-environment jsdom
import {afterEach,expect,it,vi} from 'vitest';
import {cleanup,render} from '@testing-library/react';
import {SentenceHistory} from '../src/components/SentenceHistory';
const {prepare}=vi.hoisted(()=>({prepare:vi.fn()}));
vi.mock('../src/speech/use-preparation',()=>({useSpeechPreparation:prepare}));
afterEach(()=>{cleanup();prepare.mockClear();});
it('prepares stable unfinished words after completed history while respecting an older selection',()=>{
 const row={id:'old',text:'We preserve history.',original:'We preserve history.',source:'Test',confidence:95,capturedAt:1,lastSeen:2,needsReview:false,edited:false};
 const props={rows:[row],selectedId:null,draftText:'learning English could',onPick:vi.fn(),onSelect:vi.fn(),onSave:vi.fn(async()=>true),onEdit:vi.fn(),onDelete:vi.fn(),onClear:vi.fn()};
 const view=render(<SentenceHistory {...props}/>);expect(prepare).toHaveBeenLastCalledWith(['learning','English'],row.text);
 view.rerender(<SentenceHistory {...props} selectedId="old"/>);expect(prepare).toHaveBeenLastCalledWith(['preserve','history'],row.text);
});
