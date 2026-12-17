from frame import *
from train import gown,wings,tail
profile=fun([(151,18,16,-1),(177,19,19,-2),(189,24,23,-2),(197,39,26,0),(203,57,28,0),(211,68,31,0),(226,65,34,0),(244,55,34,-.8),(262,51,34,-.9),(283,46,33,-1),(308,39,31,-1.6),(331,36,29,-2),(350,40,32,-3),(380,55,40,-4),(400,60,42,-5),(424,61,41,-4)])
bl=fun([(191,24,29,1.39,0),(205,39,35,.87,0),(224,53,46,.94,1),(240,56,62,1.29,5),(258,57.5,72,1.71,6),(270,55,66,1.76,4),(282,50,51,1.72,1),(301,44,39,1.43,.2),(320,40,34,1.02,0),(338,41,34,.85,0),(353,47,38,.95,0),(373,57,46,1.29,0),(393,66,53,1.68,0),(405,67,55,1.67,0)])
def blouse(t,a,off=0):
 w,h,limit,k=np.moveaxis(bl(t),-1,0);x=(w+off)*np.sin(a);z=(h+off)*np.cos(a)-1.2+k*(1-np.exp(-(x/12)**2))*np.exp(-((np.abs(x)-20)/25)**2)*np.maximum(0,np.cos(a));return np.stack(np.broadcast_arrays(x,t,z),-1)
def make():
 # index at the scapular anchor is shared by the wing-root course and skin.
 tt=np.unique(np.r_[np.linspace(151,424,67),252]);a=seq(46)*pi;w,h,z=profile(tt).T;X=w[:,None]*np.sin(a);Y=np.broadcast_to(tt[:,None],X.shape);Z=z[:,None]+h[:,None]*np.cos(a);row=np.flatnonzero(tt==252)[0];col=36
 skin=np.stack([X,Y,Z],-1);cut=np.ones((len(tt)-1,len(a)-1),bool);cut[row-2:row+2,col-2:col+2]=False
 grid('trunk','skin',skin,line=1,mask=cut)
 # exact boundary of the 4x4 scapular patch, 16 edges
 edge=np.array([(row-2,col-2+j) for j in range(4)]+[(row-2+j,col+2)for j in range(4)]+[(row+2,col+2-j)for j in range(4)]+[(row+2-j,col-2)for j in range(4)])
 socket=skin[edge[:,0],edge[:,1]]
 root=V([X[tt==252,36][0],252,Z[tt==252,36][0]])
 for name,P,material in [('collar',[(171,22,23),(175,22.6,24),(188,24,26),(197,34,30),(203,42,33)],'pale')]:
  t,x,d=spline(P,4).T;grid(name,material,np.stack([x[:,None]*np.sin(a),np.broadcast_to(t[:,None],(len(t),len(a))),d[:,None]*np.cos(a)],-1),line=.66,thick=.64)
 for t,w,h0 in [(173,22.9,24),(177,23,24.8),(196,34,30)]:loop('choker','silver',(0,t,0),w,h0,.74,46)
 jewel('clasp',(0,195,32),4.55,mirror=False);jewel('clasp',(0,204,35),2.68,mirror=False)
 t=np.linspace(191,405,61)[:,None];lim=bl(t)[:,:,2];grid('bodice','satin',blouse(t,lim*seq(38)),line=.85,thick=.52)
 for du,r in [(0,1.4),(.07,.55)]:pipe('filigree','silver',blouse(t[:,0],lim[:,0]-du,1.1),r,6,line=.31)
 pipe('open back','silver',[(17,187,-20),(35,214,-27),(39,237,-25),(24,276,-33),(0,307,-34)],1.65,8,4)
 pipe('open back','silver',[(0,307,-34),(18,331,-30),(36,357,-18),(50,377,-25),(54,392,-27)],1.62,8,4)
 pipe('side arch','silver',[(39,308,0),(37.5,333,2),(41,346,6),(53,367,8),(61,388,4)],2.2,8,5)
 for j in range(8):
  t0=208+j*10;u=seq(7);r=6.4 if j<6 else 5.14;t=t0+10*u;x=r*abs(1-2*u);p=blouse(t,np.arcsin(x/bl(t)[:,0]),1.25);pipe('satin laces','silver',p,.88,6,line=.26);jewel('eyelet',p[0],1.45,n=6,aspect=1.12)
 for t0,r in [(294,4.3),(307,3.2),(319,1.85)]:jewel('center',blouse(t0,0,3),r,mirror=False)
 pipe('clavicle','petal',[(31,205,26),(41,204,22),(49,205,17)],.46,6,4,line=0)
 arm=[(51,212,0,12,12.8),(60,222,0,21.6,21),(70.4,234,0,21,20.3),(83,255,0,18.2,18.9),(99,286,1,16.5,17.1),(118,316,3,14.2,15.2),(132,336,6,15.2,15.5),(146,355,10,14.3,14.5),(161,377,14,12.2,12.1),(182,409,20,9.2,9.7),(191,422,22,9,9.4),(199,434,24,12.4,8.2),(209,445,26,12.08,6.43),(214,450,26,8.6,5.5),(215.4,452,26,.14,.11)]
 tube('arms','skin',arm,22,4,ref=(1,-.55,0),line=.81)
 for j,L in enumerate([27,33,31,25]):
  x=201+5.98*j;t=450-3.2*j;z=26-(j-1.5)*1.79;w=.285+.113*j
  tube('fingers','skin',[(x-6,t-8,26,.05),(x-2.23,t-4.85,z,3.6),(x+2,t+3,z,3.22),(x+.27*L+1.22*j,t+.49*L,z+.5,2.91),(x+w*L,t+.89*L,z-.65,2.25),(x+w*L+.21,t+L,z-1.51,1.38),(x+w*L+.42,t+L+1,z-2,.09)],10,3,line=.64)
 tube('thumb','skin',[(195,431,23,5.8),(194,440,29,4.87),(192,448,31,3.74),(193,456,31,2.94),(195,460,31,1.53),(196,461,31,.08)],12,3)
 for x,t,z,r,H in [(184,411,20,11.3,20),(87,262,.5,20.7,20)]:
  u=V([.86,-.51,0]);d=V([.51,.86,0]);c=V([x,t,z]);tube('cuff','lace',[(*(c+d*b),r+rr)for b,rr in [(-H/2,1),(-6,0),(6,0),(H/2,1)]],32,2,ref=u)
  for sign in [-1,1]:pipe('cuff trim','silver',[c+d*(H*.49*sign+1.55*sin(8*a))+u*(r+1.4)*cos(a)+V([0,0,r+1.4])*sin(a) for a in seq(49)*tau],.87,5,ref=d,line=.32)
  if x<120:knot('arm seal',(x+1,t,z+r+3.2),8.38)
  else:jewel('wrist',(x,t,z+r+1.45),4.16)
 sleeves();legs();gown();wings(root,socket);tail()
def sleeves():
 # Hanging open pleats. Use longitudinal station instead of pinched radial hem.
 u=seq(30)[None,:];v=seq(77)[:,None];a=(u-.5)*3.23;length=492-73*(2*u-1)**2+11*np.cos(4*pi*u);T=271+length*v-10*np.sin(a)*(1-v)**4
 k=sm((T-270)/153);x=94+43*sm((T-270)/133)+8*np.sin(v*4)+28*sm((T-512)/182);r=22+7*k+6*v+3.2*np.cos(a*5+v*3)
 X=x+r*np.sin(a)+k*6*np.sin(v*17+a);Z=-3-12*sm((T-262)/43)-r*np.cos(a)+4*np.sin(3*a-v*5)*v-10*k+10*sm((T-485)/192)
 bell=np.stack([X,T,Z],-1);grid('bell','chiffon',bell,line=.68,thick=.82,flip=True)
 for j in (0,1):
  u=seq(14)[None,:];v=seq(95)[:,None];angle=tau*(v*3.31-.15+.072*np.sin(v*6))+.74*j;d=1-2*j;t=272+(518-63*j)*v;env=sm((t-270)/107);base=94+47*sm((t-270)/132)+7*np.sin(v*4)+13*sm((t-512)/182)-j*15
  w=11+16*sm(v*4);X=base+d*(.39*w*np.sin(angle)+u*w*(.82+.22*np.sin(angle))+.095*w*np.sin(2*angle)*u);Z=23+env*32+6*np.sin(v*4)+w*(.27+.43*u)*np.cos(angle)+j*7-4*np.sin(pi*u)+j*28*sm(v*5);T=t+u*(3.2*np.cos(angle)-1.2)+5.3*j
  # Free chiffon ruffles run out from the upper cuff, not a second independent cuff.
  Z-=(1.3+5.6*j)*(1-sm(v*10))
  # Let the free end drop along the bias, with a rounded scallop rather than a straight cut.
  T=T+sm((v-.81)/.19)*(3.75*np.sin(pi*.75*u)+2.4*u)
  fl=np.stack([X,T,Z],-1);grid('flounce','chiffon',fl,line=.69,thick=.72,flip=j==1);pipe('silk edge','pale',fl[:,-1],.58,5,line=.43)
 for k in range(2):
  a=tau*seq(65)[None,:];v=seq(8)[:,None];r=21+v*(10+3.35*np.sin(8*a+.4));T=266+15*k+v*22-11*np.cos(a)+v*4*np.sin(8*a);X=89+7.6*k+v*10+r*np.cos(a);Z=r*np.sin(a)+1.6;f=np.stack([X,T,Z],-1);grid('scallop','lace',f,wrap=True,line=.57,thick=.51,flip=True)
def legs():
 keys=[(31,393,-1,30,33),(36,440,0,34,39),(41,487,0,34,40),(47,536,3,30,35),(51,589,5,25,28),(54,632,6,21,23),(55,651,6,20.7,22),(56,676,2,21,23),(59,722,-4,24,26),(61,757,-6,23,25),(63,810,-5,17.7,19.2),(64,858,-2,14.7,16),(65,879,-1,14.65,16),(65,899,2,15.7,17),(65,914,9,16,21),(65,932,24,17,22),(65,950,41,17.1,14),(65,962,53,15,11)]
 tube('legs','stock',keys,26,3,line=.85)
 for t in [559,575]:loop('garter','silver',(-49,t,4),30.4,34.6,2,42,7,False,5);loop('garter.lace','lace',(-49,t-3.23,4),30.8,35.1,1.58,42,6,False,5)
 knot('garter.seal',(-49,573,40.5),10,False);jewel('garter.drop',(-49,590,42.5),3.3,mirror=False)
 for t in (863,876):loop('anklet','silver',(65,t,-1),16.7,18.6,1.6,dip=3)
 for a in [-1,1]:pendent('ankle charms',(65+14.8*a,873,8),36,2.5)
 pipe('strap','silver',[(65,875,18.8),(65,898,21.2),(65,914,32),(65,934,49),(65,947,64)],1.47,8,4);loop('ankle strap','silver',(65,912,10),17.72,22.5,1.42,dip=4)
 def pump(name,m,P):
  ob=tube(name,m,[(65+.093*max(0,z),t,z,w,h)for z,t,w,h in P],22,4,line=.76);ob['v'][:,1]-=ob['v'][:,1].min()-(0 if name=='soles' else 5.8)
 pump('slippers','shoes',[(-18,904,5,4),(-13,910,14,12),(-1,917,18.5,17),(14,935,17.5,11),(36,962,17.5,9.2),(52,968,21.5,15.9),(68,970,22,19),(87,977,17,13),(103,984,7,6),(108,987,.22,.32)])
 pump('soles','sole',[(-17,916,11,2),(-5,929,17,2.8),(12,948,15.8,2.75),(40,982,18,2.7),(60,989,22,3),(83,991,19,3.35),(100,991,11,2.2),(108,989,.24,.5)])
 A=seq(18)*tau;heelProfile=fun([(924,13,-6,11),(938,9.2,-7,9),(956,6,-9,6),(994,4.4,-12,5),(1000,4.8,-12,5.45)])
 t=np.linspace(924,1000,19);W,D,R=heelProfile(t).T;grid('heels','sole',np.stack([65+W[:,None]*np.sin(A),np.broadcast_to(t[:,None],(len(t),len(A))),D[:,None]+R[:,None]*np.cos(A)],-1),wrap=True)
 knot('toe',(72,968,91.5),8.75)
