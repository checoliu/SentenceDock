import unittest
from build_dictionary import convert_entry

class DictionaryBuildTests(unittest.TestCase):
    def test_strips_audio_quotes_and_other_languages(self):
        raw={'word':'run','lang_code':'en','pos':'verb','senses':[{'glosses':['跑'], 'examples':[{'text':'copyrighted quote'}], 'tags':['intransitive']}], 'sounds':[{'ipa':'/rʌn/'},{'audio':'remote.ogg','mp3_url':'https://example.com/audio'}], 'forms':[{'form':'ran','tags':['past']}]}
        row,aliases=convert_entry(raw)
        self.assertEqual(row['senses'][0]['gloss'],'跑')
        self.assertEqual(row['phonetics'],['/rʌn/'])
        self.assertEqual(aliases,[('ran','run')])
        self.assertNotIn('copyrighted',str(row))
        self.assertNotIn('https:',str(row))
        self.assertIsNone(convert_entry({**raw,'lang_code':'de'}))
    def test_preserves_form_of_and_ambiguous_roots_without_inventing_ipa(self):
        result=convert_entry({'word':'saw','lang_code':'en','pos':'verb','senses':[{'glosses':['see 的过去式'], 'form_of':[{'word':'see'}]}]})
        self.assertEqual(result[1],[('saw','see')])
        self.assertEqual(result[0]['phonetics'],[])
    def test_does_not_promote_cited_quotations_into_dictionary_senses(self):
        self.assertIsNone(convert_entry({'word':'example','lang_code':'en','pos':'noun','senses':[{'examples':[{'text':'a quote'}]}]}))

if __name__=='__main__': unittest.main()
