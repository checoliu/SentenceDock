import {expect,it} from 'vitest';
// @ts-expect-error Node I/O is only used by the explicit developer report run.
import {writeFileSync,existsSync} from 'node:fs';
import {SubtitleHistory} from '../src/sentence-history';
import {subtitleCases} from './fixtures/subtitle-sequences';
function execute(c:typeof subtitleCases[number]){const h=new SubtitleHistory();for(const f of c.frames)h.observe(f);h.flush('stop',c.finish);const rows=h.list(c.finish).reverse();const actual=rows.filter(r=>r.quality!=='fragment').map(r=>r.text),pending=rows.filter(r=>r.quality==='fragment').map(r=>r.text);return {...c,actual,pendingActual:pending,passed:JSON.stringify(actual)===JSON.stringify(c.expected)&&JSON.stringify(pending)===JSON.stringify(c.pending??[])};}
const results=subtitleCases.map(execute);
const report=(globalThis as unknown as {process:{env:Record<string,string|undefined>}}).process.env.SENTENCEDOCK_SEQUENCE_REPORT;
if(report){const name=report;if(!/^docs\/(?:V039(?:1|2)?|V0310)-sequences-(before|after)\.json$/.test(name))throw new Error('Report path must be the task report');if(name.endsWith('-before.json')&&existsSync(name))throw new Error('Baseline exists; refusing to overwrite');writeFileSync(name,JSON.stringify({method:'Authored synthetic sequences; exact text/ordering/quality reference, not a real video recognition accuracy benchmark.',count:results.length,passed:results.filter(r=>r.passed).length,cases:results},null,2)+'\n');}
it.each(results)('$id: $kind',r=>{expect(r.actual).toEqual(r.expected);expect(r.pendingActual).toEqual(r.pending??[]);});
