const {make,createCanvas,Path2D,GlobalFonts,sin,cos,PI,tau,abs,sqrt,min,max,floor,lim,mix,sm,e,bell,win,frac,at,rand}=require('./ink');
const dog=require('./dahuang'),cuts=require('./cuts.json');
// Head, camera, and action are all sampled on the same 60 Hz performance clock.
const blinks=[.67,1.65,2.31,3.86,4.67,5.53,6.35,7.74,8.66,9.91,11.12,12.1,13.16,14.49,16.11,17.7,18.64,20.41,21.51,22.71,23.49,26.88,27.52,29.48,31,33.37,34.6,35.84,36.96,39.67,40.55,41.74,43.64,45.85,46.44,48.11,50.45,51.65,53.76,54.92,55.74,56.42];
const spring=dog.dynamics(64,60,t=>{
 let ear=at(t,0,0,2.49,0,2.64,-.25,2.9,.18,3.32,0,5.72,.03,6.67,.29,8.97,.16,10.4,.25,11.49,.12,12.33,.82,13.09,.69,13.46,.02,26.9,0,28.28,.12,29,1.11,29.82,1.17,30.38,.17,33.67,.22,34.95,.81,35.7,.61,36.5,.02,39.19,.17,41.4,.66,42.39,.015,45.57,.01,45.95,.41,46.47,.03,49.72,.16,50.41,.01,53.2,.4,54.6,0,56,.04,56.47,1.39,58.89,1.33,60.59,.66,62.43,1.13,64,.87);
 let flit=0;for(let s of [.38,1.42,2.17,3.44,4.83,5.47,6.88,8.71,11.4,12.6,13.61,15.19,16.71,18.13,19.56,20.79,21.98,22.7,23.76,26.26,27.91,29.5,30.71,33.36,34.78,36.55,37.54,38.89,39.57,40.66,41.92,43.56,45.93,46.67,47.93,49.95,50.88,52.24,53.75,55.18,56.71,58.21,60.46,61.3,62.8])flit+=.23*bell(t,s,.073);
 const running=win(t,9.44,11.5)+win(t,14.2,24)+win(t,30,31.31)+win(t,36.27,37.84);
 return {ear:ear+.041*sin(t*5)+running*.1*sin(t*18.9),flit,hz:t<2.5?2.65:t<6?.75:t<27?1.57+running*.8:t<42?.66:1.21,amp:.48+running*.37,beat:t>56.6?-.99*cos(tau*(t-56.865)/.42):null}
});
module.exports=function(ink){
const {c,grp,flip,style,P,L,O,R,clip,G,V,A,bloom,spark,clippedEllipse,fade,rr,shadow,dash,label,heart,pad}=ink;

const room=require('./room')(ink),top=require('./room').overhead(ink),{feet,hand,bed,blanket,item,toys,winterFoot,pawTop,sitting}=require('./props')(ink),{paint}=dog.create(ink),{bubble,cold,shiver,rays,dashFX,woosh,floating,drops,steam,grade,titles,snowflake,text}=require('./effects')(ink);
return function scene(frame,shot=-1,clean=false){
 const t=frame/60,i=shot>=0?shot:cuts.findLastIndex(row=>Math.round(row[0]*60)<=frame),[start,camera,key]=cuts[i],end=cuts[i+1]?.[0]||64,dt=t-start,p=lim(dt/(end-start));
 const u=(a,b)=>e(t,a,b),w=(a,b,d=.23)=>win(t,a,b,d),peak=(a,d=.15)=>bell(t,a,d),k=(...x)=>at(t,...x),ps=spring[frame];
 let blink=0;for(let b of blinks)blink=max(blink,1.14*peak(b,.067));
 let zoom=1,camX=540,camY=960,land=null,pose=null,angle=0,subject=0;
 let shake=peak(2.62,.092)+.6*peak(8.97,.102)+.72*peak(45.85,.1),a=13*shake*sin(t*87),b=11*shake*cos(t*68);
 function cam(mode,z=1,x=540,y=960,pan=0){zoom=z;camX=lim(x,540/z-22,1102-540/z);camY=lim(y,960/z-26,1943-960/z);c.save();c.translate(540+a,960+b);c.scale(z,z);c.translate(-camX,-camY);
  if(mode==='over')top(t,pan);else room(mode,t,lim((540-camX)*.124+pan,-71,71),lim((960-camY)*.08+4*sin(t),-54,54))}
 function actor(o){pose={t,...ps,blink,breath:sin(4.2*t)+.34*cos(2.1*t),tilt:.018*sin(4*t),turn:0,s:1,x:540,y:1440,...o};const {x,y,s,dir=1}=pose;
 if(!o.air)shadow(x-(o.pose==='run'?56*s*dir:0),y+5,(o.pose==='warm'?395:244)*s,42*s,'#622434',.59);land=paint(pose);return land}
 function held(key,q,s=1,r=0){const [x,y]=q.mouth,z=q.scale*s;grp(x,y,z,q.tilt+r,()=>{
  if(key==='socks'){item('blue',39,61,1.04,-.16);item('sock',-58,62,1.04,.2)}else if(key==='bone')item('bone',20,0,.95,-.03);else if(key==='duck')item('duck',17,73,1.08);else item('slipper',0,51,.91,-.29)
 })}
 function close(mode,z,extra={},cy=875){cam(mode,z,540,cy);return actor({x:540,y:1354,s:1.014,hs:1.11,turn:0,...extra})}
 function airLines(x,y,t,heading=1){for(let j of [-1,1])for(let m=0;m<3;m++){let f=frac(2.6*t+m*.33),dx=j*(190+144*f),dy=(m-1)*147;
 fade(.7*sin(f*PI),()=>L(`M${x+dx} ${y+dy} l${(70+99*f)*j} ${heading*(m-1)*91}`,'#fff0af',7))}}
 function rush(key,mode='sofa'){
 let greet=key==='greet',sz=mix(greet?.81:.585,greet?1.36:1.68,.38*p+.62*p*p),ph=p*(greet?2.25:3.72),x=540+sin(tau*ph)*19*sz,y=mix(greet?1265:1161,1510,p),rot=.043*sin(ph*tau+.6);
 cam(mode,1.017+.086*p,540,955+22*p,3*sin(7*t));if(!greet)airLines(540,956,t);
 if(greet){feet(964,1357,.94,t,.39);let v=sin(t*22);hand(817+37*v,731,1.07,-.3,'pet');hand(803-31*v,644,1.04,.15,'pet',0,null,-1)}
 let q=actor({pose:'rush',x,y,s:sz,hs:greet?1.13:1.16,tilt:rot,step:ph,turn:0,gy:-.54,blush:.53,jaw:greet?.16:0,nod:8*cos(tau*ph)});
 if(!greet)held(key,q,.88,-rot*.77+.06*cos(ph*tau));for(let n=0;n<2;n++){let f=frac(ph*2+n*.52);fade(1-f,()=>O(x+(n?1:-1)*sz*(98+83*f),y-21-68*f,17*f+7,19*f+4,'#fff0bcac'))}
 }
 function side(mode,dir,itemKey=''){
 let circle=key==='circle',q=circle?cos(PI*2*p):1;if(circle)dir=q<0?-1:1;
 const d=circle?390*sin(PI*2*p):(p-.5)*dir*780,xx=540+d*.675-dir*(itemKey?28:3),travel=circle?390*.675*(p<.25?sin(tau*p):p<.75?2-sin(tau*p):4+sin(tau*p)):p*780*.675;
 const sz=circle?1.018+.092*q:itemKey?1.02:1.076,phase=travel/(sz*320),yy=circle?1348+88*q:1412;cam(mode,1.145+.069*sin(PI*p),540+d*.645+dir*(itemKey?21:-6),1053,-dir*61*(p-.5));
 if(circle)woosh(540,1301,t,1.17);dashFX(xx-dir*75,yy,dir,t);
 let pins=actor({x:xx,y:yy,pose:'run',s:sz,dir,turn:1,step:phase,stride:320,tilt:-.029+.038*sin(phase*tau),hs:1.01,gx:.88,gy:circle?-.48:0,mood:circle?'sad':'open',blush:circle?.92:.33,jaw:itemKey?0:.41+.16*sin(17*t)});
 if(itemKey)held(itemKey,pins,.94,-.05);if(circle){drops(pins.head[0]-150*dir,pins.head[1]-126,t,.8);if(abs(q)<.34)fade(1-abs(q)/.34,()=>{for(let j=0;j<11;j++){let a=4*t+j*.59;O(xx+181*cos(a),yy-135+75*sin(a),81,60,'#fff1bcac')}})}
 for(let j=0;j<7;j++){let v=frac(p*2+j*.166);fade(.51*sin(v*PI),()=>L(`M${xx-dir*(171+338*v)} ${yy-353-j*32} h${-dir*(52+46*rand(j))}`,'#ffedb4',5))}
 }
 // High camera: paired socks and slipper orbit the owner's toes; the duck closes the ring.
 function overhead(stage){
 const coldFeet=key==='mat'?1:0,rot=-.085+.067*p,fix=u(19.47,20.02),pop=peak(24.64,.12);cam('over',stage===3?1.02+.07*p:1.13+.084*sin(PI*p),531,978,rot);
 grp(540,947,1,rot,()=>{
 for(let j of [-1,1]){let x=j*103;winterFoot(x,-59+4*sin(5*t+j),1.09,-.075*j,true);if(coldFeet)shiver(x-38,-12,t,.38)}
 let shoe=u(16.25,16.76);shadow(-247,-5,163,137);item('slipper',-132-293*(1-shoe),-12+388*(1-shoe)-19*peak(16.81,.12),1.31,-.18-.8*(1-shoe));
 if(stage>=2){let z=u(19.15,19.47),ang=.24*(1-fix);for(let j of [-1,1]){let x=j*278-(1-z)*150,y=161+(1-z)*362+j*45*(1-fix);shadow(x,y+59,156,73);item(j===1?'blue':'sock',x,y,1.19,j*ang)}}
 if(stage>=3){let f=u(23.85,24.37);shadow(0,324,154,66);item('duck',-35+43*f,286+353*(1-f)-17*pop,1.31,-.55*(1-f)+.13*pop+.04*sin(t*7));if(stage===3)for(let i=0;i<8;i++){let a=i*tau/8;rays(cos(a)*371,sin(a)*287+57,t,24.39+i*.04,.62,.41,'#fff5c8',5)}}
 if(stage===1){pawTop(-117-241*(1-shoe),85+445*(1-shoe)+410*u(16.84,17.36),1.18,PI+.21);rays(-106,27,t,16.76,.51,1.05)}
 if(stage===2){let push=peak(19.49,.12)+peak(20.02,.108);pawTop(288,359-106*push,1.04,PI-.09);pawTop(-292,377-94*peak(19.5,.18),1.05,PI+.12);for(let a of [19.47,20.02])rays(249,170,t,a,.62,.75)}
 if(stage===3){for(let j of [-1,1])pawTop(j*123,501+22*sin(t*8+j),.99,PI+j*.06);if(t>24.73)fade(w(24.74,25.99),()=>{c.save();c.setLineDash([9,22]);c.beginPath();c.arc(0,79,396,-PI*.25,1.24*PI);c.lineWidth=4;c.strokeStyle='#fff2b8';c.stroke();c.restore()})}
 if(stage===4){for(let j of [-1,1])pawTop(j*141,619-465*e(p,j>0?.05:.31,j>0?.62:.97),1.2,PI+.12*j)}
 })}
 switch(key){
 case 'greet':rush('greet','door');break;
 case 'sniff':{cam('door',1.29+.31*p,500,848);let q=actor({x:317,y:1411,s:1.23,turn:.8,lean:72*u(1.63,2.48)+16*(peak(1.44,.076)+peak(1.8,.082)),tilt:.07-.09*peak(1.5),gx:.97,gy:.56}),[x,y]=q.nose;
 let dist=156*(1-u(1.42,2.48));hand(x+36+dist,y+47,1.29,-.22);fade(1-u(2.13,2.47),()=>shiver(710,735,t,.59));for(let j of [1.45,1.8])fade(peak(j,.116),()=>L(`M${x+61} ${y-35} q38 13 6 42 M${x+85} ${y-43} q51 19 12 57`,'#fff9e2',6));break}
 case 'shock':{let z=1.924+.144*peak(2.67,.15)-.054*p,jump=sin(PI*u(2.51,3.14)),go=u(2.51,3.04);let q=close('door',z,{mood:'shock',jaw:peak(2.81,.184)+.27*peak(3.5),gy:.63,blush:.3,tilt:0,nod:-44*jump+14*peak(3.19,.11)+6*peak(3.4)*sin(t*46)},874);
 const x=q.nose[0]+20+172*go,y=903+99*go;hand(x,y+30,1.07,-.18);cold(x+19,y,t-2.5,.59);bubble(548,562-21*jump,t,2.5,4.13,'!',.69);rays(540,967,t,2.54,.6,1.39);fade(w(2.61,3.91),()=>snowflake(q.nose[0]+8,q.nose[1]-9,14,t,'#ddffff'));break}
 case 'wonder':{cam('over',1.06+.12*p,540,948,-.12+.13*p);let q=actor({x:497,y:1321,s:1.21,hs:1.38,gy:-1,gx:.68,tilt:-.225*sin(p*PI),nod:15*sin(t*5)});hand(767,1158,1.46,.61);bubble(816,531,t,4.36,5.67,'?',.84);shiver(811,1088,t,.61);break}
 case 'lick':{let v=peak(6.11,.13)+peak(6.81,.13)+peak(7.51,.13);cam('sofa',1.23+.14*p,488,915);
 let q=actor({x:385,y:1450,s:1.35,turn:.87,gx:1,gy:.85,lean:33+29*v,blush:1,mood:'sad',lick:v,nod:34-17*v,tilt:.076,blink:max(blink,v*.27)});hand(662+27*v,1149-25*v,1.38,-.21);
 for(let [i,a] of [6.11,6.81,7.51].entries()){rays(696,1086,t,a,.48,.64);fade(w(a-.12,a+.46,.14),()=>{O(747,545,50,50,'#ec674b','#fff3c7',5);label(''+(i+1),747,542,59,'#fff7dc')})}drops(151,749,t,.73);break}
 case 'retest':{cam('over',1.23+.14*p,512,944,.1*p);let f=u(8.06,8.73)-u(9.12,9.45);hand(461,935,1.86,-.41);pawTop(452,1265-384*f,1.52,PI+.139);pawTop(202,1456-66*p,1.32,PI+.05);cold(470,912,t-8.95,1.03);break}
 case 'circle':case 'fetch':case 'duckRun':case 'basket':side(key==='basket'||key==='duckRun'?'nest':'sofa',-1);break;
 case 'home':side('sofa',1,'bone');break;
 case 'worry':{let q=close('sofa',1.72+.12*p,{mood:'sad',blush:.89,gy:-.83,tilt:.054*sin(8*t),nod:26*sin(p*PI),jaw:(.31+.2*sin(15*t))*w(11.66,13.08)},875);drops(q.head[0]-202,q.head[1]-97,t,.67);break}
 case 'idea':{cam('over',1.11+.06*p,540,946,-.17);let q=actor({x:480,y:1405,s:1.2,hs:1.33,gx:-.5,gy:-1,nod:-28*peak(13.57),tilt:-.116});bubble(826,497,t,13.21,14.2,'bulb',.98);rays(823,506,t,13.39,.73,1.1);break}
 case 'shoeBite':{cam('nest',1.18+.13*p,515,1009);let grab=u(15.59,15.85);let q=actor({x:324,y:1421,s:1.17,pose:'walk',step:.25,turn:.93,gy:1,gx:1,nod:93*peak(15.8,.19),tilt:.17+.14*peak(15.85),lean:57*grab});let [x,y]=q.mouth;item('slipper',mix(685,x,grab),mix(1323,y+73,grab),1.24,-.27-.12*p);rays(665,1312,t,15.79,.48,.72);break}
 case 'shoe':overhead(1);break;case 'socks':case 'duck':rush(key);break;case 'align':overhead(2);break;
 case 'spark':{let q=close('sofa',1.75+.15*p,{gx:.93,gy:-.94,nod:-31*peak(20.9),tilt:-.067});bubble(704,620,t,20.56,21.34,'bulb',.61);break}
 case 'ring':overhead(3);break;
 case 'nod':close('sofa',1.76+.08*p,{mood:'happy',tilt:0,blush:.91,nod:37*peak(26.36,.144)+36*peak(26.87,.13)});break;
 case 'voice':case 'chill':{cam('over',1.07+.08*p,540,930,.061);let pulling=u(start+.1,start+.61),q=actor({x:540,y:1194,s:1.02,hs:1.34,mood:'shock',gx:-.23,gy:.9,tilt:.09*sin(t*6)});
 for(let j of [-1,1])winterFoot(540+j*149+8*sin(t*38),1260+124*pulling+11*cos(t*21+j),1.27,PI+.07*j,true);
 item('slipper',200,1187,1.04,-.69);item('duck',872,1213,.96,.22);shiver(430,1167+82*pulling,t,1.2);break}
 case 'sad':close('sofa',1.74+.17*p,{mood:'sad',droop:u(28.68,29.04),gx:.14,gy:-.47,blush:.87,nod:43*u(28.77,29.84),tilt:.038*sin(7*t),jaw:.28*w(28.72,29.75)});break;
 case 'cover':case 'bite':{let lifting=key==='bite',f=lifting?1:u(31.38,32.08),take=u(35.68,36.18);cam('over',lifting?1.33+.21*p:1.08+.138*p,548,991,.12-.16*p);
 grp(529,1013,1.19,.18,()=>{O(0,0,424,358,'#387574','#603c32',8);O(0,0,381,319,'#94b7a1','#224b4a',6);O(0,0,327,275,'#d89351','#5a4338',7);O(0,0,310,263,'#f2ba69');shadow(0,54,198,58);if(!lifting)item('bone',47,11,1.58,-.19);blanket(-9-292*f,-3-172*f,1.68);if(!lifting)pawTop(-103-201*f,31-153*f,1.04,PI+.16);else {for(let j of [-1,1])pawTop(176*j,245-58*sin(PI*p),.95,PI-.06*j);O(20,446-228*sin(p*PI),202,152,'#e9a854','#764127',5);O(24,294-228*sin(p*PI),54,34,'#2d2130');O(11,277-228*sin(p*PI),22,6,'#c69174')}});
 rays(541,1008,t,lifting?35.81:31.82,.81,1.45);break}
 case 'stash':{cam('nest',1.12+.09*p,535,974);let q=actor({x:519,y:1378,s:1.2,turn:.54,gy:1,tilt:.18*sin(PI*p),gx:.73,nod:33*peak(33.43,.15)});bed(521,1393,1.15);blanket(222,1349,1.03);item('bone',589,1352,1.39,-.14);
 for(let j=0;j<3;j++)fade(u(32.85+.22*j,33.06+.22*j),()=>{let x=636+93*j;rr(x,411,83,93,12,'#fff8de','#724026',4);rr(x,411,83,25,6,'#d45839');label(''+(j+1),x+42,465,43,'#633527')});break}
 case 'gulp':{let gulp=peak(34.68,.16);close('nest',1.83+.16*p,{gy:1-1.43*gulp,jaw:.17*gulp,mood:'sad',blush:.65,nod:29-51*gulp,tilt:0},910);fade(w(34.47,35.34,.14),()=>{label('咕 嘟',554,1137+33*p,47,'#fff4c9','#703935',6);for(let j of [-1,1])L(`M${540+104*j} 1139 l${j*25} 18`,'#ffeda9',5)});break}
 case 'give':{cam('over',1.26+.12*p,534,938,-.09);let d=u(37.9,38.46),h=sin(t*5)*5;hand(332,1038+h,1.91,-.31,'palm',.21*u(38.49,39.09));let x=mix(497,541,d),y=mix(635,964+h,d);
 let approach=sin(p*PI);for(let j of [-1,1])pawTop(534+232*j,592+142*approach,.99,j*.078);
 // Overhead insert: the crown and snout enter from above, right up to the open palm.
 grp(521,251+355*approach,1,0,()=>{O(0,-174,253,364,'#cf823a','#70402c',5);O(0,0,215,224,V(-194,210,'#ffc878','#e2a85c','#b56730'),'#794129',6);for(let j of [-1,1])grp(151*j,-108,j,.16*j,()=>{P('M-71 7 Q-41 -147 48 -195 Q70 -198 78 -94 L61 35Z','#df9943','#653826',6);P('M-40 1 Q-4 -120 46 -163 L51 -34Z','#aa582c')},1);
 O(0,163,144,109,V(81,267,'#ecac55','#fff1c8','#f6c17a'),'#a65d38',4);O(0,240,64,43,'#2f2130','#5c3729',4);O(21,251,20,5,'#ecb08a');for(let j of [-1,1]){O(j*99,112,18,12,'#44232b');O(j*98,107,4,5,'#fff7cb')}});
 item('bone',x,y,1.53,.16-.34*d);rays(524,961,t,38.46,.56,1.14);break}
 case 'nudge':{cam('sofa',1.26+.13*p,543,960);let f=peak(39.69,.19)+peak(40.54,.19);let q=actor({x:322,y:1437,s:1.22,turn:.926,mood:'open',tilt:.127+.027*f,lean:87*f,nod:24+36*f,gx:.84,gy:.62,blink:max(blink,f)});
 let shut=.2+.33*u(39.41,39.75)+.47*u(40.19,40.6);hand(552+22*f,1040+13*f,1.4,-.16,'palm',shut,()=>item('bone',109,-12,.8,.09));for(let j of [39.69,40.54])rays(575,1011,t,j,.41,.63);break}
 case 'breath':{let h=w(42.16,44.04,.63),q=close('sofa',1.73+.2*h,{mood:t>42.46&&t<43.78?'happy':'open',stretch:1+.041*h,gy:-.52,blush:.53,nod:-16*h,tilt:0});
 for(let j of [-1,1])fade(h,()=>{for(let i=0;i<3;i++)L(`M${540+j*(187+i*24)} 984 q${j*41} 37 5 76`,'#ffefb8',5)});rays(540,974,t,43.62,.59,1.48);break}
 case 'mat':overhead(4);break;
 case 'settle':case 'guard':case 'look':case 'pet':case 'finale':{
  let endcard=key==='finale'||key==='pet',petting=key==='pet',back=u(58.73,60.27),portrait=endcard?1-back:0,drop=1-u(45.23,45.87),hit=peak(45.91,.13),watch=key==='guard',look=key==='look',sigh=peak(47.14,.41),rub=endcard?sin((t-56.12)*7.55):0;
  angle=petting?0:35;const zz=endcard?mix(1.025+.019*(petting?0:p),1.956+.047*sin(t*2.51),portrait):watch?1.108+.078*p:look?1.07+.17*p:1.017+.059*p;cam('sofa',zz,watch?490:mix(552,545.84,portrait),mix(1018,1104,portrait));
  const x=442+18*hit-63*drop,y=1392+18*hit-192*drop+7*sigh,size=1.18;
  // The blue knees sit behind, the coral tips extend below the cream belly.
  item('slipper',117,1317,.94,-.64);item('blue',917,1349,.96,.24);item('sock',982,1386,.96,.28);
  sitting(t,look?p:endcard?1:0);
  shadow(479,1417,414,76,'#77412d',.68);
  let q=actor({x,y,s:size,pose:'warm',turn:watch?.67:endcard?.575*u(59.2,60.27):.575,hs:1.066-.144*portrait,mood:(t>46.24&&t<48.39)||(endcard&&t>56)?'happy':'open',lean:22*hit+12*watch,tilt:.044-.163*look+.043*rub-.044*portrait,nod:-66*drop-17*watch-27*look+14*hit+9*sigh+9*rub+portrait*7*sin(t*5.48),gx:watch?.94:.32,gy:watch?-.59:look?-.93:.39,blush:endcard?.93:.47});
  item('duck',913,1475-11*hit,.94,.10+.072*sin(5*t));rays(506,1373,t,45.85,.95,2.01);
  if(t>=46.3){steam(230,1374,t,.73);steam(804,1380,t+.29,.72)}
  if(watch){let l=929-107*p;grp(l,842+11*sin(4*t),-1,0,()=>{L('M-165 -24 Q-70 -49 15 -15 Q74 7 81 -32 Q75 -67 52 -46 M-120 7 Q-54 5 35 36','#c6f5ff',5);snowflake(92,38,23,t,'#d1faff')},1);for(let j=0;j<3;j++)grp(790,790,1,j*.3,()=>L('M0 -28 L27 -66','#fff2ab',7))}
  if(look){let r=sm(p);hand(868-145*r,716+26*r-89*sin(PI*r),.89+.12*r,-.85+.23*r,'pet')}
  if(!look&&!endcard)hand(868+5*sin(2.8*t),716+3*cos(2.8*t),.89,-.85,'pet');
  if(endcard){let r=u(55.86,56.31);floating(350,1090,t,56.09,-1);floating(725,1128,t,56.5,1);floating(192,1091,t,59.06,-1);floating(816,1155,t,59.78);floating(207,1042,t,61.76,-1);hand(q.crown[0]+19+31*rub+218*(1-r),q.crown[1]+11+9*rub-157*(1-r),1.07-.31*portrait,-.49+.06*rub,'pet')}
  break}
 case 'toes':{cam('over',1.24+.115*p,501,1040,.16);grp(526,1031,1,-.15,()=>{for(let j of [-1,1])winterFoot(131*j,163+9*sin(t*6+j),1.4,.12*j,true);
  shadow(0,102,523,151);O(-31,-194,472,352,V(-453,145,'#ffa854','#edaa5a','#df8a40'),'#60402c',8);
  let h=34*u(48.54,49.28);grp(0,h,1,0,()=>{P('M-404 -125 Q-254 -120 -138 -230 Q-33 -126 161 -204 Q243 -78 383 -139 Q415 46 264 111 L291 84 Q165 158 90 116 L119 144 Q-6 183 -143 123 L-114 142 Q-345 130 -404 -125Z',V(-194,153,'#f3b561','#fff7dc','#ffe8bb'),'#8d512f',5);for(let j of [-1,1])pawTop(328*j,50+sin(t*6+j)*9,1.21,j*.17)});steam(-155,183,t,.84);steam(157,185,t+.47,.81)});break}
 case 'sleep':{
 let q=close('sofa',1.84+.12*p,{pose:'low',y:1147,hs:1.15,s:1,tilt:0,turn:0,mood:'happy',gy:-.87,blush:.49,nod:10*sin(t*5.48)},906);
 steam(365,1124,t,.67);steam(728,1112,t+.19,.66);break}
 default:throw Error(key);
 }
 c.restore();if(!clean){grade(t);titles(t)}
 const info={t,camera,key,zoom,angle,turn:pose?.turn??null,profile:pose?.pose==='run'&&pose?.turn===1,size:pose?.s??0,os:!!text.find(([a,b])=>t>=a&&t<b)};
 if(land){info.head=[540+a+(land.head[0]-camX)*zoom,960+b+(land.head[1]-camY)*zoom];info.chin=960+b+(land.chin[1]-camY)*zoom}
 return info
}}
