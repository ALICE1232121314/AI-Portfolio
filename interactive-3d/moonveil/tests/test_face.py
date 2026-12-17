from test_model import Path,unittest,sys
class Test(unittest.TestCase):
 def test_face(self):
  self.assertTrue(Path('src/portrait.py').exists(),'missing parametric eye surface')
  import frame as f,portrait
  f.scene.clear();portrait.make();s={m['name']:m for m in f.scene}
  for key in ('porcelain','sclera','iris','lash','lid','brow','ear','horn','fringe','temple'):
   self.assertGreater(len(s[key]['f']),0)
   if key!='temple':self.assertTrue(s[key]['mirror'])
  self.assertFalse('curl' in s)
  self.assertGreater(len(s['iris']['f']),2000)
