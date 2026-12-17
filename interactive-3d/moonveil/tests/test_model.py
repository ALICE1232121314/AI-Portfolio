from pathlib import Path
import unittest, sys
import numpy as np
sys.path.insert(0,'src')
class Build(unittest.TestCase):
 def test_half(self):
  self.assertTrue(Path('src/frame.py').exists(),'mirror generator not built')
  import frame as f
  f.scene.clear()
  f.grid('sample','skin',[[[0,0,1],[1,0,1]],[[0,1,1],[1,1,1]]])
  m=f.scene[-1]; p,t=m['v'],m['f'];self.assertEqual(len(t),4);np.testing.assert_allclose(p[:4,:3]*[-1,1,1],p[4:,:3]);np.testing.assert_equal(t[:2,::-1]+4,t[2:]); self.assertGreater(p[1,5],0)
