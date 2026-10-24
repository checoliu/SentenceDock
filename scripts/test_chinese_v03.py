import unittest
from fetch_chinese_v03 import literal_definitions,Definitions
class ChineseSupplementTests(unittest.TestCase):
 def test_old_pos_template_and_literal_only(self):
  rows=literal_definitions('== 英語 ==\n{{-adj-}}\n# [[美麗的]]\n# {{unexpanded|anything}}\n== 法語 ==\n# 不应收录','beautiful')
  self.assertEqual(rows[0]['pos'],'adj');self.assertEqual(rows[0]['senses'],[{'gloss':'美麗的','tags':[],'topics':[]}])
 def test_expanded_ul_definition_not_quotes_or_other_language(self):
  p=Definitions();p.feed('<h2>英語</h2><h3>形容词</h3><ul><li>美麗的<dl><dd>引文</dd></dl></li></ul><h3>近義詞</h3><ul><li>其他</li></ul><h2>法語</h2><h3>名詞</h3><ol><li>錯誤</li></ol>')
  self.assertEqual(p.rows,[('adj','美麗的')])
