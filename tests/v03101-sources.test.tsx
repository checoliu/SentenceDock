// @vitest-environment jsdom
import {afterEach,expect,it,vi} from 'vitest';
import {cleanup,render,screen} from '@testing-library/react';
import {SourcesSettings} from '../src/components/SourcesSettings';
import {openLearningSources,OPEN_LEARNING_SOURCES,type LearningSourcesContext} from '../src/learning-sources';
afterEach(cleanup);
const context:LearningSourcesContext={selection:{word:'running',sentence:'Running outside.',sourceTitle:'Private note'},savedSentence:'Old sentence.',savedTitle:'Old note',citation:'https://zh.wiktionary.org/wiki/run; CC BY-SA 4.0',unscopedIPA:['/generic/'],details:{query:'running',lemmas:['run'],entries:[]}};
it('opens a transient source inspector without altering the word or saved association',()=>{
 const fn=vi.fn();window.addEventListener(OPEN_LEARNING_SOURCES,fn);const snapshot=JSON.stringify(context);openLearningSources(context);expect((fn.mock.calls[0][0] as CustomEvent).detail).toEqual(context);expect(JSON.stringify(context)).toBe(snapshot);window.removeEventListener(OPEN_LEARNING_SOURCES,fn);
});
it('retains the source sentence, old association, citation and unscoped IPA in Settings',()=>{
 render(<SourcesSettings context={context}/>);expect(screen.getByText('Private note')).toBeTruthy();expect(screen.getByText('Running outside.')).toBeTruthy();expect(screen.getByText('Old sentence.')).toBeTruthy();expect(screen.getByText(context.citation)).toBeTruthy();expect(screen.getByText(/原词库未标地区/).textContent).toContain('/generic/');expect(screen.getByText('词典出处与版权')).toBeTruthy();expect(screen.getByRole('link',{name:'中文词库许可与来源'}).getAttribute('href')).toBe('/dictionary/NOTICE.md');
});
it('provides permanent license and version access even without a selected word',()=>{
 render(<SourcesSettings context={null}/>);expect(screen.getByRole('link',{name:'图标许可'})).toBeTruthy();expect(screen.getByRole('link',{name:'中文索引版本'})).toBeTruthy();expect(screen.queryByLabelText('当前词条来源')).toBeNull();expect(screen.queryByRole('link',{name:/牛津官方查询/})).toBeNull();
});
it('shows the saved association when only its title differs, including an empty historical sentence',()=>{
 const current={...context,savedSentence:context.selection.sentence,savedTitle:'Same sentence, old title'};
 const view=render(<SourcesSettings context={current}/>);expect(screen.getByText('Same sentence, old title')).toBeTruthy();
 view.rerender(<SourcesSettings context={{...current,savedSentence:'',savedTitle:'Empty old source'}}/>);expect(screen.getByText('Empty old source')).toBeTruthy();
});
