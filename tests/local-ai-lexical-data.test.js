import {expect,it} from 'vitest';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {createWordDetails} from '../src/word-details';
import {checkUsage} from '../src/ai/usage';
const lexicon=createWordDetails(async name=>JSON.parse(gunzipSync(await readFile(new URL('../public/word-details/'+name,import.meta.url))).toString()));
it('preserves real irregular comparative evidence despite independent EWN heads, and real found/find homographs',async()=>{for(const [word,sentence,pos,lemma,form] of [['better','A better idea.','adj','good','comparative'],['bigger','A bigger box.','adj','big','comparative'],['women','Three women arrived.','noun','woman','plural'],['found','They found new companies every year.','verb','found','base']]){const d=await lexicon.lookup(word),facts={entries:d.entries.map(e=>({word:e.word,pos:e.pos,canonical:e.source==='ewn',forms:e.forms})),meanings:[],sources:['existing shipped lexical data']},r=checkUsage({word,sentence},{word,pos,lemma,form,meaning_zh:'参考',explanation_zh:'参考',uncertain:false},facts);expect(r.value.form,word).toBe(form);expect(r.value.lemma,word).toBe(lemma);}});
