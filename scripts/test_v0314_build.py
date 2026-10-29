"""Independent fixtures for exact phoneme parsing, explicit accents and sense identity."""
import unittest
from build_v0314_lexicon import cmu_to_ipa,extract_wiktionary,align_concept
class BuildTests(unittest.TestCase):
 def test_stress_and_vowel_quality(self):
  self.assertEqual(cmu_to_ipa('L ER1 N'.split()),'/lɝn/')
  self.assertEqual(cmu_to_ipa('AH0 B AW1 T'.split()),'/əˈbaʊt/')
  self.assertEqual(cmu_to_ipa('K AH0 M P Y UW1 T ER0'.split()),'/kəmˈpjutɚ/')
 def test_unknown_phoneme_is_not_guessed(self):
  with self.assertRaises(ValueError):cmu_to_ipa(['R','FAKE1','D'])
 def test_both_regions_require_explicit_source_tags(self):
  raw={'word':'sample','lang_code':'en','pos':'verb','sounds':[{'ipa':'/sæm/','tags':['General-American','Received-Pronunciation']},{'ipa':'/sɛm/'}],'translations':[]}
  _,ipa=extract_wiktionary([raw],'fixture-url');self.assertEqual([p['accent']for p in ipa],['us','gb','unknown'])
 def test_translation_synonyms_share_one_source_concept_but_not_another(self):
  raw={'word':'sample','lang_code':'en','pos':'verb','translations':[{'code':'zh','word':'学习','sense':'gain knowledge'},{'code':'zh','word':'习得','sense':'gain knowledge'},{'code':'zh','word':'获悉','sense':'become informed'}]}
  rows,_=extract_wiktionary([raw],'fixture-url');s=rows[0]['senses'];self.assertEqual(s[0]['semanticGroup'],s[1]['semanticGroup']);self.assertNotEqual(s[0]['semanticGroup'],s[2]['semanticGroup'])
 def test_non_mandarin_and_missing_chinese_are_not_translations(self):
  raw={'word':'sample','lang_code':'en','pos':'noun','translations':[{'code':'zh','word':'例','tags':['Cantonese']},{'code':'fr','word':'例'},{'code':'zh','word':'romanization'}]};self.assertEqual(extract_wiktionary([raw],'fixture')[0],[])
 def test_alignment_rejects_missing_bilingual_source_or_changed_definition(self):
  with self.assertRaises(ValueError):align_concept({'synset':'1-v','definition':'gain knowledge','chinese':'学习','cedictGloss':'to learn'}, {'1-v':{'definition':'know something else'}},[])

class ChineseEditionTests(unittest.TestCase):
 def test_chinese_glosses_and_explicit_regions_do_not_require_english_translation_tables(self):
  from build_v0314_lexicon import extract_chinese_wiktionary
  raw={'word':'sample','lang_code':'en','pos':'noun','senses':[{'id':'zh-sample-1','glosses':['样品'],'tags':[]}],'sounds':[{'ipa':'/sæm/','tags':['UK','US']}]}
  es,ps=extract_chinese_wiktionary(raw,'https://zh.wiktionary.org/wiki/sample')
  self.assertEqual(es[0]['senses'][0]['gloss'],'样品');self.assertEqual({p['accent']for p in ps},{'us','gb'})
 def test_a_pronunciation_inherited_from_another_pos_is_downgraded_not_claimed_as_verified(self):
  from build_v0314_lexicon import verify_pos_scope
  p={'word':'sample','pos':'verb','ipa':'/sæm/','accent':'gb','tags':[]};refs={('sample','gb','noun'):{'/sæm/'},('sample','gb','verb'):{'/sɛm/'}}
  r=verify_pos_scope(p,refs);self.assertEqual(r['pos'],'unknown');self.assertEqual(r['sourcePosOriginal'],'verb');self.assertEqual(r['ipa'],'/sæm/')

class SourceIPAPosRegression(unittest.TestCase):
 def test_source_syllable_dots_do_not_hide_a_known_pos_conflict(self):
  from build_v0314_lexicon import verify_pos_scope
  p={'word':'record','pos':'verb','ipa':'/ˈɹɛk.ɔːd/','accent':'gb','tags':[]}
  refs={('record','gb','noun'):{'/ˈɹɛkɔːd/'},('record','gb','verb'):{'/ɹɪˈkɔːd/'}}
  r=verify_pos_scope(p,refs);self.assertEqual(r['pos'],'unknown');self.assertEqual(r['sourcePosOriginal'],'verb')
 def test_stress_and_vowel_differences_are_not_normalized_away(self):
  from build_v0314_lexicon import verify_pos_scope
  p={'word':'record','pos':'verb','ipa':'/ɹɪˈkɔːd/','accent':'gb','tags':[]}
  refs={('record','gb','noun'):{'/ˈɹɛkɔːd/'},('record','gb','verb'):{'/ɹɪˈkɔːd/'}}
  self.assertEqual(verify_pos_scope(p,refs)['pos'],'verb')
class ExplicitNoteRegionTests(unittest.TestCase):
 def test_region_only_source_note_is_not_lost_when_the_upstream_tags_field_is_empty(self):
  e={'word':'sample','lang_code':'en','pos':'noun','sounds':[{'ipa':'/sæm/','note':'Received Pronunciation, General American, CA]'}]}
  _,ps=extract_wiktionary([e],'fixture');self.assertEqual({p['accent']for p in ps},{'us','gb'});self.assertIn('Received-Pronunciation',ps[0]['tags'])
 def test_prose_or_negated_notes_cannot_create_an_accent(self):
  e={'word':'sample','lang_code':'en','pos':'noun','sounds':[{'ipa':'/sæm/','note':'not Received Pronunciation'}]}
  self.assertEqual(extract_wiktionary([e],'fixture')[1][0]['accent'],'unknown')
if __name__=='__main__':unittest.main()
