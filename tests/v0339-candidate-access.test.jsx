// @vitest-environment jsdom
import React from 'react';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {afterEach,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,waitFor,within} from '@testing-library/react';
import {MiniWordCard} from '../src/components/MiniWordCard';
const fixtures=JSON.parse(gunzipSync(readFileSync('tests/fixtures/v0337-1-context.json.gz')));
const lead=fixtures['05'];
const read=JSON.parse(gunzipSync(readFileSync('tests/fixtures/v0321-context.json.gz')))['read-perfect'];
afterEach(cleanup);
const selection={word:'lead',sentence:'We found a hint of lead in the text.',sourceTitle:'Controlled caption'};
const lookup=async word=>(word==='read'?read:lead).raw;
const detailsLookup=async word=>(word==='read'?read:lead).detail;
const props={selection,busy:false,onSave:vi.fn(async()=>true),onReturn:vi.fn(),compact:true,allowReturn:false,lookup,detailsLookup};
async function openCandidates(){
 const summary=await screen.findByText('其他词典候选');
 const details=summary.closest('details');expect(details.open).toBe(false);
 fireEvent.click(summary);await waitFor(()=>expect(details.open).toBe(true));return details;
}
it('makes the real metal meaning reachable inside PiP while leaving default meaning and uncertainty intact',async()=>{
 render(<MiniWordCard {...props}/>);await screen.findByText('领先');
 expect(screen.queryByText('铅')).toBeNull();
 const details=await openCandidates();expect(await within(details).findByText('铅')).toBeTruthy();
 expect(screen.getByText('领先')).toBeTruthy();expect(screen.queryByText(/当前句义尚未确定/)).toBeNull();
 expect(screen.queryByRole('button',{name:'在主页面编辑'})).toBeNull();
 expect(screen.getByRole('button',{name:'收藏单词'})).toBeTruthy();
});
it('keeps candidate rendering bounded and lets the user reach further real meanings without losing button focus',async()=>{
 const original=JSON.stringify(lead);render(<MiniWordCard {...props}/>);await screen.findByText('领先');
 const details=await openCandidates();
 const rows=()=>within(details).queryAllByRole('listitem');
 expect(rows().length).toBeLessThanOrEqual(6);
 const more=within(details).getByRole('button',{name:'显示更多候选'});more.focus();
 fireEvent.click(more);await waitFor(()=>expect(rows().length).toBeGreaterThan(6));
 expect(document.activeElement).toBe(more);expect(rows().length).toBeLessThanOrEqual(12);
 for(let i=0;i<30&&more.textContent==='显示更多候选';i++)fireEvent.click(more);
 expect(more.textContent).toBe('收起更多');expect(document.activeElement).toBe(more);
 expect(within(details).getAllByText('铅')).toHaveLength(1);
 expect(JSON.stringify(lead)).toBe(original);
});
it('closes and resets candidate disclosure on a word change instead of retaining old lead meanings',async()=>{
 const view=render(<MiniWordCard {...props}/>);await screen.findByText('领先');const previous=await openCandidates();
 fireEvent.click(within(previous).getByRole('button',{name:'显示更多候选'}));
 view.rerender(<MiniWordCard {...props} selection={{...selection,word:'read',sentence:'We have already read the report.'}}/>);
 await screen.findByRole('heading',{name:'read'});await screen.findByText(/看；读；阅读/);
 expect(screen.queryByText('铅')).toBeNull();
 const current=screen.queryByText('其他词典候选')?.closest('details');
 if(current)expect(current.open).toBe(false);
 expect(document.body.contains(previous)).toBe(false);
});
it('preserves personal meaning priority and the reading preview full-card route',async()=>{
 const view=render(<MiniWordCard {...props} existing={{meaning:'个人确认：本句为金属铅',meaningOrigin:'manual'}}/>);
 expect(await screen.findByText('个人确认：本句为金属铅')).toBeTruthy();
 expect(screen.queryByText('其他词典候选')).toBeNull();
 view.rerender(<MiniWordCard {...props} compact={false} allowReturn variant="reading"/>);
 await screen.findByText('领先');expect(screen.getByRole('button',{name:'展开完整词卡'})).toBeTruthy();
 expect(screen.queryByText('其他词典候选')).toBeNull();
});
it('keeps keyboard pagination in the existing meaning scroller instead of moving the outer reading page',async()=>{
 render(<MiniWordCard {...props}/>);await screen.findByText('领先');const details=await openCandidates();
 const area=details.closest('.mini-meaning-body'),more=within(details).getByRole('button',{name:'显示更多候选'});
 area.getBoundingClientRect=()=>({top:100,bottom:200});more.getBoundingClientRect=()=>({top:250,bottom:280});
 const outer=document.documentElement.scrollTop;more.focus();fireEvent.click(more);
 expect(area.scrollTop).toBe(80);expect(document.documentElement.scrollTop).toBe(outer);expect(document.activeElement).toBe(more);
});

it('promotes the licensed metal sense when the specimen context distinguishes it, without binding audio',async()=>{
 render(<MiniWordCard {...props} selection={{...selection,sentence:'The laboratory found traces of lead in the glaze.'}}/>);
 expect(await screen.findByText('铅')).toBeTruthy();
 expect(document.querySelector('.mini-meaning p')?.textContent).toBe('铅');
 expect(screen.getByText('领先')).toBeTruthy();
 expect(screen.getByText('其他词典候选')).toBeTruthy();
});
