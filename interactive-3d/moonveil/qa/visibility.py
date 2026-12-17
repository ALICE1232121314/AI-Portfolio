from assetdata import *
from math import radians,cos,sin
hair=['snow cap','fringe','part','veil','wisp','frost tip','temple fall','cheek','feather','flick','cascade','stream','ribbon','thread','ice filament']
tri=np.concatenate([triangles(m) for m in P if m['name'] in hair]);tri=tri[(tri[:,:,1].max(1)>1500)&(tri[:,:,1].min(1)<1760)&(tri[:,:,2].max(1)>15)]
m=part('iris')[0];eye=mesh(m);uv=eye[:,6:];crit=(np.linalg.norm(uv,axis=1)<.32)|(abs(abs(eye[:,0])/1.83-8.2)<.73)|(abs(abs(eye[:,0])/1.83-35)<.73);iris=np.linalg.norm(uv,axis=1)<1.0
def views():
 out=[]
 for a in range(-20,21,5):
  for b in [-10,0,10]:
   ca,sa,cb,sb=cos(radians(a)),sin(radians(a)),cos(radians(b)),sin(radians(b));rot=np.array([[ca,0,-sa],[-sb*sa,cb,-sb*ca],[cb*sa,sb,cb*ca]])
   def project(p):
    q=(p-[0,1609,14])@rot.T;return np.concatenate([q[:,:,:2],np.ones_like(q[:,:,2:])],axis=2)/(1520-q[:,:,2:])
   t=project(tri);pts=project(eye[None,:,:3])[0];L=t.min(1);H=t.max(1);ip,it=np.where((pts[:,None,0]>=L[:,0])&(pts[:,None,0]<=H[:,0])&(pts[:,None,1]>=L[:,1])&(pts[:,None,1]<=H[:,1])&(pts[:,None,2]<H[:,2]));p=pts[ip];x,y,z=t[it].transpose(1,0,2);r=x-z;s=y-z;d=p-z;det=r[:,0]*s[:,1]-r[:,1]*s[:,0];u=(d[:,0]*s[:,1]-d[:,1]*s[:,0])/det;v=(r[:,0]*d[:,1]-r[:,1]*d[:,0])/det;hit=(u>=0)&(v>=0)&(u+v<=1)&(r[:,2]*u+s[:,2]*v>d[:,2]);ids=np.unique(ip[hit]);out.append(dict(yaw=a,pitch=b,eye_samples=len(eye),critical_samples=int(sum(crit)),covered_critical=int(sum(crit[ids])),covered_iris=int(sum(iris[ids])),covered_eye=len(ids),locations=eye[ids[crit[ids]][:2],:3].tolist()))
 return out
if __name__=='__main__':
 data=views();print('eye gate',[(k['yaw'],k['pitch'],k['covered_critical'],k['covered_iris']) for k in data if k['covered_critical'] or k['covered_iris']]);print('worst',max(data,key=lambda k:k['covered_critical']));print('front',data[13]);Path('proof/eye-rays.json').write_text(json.dumps(dict(sha=hashlib.sha256(p.read_bytes()).hexdigest(),views=data),indent=2));assert all(not d['covered_critical'] for d in data) and data[13]['covered_iris']==0
