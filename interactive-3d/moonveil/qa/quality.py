from assetdata import *
from collections import Counter
from math import atan2,degrees
summary=Counter();badnorm=Counter(); armax={};unpaired=[];cr=[]
for m in P:
 t=triangles(m);normals=V[F[m['t']:m['t']+m['nt']],3:6].mean(1);cross=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]);area=np.linalg.norm(cross,axis=1);ratio=np.max(np.sum((t-np.roll(t,1,1))**2,axis=-1),axis=1)/area
 n=m['name'];summary[n]+=int(sum(ratio>100));armax[n]=max(armax.get(n,0),float(ratio.max()));badnorm[n]+=int(sum(np.sum(normals*cross,axis=1)<-1e-6))
 if not m['sym']:unpaired.append(n)
 if m['sym']:
  q=mesh(m);h=len(q)//2;assert not np.any(q[:h,:3]*[-1,1,1]!=q[h:,:3])
  if n in ['iris','ear','horn','arms','sclera','trunk','brow','collar','wingRoot','side arch','legs','hip','heels','soles']:
   j=np.argmin(np.linalg.norm(q[:h,6:],axis=1)) if n=='iris' else np.argmax(q[:h,0]);cr.append([n,*list(q[j,:3]),*list(q[j+h,:3])])
# Quantify the paired garment region, not merely the mirror flag. The slit has separate boundaries.
def compare(a,b):return np.linalg.norm(a*[-1,1,1]-b,axis=-1)
cloth={};
for n in ['robe','lining']:
 q=part(n);results=[]
 assert len(q)==5 and q[-1]['sym'];h=q[-1]['nv']//2;half=mesh(q[-1]);results.append([h,float(compare(half[:h,:3],half[h:,:3]).max())])
 for i in [0,2]:
  x=mesh(q[i]);y=mesh(q[i+1]);idx=(x[:,7]<.176)|(x[:,6]==0)|(x[:,6]==1);dist=compare(x[idx,:3],y[idx,:3]);results.append([len(dist),float(dist.max())]);assert dist.max()<.5
 cloth[n]=results
print('aspect warnings',summary.most_common(10),'opposed',badnorm.most_common(15));print('cloth',cloth);print('anchors',[x for x in cr if x[0] in ('iris','wingRoot')]);print('bad normals',sum(badnorm.values()))
Path('proof/quality.json').write_text(json.dumps(dict(sha=hashlib.sha256(p.read_bytes()).hexdigest(),aspect={k:v for k,v in summary.items() if v},armax=armax,opposed={k:v for k,v in badnorm.items() if v},drape=cloth,landmarks=cr),indent=2))