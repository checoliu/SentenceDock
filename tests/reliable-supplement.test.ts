import{expect,it}from'vitest';
import{verifiedChineseEntries}from'../src/reliable-dictionary';
const source={id:'verified',url:'https://zh.wiktionary.org/w/index.php?title=fixture&oldid=1',license:'CC-BY-SA-4.0',sha256:'a'.repeat(64),attribution:'Wiktionary contributors'};
const row={word:'fixture',pos:'adj',sourceId:'verified',gloss:'可靠的'};
it('admits only source-authored Chinese with complete, approved provenance and keeps original data intact',()=>{
 const data={sources:[source],entries:[row,{...row,gloss:'An English definition'},{...row,sourceId:'unknown'},{...row,gloss:'{{broken}}'}]};const snapshot=JSON.stringify(data);
 const result=verifiedChineseEntries(data,['fixture']);expect(result).toHaveLength(1);expect(result[0].senses[0].gloss).toBe('可靠的');expect(result[0].sourceUrl).toBe(source.url);expect(JSON.stringify(data)).toBe(snapshot);
 for(const bad of [{...source,license:'unknown'},{...source,sha256:''},{...source,url:'https://unverified.test/'}])expect(verifiedChineseEntries({sources:[bad],entries:[row]},['fixture'])).toEqual([]);
 expect(verifiedChineseEntries(data,['other'])).toEqual([]);
});
it('quarantines malformed provenance records without breaking usable entries',()=>{
 expect(()=>verifiedChineseEntries({sources:[null,source],entries:[null,row]},['fixture'])).not.toThrow();
 expect(verifiedChineseEntries({sources:[source],entries:[null,row]},['fixture'])).toHaveLength(1);
});
