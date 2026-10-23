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
