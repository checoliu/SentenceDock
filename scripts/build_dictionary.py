"""Build only English lexical data from a locally supplied Kaikki zhwiktionary gzip.
No networking. Derived dictionary data: CC BY-SA 4.0, see public/dictionary/NOTICE.md.
Usage: python3 scripts/build_dictionary.py /path/to/raw-wiktextract-data.jsonl.gz
"""
import gzip
import hashlib
import json
import re
import sys
from collections import defaultdict
from pathlib import Path

WORD = re.compile(r"[A-Za-z][A-Za-z .'’-]{0,99}\Z")
INFLECTION_TAGS={'plural','singular','past','present','participle','third-person','comparative','superlative','infinitive'}

def key(word): return word.strip().replace('’',"'").lower()

def convert_entry(raw):
    word=raw.get('word','')
    if raw.get('lang_code')!='en' or not WORD.fullmatch(word): return None
    senses=[]
    aliases=[]
    for sense in raw.get('senses',[]):
        for parent in sense.get('form_of',[]):
            root=parent.get('word','')
            if WORD.fullmatch(root) and key(root)!=key(word): aliases.append((key(word),root))
        for gloss in sense.get('glosses',[]):
            if not isinstance(gloss,str) or not re.search(r'[\u3400-\u9fff]',gloss): continue
            # Definitions only: examples, citations, audio, etymology and external media are never bundled.
            candidate={'gloss':gloss.strip(),'tags':sense.get('tags',[]),'topics':sense.get('topics',[])}
            if candidate not in senses:senses.append(candidate)
    if not senses:return None
    for form in raw.get('forms',[]):
        text=form.get('form','')
        tags=set(form.get('tags',[]))
        if WORD.fullmatch(text) and tags&INFLECTION_TAGS and key(text)!=key(word): aliases.append((key(text),word))
    phonetics=list(dict.fromkeys(sound['ipa'] for sound in raw.get('sounds',[]) if isinstance(sound.get('ipa'),str)))
    return {'word':word,'pos':raw.get('pos','unknown'),'phonetics':phonetics,'senses':senses},list(dict.fromkeys(aliases))

def build(source,output):
    shards=defaultdict(lambda:defaultdict(list))
    aliases=defaultdict(set)
    rows=0
    with gzip.open(source,'rt',encoding='utf-8') as stream:
        for line in stream:
            result=convert_entry(json.loads(line))
            if not result:continue
            row,forms=result
            normalized=key(row['word'])
            bucket=normalized[0] if normalized[0].isascii() and normalized[0].isalpha() else '_'
            if row not in shards[bucket][normalized]:shards[bucket][normalized].append(row);rows+=1
            for form,root in forms:aliases[form].add(root)
    supplement=json.loads((Path(__file__).with_name('wiktionary-supplement.json')).read_text(encoding='utf-8'))
    for row in supplement['entries']:
        normalized=key(row['word']);bucket=normalized[0] if normalized[0].isascii() and normalized[0].isalpha() else '_'
        if row not in shards[bucket][normalized]:shards[bucket][normalized].append(row);rows+=1
    # Discard pointers whose English lemma has no bundled definition; lookups must never fabricate targets.
    words={word for shard in shards.values() for word in shard}
    forms={form:sorted(root for root in roots if key(root) in words) for form,roots in sorted(aliases.items())}
    forms={form:roots for form,roots in forms.items() if roots}
    output.mkdir(parents=True,exist_ok=True)
    def write(name,data):
        (output/name).write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8')
    for bucket,shard in shards.items():write(bucket+'.json',dict(sorted(shard.items())))
    write('inflections.json',forms)
    sha=hashlib.sha256()
    with open(source,'rb') as stream:
        for block in iter(lambda:stream.read(1024*1024),b''):sha.update(block)
    write('manifest.json',{'name':'Wiktionary Chinese edition / Kaikki','license':'CC-BY-SA-4.0','dumpDate':'2026-10-01','extractedAt':'2026-10-20','source':'https://kaikki.org/zhwiktionary/raw-wiktextract-data.jsonl.gz','sourceSha256':sha.hexdigest(),'entryCount':rows,'headwordCount':len(words),'inflectionCount':len(forms),'buckets':sorted(shards),'generator':'scripts/build_dictionary.py','supplementRevisions':supplement['revisions']})
    print(json.dumps({'entries':rows,'headwords':len(words),'inflections':len(forms),'bytes':sum(f.stat().st_size for f in output.glob('*.json'))}))

if __name__=='__main__':
    build(Path(sys.argv[1]),Path(__file__).resolve().parents[1]/'public'/'dictionary')
