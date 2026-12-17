from frame import *
shape=fun([(370,58,48,3),(405,79,59,4),(455,88,68,4),(525,93,77,4),(620,102,82,6),(720,118,92,9),(825,143,113,17),(910,169,134,28),(967,203,162,42),(996,235,184,46)])
def dress(a,v,inset=0):
 t=376+617*v;wave=sm((v-.03)/.85);t=t*(1-v**8)+v**8*(993+4*np.cos(a*14)+2*np.cos(26*a))
 # Low back saddle cut around the tail exit; center width is set by first section.
 t=t+63*sm((a-2.365)/.42)*(1-v)**5+5*np.cos(2*a)*(1-v)**6
 w,h,z=np.moveaxis(shape(t),-1,0);s=(1.45+8.35*wave+6*v**6)*np.cos(14*a+1.42*v+.28*np.sin(4*a))*np.sin(a)**.44+(.85+3.45*v)*np.cos(24*a-.82*v)+v**7*5.2*np.cos(33*a)+2.4*np.cos(8*a-1.72*v)
 s=s+3.1*np.sin(54*v-4*np.cos(a))*np.maximum(0,1-v/.195)**2-inset
 return np.stack([(w+s)*np.sin(a),t,(h+s)*np.cos(a)-z],-1)
def gown():
 v=seq(72)[:,None];sp=.645-.255*sm((v-.47)/.525);gap=sm((v-.176)/.264)*(.275+.071*sm((v-.47)/.525));a0=np.broadcast_to(v*0,v.shape)
 # Restrict divergent sampling to the slit sector. The back and both sides use reflected triangles.
 edge=sp+.25*(pi-sp)
 for j,(a,b,n) in enumerate([(a0,sp,18),(sp,edge,16),(edge,a0+pi,48)]):
  for left in ([False,True] if j<2 else [False]):
   angle=a+(b-a)*seq(n)
   if left:angle=angle+gap*(1-seq(n) if j else -seq(n))
   for tag,depth in [('robe',0),('lining',1.24)]:
    P=dress(angle,v,depth);P[...,0]*=-1 if left else 1;P[...,1]-=depth*.35
    grid(tag,'brocade' if tag=='robe' else 'lining',P,j==2,.77 if tag=='robe' else .22,flip=left^(depth>0),uv=np.stack([angle/pi,np.broadcast_to(v,angle.shape)],-1))
    if depth==0:
     pipe('hem','pale',P[-1],.85,6,2,mirror=j==2,line=.61)
     if left:pipe('slit','pale',P[12:,0 if j else -1],.81,6,1,mirror=False,line=.7)
     if j and not left:pipe('back binding','pale',P[0],1.1,6,1,mirror=True,line=.55)
 # Hip anchors and paired jewelled festoons
 knot('hip',(62,392,50),19.8,angle=.54);pendent('hip charm',(73.5,405,41),47,4.25)
 def belt(a,j):return ((82.5+6.25*max(0,cos(a)))*np.sin(a),397+12*j+(40-17*j)*np.maximum(0,np.cos(a))**1.64+6*np.cos(a*2),(75 if cos(a)>0 else 62)*np.cos(a)-3)
 for j in (0,1):pipe('waist chain','silver',[belt(a,j) for a in seq(49)*pi],1.24-.37*j,6,ref=(0,1,0),line=.41)
 for a,L in [(.29,57),(.67,111),(1.018,64),(2.03,71)]:
  x,t,z=belt(a,0);z+=8 if a<1.57 else -6
  pipe('jewel chain','silver',[(x,t,z-8 if a<1.57 else z+6),(x,t+9,z),(x,t+L-20,z)],.96,6,line=.4)
  for j in range(3 if L>90 else 1):jewel('chatelaine',(x,t+10+20*j,z),4.9,'silver');jewel('amethyst',(x,t+10+20*j,z+3.3),3.17)
  off=20*(3 if L>90 else 1);pendent('waist tassel',(x,t+off,z),L-off,4.23)
def wings(root,socket):
 # Shared geometric anchor over exposed scapula. Leading edge tapers outward into a single spar.
 x,t,z=root
 anchor=tube('wingRoot','pearl',[(x+4.5,t+3,z-11,6.25),(x+8,t+7,z-14.1,6.1),(47,265,-44,6.2),(66,279,-54,6.1),(86,285,-62,5.7),(107,271,-73,7.1),(125,235,-82,9.8)],16,5,line=.89,ref=(-1,0,.1))
 # Match winding and phase on the boundary with a cyclic least-distance solve.
 ring=anchor['v'][:16,:3].astype(float)/S;ring[:,1]=1000-ring[:,1]
 index=min((np.roll(np.arange(16)[::step],k)for step in (1,-1) for k in range(16)),key=lambda ix:np.sum((socket[ix]-ring)**2));base=socket[index];rows=[]
 for u in seq(6):
  curve=base*(1-u)+u*ring;curve[:,2]-=1.72*sin(pi*u);rows.append(np.vstack([curve,curve[0]]))
 grid('socket','pearl',rows,wrap=True,line=.65)
 hub=V([125,235,-82]);curves=[[(108,268,-77),(85,294,-67),(48,268,-44)],[(114,284,-105),(101,308,-115),(96,334,-128)],[(153,279,-119),(159,327,-142),(166,375,-156)],[(205,279,-127),(225,333,-176),(234,389,-183)],[(229,289,-130),(287,395,-188),(279,463,-220)]]
 def beam(i,v):
  b,c,d=V(curves[i]);return (1-v)**3*hub+3*v*(1-v)**2*b+3*v*v*(1-v)*c+v**3*d
 for i in range(4):
  u=(.014+.972*seq(19))[None,:,None];start=.127 if i==0 else .066;rv=seq(32);rv=rv*(.43+.57*rv) if i==3 else rv;v=(start+(1-start)*rv)[:,None,None];P=(1-u)*beam(i,v)+u*beam(i+1,v);P[:,:,1]-=[14,22,30,39][i]*np.sin(pi*u[:,:,0])**.75*v[:,:,0]**3.36;P[:,:,2]-=np.sin(pi*u[:,:,0])*(1.6*np.sin(pi*v[:,:,0])+v[:,:,0]*1.5)
  grid('wing','wing',P,line=.67,flip=True,thick=.18);pipe('trailing','rim',P[-1],.74,7,2,line=.51)
  pipe('wing vein','pale',P[:,2],.88,7,1,line=.26)
 tube('spar','pearl',[(125,224,-82,.04),(125,227,-82,7.5),(125,234,-82,10.3),(125,241,-82,8.8),(125,246,-82,3.7),(125,247,-82,.07)],18,3,line=.49)
 for i in range(5):
  line=beam(i,seq(36)[:,None]);r=(7.9 if i in (0,4) else 3.5)*(1-seq(36)**1.26)+1.27
  tangent=norm(line[-1]-line[-2]);line=np.vstack([line,line[-1]+tangent*1.16,line[-1]+tangent*2.43]);r=np.r_[r,.85,.04];tube('spar','pearl',np.column_stack([line,r,.85*r]),13,1,ref=(0,0,1),line=.76)
 tube('spur','pearl',[(133,243,-88,7),(126,231,-81,6.1),(119,224,-76,3.8),(111,216,-74,.07)],14,6)
def tail():
 keys=[(0,406,-39,26),(1.4,409,-65,27.1),(8,417,-94,31),(34,437,-125,40),(85,478,-155,50),(147,549,-201,52.5),(204,632,-242,48.5),(234,714,-272,43),(234,782,-292,39),(207,851,-300,34),(161,899,-303,28),(108,929,-294,21),(70,934,-277,14),(45,916,-251,8.7),(49,889,-233,4.45),(65,875,-220,.09)]
 path=spline(keys,10);tube('tail','scale',path,62,1,False,.95,ref=(1,0,0),uvrep=10)
 for i in range(31,len(path)-6,4):
  p=path[i,:3];r=path[i,3];d=norm(path[i+1,:3]-path[i-1,:3]);q=V([1,-.9,-.62]) if i<77 else V([1,.5,-.25-.037*(i-77)]);u=norm(q-d*(d@q));tube('tail crest','pearl',[(*(p+r*(u*a+d*b)),r*w,r*w*.76)for a,b,w in [(.86,-.27,.24),(.99,-.05,.2),(1.107,.2,.108),(1.148,.4,.032),(1.147,.47,.003)]],9,3,False,.6,ref=np.cross(u,d))
