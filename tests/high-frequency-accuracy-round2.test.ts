import {expect,it} from 'vitest';
import {grammarMeaningEntries} from '../src/grammar-meaning';

it('does not mistake a verb ending in ing for a gerund after passive used to',()=>{
 expect(grammarMeaningEntries('used','This jig is used to string the beads.')).toEqual([]);
 expect(grammarMeaningEntries('used','We are used to getting up early.')[0].senses[0].gloss).toContain('习惯');
 expect(grammarMeaningEntries('used','We used to get up early.')[0].senses[0].gloss).toContain('过去');
});
