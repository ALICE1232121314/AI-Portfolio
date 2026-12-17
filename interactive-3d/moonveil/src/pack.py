from pathlib import Path
import gzip,base64,json,collections,hashlib
from frame import *
import portrait,couture
root=Path(__file__).resolve().parents[1]
scene.clear();portrait.make();couture.make();parts=[];pos=[];idx=[];n=k=0
for m in scene:
 v=m['v'];f=m['f'];used,ix=np.unique(f.ravel(),return_inverse=True);v=v[used];f=ix.reshape(-1,3).astype('<u4');assert np.isfinite(v).all() and len(f) and f.max()<len(v),m['name'];parts.append(dict(name=m['name'],mat=m['mat'],nv=len(v),nt=len(f),v=n,t=k,sym=m['mirror'],w=m['line']));pos.append(v);idx.append(f+n);n+=len(v);k+=len(f)
stat=collections.Counter()
for p in parts:stat[p['mat']]+=p['nt']
print('mesh',n,k,stat)
bin=np.vstack(pos).astype('<f4').tobytes()+np.vstack(idx).astype('<u4').tobytes();obj={'n':n,'parts':parts,'data':base64.b64encode(gzip.compress(bin,4,mtime=0)).decode()}
web=root/'web';dest=root/'dist'/'Moonveil-360-V2.html';dest.parent.mkdir(exist_ok=True);(root/'proof').mkdir(exist_ok=True)
s=(web/'viewer.html').read_text('utf8').replace('/*asset*/null',json.dumps(obj,separators=(',',':'))).replace('/*FRAG*/',(web/'npr.glsl').read_text('utf8'));dest.write_bytes(s.encode());print(dest.stat().st_size,hashlib.sha256(dest.read_bytes()).hexdigest())
