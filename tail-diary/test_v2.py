from pathlib import Path
import unittest,json,subprocess as sp,os,sys
import numpy as np,soundfile as sf
from tempfile import TemporaryDirectory
import build
class V2(unittest.TestCase):
 def test_clock(self):
  self.assertEqual(build.N,3840)
  self.assertTrue(Path('cuts.json').is_file())
  cuts=json.loads(Path('cuts.json').read_text(encoding='utf8'))
  self.assertEqual(cuts[0][0],0);self.assertIn([2.5,'face','shock'],cuts)
  self.assertTrue(all(a[0]<b[0] and a[1]!=b[1] for a,b in zip(cuts,cuts[1:])))
  self.assertLessEqual(next(a[0] for a in cuts if a[2]=='nod')-next(a[0] for a in cuts if a[2]=='fetch'),12)

 def test_camera(self):
  code="""const i=require('./ink'),draw=require('./story')(i.make(i.createCanvas(135,240).getContext('2d')));console.log(JSON.stringify([0,.3,2.5,2.9,10,14.7,17.6,18.93,22.23,23.7,24.7,36.9,43,47,57].map(t=>draw(Math.round(t*60)))))"""
  a=json.loads(sp.check_output(['node','-e',code]))
  self.assertTrue(all(z and 'camera' in z for z in a))
  for i in [2,3,12,14]:self.assertTrue(a[i]['turn']==0 and 1.7<=a[i]['zoom']<=2.1 and abs(a[i]['head'][0]-540)<60)
  for i in [4,5,11]:self.assertEqual((a[i]['turn'],a[i]['profile']),(1,True))
  for i in [6,8]: self.assertTrue(a[i]['turn']==0 and a[i+1]['size']>1.55*a[i]['size'])
  self.assertEqual(a[10]['camera'],'over');self.assertEqual(a[13]['camera'],'oblique');self.assertEqual(a[13]['angle'],35)

 def test_optional_recordings(self):
  import sound
  self.assertTrue(hasattr(sound,'read_slot'))
  with TemporaryDirectory(dir=build.B) as d:
   root=Path(d)
   for i,name in enumerate(('bark','sniff','whine','pant','snore')):
    p=root/f'dog_{name}.wav';self.assertIsNone(sound.read_slot(p))
    sr=[22050,32000,44100,48000,96000][i];t=np.arange(sr//2)/sr;x=.08*np.sin(2*np.pi*(350+100*i)*t)*np.sin(t*2*np.pi)**2
    sf.write(p,np.r_[np.zeros(sr//3),x,np.zeros(sr//4)],sr);a=sound.read_slot(p)
    self.assertTrue(12000<len(a)<25500 and np.isfinite(a).all())
    sf.write(p,np.stack((x,x*.31),1),sr);a=sound.read_slot(p);self.assertEqual(a.ndim,1)
   sf.write(p,np.zeros(12000),24000);self.assertIsNone(sound.read_slot(p))
   p.write_bytes(b'broken wav');self.assertIsNone(sound.read_slot(p))

 def test_replace_not_layer(self):
  import sound as s
  self.assertTrue(hasattr(s,'voices'))
  s.fx.fill(0);s.music.fill(.1);s.cues.clear()
  t=np.arange(48000)/48000
  q=.15*np.sin(t*2*np.pi*661)*np.minimum(1,t/.01)
  s.voices(dict.fromkeys(s.SLOTS,q));out=s.fx.copy();m=s.music.copy()
  self.assertEqual(set(c['slot'] for c in s.cues),set(s.SLOTS));self.assertTrue(all(c['source']=='sample' for c in s.cues));self.assertGreater(m[100,0],m[round(2.87*48000),0]);
  for c in s.cues:
   idx=round(c['start']*48000);v=out[idx:idx+4800];self.assertGreater(abs(v).max(),.015);self.assertLess(abs(v).max(),.91)
   self.assertAlmostEqual(float(np.mean(v[:,1]**2)/np.mean(v[:,0]**2)),(1+c['pan'])/(1-c['pan']),places=3)
  self.assertTrue(np.allclose(out[:48000],0));self.assertTrue(np.allclose(out[-13000:],0));self.assertTrue(np.isfinite(out).all())
  s.fx.fill(0);s.music.fill(.1);s.cues.clear();s.voices(dict.fromkeys(s.SLOTS,None));self.assertTrue(all(c['source']=='synth' for c in s.cues));self.assertFalse(np.allclose(out,s.fx))
