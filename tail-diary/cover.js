const {make,createCanvas,Path2D,GlobalFonts,sin,cos,PI,tau,abs,sqrt,min,max,floor,lim,mix,sm,e,bell,win,frac,at,rand}=require('./ink');
// A clean full-bleed cover generated from the rig, not a captured frame.
const fs=require('fs'),dog=require('./dahuang');fs.mkdirSync('build/V2',{recursive:true});
const canvas=createCanvas(1080,1920),ink=make(canvas.getContext('2d'));
const {c,grp,flip,style,P,L,O,R,clip,G,V,A,bloom,spark,clippedEllipse,fade,rr,shadow,dash,label,heart,pad}=ink;

const room=require('./room')(ink),{item,sitting,hand}=require('./props')(ink),dh=dog.create(ink);
room('sofa',62.85);grp(0,83,1,0,()=>sitting(62.85,1));R(0,0,1080,1066,V(0,1066,'#421f35de','#70313ebd','#a4572600'));
shadow(548,1522,580,58);item('slipper',983,1503,.94,.18);item('sock',88,1542,.85,-.23);item('blue',212,1564,.85,-.21);
let p=dh.paint({x:531,y:1519,s:1.57,pose:'low',hs:1.285,mood:'happy',tilt:-.035,nod:-26,blush:.99,earL:.31,earR:.52,wag:.35});
item('duck',921,1510,1.25,-.09);hand(640,806,1.32,-.43,'pet');
for(let [x,y,r,a] of [[110,758,44,-.17],[171,667,28,.16],[856,886,44,.14],[922,810,21,.31]])heart(x,y,r,'#ff6958',a);
for(let [x,y] of [[125,1018],[971,1176],[773,109],[243,96],[831,604],[161,1297],[345,1473],[213,563]])spark(x,y,21,'#fff9b2');
for(let [ss,y,sz,co] of [['整个大黄',305,152,'#fff4d2'],['都借给你',490,162,'#ffcd63']]){label(ss,540,y+11,sz,'#663322','#68301d',19,'Noto Serif SC',930);label(ss,540,y,sz,co,'#8b412c',10,'Noto Serif SC',930)}
L('M299 617 Q441 580 791 601 Q551 589 529 626','#ffdb81',8);pad(299,126,26,'#ffda92',-.28);label('摇尾巴日记   ·   01',579,124,48,'#ffedc0','#61312c',5);
R(0,1490,1080,430,V(1490,1920,'#71313000','#592433ab'));label('（ 我的肚皮，暖和着呢。 ）',540,1710,54,'#fff5da','#78372b',8);bloom(31,1261,380,'#ffb756','67');bloom(1026,466,418,'#ffb44d','5e');
fs.writeFileSync('build/V2/cover.png',canvas.toBuffer('image/png'));const small=createCanvas(432,768);small.getContext('2d').drawImage(canvas,0,0,432,768);fs.writeFileSync('build/V2/cover-sm.jpg',small.toBuffer('image/jpeg',96));