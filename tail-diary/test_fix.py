from pathlib import Path
import unittest, subprocess as sp,json
import numpy as np

def frame(f,raw=False):
 code="""const i=require('./ink');let can=i.createCanvas(270,480),c=can.getContext('2d');c.scale(.25,.25);let scene=require('./story')(i.make(c));let draw=%s;draw(%s);process.stdout.write(Buffer.from(c.getImageData(0,0,270,480).data))"""%('scene' if raw else "require('fs').existsSync('./edit.js') ? require('./edit')(can,scene) : scene",f)
 return np.frombuffer(sp.check_output(['node','-e',code]),'uint8').reshape(480,270,4)[:,:,:3].astype(float)

class Revision(unittest.TestCase):
 def test_owner_sits(self):
  # Sample background from hem into the upper body at right, above the blue knee at 46.82s.
  # A connection must pass the couch's blue lamp/sofa void in the old artwork.
  for n in [2714,2809,3250,3790]:
   rgb=frame(n,True);r,g,b=rgb[92:208,231:255].transpose(2,0,1)
   warm=(r-g>44)&(r-b>68)
   self.assertGreater(float(warm.mean()),.52,(n,float(warm.mean())))
   # Both red slipper tips remain visible below the resting dog.
   for a in (92,143):
    px=rgb[347:373,a-14:a+14];self.assertGreater(((px[:,:,0]-px[:,:,1]>45)&(px[:,:,1]<111)).mean(),.20)

 def test_eased_edits(self):
  # A scene change should not happen in just one display interval.
  for f in [483,1719,2712,3552]:
   prev,centre,nxt=frame(f-1),frame(f),frame(f+1)
   change=max(np.abs(prev-centre).mean(),np.abs(nxt-centre).mean())
   self.assertLess(change,12.0,(f,change))
   self.assertGreater(change,.12,(f,change))
