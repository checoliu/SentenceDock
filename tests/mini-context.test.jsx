// @vitest-environment jsdom
import React from 'react';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {afterEach,expect,it,vi} from 'vitest';
import {cleanup,render,screen,within} from '@testing-library/react';
import {MiniWordCard} from '../src/components/MiniWordCard';
import {buildWordPresentation} from '../src/word-presentation';
const cases=JSON.parse(gunzipSync(readFileSync('tests/fixtures/mini-context.json.gz')).toString());
afterEach(cleanup);
const expected={'familiar-word':'adj.','familiar-face':'adj.','familiar-with':'adj.','familiar-spirit':'adj.','familiar-noun':'n.','record':'n.','present':'n.','mean-adj':'adj.','mean-verb':'v.','book-noun':'n.','book-verb':'v.','spring-verb':'v.','light-adj':'adj.','light-noun':'n.','light-verb':'v.'};
it.each(Object.entries(expected))('%s previews the evidenced/preferred POS and preserves the complete dictionary',async(id,pos)=>{
 const f=cases.find(f=>f.id===id),before=JSON.stringify(f.raw),view=buildWordPresentation(f.raw,f.detail,f.sentence);
 render(<MiniWordCard selection={{word:f.word,sentence:f.sentence,sourceTitle:'Controlled reading'}} variant="reading" busy={false} onSave={vi.fn()} onReturn={vi.fn()} lookup={async()=>f.raw} detailsLookup={async()=>f.detail}/>);
 await screen.findByText(f.word,{selector:'h2'});
 await screen.findByText(pos,{selector:'.pos-badge'});
 expect([...document.querySelectorAll('.mini-meaning>.pos-badge')].map(e=>e.textContent)).toEqual([pos]);
 if(id==='familiar-word'){expect(screen.queryByText('使魔')).toBeNull();expect(document.querySelector('.mini-meaning')?.textContent).toContain('熟悉的；常见的');}
 expect(JSON.stringify(f.raw)).toBe(before);expect(buildWordPresentation(f.raw,f.detail,f.sentence)).toEqual(view);
 if(f.word==='familiar')expect(view.precision.core.some(g=>g.pos==='noun'&&g.concepts.some(c=>c.text==='使魔'))).toBe(true);
});
it('keeps hidden POS reachable inside the compact candidate expansion',async()=>{
 const f=cases[0];render(<MiniWordCard selection={{word:f.word,sentence:f.sentence,sourceTitle:'PiP'}} compact allowReturn={false} busy={false} onSave={vi.fn()} onReturn={vi.fn()} lookup={async()=>f.raw} detailsLookup={async()=>f.detail}/>);
 await screen.findByText('adj.',{selector:'.pos-badge'});expect(screen.queryByText('使魔')).toBeNull();
 const details=document.querySelector('details.mini-candidates');details.open=true;details.dispatchEvent(new Event('toggle'));
 expect((await within(details).findAllByText('使魔')).length).toBeGreaterThan(0);
});

it.each(['','The word familiar is a label.','A familiar word looks familiar.'])('does not invent a POS preference for neutral, quoted/name or repeated mentions: %s',async sentence=>{
 const {miniMeaningPreference}=await import('../src/mini-meanings');const f=cases[0],model=buildWordPresentation(f.raw,f.detail,sentence);const selected=miniMeaningPreference(model,sentence);expect(selected.pos).toBeUndefined();expect(selected.groups).toEqual(model.precision.core);
});

it('keeps competing spring candidates when the existing evidence has no POS preference',async()=>{
 const {miniMeaningPreference}=await import('../src/mini-meanings');const f=cases.find(f=>f.id==='spring-noun');const model=buildWordPresentation(f.raw,f.detail,f.sentence),choice=miniMeaningPreference(model,f.sentence);expect(choice.pos).toBeUndefined();expect(choice.groups.map(g=>g.pos)).toEqual(model.precision.core.map(g=>g.pos));
});
