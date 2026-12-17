import unittest,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'qa'))
from assetdata import *
class Export(unittest.TestCase):
 def test_index_compaction(self): self.assertEqual(np.unique(F).size,len(V))
 def test_partitions(self):
  for title in ('robe','lining','hem','back binding','center','clasp'):
   self.assertTrue(any(i['sym'] for i in part(title)),title)
 def test_support(self):
  self.assertGreaterEqual(V[:,1].min(),-.05)
  for n in ['heels','soles']:
   pts=mesh(part(n)[0]);self.assertLess(abs(pts[:,1].min()),.5);self.assertLess(abs((pts[:,0].min()+pts[:,0].max())/2),.05)
 def test_uv_masks(self):self.assertIn('inspectEyes',p.read_text('utf8'))
