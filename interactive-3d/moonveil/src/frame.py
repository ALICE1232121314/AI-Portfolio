"""Moonveil / parametric atelier. Source coordinates x, down, toward viewer."""
import numpy as np, math
from math import sin,cos,pi,tau,sqrt,exp,atan2
scene=[]
S=1.83
V=lambda p:np.asarray(p,dtype=float)
def norm(x):return x/np.maximum(1e-12,np.linalg.norm(x,axis=-1,keepdims=True))
def seq(n):return np.linspace(0,1,n+1)
def sat(t):return np.clip(t,0,1)
def sm(t):t=sat(t);return t*t*(3-2*t)
def spline(p,n=4):
 p=V(p);a,b=p[:-1],p[1:];u=seq(n)[:-1,None,None];d=np.gradient(p,axis=0);return np.vstack((((1+2*u)*(1-u)**2*a+(3-2*u)*u*u*b+u*(1-u)*((1-u)*d[:-1]-u*d[1:])).transpose(1,0,2).reshape(-1,p.shape[1]),p[-1]))
def fun(p):
 p=V(p);x=p[:,0];y=p[:,1:];d=np.gradient(y,x,axis=0)
 def sample(t):
  t=np.clip(t,x[0],x[-1]);i=np.minimum(len(x)-2,np.maximum(0,np.searchsorted(x,t)-1));h=x[i+1]-x[i];u=np.asarray((t-x[i])/h)[...,None];return (1+2*u)*(1-u)**2*y[i]+(3-2*u)*u*u*y[i+1]+u*(1-u)*np.asarray(h)[...,None]*((1-u)*d[i]-u*d[i+1])
 return sample
def emit(name,mat,p,f,uv,mirror=True,line=.75,no=None):
 p=V(p).reshape(-1,3);f=np.array(f,int).reshape(-1,3);uv=V(uv).reshape(-1,2);t=p[f];fn=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]);keep=np.linalg.norm(fn,axis=1)>1e-8;f=f[keep];fn=fn[keep]
 if no is None:
  n=np.zeros_like(p)
  for k in range(3):np.add.at(n,f[:,k],norm(fn))
  n=norm(n)
 else:n=V(no).reshape(-1,3)
 # Smooth analytic boundaries and coincident vertices before reflecting.
 if mirror and np.min(p[:,0])>=-1e-7 and name not in ('lips','nose','brow'):
  mid=abs(p[:,0])<1e-6;n[mid,0]=0;n=norm(n)
 v=np.column_stack([p,n,uv]);v[:,1]=1000-v[:,1];v[:,4]*=-1;v[:,:3]*=S;f=f[:,::-1]
 if mirror:
  b=v.copy();b[:,[0,3]]*=-1;f=np.vstack([f,f[:,::-1]+len(v)]);v=np.vstack([v,b])
 scene.append(dict(name=name,mat=mat,v=v.astype('<f4'),f=f.astype('<u4'),mirror=mirror,line=line));return scene[-1]
def grid(name,mat,rows,mirror=True,line=.75,flip=False,uv=None,mask=None,wrap=False,thick=0,no=None):
 p=V(rows);h,w,_=p.shape;ii,jj=np.meshgrid(np.arange(h-1),np.arange(w-1),indexing='ij');i=(ii*w+jj).ravel()
 if mask is not None:i=i[np.asarray(mask).ravel()]
 f=np.stack([i,i+1,i+w+1,i,i+w+1,i+w],1).reshape(-1,3)
 if flip:f=f[:,::-1]
 if uv is None:uv=np.stack(np.meshgrid(seq(w-1),seq(h-1)),-1)
 if wrap or thick:
  n=norm(np.cross(np.gradient(p,axis=1),np.gradient(p,axis=0)))*(-1 if flip else 1)
  if wrap:n[:,0]=n[:,-1]=norm(n[:,0]+n[:,-1])
  if mirror and np.max(abs(p[:,0,0]))<1e-7:n[:,0,0]=0;n[:,0]=norm(n[:,0])
  if mirror and np.max(abs(p[:,-1,0]))<1e-7:n[:,-1,0]=0;n[:,-1]=norm(n[:,-1])
  no=n
 if thick:
  p=np.vstack([p+n*thick/2,p-n*thick/2]);uv=np.vstack([uv,uv]);no=np.vstack([n,-n]);size=w*h
  edges=[np.arange(w),np.arange(size-1,size-w-1,-1)]
  if not wrap and not (mirror and np.max(abs(p[:h,-1,0]))<1e-7):edges.append(np.arange(w-1,size,w))
  if not wrap and not (mirror and np.max(abs(p[:h,0,0]))<1e-7):edges.append(np.arange(size-w,-1,-w))
  edges=[np.column_stack([e[:-1],e[1:]])for e in edges];a,b=np.vstack(edges).T
  if flip:a,b=b,a
  # Split normals at the folded edge: do not interpolate the front and back normals across the wall.
  base=p.reshape(-1,3);coords=uv.reshape(-1,2);idx=np.stack([b,a,a+size,b+size],1);wall=base[idx];wn=norm(np.cross(wall[:,1]-wall[:,0],wall[:,3]-wall[:,0]));no=np.vstack([no.reshape(-1,3),np.repeat(wn,4,axis=0)]);uv=np.vstack([coords,coords[idx].reshape(-1,2)]);p=np.vstack([base,wall.reshape(-1,3)]);q=np.arange(2*size,len(p),4);f=np.vstack([f,f[:,::-1]+size,np.stack([q,q+1,q+2,q,q+2,q+3],1).reshape(-1,3)])
 return emit(name,mat,p,f,uv,mirror,line,no)
def tube(name,mat,keys,n=10,sub=3,mirror=True,line=.55,ref=(1,0,0),turn=0,closed=False,uvrep=1):
 k=spline(keys,sub) if sub>1 else V(keys);path=k[:,:3];d=norm(np.gradient(path,axis=0));us=[];u=V(ref)
 for t in d:
  if abs(u@t)>.995:u=V([0,0,1] if abs(t[2])<.9 else [0,1,0])
  u=norm(u-t*(u@t));us.append(u)
 u=V(us);v=np.cross(d,u);a=tau*seq(n)[None,:,None]+turn*seq(len(k)-1)[:,None,None];r=np.maximum(.009,k[:,3,None,None]);s=np.maximum(.009,k[:,-1,None,None]);p=path[:,None,:]+np.cos(a)*r*u[:,None,:]+np.sin(a)*s*v[:,None,:]
 if closed:p[-1]=p[0]
 # Pole fans terminate tapered strands and gems without a ring of sliver faces.
 if not closed:
  for end in [0,-1]:
   if np.max(k[end,3:])<.15:p[end]=path[end]
 uv=np.stack(np.meshgrid(seq(n)*uvrep,seq(len(k)-1)),-1)
 m=grid(name,mat,p,mirror,line,False,uv=uv,wrap=True)
 if not closed:
  size=len(path)*(n+1)
  for end in [0,-1]:
   if np.max(k[end,3:])<.15:
    sl=slice(0,n+1) if end==0 else slice(size-n-1,size);N=d[end]*V([1,-1,1])*(-1 if end==0 else 1);m['v'][sl,3:6]=N
    if mirror:m['v'][size:][sl,3:6]=N*V([-1,1,1])
 return m
def pipe(name,mat,p,r=.45,n=6,sub=1,**kw):return tube(name,mat,[(*x,r) for x in p],n,sub,**kw)
def jewel(name,c,r,m='gem',mirror=True,aspect=1.48,n=6):
 x,t,z=c
 if not mirror and abs(x)<1e-6:
  a=seq(5)*pi;rows=[np.stack([sinr*np.sin(a),np.full_like(a,h),z+sinr*np.cos(a)],-1) for h,sinr in [(t-r*aspect,0),(t-.13*r,r),(t+.22*r,.91*r),(t+r*aspect,0)]]
  return grid(name,m,rows,True,.52)
 return tube(name,m,[(x,t-r*aspect,z,.035),(x,t-.13*r,z,r),(x,t+.22*r,z,.91*r),(x,t+r*aspect,z,.035)],n,1,mirror,.52)
def loop(name,mat,c,rx,rz,r,n=36,k=6,mirror=True,dip=0):
 a=seq(n)*tau*(.5 if abs(c[0])<1e-8 and mirror else 1);return pipe(name,mat,[(c[0]+rx*sin(q),c[1]+dip*cos(q),c[2]+rz*cos(q))for q in a],r,k,mirror=mirror,ref=(0,1,0),line=.4)
def knot(name,c,r,mirror=True,angle=0):
 x,t,z=c;pts=[]
 for a in seq(110 if name=='temple' else 60)*tau:
  b=2*a+.31;w=r*(.675+.262*cos(5*a));u=w*cos(b);v=r*.145*sin(5*a);pts.append((x+u*cos(angle)+v*sin(angle),t+w*sin(b),z-u*sin(angle)+v*cos(angle)))
 pipe(name,'silver',pts,r*.13,12 if name=='temple' else 7,closed=True,mirror=mirror,ref=(0,0,1),line=.8);jewel(name+'.core',(x,t,z+.22*r),r*.19,mirror=mirror,aspect=1.1)
def pendent(name,c,L,r=3,mirror=True):
 x,t,z=c;pipe(name,'silver',[c,(x,t+L*.57,z)],.6,6,mirror=mirror,line=.4);jewel(name+'.drop',(x,t+L*.24,z),r*.88,mirror=mirror)
 tube(name+'.silk','pale',[(x,t+u*L,z,r*rr) for u,rr in [(.42,.3),(.51,.62),(.96,1),(1,.87),(1.002,.02)]],10,1,mirror,.64);loop(name+'.cap','silver',(x,t+.525*L,z),r*.68,r*.68,.52,12,5,mirror)
