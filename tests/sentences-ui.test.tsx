// @vitest-environment jsdom
import {afterEach,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
import {SentenceHistory} from '../src/components/SentenceHistory';
import {SentenceBook} from '../src/components/SentenceBook';
import {missingWords,recordMissingWord,clearMissingWords} from '../src/missing-words';
afterEach(()=>{cleanup();clearMissingWords();});
const row={id:'h',original:'We love learnlng.',text:'We love learning.',source:'Original A',confidence:93,capturedAt:1000,lastSeen:2000,needsReview:true,edited:false};
it('browses history without selecting newly arriving sentences, saves exact source and supports editing',async()=>{
 const onPick=vi.fn(),onSave=vi.fn(async()=>true),onEdit=vi.fn(),onSelect=vi.fn();const props={rows:[row],selectedId:row.id,onPick,onSave,onEdit,onSelect,onDelete:vi.fn(),onClear:vi.fn()};
 const view=render(<SentenceHistory {...props}/>);fireEvent.click(screen.getByRole('button',{name:'收藏句子'}));await waitFor(()=>expect(onSave).toHaveBeenCalledWith(row));
 fireEvent.click(screen.getByRole('button',{name:'学习字幕单词 love'}));expect(onSelect).toHaveBeenCalledWith({word:'love',sentence:row.text,sourceTitle:row.source});
 fireEvent.click(screen.getByRole('button',{name:'校正'}));fireEvent.change(screen.getByLabelText('校正历史句子'),{target:{value:'We enjoy learning.'}});fireEvent.click(screen.getByRole('button',{name:'保存校正'}));expect(onEdit).toHaveBeenCalledWith('h','We enjoy learning.');
 view.rerender(<SentenceHistory {...props} rows={[{...row,id:'new',text:'A new sentence.'},row]}/>);expect(onPick).not.toHaveBeenCalled();expect(screen.getByRole('button',{name:'学习字幕单词 love'})).toBeTruthy();
});
it('keeps original English and explicit user translation when editing a saved sentence',async()=>{
 const onSave=vi.fn(async()=>true);render(<SentenceBook rows={[{id:'s',original:row.original,text:row.text,source:row.source,translation:'',createdAt:1000,updatedAt:1000,words:['love'],status:'new'}]} onSave={onSave} onDelete={vi.fn()} onImport={vi.fn()} onSelect={vi.fn()}/>);
 fireEvent.click(screen.getByRole('button',{name:'编辑句子'}));fireEvent.change(screen.getByLabelText('句子中文翻译'),{target:{value:'我们热爱学习。'}});fireEvent.change(screen.getByLabelText('句子掌握状态'),{target:{value:'mastered'}});fireEvent.click(screen.getByRole('button',{name:'保存句子'}));
 await waitFor(()=>expect(onSave).toHaveBeenCalledWith(expect.objectContaining({original:row.original,translation:'我们热爱学习。',status:'mastered',words:['love']})));
});
it('records only bounded missing words and never source sentences or raw frames',()=>{
 for(let i=0;i<110;i++)recordMissingWord('missing'+String.fromCharCode(97+Math.floor(i/26))+String.fromCharCode(97+i%26));expect(missingWords()).toHaveLength(100);expect(Object.keys(missingWords()[0]).sort()).toEqual(['count','last','word']);
 recordMissingWord('missingzz');recordMissingWord('missingzz');expect(missingWords()[0].count).toBe(1);clearMissingWords();expect(missingWords()).toHaveLength(0);
});
it('reports unavailable clipboard instead of silently claiming a copy',async()=>{
 const descriptor=Object.getOwnPropertyDescriptor(navigator,'clipboard');Object.defineProperty(navigator,'clipboard',{configurable:true,value:undefined});
 render(<SentenceHistory rows={[row]} selectedId={row.id} onPick={vi.fn()} onSave={vi.fn()} onEdit={vi.fn()} onSelect={vi.fn()} onDelete={vi.fn()} onClear={vi.fn()}/>);
 fireEvent.click(screen.getByRole('button',{name:'复制'}));await screen.findByText('复制未获允许，可选择文本复制。');
 if(descriptor)Object.defineProperty(navigator,'clipboard',descriptor);else Reflect.deleteProperty(navigator,'clipboard');
});
