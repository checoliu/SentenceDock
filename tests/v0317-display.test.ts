import {expect,it} from 'vitest';
import {displayRows} from '../src/meaning-display';
import type {DisplayConcept} from '../src/meaning-policy';
const c=(id:string,definition:string,label='')=>({id,text:'运行',label,definition,senses:[],tier:'common',reason:'source',order:0} as DisplayConcept);
it('shares a text row without equating different concepts and keeps distinct scope rows',()=>{const input=[c('machine','operate a machine'),c('software','execute software'),c('sports','move in sport','体育')];const rows=displayRows(input);expect(rows).toHaveLength(2);expect(rows[0].members.map(m=>m.id)).toEqual(['machine','software']);expect(rows[0].members.map(m=>m.definition)).toEqual(['operate a machine','execute software']);expect(input).toHaveLength(3);});

it('uses distinct UI keys for different qualifiers of the same semantic identity',()=>{const rows=displayRows([c('same','definition','复数'),c('same','definition','')]);expect(new Set(rows.map(r=>r.displayKey)).size).toBe(2);});
