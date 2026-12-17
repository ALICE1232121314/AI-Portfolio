const {make,createCanvas,Path2D,GlobalFonts,sin,cos,PI,tau,abs,sqrt,min,max,floor,lim,mix,sm,e,bell,win,frac,at,rand}=require('./ink');
// The same room, three lenses: entrance, reading corner and basket.
const fog='#643542',wood='#6a3831',cloth='#3d5654';
function scenery(mode){
 const img=createCanvas(1240,2060), ink=make(img.getContext('2d'));
const {c,grp,flip,style,P,L,O,R,clip,G,V,A,bloom,spark,clippedEllipse,fade,rr,shadow,dash,label,heart,pad}=ink;

 c.translate(80,70);
 R(-80,-70,1240,2060,G(-40,190,1040,1000,'#824343','#bb6650','#f7ab64','#c76a49'));
 for(let x=-80;x<1170;x+=80){R(x,-70,4,1050,'#67223412');for(let y=-20;y<960;y+=148)grp(x+38,y,1,0,()=>P('M0 -10 L8 0 L0 10 L-8 0Z','#ffd69628'))}
 bloom(865,535,706,'#ffcb6a','e4');R(-80,796,1240,276,V(796,1060,'#a3533d','#803d39','#5d2e32'));
 for(let x=-66;x<1160;x+=89){R(x,810,6,250,'#642f327d');R(x+7,810,3,250,'#e997565c')}
 for(let y of [798,1026]){R(-80,y,1240,31,V(y,y+33,'#ffc683','#a85a3b','#793837','#532632'));R(-80,y,1240,4,'#ffd085')}
 // Floor, fine hand-lined oak knots and warm diagonal spill
 R(-80,1056,1240,954,V(1056,1990,'#8a493b','#d37e4b','#eda262','#c8754b','#8d493d'));
 for(let j=-6;j<=6;j++){let x=520+j*156;L(`M${x} 1056 L${x+j*267} 2000`,'#6931397b',4);L(`M${x+5} 1056 L${x+9+j*267} 2000`,'#ffcf856c',3)}
 for(let i=0;i<210;i++){let x=rand(i)*1280-100,y=1060+rand(i+134)*914;grp(x,y,1,-.00063*(x-540),()=>{L(`M0 0 q${rand(i+80)*12} 10 0 ${14+rand(i+62)*85}`,i%2?'#ffcc7524':'#732d2e2b',2+rand(i+58)*3)})}
 P('M740 1060 L1033 1060 L498 2010 L-70 2010Z','#ffdb802c');
 function window(x,y,w,h){grp(x,y,1,0,()=>{
 shadow(w*.5,h+37,w*.76,48);rr(-36,-36,w+72,h+72,24,'#914632',wood,7);rr(-26,-26,w+52,h+52,22,'#ffc378',wood,4);rr(-14,-14,w+28,h+28,17,'#945438');R(0,0,w,h,V(0,h,'#1b2947','#355474','#567c99','#ecad89'));
 for(let i=0;i<100;i++){let a=rand(21*i)*w,b=rand(12*i+8)*h*.68;O(a,b,1+rand(i+84)*2,2,'#fff3cda1')}
 bloom(w*.6,h*.32,145,'#ffeca2','5f');O(w*.6,h*.32,47,47,'#fff1be');O(w*.6-17,h*.32-10,42,42,'#4a6482');
 for(let j=0;j<2;j++)for(let x=0;x<w-20;x+=61){let yy=h*(.60+.15*rand(x+22*j)+j*.16);R(x,yy,min(w-x,65),h-yy,j?'#253b52':'#3e5167');for(let k=0;k<3;k++)if(rand(x+k+22*j)>.3)R(x+9,yy+13+k*27,14,12,'#ffc277')}
 for(let j=0;j<8;j++){const xx=28+rand(j+20)*(w-58),hh=64+rand(j+108)*135;grp(xx,h,1,0,()=>{for(let k=0;k<3;k++){let y=-hh+hh*.2*k,l=25+k*15;P(`M0 ${y} L${l} ${y+.6*hh} Q0 ${y+.55*hh} ${-l} ${y+.6*hh}Z`,'#21394b');P(`M0 ${y} L${l*.59} ${y+.36*hh} L-2 ${y+.26*hh} L${-l*.6} ${y+.36*hh}Z`,'#bacbd6')}})}
 for(let a of [.1,.18])P(`M${w*a*2} 0 l${w*a*.56} 0 L${w*(a*2.56-.18)} ${h} l${-w*a*.56} 0Z`,'#e4f7ff12');
 rr(w*.5-12,-8,24,h+14,5,'#bc7952',wood,4);rr(-7,h*.59,w+14,21,4,'#d49463',wood,4);
 P(`M-42 -52 Q102 ${h*.18} 35 ${h*.70} L66 ${h+67} L-58 ${h+54}Z`,V(0,h,'#672e37','#b2453f','#803339'),wood,5);L(`M-23 -17 Q43 ${h*.39} 7 ${h*.73} L28 ${h+44}`,'#fa9463',7);rr(-56,h*.68,105,28,11,'#f5ad4b',wood,4);
 rr(-55,h+20,w+110,37,10,'#c67b46',wood,5);rr(-52,h+20,w+104,9,4,'#ffdb8c')
 })}
 function plant(x,y,s){grp(x,y,s,0,()=>{for(let j=-2;j<=2;j++)grp(0,-37,1,j*.49,()=>{P('M0 0 Q-62 -42 0 -103 Q52 -55 0 0Z',V(-99,0,'#97ad65','#3e7353'),'#3c5139',3);L('M0 0 L-2 -75','#bad47c',2)});P('M-45 -52 L-34 -2 L34 -2 L45 -52Z','#f0874c',wood,4);rr(-53,-71,106,28,9,'#ffae64',wood,3);L('M-31 -28 Q0 -10 32 -28','#fff1b9',4)})}
 function poster(x,y,w,h,a){grp(x,y,1,a,()=>{rr(-w/2-10,-h/2,w+24,h+23,12,'#6e374154');rr(-w/2,-h/2,w,h,9,'#a45231',wood,5);rr(-w/2+12,-h/2+12,w-24,h-24,4,'#ffdf9f');R(22-w/2,22-h/2,w-44,h-44,'#f7bc70');O(0,-h*.1,w*.23,w*.23,'#fff2c9');P(`M${23-w/2} ${h/2-24} l0 -47 q${w*.24} -47 ${w-46} 3 l0 44Z`,'#497975');pad(0,-h*.1,w*.13,'#bd6248',-.2)})}
 function lamp(x,y,s){grp(x,y,s,0,()=>{shadow(0,518,149,25);rr(-13,0,26,517,11,'#8c502f',wood,4);O(0,509,101,18,'#9e573f',wood,4);bloom(0,0,454,'#ffdf74','e3');P('M-108 -128 Q0 -144 108 -128 L166 84 Q0 138 -166 84Z',V(-133,104,'#ffae52','#ffdf86','#fff1ac'),'#994b33',5);for(let j=-4;j<=4;j++)L(`M${j*23} -124 L${j*34} 89`,'#ed9e4868',4);O(0,91,161,23,'#ffce63','#b37332',4);O(0,101,51,32,'#fffbcc');L('M112 103 L112 212',wood,4);O(112,214,10,15,'#ffb83e',wood,3);bloom(0,96,235,'#ffde6d','a5')})}
 function cushion(x,y,w,h,a,col){grp(x,y,1,a,()=>{rr(-w/2,-h/2,w,h,46,col,cloth,5);rr(-w/2+12,-h/2+12,w-24,h-24,35,null,'#ffdfa984',3);pad(0,0,42,'#ffe9b7',-.1)})}
 function sofa(x,y){grp(x,y,1,0,()=>{shadow(433,363,682,110);for(let p of [46,774])rr(p,267,59,94,15,'#783c32',wood,4);
 rr(-4,-151,878,432,90,V(-151,273,'#96b097','#58837d','#294950'),cloth,7);for(let i of [14,439]){rr(i,-126,420,322,65,V(-128,186,'#a3be9d','#759d8b','#476e68'),cloth,4);rr(i+14,-111,392,292,58,null,'#d5d499',3);for(let u of [117,290]){O(i+u,1,15,13,'#4a786c');O(i+u,3,9,9,'#9fb18a')}}
 rr(-22,142,910,160,45,V(142,307,'#517870','#315158','#223741'),cloth,6);rr(18,106,824,110,44,V(106,216,'#afbe89','#84aa88','#587f75'),cloth,5);L('M63 182 H794','#d4d697',4);
 cushion(184,7,201,209,-.26,'#d56a42');cushion(682,9,203,200,.26,'#eaba5a');
 for(let l of [-55,797]){rr(l,16,144,273,57,V(17,314,'#9daf89','#5b8b78','#3b6160'),cloth,5);rr(l+10,28,124,246,51,null,'#b9cc9b',3)}
 P('M611 65 Q713 87 837 26 L856 213 Q724 294 608 235Z',V(42,246,'#974541','#cb5644','#a63d37'),wood,4);for(let j=0;j<6;j++)L(`M${629+j*40} 78 l9 163`,'#ffb56962',12);for(let j=0;j<4;j++)L(`M620 ${83+j*46} q135 36 220 -28`,'#ffe39d9c',5);for(let j=0;j<13;j++)L(`M${615+j*19} ${235+17*sin(j*.34)} l3 22`,'#ffd292',5);
 })}
 if(mode==='door'){
  window(-77,144,430,516);plant(221,679,.97);lamp(148,543,.89);
  rr(436,-110,705,1189,8,'#6b3939',wood,8);rr(466,-88,653,1132,8,'#e29a61',wood,6);R(497,-70,624,1104,V(-70,1034,'#151d38','#345477','#a1cdd6'));
 }else if(mode==='nest'){
  window(294,47,788,622);plant(392,691,1.3);poster(104,381,180,227,-.07);lamp(135,526,.97);
  rr(660,765,524,313,12,'#8e4c38',wood,5);for(let j=0;j<12;j++)rr(680+40*j,817+rand(j)*33,33,186-rand(j)*33,5,['#bf6141','#598476','#425a6a','#e9b470'][j%4],wood,2)
 }else{window(49,88,613,486);plant(149,595,.95);poster(861,216,192,229,.075);lamp(908,510,1.04);sofa(-21,749)}
 // Braided hand-stitched kilim
 shadow(540,1431,915,287,wood,.87);O(540,1409,815,281,'#7f3e32');O(540,1395,810,279,V(1111,1681,'#bb5644','#da7652','#c55a46'));O(540,1394,783,263,null,'#ffa760',8);O(540,1394,740,236,null,'#893e3b',9);O(540,1394,705,218,'#f5bc74','#ffd898',8);O(540,1394,670,200,V(1194,1594,'#efa75f','#f7bf7a','#f5b86e'),'#d5864d',5);
 for(let j=0;j<84;j++){let a=j*tau/84;grp(540+762*cos(a),1394+249*sin(a),1,Math.atan2(249*cos(a),-762*sin(a)),()=>P('M-16 0 L0 -8 L16 0 L0 8Z','#ffc478'))}
 for(let j=0;j<350;j++){let a=j*1.48,r=sqrt(rand(j+77));O(540+669*cos(a)*r,1394+196*sin(a)*r,2+rand(j)*5,1.1,'#fff3c03f')}
 // Baked paper fibres & pigments. Unlike a per-frame noise field this does not boil.
 let data=c.getImageData(0,0,img.width,img.height),q=data.data,state=27;for(let i=0;i<q.length;i+=4){state=(Math.imul(state,1664525)+1013904223)>>>0;let a=(state/4294967296-.5)*15;q[i]+=a;q[i+1]+=a;q[i+2]+=a}c.putImageData(data,0,0);return img
}
const cache={};
module.exports=function(ink){
const {c,grp,flip,style,P,L,O,R,clip,G,V,A,bloom,spark,clippedEllipse,fade,rr,shadow,dash,label,heart,pad}=ink;

return function room(mode,t,dx=0,dy=0){
 const base=cache[mode]??(cache[mode]=scenery(mode));c.drawImage(base,-80+dx,-70+dy);
 grp(dx,dy,1,0,()=>{
 let [x,y,w,h]=mode==='door'?[-7,152,354,480]:mode==='nest'?[357,63,710,583]:[102,103,547,448];
 for(let i=0;i<74;i++){let u=frac(rand(i+100)+.046*t*(1+rand(i))),xx=x+rand(i*38+1)*w+9*sin(t+i),yy=y+h*u;if(abs(xx-(x+w*.45))<15||abs(u-.59)<.028)continue;fade(.36+.58*sin(PI*u),()=>O(xx,yy,1+4*rand(i+10),1+4*rand(i+10),'#fffbed'))}
 if(mode==='door'){
 const k=at(t,0,0,.16,.03,1.05,.86,1.5,.85,2.6,0);fade(k,()=>{P('M493 1034 L976 1034 L632 1980 L-126 1980Z','#d9f8ff55');for(let i=0;i<61;i++)O(521+385*rand(i),frac(.13*t+rand(i*13))*1019,5,5,'#fffefa')});
 grp(1113,0,1-k*.80,0,()=>{R(-618,-100,650,1143,G(-612,175,-21,1062,'#8f4c39','#a6543d','#723132'));for(let j of [-80,528]){rr(-548,j,506,438,18,null,'#582837',12);rr(-532,j+13,475,407,12,null,'#d48654',6)}rr(-589,370,63,142,27,'#c07c46',wood,4);O(-556,420,40,38,'#f1b758',wood,6);O(-568,407,14,9,'#ffe3a3');rr(-627,-43,22,1086,8,'#542834')},1)
 }
 // slow amber string lights, snow and floating specks
 L('M-92 38 Q224 260 574 75 Q827 -27 1198 98','#643f39',4);
 for(let i=0;i<13;i++){let u=i/12,xx=i*95-23,yy=xx<574?38+444*((xx+92)/666)-407*((xx+92)/666)**2:75-204*((xx-574)/624)+227*((xx-574)/624)**2;L(`M${xx} ${yy} v18`,wood,3);let r=39+sin(t*2+i)*10;bloom(xx,yy+26,r,'#ffbb54','cf');O(xx,yy+24,8,11,'#ffefae')}
 })
};};

// A high lens needs floor all the way to the four edges. New weave reuses the original kilim palette.
module.exports.overhead=function(ink){
const {c,grp,flip,style,P,L,O,R,clip,G,V,A,bloom,spark,clippedEllipse,fade,rr,shadow,dash,label,heart,pad}=ink;

 let tile;return function(t,angle=.05){
 if(!tile){tile=createCanvas(1360,2220);const pen=make(tile.getContext('2d'));const {c,R,O,L,P,grp,V,G,pad,bloom}=pen;
 c.translate(140,150);R(-140,-150,1360,2220,G(-120,-85,1130,1960,'#844432','#cd7446','#e79a58','#814134'));
 for(let i=-2;i<9;i++){let x=i*184-18;L(`M${x} -168 v2300`,'#743b30',5);L(`M${x+4} -168 v2300`,'#f4ab6f',3);for(let j=0;j<3;j++)L(`M${x} ${j*771+(i%2)*239} h184`,'#874631',4)}
 for(let i=0;i<340;i++){let x=rand(i+45)*1320-122,y=rand(i*5)*2230-150;L(`M${x} ${y} q${rand(11+i)*30-16} 57 1 ${rand(i+7)*180}`,'#7b413829',2+rand(i)*3)}
 const sx=540,sy=981;for(let [r,clr] of [[692,'#693334'],[682,'#b54c3c'],[653,'#f69953'],[642,'#ce6045'],[577,'#984037'],[568,'#ffcc81'],[552,'#cc7548'],[545,'#edab69'],[518,'#ffcd85'],[504,'#f0b977']])O(sx,sy,r,r,clr);
 for(let j=0;j<50;j++){let a=tau*j/50;grp(sx+612*cos(a),sy+612*sin(a),1,a,()=>{P('M-22 0 L0 -28 L22 0 L0 28Z','#ffdb8e');O(0,0,9,10,'#c56344');O(0,38,6,6,'#884433')})}
 for(let j=0;j<12;j++){let a=tau*j/12;pad(sx+467*cos(a),sy+467*sin(a),24,'#da9056',a+1.57)}
 for(let i=0;i<760;i++){let a=i*2.9,r=500*sqrt(rand(i));O(sx+r*cos(a),sy+r*sin(a),2+rand(i+17)*6,2,'#fff4c439')}
 bloom(824,566,850,'#ffde8d','86');const dt=c.getImageData(0,0,1360,2220);for(let i=0;i<dt.data.length;i+=4){let v=(rand(i)-.5)*13;dt.data[i]+=v;dt.data[i+1]+=v;dt.data[i+2]+=v}c.putImageData(dt,0,0)
 }
 grp(540,960,1,angle,()=>c.drawImage(tile,-680,-1110));
 }};
