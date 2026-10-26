import {expect,it} from 'vitest';
import {buildWordPresentation,cleanLearningDetails,normalizePartOfSpeech} from '../src/word-presentation';
import type {DictionaryResult} from '../src/dictionary';
import type {WordDetails} from '../src/word-details';
const sense=(gloss:string,sourceSense?:string)=>({gloss,tags:[],topics:[],sourceSense});
const result=(query:string,entries:DictionaryResult['entries']):DictionaryResult=>({query,entries,lemmas:['learn'],expansions:[],contextMatched:false,contextNote:''});
const entry=(word:string,pos:string,gloss:string)=>({word,pos,phonetics:[],senses:[sense(gloss)]});
const details:WordDetails={query:'learning',lemmas:['learn'],entries:[{word:'learning',pos:'verb',source:'simple',pronunciations:[],forms:[{word:'learn',tags:['canonical']},{word:'learning',tags:['present','participle']}],related:[],senses:[]}]};
it('keeps current lexical POS first and adds only source-verified root POS, never a noun homograph',()=>{
 const data=result('learning',[entry('learning','noun','学习'),entry('learn','verb','学习'),entry('learn','noun','假设的名词')]);const view=buildWordPresentation(data,details,'Learning matters.');expect(view.groups.map(g=>g.pos)).toEqual(['noun','verb']);expect(view.groups[1].mappedFrom).toBe('learn');expect(view.inflections[0].tags).toEqual(['present','participle']);expect(data.entries[2].senses[0].gloss).toBe('假设的名词');expect(buildWordPresentation(data,details,'We are learning.').candidatePos).toBe('verb');
 const adjective=buildWordPresentation(result('interesting',[entry('interesting','adj','有趣的'),entry('interest','verb','使感兴趣')]),null,'It is interesting.');expect(adjective.groups.map(g=>g.pos)).toEqual(['adj']);
});
it('deduplicates punctuation and exact source aliases within POS while keeping core senses distinct',()=>{
 const data=result('realize',[{...entry('realize','verb','意识到'),senses:[sense(' 意識到。'),sense('意识到'),sense('察觉','awareness'),sense('发现','awareness'),sense('实现','reality')]}]);const v=buildWordPresentation(data,null,'I realize that it matters.');expect(v.groups[0].senses.map(s=>s.gloss)).toEqual(['察觉；发现','实现','意识到。']);
});
it('normalizes POS labels without inventing transitivity and does not merge multiple POS',()=>{
 expect(normalizePartOfSpeech('verb',[]).label).toBe('v.');expect(normalizePartOfSpeech('vt.',[]).label).toBe('vt.');expect(normalizePartOfSpeech('verb',['intransitive']).label).toBe('vi.');
 const v=buildWordPresentation(result('advance',[entry('advance','verb','推进'),entry('advance','noun','预付款'),entry('advance','adj','提前的')]),null,'');expect(v.groups).toHaveLength(3);
});
it('rejects whitespace, templates and English-only glosses but never changes manual notes',()=>{
 const v=buildWordPresentation(result('missing',[entry('missing','verb','  '),entry('missing','verb','Template:中文'),entry('missing','verb','an English definition')]),null,'','我的繁體筆記');expect(v.groups).toHaveLength(0);expect(v.manual).toBe('我的繁體筆記');expect(v.missingChinese).toBe(false);
 expect(buildWordPresentation(result('missing',[]),null,'').missingChinese).toBe(true);
});
it('removes invalid nested learning content and leaves only usable modules',()=>{
 const dirty={...details,entries:[{...details.entries[0],related:[' '],forms:[{word:' ',tags:[]}],phrases:[{word:'',definition:'x',source:'simple' as const}],senses:[{id:'empty',definition:'{{bad}}',tags:[],examples:[{text:' ',translation:'测试'}],synonyms:[''],antonyms:[],derived:[' '],frames:[]}]}]};const clean=cleanLearningDetails(dirty);expect(clean.entries[0].senses).toHaveLength(0);expect(clean.entries[0].forms).toHaveLength(0);expect(clean.entries[0].related).toHaveLength(0);expect(clean.entries[0].phrases).toHaveLength(0);
});

it('retains primary-language nouns and adjectives as independent groups without reclassifying a proper name',()=>{const v=buildWordPresentation(result('English',[entry('English','noun','英语'),entry('English','adj','英语的；英格兰的'),entry('English','name','姓氏')]),null,'I learn English.');expect(v.groups.map(g=>g.pos)).toEqual(['noun','adj','name']);});
it('does not leave context evidence after removing an invalid template sense with a matching example',()=>{
 const dirty={...details,entries:[{...details.entries[0],senses:[{id:'invalid',definition:'{{broken}}',tags:[],examples:[{text:'We learn English.'}],synonyms:[],antonyms:[],derived:[],frames:[]}]}]};expect(buildWordPresentation(result('learning',[]),dirty,'We learn English.').context).toBeNull();
});
it('never joins distinct source aliases under a single-source citation',()=>{
 const a={...entry('word','noun','甲义'),sourceUrl:'https://zh.wiktionary.org/a',senses:[sense('甲义','one sense')]},b={...entry('word','noun','乙义'),sourceUrl:'https://en.wiktionary.org/b',senses:[sense('乙义','one sense')]};
 expect(buildWordPresentation(result('word',[a,b]),null,'').groups[0].senses.map(s=>s.gloss)).toEqual(['甲义','乙义']);
});
it('does not graft a different source definition onto a deduplicated Chinese gloss',()=>{
 const a={...entry('word','noun','共同义'),sourceUrl:'https://zh.wiktionary.org/a'},b={...entry('word','noun','共同义'),sourceUrl:'https://en.wiktionary.org/b',senses:[sense('共同义','English source only')]};const s=buildWordPresentation(result('word',[a,b]),null,'').groups[0].senses[0];expect(s.sourceId).toBe(a.sourceUrl);expect(s.sourceSense).toBeUndefined();
});
it('does not repeat an alias already present in a same-POS candidate list',()=>{
 const a={...entry('word','adj','提前的；预先的'),sourceUrl:'https://zh.wiktionary.org/a'},b={...entry('word','adj','提前的'),sourceUrl:'https://en.wiktionary.org/b'};expect(buildWordPresentation(result('word',[a,b]),null,'').groups[0].senses.map(s=>s.gloss)).toEqual(['提前的；预先的']);
});
