from test_model import Path,unittest,sys,np
import gzip,base64,json
class Test(unittest.TestCase):
 def test_offline(self):
  p=Path('dist/Moonveil-360-V2.html');self.assertTrue(p.exists(),'offline release missing')
  s=p.read_text('utf8');self.assertIn("getContext('webgl2'",s);self.assertNotIn('<script src=',s)
  a=json.JSONDecoder().raw_decode(s.split('const asset=',1)[1])[0];binary=gzip.decompress(base64.b64decode(a['data']));self.assertEqual(len(binary),a['n']*32+sum(m['nt']*12 for m in a['parts']))
  self.assertGreater(len(a['parts']),75)
  self.assertLess(sum(m['nt'] for m in a['parts'] if m['mat']=='silver')/sum(m['nt'] for m in a['parts']),.12)
