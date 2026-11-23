// @vitest-environment jsdom
import {afterEach,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen} from '@testing-library/react';
import {SentenceHistory} from '../src/components/SentenceHistory';
import {groupHistory} from '../src/history-groups';
afterEach(()=>{cleanup();localStorage.removeItem('sentence-dock.dplus-mode.v1');});
const rows=[{id:'b',original:'We meet again.',text:'We meet again.',source:'Original',confidence:96,capturedAt:3000,lastSeen:4000,needsReview:false,edited:false},{id:'a',original:'Hello there.',text:'Hello there.',source:'Original',confidence:96,capturedAt:1000,lastSeen:2000,needsReview:false,edited:false}];
const actions={rows,selectedId:null,onPick:vi.fn(),onSelect:vi.fn(),onSave:vi.fn(async()=>true),onEdit:vi.fn(),onDelete:vi.fn(),onClear:vi.fn()};
it('groups chronological sentence references without cloning or duplicating IDs',()=>{
 const groups=groupHistory(rows);expect(groups).toHaveLength(1);expect(groups[0].sentences.map(r=>r.id)).toEqual(['a','b']);expect(groups[0].sentences[0]).toBe(rows[1]);
 expect(groupHistory([{...rows[0],capturedAt:30000},rows[1]])).toHaveLength(2);
});
it('switches A/C presentation without creating records and selected text appears only once',()=>{
 const view=render(<SentenceHistory {...actions} selectedId="b"/>);
 const mode=screen.getByRole('combobox',{name:'字幕阅读模式'});expect(mode.textContent).toContain('智能分段');fireEvent.keyDown(mode,{key:'ArrowDown'});fireEvent.keyDown(mode,{key:'ArrowDown'});fireEvent.keyDown(mode,{key:'Enter'});expect(mode.textContent).toContain('连续阅读');expect(mode.getAttribute('aria-expanded')).toBe('false');
 expect(screen.getByText('Hello there.',{exact:true})).toBeTruthy();expect(document.querySelectorAll('[data-sentence-id="b"] .history-main-text')).toHaveLength(1);
 expect(actions.onSave).not.toHaveBeenCalled();expect(actions.onEdit).not.toHaveBeenCalled();expect(localStorage.getItem('sentence-dock.dplus-mode.v1')).toBe('continuous');
 view.rerender(<SentenceHistory {...actions} selectedId={null}/>);expect(screen.queryByRole('button',{name:'收藏句子'})).toBeNull();fireEvent.click(screen.getByRole('button',{name:'We meet again.'}));expect(actions.onPick).toHaveBeenCalledWith('b');
});
it('keeps per-sentence removal in the expandable organization tools',()=>{
 render(<SentenceHistory {...actions} selectedId="b"/>);const remove=screen.getByRole('button',{name:'移除临时句子'});expect(remove.closest('details')).toBeTruthy();fireEvent.click(remove);expect(actions.onDelete).toHaveBeenCalledWith('b');
});
