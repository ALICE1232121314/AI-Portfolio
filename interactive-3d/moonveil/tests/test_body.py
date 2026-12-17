from test_model import Path,unittest,sys,np
class Test(unittest.TestCase):
 def test_body(self):
  self.assertTrue(Path('src/couture.py').exists(),'need a gown with real thickness and tail port')
  import couture as c
  c.scene.clear();c.make();a={m['name']:m for m in c.scene}
  for k in ['bodice','trunk','heels','soles','robe','lining','bell','flounce','wing','wingRoot','tail','hip','garter']:
   self.assertGreater(len(a[k]['f']),0)
  for k in ['heels','soles']:
   self.assertLess(abs(a[k]['v'][:,1].min()),.5)
  for k in ['wing','bell','trunk','bodice','flounce','hip']:self.assertTrue(a[k]['mirror'])
  self.assertGreater(len(a['tail']['f']),8500)
