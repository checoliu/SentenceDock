import {miniMeaningPreference} from '../mini-meanings';
import {WordFeedback} from './WordFeedback';
import {canMatchContext} from '../contextual-match';
import {displayRows} from '../meaning-display';
import {LocalSpeechPreparation} from './LocalSpeechPreparation';
import {openLearningSources} from '../learning-sources';
import {setSpeechPreferences,useSpeech} from '../speech/player';
import {DisclosureSummary} from './DisclosureSummary';
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import {useSpeechPreparation} from "../speech/use-preparation";
import {
  STATUS_LABELS,
  normalizeWord,
  tokenize,
  type Mastery,
  type WordCard,
} from "../domain";
import {
  dictionaryMeaning,
  lookupWord,
  type DictionaryResult,
} from "../dictionary";
import type { Selection } from "./Reader";
import { PronounceButton } from "./PronounceButton";
import { Icon } from "./Icon";
import {
  lookupWordDetails,
  type WordDetails,
} from "../word-details";
import { AccentPronunciation,PronunciationSources } from "./AccentPronunciation";
import {
  EnglishDefinitions,
  ContextExplanation,
  DictionaryExamples,
  ExtendedLearning,
  sourceTranslation,
} from "./WordKnowledge";
import {dictionaryCitation,formatLearningPOS,buildWordPresentation,hasExtendedLearning,validLearningText,inflectionLabels,suggestedLemma} from '../word-presentation';
import {recordMissingWord} from "../missing-words";
import { HelpTip } from "./Hint";
const DICTIONARY_PHRASE_SOURCE='离线词典 · 拓展词组';
interface Props {
  selection: Selection;
  existing?: WordCard;
  busy: boolean;
  onSave: (card: WordCard) => Promise<boolean>;
  lookup?: typeof lookupWord;
  detailsLookup?: typeof lookupWordDetails;
  hideSourceSentence?:boolean;
  feedbackDialog?:RefObject<HTMLDialogElement|null>;
}
export function WordEditor({
  selection,
  existing,
  busy,
  onSave,
  lookup = lookupWord,
  detailsLookup = lookupWordDetails,
  hideSourceSentence: _hideSourceSentence=false,
  feedbackDialog,
}: Props) {
  const neighbors=tokenize(selection.sentence).filter(token=>token.word).map(token=>token.text);
  const at=neighbors.findIndex(word=>normalizeWord(word)===normalizeWord(selection.word));
  useSpeechPreparation([selection.word,...neighbors.slice(at+1,at+2)],selection.sentence,[],10);
  const [lemma, setLemma] = useState(
    existing?.lemma ?? normalizeWord(selection.word),
  );
  const [meaning, setMeaning] = useState(existing?.meaning ?? "");
  const [origin, setOrigin] = useState<"manual" | "dictionary">(
    existing?.meaningOrigin ?? "manual",
  );
  const [saving,setSaving]=useState(false),[saveFailure,setSaveFailure]=useState("");
  const [preparationRequest,setPreparationRequest]=useState(0);
  const speech=useSpeech();
  const moreLearning=useRef<HTMLDetailsElement>(null);
  const audioPreparation=useRef<HTMLDetailsElement>(null);
  useEffect(()=>{
    if(!preparationRequest)return;
    if(moreLearning.current)moreLearning.current.open=true;
    if(audioPreparation.current)audioPreparation.current.open=true;
    audioPreparation.current?.querySelector('summary')?.focus();
  },[preparationRequest]);
  useEffect(()=>{
    if(!speech.modelError)return;
    if(moreLearning.current)moreLearning.current.open=true;
    if(audioPreparation.current)audioPreparation.current.open=true;
  },[speech.modelError]);
  const savingRef=useRef(false);
  const [dictionarySource,setDictionarySource]=useState(existing?.dictionarySource??"https://zh.wiktionary.org/ (CC BY-SA 4.0; Kaikki 2026-10-01)");
  const [status, setStatus] = useState<Mastery>(existing?.status ?? "new");
  const [result, setResult] = useState<DictionaryResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [details, setDetails] = useState<WordDetails | null>(null);
  const [detailsError, setDetailsError] = useState(false);
  const rootsKey = JSON.stringify(result?.lemmas ?? []);
  useEffect(() => {
    let active = true;
    setDetailsError(false);
    detailsLookup(selection.word, JSON.parse(rootsKey))
      .then((value) => {
        if (active) {
          setDetails(value);

        }
      })
      .catch(() => {
        if (active) setDetailsError(true);
      });
    return () => {
      active = false;
    };
  }, [selection.word, detailsLookup, rootsKey]);
  const [attempt, setAttempt] = useState(0);
  const [adoptSource, setAdoptSource] = useState(false);
  const manualMeaning = useRef(Boolean(existing));
  const manualLemma = useRef(Boolean(existing));
  const differentSource = Boolean(
    existing &&
      (existing.sentence !== selection.sentence ||
        existing.sourceTitle !== selection.sourceTitle),
  );
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    lookup(selection.word, selection.sentence)
      .then((value) => {
        if (!active) return;
        // Keep the complete query for the read-only source inspector. The
        // shared presentation policy already excludes templates from learning.
        if(buildWordPresentation(value,null,selection.sentence).missingChinese)recordMissingWord(selection.word);
        setResult(value);
        setLoading(false);

      })
      .catch(() => {
        if (active) {
          setLoading(false);
          setError(
            "本地词典加载失败。请确认本地服务器正常运行后重试，手动编辑仍然可用。",
          );
        }
      });
    return () => {
      active = false;
    };
  }, [selection.word, selection.sentence, lookup, attempt]);
  useEffect(()=>{if(result&&!manualMeaning.current){const automatic=dictionaryMeaning(result,details,selection.sentence);setMeaning(automatic);setOrigin(automatic?"dictionary":"manual");setDictionarySource(dictionaryCitation(result,details,selection.sentence));}},[result,details,selection.sentence]);
  async function save() {
    if (!lemma.trim() || savingRef.current || busy || awaitingAutomaticContext) return;
    // A fast save may precede passive autofill effects; derive the same sourced default here.
    const defaultMeaning=!manualMeaning.current&&result?dictionaryMeaning(result,details,selection.sentence):undefined;
    const savedOrigin=defaultMeaning?"dictionary":origin;
    const savedCitation=defaultMeaning&&result?dictionaryCitation(result,details,selection.sentence):dictionarySource;
    const now = Date.now();
    const card: WordCard = {
      id: normalizeWord(selection.word),
      original: selection.word,
      lemma: lemma.trim(),
      meaning: (defaultMeaning??meaning).trim(),
      meaningOrigin: savedOrigin,
      ...(savedOrigin === "dictionary" || existing?.dictionarySource
        ? {
            dictionarySource:savedCitation,
          }
        : {}),
      sentence:
        differentSource && !adoptSource
          ? existing!.sentence
          : selection.sentence,
      sourceTitle:
        differentSource && !adoptSource
          ? existing!.sourceTitle
          : selection.sourceTitle,
      status,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
      reviews: existing?.reviews ?? 0,
      dueAt:
        status === "mastered"
          ? null
          : existing?.status === status
            ? existing.dueAt
            : now,
    };
    savingRef.current=true;setSaveFailure("");setSaving(true);
    try{
      if(await onSave(card)){
        manualMeaning.current=true;
        manualLemma.current=true;
        setMeaning(card.meaning);
        setOrigin(savedOrigin);
        setDictionarySource(savedCitation);
        setAdoptSource(false);
      }else setSaveFailure("暂未确认保存成功，请保留输入并重试。");
    }
    catch{setSaveFailure("保存出现问题，请保留输入并重试。");}
    finally{savingRef.current=false;setSaving(false);}
  }
  const speechContextPending=canMatchContext(selection.word,selection.sentence)&&(loading||!details&&!detailsError);
  const model=buildWordPresentation(result,details,selection.sentence,existing?.meaningOrigin!=="dictionary"?existing?.meaning:undefined);
  const awaitingAutomaticContext=!!result&&!!selection.sentence.trim()&&!details&&!detailsError&&!manualMeaning.current;
  const verifiedLemma=suggestedLemma(model);
  useEffect(()=>{if(result&&details&&!manualLemma.current&&!existing)setLemma(verifiedLemma??normalizeWord(selection.word));},[verifiedLemma,result,details,existing,selection.word]);
  const groups=model.groups,learningDetails=model.details;
  const {core:coreGroups,common:commonGroups,special:specialGroups}=model.precision;
  const preference=miniMeaningPreference(model,selection.sentence);
  const primaryGroups=preference.pos?coreGroups.filter(g=>g.pos===preference.pos):coreGroups;
  const otherCoreGroups=coreGroups.filter(g=>!primaryGroups.includes(g));
  const dictionaryHeadword=selection.sourceTitle===DICTIONARY_PHRASE_SOURCE&&selection.sentence.trim()===selection.word.trim();
  const primaryExample=selection.sentence.trim()&&!dictionaryHeadword?{text:selection.sentence,translation:sourceTranslation(learningDetails,selection.sentence)}:learningDetails?.entries.flatMap(e=>e.senses.flatMap(s=>s.examples)).find(example=>!dictionaryHeadword||example.text.trim()!==selection.word.trim());
  const relatedExample=learningDetails?.entries
    .filter(entry=>normalizeWord(entry.word)===normalizeWord(selection.word)&&(!preference.pos||entry.pos===preference.pos))
    .flatMap(entry=>entry.senses.flatMap(sense=>sense.examples))
    .find(example=>example.text.trim()!==primaryExample?.text.trim()&&
      tokenize(example.text).some(token=>token.word&&normalizeWord(token.text)===normalizeWord(selection.word)));
  const phrasePreview=useMemo(()=>{
    const sentenceWords=tokenize(selection.sentence).filter(token=>token.word).map(token=>normalizeWord(token.text));
    const sentence=' '+sentenceWords.join(' ')+' ';
    const byWord=new Map<string,DictionaryResult['entries']>();
    for(const entry of result?.phrases??[]){
      const key=tokenize(entry.word).filter(token=>token.word).map(token=>normalizeWord(token.text)).join(' ');
      if(!key||!sentence.includes(' '+key+' '))continue;
      const entries=byWord.get(key)??[];
      entries.push(entry);
      byWord.set(key,entries);
    }
    const preview:{word:string;gloss:string}[]=[];
    for(const entries of byWord.values()){
      const word=entries[0].word;
      const phrase=buildWordPresentation({query:word,entries,lemmas:[],expansions:[],contextMatched:false,contextNote:''},null,'');
      const gloss=(phrase.precision.core[0]??phrase.precision.common[0])?.concepts[0]?.text;
      if(gloss)preview.push({word,gloss});
      if(preview.length===2)break;
    }
    return preview;
  },[result?.phrases,selection.sentence]);
  const embeddedExamples=[...new Map((result?.entries??[]).flatMap(e=>e.senses.filter(s=>s.sourceInlineExample).map(s=>[s.sourceInlineExample!,{text:s.sourceInlineExample!,source:e.sourceUrl} ] as const))).values()];
  const excludedExamples=[primaryExample?.text,relatedExample?.text].filter((text):text is string=>!!text);
  const hasExamples=learningDetails?.entries.some(e=>e.senses.some(s=>s.examples.some(example=>!excludedExamples.includes(example.text.trim()))));
  const hasEnglish=learningDetails?.entries.some(e=>e.senses.length);
  const rootWords=[...new Set([...(model.inflections.map(f=>f.root)),...(learningDetails?.lemmas??[]),...(lemma&&normalizeWord(lemma)!==normalizeWord(selection.word)?[lemma]:[])])].filter(w=>validLearningText(w)&&normalizeWord(w)!==normalizeWord(selection.word));
  const forms=inflectionLabels(model.inflections);
  const formNote=verifiedLemma?forms.filter(f=>normalizeWord(f.root)===normalizeWord(verifiedLemma)).map(f=>'原形 '+f.root+' · '+f.label).join('；'):'';
  function renderMeaningGroup(group:typeof primaryGroups[number]){
    const rows=displayRows(group.concepts);
    // A typographic run, not a sense merge: every source-backed row keeps its ID.
    const inline=rows.length>1&&rows.every(c=>c.text.length<=12&&!c.label&&!c.senses.some(s=>s.contextPreferred)&&new Set(c.members.map(m=>m.definition).filter(Boolean)).size<=1);
    return <article className="meaning-group" key={group.pos+'|'+group.label}><span className="pos-badge">{formatLearningPOS(group.pos,group.senses[0]?.tags,group.label)}</span><div className="meaning-content"><ol className={inline?'meaning-list-inline':undefined}>{rows.map(concept=><li key={concept.displayKey} data-semantic-group={concept.id}>
      {concept.senses.some(s=>s.contextPreferred)&&<small className="sense-context">语境候选 · </small>}
      <span className="sense-text">{concept.text}</span>{concept.label&&<small className="sense-qualifier">（{concept.label}）</small>}
      {new Set(concept.members.map(m=>m.definition).filter(Boolean)).size>1&&<details><DisclosureSummary>来源中的不同解释</DisclosureSummary>{[...new Set(concept.members.map(m=>m.definition).filter(Boolean))].map(d=><p key={d} lang="en">{d}</p>)}</details>}
    </li>)}</ol></div></article>;
  }

  // Keep separately sourced meanings intact. Remove only duplicate printed rows in this view.
  const printed=(group:typeof primaryGroups[number],concept:typeof primaryGroups[number]['concepts'][number])=>
    JSON.stringify([group.word,group.pos,group.label,concept.label,concept.text]);
  const seen=new Set(primaryGroups.flatMap(group=>group.concepts.map(concept=>printed(group,concept))));
  const supplementaryGroups=[...otherCoreGroups,...commonGroups].flatMap(group=>{
    const concepts=group.concepts.filter(concept=>{
      const key=printed(group,concept);
      if(seen.has(key))return false;
      seen.add(key);
      return true;
    });
    return concepts.length?[{...group,concepts}]:[];
  });

  const automatic=result?dictionaryMeaning(result,details,selection.sentence):'';
  const savedMeaning=existing?.meaning&&existing.meaningOrigin==='dictionary'&&existing.meaning!==automatic?existing.meaning:'';
  return (
    <form className="word-form full-word-card" onSubmit={e=>{e.preventDefault();void save();}}>
      <div className="word-card-scroll">
        <div className="word-title-row"><h2>{selection.word}</h2><span className="collection-state">{existing?'已收藏':'未收藏'}</span></div>
        {verifiedLemma&&<p className="word-form-note">{formNote||'原形 '+verifiedLemma}</p>}
        <AccentPronunciation word={selection.word} details={details} loading={!details&&!detailsError} error={detailsError} preferredPOS={model.candidatePos} contextReading={model.contextMatch?.reading} contextPending={speechContextPending} unconfirmed card band showSources={false} onPrepareRequested={()=>setPreparationRequest(n=>n+1)}/>
        {loading&&<p role="status" className="lookup-state">正在读取本机词典…</p>}
        {error&&<div role="alert"><p>{error}</p><button type="button" className="text-button" onClick={()=>setAttempt(n=>n+1)}>重试词典</button></div>}
        {!loading&&!error&&model.missingChinese&&<p className="missing-meaning">未收录可靠中文释义，请手动填写。</p>}
        {(groups.length>0||model.manual.trim()||savedMeaning)&&<section className={"knowledge-section chinese-definitions"+(groups.some(g=>g.senses.some(s=>s.gloss.length>28))||groups.reduce((n,g)=>n+g.senses.length,0)>5?" dense-definitions":"")} aria-label="离线词典结果">
          <h3 className="sr-only">中文释义</h3>
          {model.manual.trim()&&<div className="saved-chinese"><strong>我的释义</strong><p>{model.manual}</p></div>}
          {savedMeaning&&<details className="saved-chinese" aria-label="已保存的学习释义"><DisclosureSummary>已保存释义</DisclosureSummary><p>{savedMeaning}</p></details>}
          <div className="core-meanings">{primaryGroups.map(renderMeaningGroup)}</div>
          {!primaryGroups.length&&!commonGroups.length&&model.precision.review.length>0&&<p className="knowledge-note">词典资料尚待核对，可手动补充释义。</p>}
        </section>}
        {primaryExample&&<details className="primary-example" open><DisclosureSummary>例句</DisclosureSummary>
          <blockquote>{tokenize(primaryExample.text).map((token,i)=>token.word&&normalizeWord(token.text)===normalizeWord(selection.word)?<mark key={i}>{token.text}</mark>:token.text)}</blockquote>
          {primaryExample.translation&&<p lang="zh">{primaryExample.translation}</p>}
          {relatedExample&&<div className="word-related-example"><blockquote lang="en">{relatedExample.text}</blockquote>{relatedExample.translation&&<p lang="zh">{relatedExample.translation}</p>}</div>}
        </details>}
        {(supplementaryGroups.length>0||phrasePreview.length>0)&&<details className="other-meanings common-meanings" open>
          <DisclosureSummary>其他常见义与搭配</DisclosureSummary>
          {supplementaryGroups.map(renderMeaningGroup)}
          {phrasePreview.length>0&&<ul className="word-common-phrases">{phrasePreview.map(phrase=><li key={phrase.word}><span lang="en">{phrase.word}</span> <span>{phrase.gloss}</span></li>)}</ul>}
        </details>}
        {specialGroups.length>0&&<details className="other-meanings special-meanings"><DisclosureSummary>少见及专门义</DisclosureSummary>{specialGroups.map(renderMeaningGroup)}</details>}
        {hasEnglish&&<details className="knowledge-section dictionary-detail"><DisclosureSummary>词典详细释义</DisclosureSummary><EnglishDefinitions details={learningDetails} showProvenance={false} heading={false}/></details>}
        <WordFeedback dialogRef={feedbackDialog} sentence={selection.sentence} context={{word:selection.word,lemma:verifiedLemma??lemma,contextStatus:model.contextSelection?.status??'unavailable',...(model.manual?{manualMeaning:model.manual}:{}),meanings:primaryGroups.flatMap(group=>displayRows(group.concepts).map(concept=>({pos:group.pos,senseId:concept.id,chinese:concept.text,...(concept.definition?{english:concept.definition}:{}),sources:concept.senses.filter(s=>s.sourceIdentity).map(s=>({identity:s.sourceIdentity!,sourceId:s.sourceId??'',...(s.sourceRecord?{sourceRecord:s.sourceRecord}:{}),...(s.sourceSynset?{sourceSynset:s.sourceSynset}:{}),...(s.sourceLicense?{license:s.sourceLicense}:{})}))})))}}/>
        <details className="more-learning" ref={moreLearning}><DisclosureSummary>更多学习</DisclosureSummary>
          {model.grammarNotes.length>0&&<details className="knowledge-section"><DisclosureSummary>语法与用法</DisclosureSummary><ul>{model.grammarNotes.map(note=><li key={note}>{note}</li>)}</ul></details>}
          <div className="more-learning-content">
        <PronunciationSources word={selection.word} details={details} preferredPOS={model.candidatePos} contextReading={model.contextMatch?.reading}/>
        <details className="word-audio-preparation" ref={audioPreparation}><DisclosureSummary>本地发音</DisclosureSummary><LocalSpeechPreparation word={selection.word} request={preparationRequest} contextReading={model.contextMatch?.reading} contextPending={speechContextPending}/></details>

          <label className="word-speed">单词语速<select aria-label="单词发音语速" value={speech.preferences.speed} onChange={e=>setSpeechPreferences({speed:e.target.value as 'normal'|'slow'})}><option value="normal">正常</option><option value="slow">慢速</option></select></label>
          {selection.sentence.trim()&&<PronounceButton word={selection.sentence} compact quietPreparation/>}
          {result?.unavailableSources?.length?<p role="status" className="knowledge-note">部分中文词典暂不可用，以下保留可用来源。</p>:null}
          {detailsError&&<p role="status" className="knowledge-note">扩展资料暂时不可用，已有词库与手动编辑仍可使用。</p>}
          {model.context&&<ContextExplanation details={learningDetails} sentence={selection.sentence} showProvenance={false}/>}
          {(rootWords.length>0||Boolean(result?.expansions.length))&&<details className="knowledge-section supplementary"><DisclosureSummary>原形与拓展</DisclosureSummary>{!verifiedLemma&&forms.length>0&&<div className="unverified-forms"><p>来源词形关系待核对</p>{forms.map(f=><p key={f.root}>{f.root} · 来源标记：{f.label}</p>)}</div>}
            {rootWords.length>0&&<p className="word-lemma">词典原形候选：<strong>{rootWords.join(' / ')}</strong></p>}
            {result?.expansions.length? <p>缩写展开：{result.expansions.join(' / ')}{result.expansions.length>1?'（存在歧义）':''}</p>:null}
          </details>}
          {(hasExtendedLearning(learningDetails)||Boolean(result?.phrases?.length))&&<ExtendedLearning details={learningDetails} chinesePhrases={result?.phrases} inline showProvenance={false} onPhrase={async phrase=>{
              const normalize=(text:string)=>text.replace(/[’‘]/g,"'").replace(/\s+/g,' ').toLowerCase();
              const escaped=normalize(phrase).replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
              const sourceSentence=new RegExp("(^|[^a-z'-])"+escaped+"($|[^a-z'-])").test(normalize(selection.sentence))?selection.sentence:'';
              const now=Date.now(),found=await lookup(phrase,sourceSentence).catch(()=>null);
              await onSave({id:normalizeWord(phrase),original:phrase,lemma:normalizeWord(phrase),meaning:found?dictionaryMeaning(found,null,sourceSentence):'',meaningOrigin:'dictionary',dictionarySource:found?dictionaryCitation(found,null,sourceSentence):'',sentence:sourceSentence||phrase,sourceTitle:sourceSentence?selection.sourceTitle:DICTIONARY_PHRASE_SOURCE,status:'new',createdAt:now,updatedAt:now,dueAt:now,reviews:0});
            }}/>}
          {embeddedExamples.length>0&&<details className="knowledge-section source-embedded-examples"><DisclosureSummary>来源内嵌例句（待核对）</DisclosureSummary><p className="knowledge-note">保留来源原文；未自动修正拼写，与上方学习原句分开。</p>{embeddedExamples.map((example,i)=><div key={i}><blockquote>{example.text}</blockquote>{example.source&&<a href={example.source} target="_blank" rel="noreferrer">词典来源</a>}</div>)}</details>}
          {hasExamples&&<details className="knowledge-section"><DisclosureSummary>更多词典例句</DisclosureSummary><DictionaryExamples details={learningDetails} showProvenance={false} excludeTexts={excludedExamples} heading={false}/></details>}
          <details className="knowledge-section manual-notes"><DisclosureSummary>{groups.length||model.manual?'编辑释义与学习状态':'添加中文释义'}</DisclosureSummary>
            <label className="field-label" htmlFor="lemma">词形 / 原形 <span>可手动修正</span></label>
            <input id="lemma" required value={lemma} maxLength={100} onChange={e=>{manualLemma.current=true;setLemma(e.target.value);}}/>
            <label className="field-label" htmlFor="meaning">中文释义 <span>{origin==='dictionary'?'词典填入，可编辑':'手动笔记优先'}</span></label>
            <textarea id="meaning" rows={3} value={meaning} maxLength={2000} onChange={e=>{manualMeaning.current=true;setOrigin('manual');setMeaning(e.target.value);}} placeholder="写下你理解的词义…"/>
            <div className="field-help"><HelpTip label="手动释义说明">已有笔记和手动修改优先，自动查词不会覆盖。</HelpTip></div>
            {existing?.meaning&&existing.meaningOrigin==='dictionary'&&automatic&&automatic!==existing.meaning&&<button type="button" className="text-button" onClick={()=>{manualMeaning.current=true;setMeaning(automatic);setOrigin('dictionary');setDictionarySource(dictionaryCitation(result!,details,selection.sentence));}}>采用当前词形释义</button>}
            <label className="field-label" htmlFor="mastery">掌握状态</label><select id="mastery" value={status} onChange={e=>setStatus(e.target.value as Mastery)}>{Object.entries(STATUS_LABELS).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select>
            {differentSource&&<label className="source-adoption"><input type="checkbox" checked={adoptSource} onChange={e=>setAdoptSource(e.target.checked)}/>将收藏来源更新为当前句子</label>}
          </details>
          <button type="button" className="text-button sources-entry" onClick={()=>openLearningSources({selection,citation:dictionarySource,dictionaryReview:result?{result,precision:model.precision,evidence:model.senseEvidence,selection:model.contextSelection}:undefined,unscopedIPA:[...new Set(result?.entries.filter(e=>normalizeWord(e.word)===normalizeWord(selection.word)).flatMap(e=>e.phonetics)??[])],details:learningDetails,savedSentence:existing?.sentence,savedTitle:existing?.sourceTitle})}><Icon name="info" size={15}/>查看资料与来源</button>
          </div>
        </details>
      </div>
      <footer className="word-card-footer" role="group" aria-label="词卡操作">
        {saveFailure&&<p role="alert" className="word-save-error">{saveFailure}</p>}
        <button className="button primary" disabled={busy||saving||awaitingAutomaticContext} aria-busy={saving} type="submit"><Icon name={existing?'check':'plus'} size={18}/>{saving?'保存中…':existing?'保存修改':'收藏到词库'}</button>
      </footer>
    </form>
  );
}
