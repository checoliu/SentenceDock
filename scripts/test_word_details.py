import unittest
from build_word_details import simple_entry,sounds
class WordDetailsTests(unittest.TestCase):
 def test_region_is_never_guessed(self):
  p=sounds([{'ipa':'/a/'},{'ipa':'/b/','tags':['US']},{'ipa':'/c/','tags':['UK']}],'simple','noun')
  self.assertEqual([x['accent'] for x in p],['unknown','us','gb'])
 def test_pos_specific_ipa(self):
  self.assertEqual(sounds([{'ipa':'/noun/','tags':['US'],'poses':['noun']}],'simple','verb'),[])
 def test_no_commercial_quotations_or_generated_examples(self):
  e=simple_entry({'word':'test','lang_code':'en','pos':'noun','senses':[{'glosses':['A check.'],'examples':[{'text':'a quotation','ref':'book'},{'text':'A test.'}]}]})
  self.assertEqual(e['senses'][0]['examples'],[{'text':'A test.'}])
 def test_exact_inflected_spelling(self):
  e=simple_entry({'word':'understood','lang_code':'en','pos':'verb','senses':[{'glosses':['Past of understand.']}]})
  self.assertEqual(e['word'],'understood')
if __name__=='__main__':unittest.main()

class IPARegionRegressionTests(unittest.TestCase):
 def test_explicit_shared_regions_are_retained_for_both_accents(self):
  rows=sounds([{'ipa':'/same/','tags':['US','UK']}],'simple','noun')
  self.assertEqual([x['accent'] for x in rows],['us','gb'])
 def test_raw_region_tags_and_pos_are_respected(self):
  rows=sounds([{'ipa':'/x/','raw_tags':['Received Pronunciation'],'poses':['verb']}],'simple','verb')
  self.assertEqual(rows[0]['accent'],'gb')

class GenericIPATagsRegressionTests(unittest.TestCase):
 def test_absent_ewn_region_does_not_leak_null_into_tags(self):
  rows=sounds([{'ipa':'/x/','tags':[None]}],'ewn','noun')
  self.assertEqual(rows,[{'ipa':'/x/','accent':'unknown','source':'ewn','tags':[]}])

class NounCanonicalRegressionTests(unittest.TestCase):
 def test_inflected_noun_uses_declared_singular_not_plural_headword(self):
  from build_word_details import canonical_form
  self.assertEqual(canonical_form({'word':'loves','pos':'noun','forms':[{'word':'love','tags':['Singular']},{'word':'loves','tags':['plural']}]}),'love')
