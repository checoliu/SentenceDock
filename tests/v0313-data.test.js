import{expect,it}from'vitest';import assert from'node:assert/strict';import{readFileSync}from'node:fs';import{gunzipSync}from'node:zlib';import{createHash}from'node:crypto';import{execFileSync}from'node:child_process';import{createDictionary}from'../src/dictionary';import{buildWordPresentation}from'../src/word-presentation';import{createWordDetails,lemmaPartsOfSpeech}from'../src/word-details';
const manifest=JSON.parse(readFileSync('public/dictionary/v0313-manifest.json','utf8'));
it('every emitted shard matches the source manifest, contains Chinese sense fields and never substitutes IPA/audio',()=>{let n=0;for(const[name,meta]of Object.entries(manifest.shards)){const b=readFileSync('public/dictionary/'+name);expect(createHash('sha256').update(b).digest('hex')).toBe(meta.sha256);const p=JSON.parse(gunzipSync(b).toString());expect(Object.keys(p.entries).length).toBe(meta.headwords);for(const rows of Object.values(p.entries))for(const e of rows){n++;assert.match(e.sourceUrl,/^https:\/\//);assert.ok(e.license);assert.equal(e.phonetics.length,0);for(const s of e.senses){assert.match(s.gloss,/\p{Script=Han}/u);assert.ok(s.rankingBasis);assert.ok(s.reviewStatus);assert.equal(typeof s.isPhrase,'boolean');if(e.source.startsWith('Chinese Open'))assert.match(s.sourceSynset,/^\d{8}-[nvar]$/);}}}expect(n).toBeGreaterThan(100000);});
it('declared forms use actual source relations, while the original word and independent POS stay present',async()=>{const load=async(n)=>{const b=readFileSync('public/dictionary/'+n);return JSON.parse((n.endsWith('.gz')?gunzipSync(b):b).toString());};const details=createWordDetails(async n=>JSON.parse(gunzipSync(readFileSync('public/word-details/'+n)).toString()));const dictionary=createDictionary(load,{supplement:load,reviewed:load,enrichment:load,lemmas:async w=>(await details.lookup(w)).lemmas,partsOfSpeech:async(w,r)=>lemmaPartsOfSpeech(await details.lookup(w),w,r)});for(const[word,root]of [['learning','learn'],['running','run'],['went','go'],['gone','go'],['children','child'],['studies','study'],['written','write'],['mice','mouse']]){const r=await dictionary.lookup(word);expect(r.query).toBe(word);expect(r.lemmas).toContain(root);expect(buildWordPresentation(r,await details.lookup(word,r.lemmas),'').groups.length).toBeGreaterThan(0);}const r=await dictionary.lookup('better');expect(r.lemmas).toEqual(expect.arrayContaining(['good','well']));});
it('conversion joins ONLY equal synset IDs and parses literal Chinese in the English section without inventing POS',()=>{execFileSync('python3',['-c',`import runpy
cow=runpy.run_path('scripts/build_v0313_cow.py')
e=cow['join_entry']('example','a',[(1,'omw-en-00000001-s',3)],{'00000001-a':['可靠+的'],'00000002-a':['不相关']},{'00000001-a':'reliable'})
assert e['senses'][0]['gloss']=='可靠的' and e['senses'][0]['sourceSynset']=='00000001-a'
assert cow['join_entry']('example','n',[(1,'omw-en-00000003-n',1)],{'00000002-n':['错误']},{'00000003-n':'example'}) is None
parse=runpy.run_path('scripts/fetch_v0313_chinese_pages.py')['parse']
rows,_=parse('==英語==\\n我的\\n==波蘭語==\\n我們')
assert rows==[('unknown','我的',())],rows
rows,_=parse('==英語==\\n===名詞===\\n# [[樣品]]\\n# {{unknown|不能猜}}')
assert rows==[('noun','樣品',())],rows
module=runpy.run_path('scripts/fetch_v0313_chinese_pages.py')
text='==英語==\\n# 英语义项\\n{{-pol-}}\\n# 外语义项'
assert module['parse'](text)[0]==[('unknown','英语义项',())]
assert module['source_audit'](text)['foreignGlosses']==[{'gloss':'外语义项','language':'pol'}]
Parser=runpy.run_path('scripts/build_v0313_compilation.py')['TranslationFields']
p=Parser();p.feed('<div><i>prop. n.</i><span>1.</span><b>可靠的来源字段</b><span>—a reliable field</span></div>');rows=p.finish();assert len(rows)==1 and rows[0]['pos']=='name' and rows[0]['definition']=='a reliable field',rows
`]);});
it('CC-CEDICT reversal accepts only complete gloss units and never turns a substring or pinyin into an English meaning',()=>{execFileSync('python3',['-c',`import runpy
p=runpy.run_path('scripts/build_v0313_cedict.py')['reverse_line']
r=p('演化 演化 [yan3 hua4] /to evolve/',1);assert r[0]['word']=='evolve' and r[0]['pos']=='verb' and r[0]['gloss']=='演化'
r=p('微小 微小 [wei1 xiao3] /minute/',2);assert r[0]['pos']=='unknown'
r=p('例 例 [li4] /a small part of a long description/',3);assert not any(x['word']=='part'for x in r)
r=p('詞 词 [ci2] /CL:個|个[ge4]/',4);assert not r
`]);});
