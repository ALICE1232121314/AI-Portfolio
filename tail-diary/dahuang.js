const {make,createCanvas,Path2D,GlobalFonts,sin,cos,PI,tau,abs,sqrt,min,max,floor,lim,mix,sm,e,bell,win,frac,at,rand}=require('./ink');
// Reusable 大黄 rig • coordinates are local to the paws. All layers share one pose.
const FUR='#E2A85C',MILK='#FAF3E6',dl='#4A3728',dk='#24424b';
// Semi-implicit spring: replay a control curve once; seekable and frame-order independent.
function dynamics(seconds,fps,driver){
 let a=0,b=0,va=0,vb=0,wag=0,vw=0,phase=0,track=[];
 for(let i=0;i<=seconds*fps;i++){
   const t=i/fps,{ear=0,flit=0,hz=1,amp=.4,beat=null}=driver(t),dt=1/fps;
   phase+=tau*hz*dt;
   va+=dt*(393*(ear+flit-a)-21*va);vb+=dt*(330*(ear-.65*flit-b)-19*vb);
   a+=va*dt;b+=vb*dt;
   vw+=dt*(570*((beat===null?amp*sin(phase):beat)-wag)-25*vw);wag+=vw*dt;
   track.push({earL:a,earR:b,wag,phase});
 }return track;
}
function create(ink){
const {c,grp,flip,style,P,L,O,R,clip,G,V,A,bloom,spark,clippedEllipse,fade,rr,shadow,dash,label,heart,pad}=ink;
let D;
function pair(fn){for(const side of [-1,1])grp(0,0,side,0,()=>fn(side),1)}
function floppy(side){
 if(D.droop>.01){let f=D.droop;grp(77,-103,1,-f*.09,()=>{let top=-159+8*f;
 P(`M-20 -26 Q12 ${top-17} 64 ${top+12} C143 ${top+59} 100 12 69 69 Q39 88 30 51 L6 0Z`,G(43,top,101,44,'#f9c46e','#e5a555','#bb6234','#99442a'),dl,5);
 P(`M16 -62 Q33 ${top} 64 ${top+29} Q100 ${top+47} 78 12 Q81 -76 44 -61Z`,'#f8b05d');
 P('M77 -46 Q80 26 50 56 Q52 73 69 58 Q100 34 77 -46Z','#af5530');L('M15 -54 Q55 -94 78 -44','#9e522d',4)
 });return}

}
function goodEar(side){
 const ear='M42 -133 C59 -177 89 -241 117 -263 C126 -271 135 -270 141 -256 C156 -222 167 -141 149 -80 L133 -53 Z';
 P(ear,G(95,-252,151,-75,'#ffc457','#E2A85C','#c06226','#853227'),dl,5.4);
 clip(ear,()=>{
 P('M54 -145 Q81 -229 127 -265 Q108 -231 92 -188 L102 -197 L77 -126Z','#ffe283');
 P('M76 -140 Q91 -193 126 -238 C140 -218 149 -148 135 -91 Z',V(-239,-107,'#652532','#8e3030','#b74f38','#e68348'));
 P('M126 -237 Q130 -185 113 -154 L124 -161 Q122 -145 108 -129 L130 -132 L139 -106 Q151 -187 126 -237Z',V(-232,-101,'#dc7947','#ef975a','#ffd576'));
 P('M84 -154 Q103 -192 116 -201 L111 -184 L123 -193 L113 -161 L104 -138 L75 -125Z','#c55c35');
 P('M98 -139 L114 -163 L113 -150 L129 -163 L130 -132 L144 -137 L139 -103Z','#ffbe61');
 P('M108 -258 Q133 -283 147 -247 Q173 -166 149 -96 C153 -170 143 -230 130 -255 Q126 -261 108 -241Z',side>0?'#fff5b2':'#ffe08b');
 });
 L(ear,dl,5.2);
 L('M76 -139 Q96 -200 126 -237 Q140 -210 141 -173','#98432d',2.5);
}

function goodEye(x,y,side,mood,far){
 const sad=mood==='sad', shock=mood==='shock', smile=mood==='happy';
 grp(x,y,far?.909:1,0,()=>{
  const w=shock?34:sad?24:20,h=shock?37:sad?28:24;
  fade(D.blush,()=>{grp(side*29,42,side,0,()=>{O(0,0,35,17,'#f57b5eb9');for(let i=-1;i<=1;i++)L(`M${i*12-3} 5 l6 -11`,'#bd5944',2.6)},1)});
  grp(0,shock?-62:sad?-51:-45,side,(sad?.47:shock?-.18:.07)*side,()=>{
    P('M-22 2 Q-9 -14 9 -6 L20 2 Q4 -1 -22 2','#9c552c');P('M-20 3 Q-6 -10 11 -2 Q25 6 14 8 Q0 10 -20 3Z','#ffe8b0');
    if(sad)L('M-20 -2 Q-15 -9 3 -8 Q16 -6 22 -3','#76422e',4.4)
  },1);
  if(smile){P('M-29 9 C-24 -23 24 -23 29 9 Q0 -10 -29 9Z','#382222');return}
  if(D.blink>.92){L('M-21 0 Q0 8 21 0',dl,5);return}
  grp(0,2*D.blink,1,0,()=>{
   O(0,1,w+3,h+3,'#874830');O(0,0,w+1,h+1,'#3b221f');O(0,0,w,h,shock?'#fff9e8':V(-h,h,'#301c29','#512429','#8a4126','#df872d'));
   let px=D.gx*(shock?10:5)-side*1.7,py=D.gy*6-1;
   clippedEllipse(0,0,w,h,()=>{
    O(px,py,shock?19:w*.86,shock?22:h*.88,V(-h,h,'#281c27','#16101b','#301927'));
    O(px+5,py-9,5.6,5.9,'#fffdf3');O(px-6,py-2,2.2,2.2,'#fff8de');
    if(!shock)O(-8,h*.75,3.4,2.2,'#ffd993');if(sad){O(0,25,18,5,'#fcf1c4');O(6,20,5,4,'#fff')}
   });
  },1-.96*D.blink)
 },1);
}
function dogFace(mood='open',front=true){
 const moon=D.turn>.3,three=moon,happy=mood==='happy',pivot=D.turn*46;
 pair(side=>{const z=side===-1?D.earL:D.earR;grp(100,-103,1,z,()=>grp(-100,103,1,0,()=>{if(D.droop>.35)floppy(side);else goodEar(side)}),1-.17*lim(z))});
 const head='M0 -168 Q82 -169 120 -120 C147 -94 150 -54 158 -20 L166 -29 Q165 -3 170 13 L177 8 Q170 41 153 64 L162 61 Q147 88 106 103 L112 105 Q89 117 63 122 Q34 144 0 144 Q-34 144 -63 122 Q-89 117 -112 105 L-106 103 Q-147 88 -162 61 L-153 64 Q-170 41 -177 8 L-170 13 Q-165 -3 -166 -29 L-158 -20 C-150 -54 -147 -94 -120 -120 Q-82 -169 0 -168Z';
 P(head,G(-113,-170,67,145,'#d8772a','#efb763','#E2A85C','#df9147','#b3582a'));
 clip(head,()=>{
  P('M-158 -132 Q-103 -166 -51 -110 L-73 -116 Q-42 -104 -52 -85 Q-100 -87 -108 -35 L-116 -48 Q-123 -1 -87 20 L-116 11 L-25 82 L-176 93 L-187 -104Z',G(-171,-25,-68,-46,'#a94b2b','#d97729','#eb9532'));
  P('M-162 -50 Q-120 -166 0 -141 L-23 -149 Q62 -144 112 -102 L105 -120 Q144 -81 156 -26 L153 -95 Q99 -193 -1 -190 Q-140 -170 -162 -50Z',G(-111,-172,119,-99,'#ef952f','#ffc555','#ffdf7a'));
  P('M-78 -153 Q-16 -177 49 -158 Q107 -142 137 -84 L122 -121 Q52 -198 -78 -153Z','#ffe282');
  P('M86 -150 Q150 -102 146 -52 L141 -60 Q155 -26 142 2 L151 -1 Q151 32 124 49 L159 85 L191 -21 L130 -155Z','#ffe18b');
  P('M104 -131 Q144 -86 153 -12 L161 -16 Q161 15 151 32 L164 22 L159 54 L185 7 L162 -92Z','#fff2a4');
  P('M-176 18 Q-155 34 -134 36 L-144 23 Q-120 41 -85 45 L-94 34 Q-50 48 -17 18 L30 5 Q84 38 126 20 L115 31 Q149 23 174 1 L159 53 L117 102 L51 137 L-29 156 L-155 110Z',G(-82,19,8,143,'#ffdf92','#FAF3E6','#ffe1b9','#e69746'));
  P('M-171 47 Q-136 87 -94 92 L-103 82 Q-78 95 -49 97 L33 118 Q109 111 151 74 L125 113 L20 168 L-131 126Z','#c46931');
  P('M-164 30 Q-131 78 -108 77 L-120 62 Q-85 89 -54 87 L-1 117 Q-120 111 -164 30Z','#f4b555');
  grp(pivot,0,1,0,()=>{
   P('M-67 20 Q-21 7 -18 -55 Q-8 -46 0 -52 Q6 -45 18 -55 Q21 8 68 20Z',V(-55,20,'#ffcb5c00','#ffca5d','#ffd477'));
  });
 });L(head,dl,5.1);
 goodEye(pivot-66,-26,-1,mood,false);goodEye(pivot+66-11*D.turn,-26,1,mood,three);
 grp(D.turn*78,D.pitch,1-.13*D.turn,0,()=>{
   P('M-74 59 L-59 96 Q-44 126 -5 127 Q41 129 59 96 L74 59Z',V(60,125,'#aa542d','#d99149','#ffe099','#fff0ba'));
   L('M-59 96 Q-44 126 -5 127 Q41 129 59 96',moon?'#72372a':'#ae6032',moon?3.8:2.7);
   P('M-95 46 Q-84 13 -50 11 Q-25 -8 0 -7 Q28 -10 50 11 Q84 13 95 46 C100 83 53 108 0 83 C-53 108 -100 83 -95 46Z',V(-10,99,'#f6b556','#ffdfad','#FAF3E6','#ffdb89'));
   P('M-78 49 C-76 28 -46 4 -22 5 Q0 -2 22 5 C46 4 76 28 78 49 Q76 90 0 74 Q-76 90 -78 49Z',V(4,85,'#a85831','#bd733d','#df9752','#ffdb91'));
   P('M-62 47 Q-53 17 -21 17 Q0 8 22 17 Q52 17 62 47 Q57 75 0 69 Q-57 75 -62 47Z',V(8,72,'#904a2e','#a45b32','#d98c4c','#edb461'));
   pair((side)=>{
     for(let [x,y] of [[44,44],[58,51],[40,58]])O(x,y,2,1.8,'#7c4029');
     L(happy?'M0 69 C23 86 64 87 82 58':moon?'M0 72 Q43 90 77 66':mood==='sad'?'M0 74 Q29 77 58 83':'M0 74 Q35 86 67 73','#55282a',4);
     if(happy)P('M72 58 Q83 52 89 62 Q79 58 72 58','#71312c');
   });
   L('M0 48 L0 73','#57282a',3.6);
   if(D.jaw>.02||D.lick>.01){let o=max(D.jaw,D.lick*.68);grp(0,75,1,0,()=>{P('M-44 1 Q-16 5 0 -1 Q20 5 44 1 C35 64 -38 64 -44 1Z','#54232a',dl,3.4);P('M-30 28 Q-5 13 26 26 Q1 56 -30 28Z','#e47a73')},o)}
   if(D.lick>.01)grp(2,82,D.lick,0,()=>{P('M-24 3 Q0 -5 26 6 C26 44 40 77 77 73 Q111 72 128 42 C151 15 180 36 167 67 C148 105 104 132 59 127 C-2 123 -30 60 -24 3Z',V(42,136,'#d75a61','#fc8176','#ffb09b'),'#753530',3.5);L('M4 35 Q24 109 75 99','#c85453',4);O(133,86,10,4,'#ffe4c7')},D.lick);

   P('M-39 23 C-40 7 -25 5 0 5 C25 5 40 7 39 23 C38 37 15 55 0 55 C-15 55 -38 37 -39 23Z',V(6,52,'#473947','#261f2b','#171222'),'#3c2127',3.7);
   P('M-33 20 Q-31 5 -3 9 Q30 6 34 20 Q11 13 -4 16 Q-24 14 -33 20Z','#72515a');
   P('M-23 14 Q-5 7 16 12 Q3 16 -23 14Z','#d69c7a');O(23,14,3.7,1.8,'#ffd391');
   pair(()=>{P('M29 26 Q14 21 14 37 Q19 31 29 26Z','#090a19');L('M15 37 Q15 27 28 26','#0d0c1a',2.3)});
 },1);
}

function petal(x,y,s,hue,center){grp(x,y,s,0,()=>{for(let j=0;j<4;j++)grp(0,0,1,j*PI/2,()=>P('M0 -1C-13 -13 -2 -17 0 -14C8 -19 13 -8 0 -1Z',hue));if(center)O(0,0,3.5,3.5,center)})}
function kerchief(){
 P('M-90 -352 C-148 -383 -218 -373 -238 -321 L-201 -331 L-196 -311 Q-144 -349 -98 -328 Q-162 -320 -194 -259 L-164 -268 L-157 -251 Q-143 -290 -77 -322Z',G(-126,-376,-161,-262,'#205b71','#11898b','#0f626d','#154465'),dk,4.2);
 P('M-207 -342 Q-158 -371 -110 -342 Q-146 -354 -207 -342Z M-182 -269 Q-154 -322 -109 -325 Q-146 -312 -182 -269Z','#58ccb1');
 P('M-136 -410 Q0 -343 136 -410 L130 -344 C110 -316 43 -274 9 -256 Q0 -250 -9 -256 C-43 -274 -110 -316 -130 -344Z',G(0,-395,17,-253,'#0b394e','#0e5165','#148481','#2bb29d'),dk,4.5);
 P('M-118 -351 Q0 -306 118 -351 Q58 -304 0 -276 Q-78 -317 -118 -351Z','#17888a');
 P('M-132 -385 Q-1 -325 134 -385 L128 -366 Q35 -329 -36 -338 L-25 -332 Q-103 -339 -132 -362Z','#0a435b');
 L('M-115 -339 Q-64 -295 0 -264 Q65 -295 115 -339','#ade5c5',2.3);c.save();c.setLineDash([4.4,6]);L('M-109 -343 Q-63 -304 0 -272 Q63 -304 109 -343','#72d9b8',1.9);c.restore();
 for(let [x,y,s] of [[-88,-341,.28],[-60,-325,.38],[-33,-313,.33],[0,-304,.89],[33,-313,.33],[60,-325,.38],[88,-341,.28]])petal(x,y,s,s>.6?'#ffcc59':'#8bd6bc',s>.6?'#e17633':null);
 P('M-127 -383 Q-152 -383 -153 -363 Q-162 -351 -145 -340 L-124 -335 Q-104 -346 -107 -369Z','#146b78',dk,4);P('M-147 -353 Q-143 -377 -122 -376 Q-138 -367 -147 -353','#58bea7');
}

function seated(){
 const bod='M-118 -435 C-118 -354 -156 -308 -153 -244 L-164 -257 L-159 -218 Q-202 -181 -195 -97 Q-191 -21 -141 -18 L141 -18 Q191 -21 195 -97 Q202 -181 159 -218 L164 -257 L153 -244 C156 -308 118 -354 118 -435Z';
 P(bod,G(-155,-313,28,-26,'#f8a53c','#E2A85C','#d16827','#8d3929'),dl,5);
 clip(bod,()=>{
 P('M-160 -321 Q-129 -272 -80 -262 L-141 -231 Q-193 -158 -186 -118 L-206 -129Z','#ffc059');
 P('M155 -313 Q139 -278 142 -247 L133 -256 Q135 -199 160 -133 L195 -95 L173 -293Z','#ffe378');
 P('M-128 -361 Q-121 -317 -101 -293 L-119 -299 Q-116 -262 -80 -244 L-94 -247 Q-82 -216 -48 -205 L-56 -211 Q-47 -183 -19 -175 L-26 -188 L0 -155 L26 -188 L19 -175 Q47 -183 56 -211 L48 -205 Q82 -216 94 -247 L80 -244 Q116 -262 119 -299 L101 -293 Q121 -317 128 -361Z',G(-97,-220,93,-325,'#df8737','#ffdb8a','#FAF3E6','#fff0ba','#ffba50'));
 P('M-150 -343 Q-89 -280 3 -230 Q69 -269 147 -345 L89 -404 L-117 -401Z','#70342840');
 P('M-22 -147 Q0 -105 22 -147 L36 -3 L-36 -3Z','#85352770');
 });
 pair(side=>{
  const thigh='M159 -217 Q204 -196 204 -116 Q211 -60 176 -34 Q152 -16 113 -16 L70 -16 L82 -117 Q84 -199 159 -217Z';
  P(thigh,G(183,-193,87,-61,'#ffb84b','#ef922e','#cd6126','#9d3f29'));
  P('M169 -205 Q209 -167 195 -92 Q194 -172 153 -189Z',side===1?'#ffdb77':'#ffc759');
  P('M120 -73 Q135 -64 157 -72 L153 -63 Q182 -62 187 -46 Q162 -11 116 -16 L92 -15 L98 -75Z',V(-67,-14,'#f3b562','#ffdc8b','#e89d52'));
  L('M159 -217 Q204 -196 204 -116 Q211 -60 176 -34 Q152 -16 113 -16 L71 -16',dl,4.9);
  L('M188 -48 Q181 -65 157 -64 M147 -42 Q158 -39 157 -24 M164 -47 Q175 -43 173 -34','#a45533',2.8);
  if(side===1&&(D.raise>.01||D.reach))return;
  const arm='M128 -248 C143 -214 133 -166 120 -134 L127 -141 Q124 -123 115 -110 L114 -55 Q137 -44 136 -20 Q135 2 105 2 L41 2 Q13 2 13 -18 Q11 -38 26 -50 L24 -150 L17 -142 Q16 -166 31 -194';
  P(arm,G(28,-175,125,-21,'#f7a63a','#E2A85C','#ee942d','#d7722b'));
  clip(arm+'Z',()=>{
   P('M13 -166 Q27 -141 29 -62 L39 -49 L38 -90 L47 -82 L48 -146 Q34 -159 38 -185Z','#d67429');
   P('M124 -228 Q132 -180 112 -146 L115 -162 Q100 -137 101 -78 L114 -53 L152 -142Z',side===1?'#ffe27f':'#ffcb5b');
   P('M-2 -63 L27 -86 Q50 -57 70 -77 L72 -66 Q96 -70 117 -89 L146 -60 L146 11 L-1 11Z',V(-87,6,'#ffcc70','#FAF3E6','#ffe7a5','#e29a56'));
   P('M18 -9 Q70 3 135 -15 L140 8 L4 16 L5 -36Z','#dda15c');
  });L(arm,dl,4.7);
  L('M52 -27 Q42 -20 44 -1 M93 -28 Q105 -19 102 0','#ab5c38',2.7);
  P('M31 -33 Q48 -52 73 -43 Q52 -44 31 -33Z M69 -48 Q102 -56 121 -34 Q97 -48 69 -48Z','#fff7ce');
  L('M131 -226 Q125 -245 112 -251','#d07329',2.6);
 });

}
function plume(low){
 const q=D.wag;grp(low?-150:-142,low?-73:-91,low?.857:.93,low?(-.215+.394*q):(.14+.53*q),()=>{
 const tail='M6 -45 C-111 -54 -94 -181 -157 -214 Q-206 -247 -238 -214 L-216 -208 Q-271 -194 -265 -147 L-250 -156 C-263 -97 -210 -23 -171 8 Q-90 68 1 29Z';
 P(tail,G(-251,-212,-65,25,'#ffdda3',FUR,'#cf7d39','#a44f32'),dl,5);clip(tail,()=>{
 P('M-281 -69 Q-252 -139 -205 -121 L-214 -103 Q-173 -120 -128 -99 L-100 -231 L-250 -282Z',V(-230,-95,MILK,'#ffe5bb','#f7c683'));
 P('M-242 -145 Q-242 -187 -190 -198 L-204 -202 Q-188 -222 -135 -185 Q-174 -232 -222 -221Z','#fff5cf');P('M-237 -83 Q-187 15 -74 18 Q-166 2 -176 -47 L-176 -29Z','#fbbb60')});
 },low?.87:1)
}
function toes(x,y,r,rot=0){grp(x,y,r,rot,()=>{P('M-48 -22 Q-49 -54 -12 -53 Q27 -60 46 -33 Q68 0 29 3 L-19 4 Q-48 7 -48 -22Z',V(-56,6,'#ffdfab',MILK,'#efb777'),dl,4.8);L('M-13 -18 Q-19 -12 -17 2 M15 -19 Q23 -14 21 0','#aa623e',3.1)})}
function reach(joint){
 const [x,y]=joint, ctrl=(x+74)/2;
 const d=`M83 -214 Q${ctrl-10} ${-96+y/2} ${x-7} ${y-22}`;
 L(d,dl,86);L(d,FUR,77);L(`M95 -219 Q${ctrl+17} ${-106+y/2} ${x+12} ${y-41}`,'#ffd488',10);toes(x,y+19,1.13,-.12)
}
function raised(u){
 const px=mix(75,204,u),py=mix(-8,-300,u);let d=`M63 -222 Q90 -184 ${px-3} ${py-26}`;
 L(d,dl,84);L(d,FUR,74);L(d,'#ffce76',32);toes(px,py,1.08,-.66*u)
}
function cuddle(){
 const b=D.breath;
 grp(0,0,1,0,()=>{
 P('M-265 -41 Q-290 -163 -184 -226 Q-148 -288 -36 -259 Q152 -297 203 -209 Q298 -160 254 -47 Q221 -20 148 -25 L-153 -20 Q-234 -15 -265 -41Z',G(-205,-228,5,-18,'#ffdc90',FUR,'#ce7636','#97492b'),dl,5);
 P('M-151 -191 Q-205 -148 -182 -95 L-157 -107 Q-146 -50 -91 -31 L-103 -48 Q-51 -4 0 -21 Q52 -6 103 -48 L90 -31 Q162 -50 176 -117 L191 -109 Q220 -200 143 -214Z',V(-184,-40,'#edb964',MILK,'#f9d195'));
 pair(()=>{P('M176 -154 Q224 -146 225 -70 L186 -21 L81 -33 Q105 -68 115 -117',G(116,-133,173,-57,'#e19846',FUR,'#f4c379'),dl,4);toes(143,-18,1.46)});
 },1+.036*b)
}
// Alternating planted contacts. Phase derives from distance, not time.
function gait(p,run){
 const phase=frac(p),rise=abs(sin(tau*phase)),h=run?36:14;
 function leg(x,y,offset,far){let z=frac(p+offset),u=z<.5?.25-z:-.25+(z-.5)*2*.5,dx=u*D.stride,dy=z<.5?0:sin(tau*(z-.5))*(run?85:52),xx=x+dx,yy=-5-dy-(far?19:0),k=x+(x<-45?-31:18)+dx*.45;
 let d=`M${x} ${y} Q${k} ${y*.53+yy*.48} ${xx} ${yy-34}`;
 L(d,dl,76);L(d,far?'#bb6b34':FUR,66);toes(xx+7,yy,.91);}
 leg(-159,-196,.5,true);leg(87,-209,0,true);
 grp(-52,-213-rise*h,1,-.05+.059*sin(phase*tau),()=>{O(0,0,199,119,G(-110,-142,-7,106,'#ffe292',FUR,'#bb6334'),dl,5);P('M-21 -50 Q73 -130 164 -89 Q205 75 124 108 Q44 133 -21 -50Z',V(-30,116,'#efbe76',MILK,'#edbc75'))});
 leg(-164,-209,.023,false);leg(71,-223,.523,false)
}

// V2 | Side elevation is a separate silhouette, not a translation of the two eyes.
function profile(){
 grp(9,-6,.94,.092,()=>grp(-107,24,1,0,()=>goodEar(1)));
 const shape='M-143 -25 Q-143 -146 -42 -154 Q64 -178 107 -93 Q118 -51 133 -27 Q156 -12 211 -8 Q227 0 203 47 Q188 91 116 107 L52 135 Q-60 156 -121 95 L-108 91 Q-167 63 -172 14 L-156 24 L-165 -24Z';
 P(shape,G(-105,-123,92,128,'#bd6e30','#efb65e',FUR,'#dc8340'),dl,5.6);
 clip(shape,()=>{
 P('M-141 -32 Q-71 -144 45 -128 Q96 -111 116 -49 Q90 -171 -59 -174Z','#ffda86');
 P('M-110 13 Q-93 48 -53 57 L-62 43 Q-1 75 67 36 Q119 -6 143 -13 L243 -21 L195 118 L-8 159 L-110 115Z',V(3,134,'#ffe2a3',MILK,'#e9a358'));
 P('M81 37 Q128 -20 216 -9 Q246 31 188 53 Q157 68 133 65Z',V(-10,68,'#9a4d2f','#be7540','#e1a262'));
 P('M-150 42 Q-90 86 -53 80 Q-101 48 -108 -57 L-188 2Z','#cd803e')});
 grp(-66,-79,.99,-.27-D.earL*.45,()=>grp(-103,107,1,0,()=>goodEar(-1)),.95);
 goodEye(57,-33,1,D.mood,false);
 P('M184 -10 C225 -27 234 -10 219 14 Q209 29 193 23 Q173 9 184 -10Z',V(-15,24,'#524148','#1a121e'),dl,4);O(201,-7,10,3,'#d8a681');
 L('M89 45 Q119 82 194 54 Q206 44 207 21','#60332a',4);for(let [x,y]of [[147,29],[156,44],[168,33]])O(x,y,2.4,2,'#743c2c');
 if(D.jaw>.06)grp(126,61,1,0,()=>{P('M-28 -3 Q-5 1 53 -6 Q42 45 0 36Z','#5c2c2b',dl,4);P('M-4 15 Q10 6 22 14 C64 52 21 75 5 43Z','#fd8879',dl,3)},D.jaw)
}
function headOn(){
 const a=tau*D.step,bounce=abs(sin(a));
 for(let j of [-1,1]){let z=j*sin(a);toes(114*j,-48-z*25,.87,.1*j)}
 O(0,-208-bounce*18,143,178,V(-356,-35,'#f2b964',FUR,'#a96032'),dl,5);
 P('M-115 -262 Q0 -225 115 -262 Q127 -157 0 -59 Q-114 -116 -115 -262Z',V(-277,-77,'#edab61',MILK,'#ffce84'));
 for(let j of [-1,1]){let z=j*sin(a),x=j*(79+22*cos(a)*j),y=-34-48*(1+z),d=`M${j*80} -222 Q${j*129} -167 ${x} ${y-9}`;L(d,dl,82);L(d,FUR,73);toes(x,y,1.11-.26*z,.15*j*z);
 if(z<-.56)grp(x,y-31,1,0,()=>{pad(0,0,20,'#d98665',.12*j)})}
}
// 35-degree belly pose. The haunch recedes left, the two forepaws are staggered.
function oblique(){let v=D.breath*4;
 grp(-78,-103,1,.058,()=>{P('M-245 -47 Q-223 -186 -50 -151 Q115 -156 238 -84 L246 62 Q173 122 68 101 L23 110 L27 97 Q-239 121 -245 -47Z',G(-83,-152,0,111,'#ffd486',FUR,'#cd7c38','#984929'),dl,5);
 P('M-201 -80 Q-97 -174 77 -115 Q-66 -121 -152 -81 L-136 -95Z','#ffda85');
 P('M-62 -40 Q24 -65 50 -112 L54 -87 Q145 -137 221 -54 L244 42 Q209 76 159 87 L164 72 Q59 113 -34 89 L-12 72 Q-57 69 -98 38Z',V(-57,98,'#f8c17c','#fff4dc',MILK,'#e9ac68'));
 P('M-208 66 Q-282 -67 -165 -78 Q-44 -67 -93 41 L-42 60 Q-30 86 -77 86 Q-178 96 -208 66Z',V(-79,88,'#ffc66c',FUR,'#ac572b'),dl,4.4);toes(-85,84,1.03,.03);
 },1+v*.004);
 for(let j of [1,-1]){let x=j>0?252:102,y=j>0?-19:11;let d=`M${x-66} ${-136+v} Q${x-68} ${y-28} ${x} ${y-31}`;L(d,dl,90);L(d,FUR,81);toes(x+19,y,1.31,-.065)}
}

function paint(param){
 D={x:540,y:1450,s:1,dir:1,t:0,turn:0,mood:'open',gx:0,gy:0,tilt:0,blink:0,earL:0,earR:0,wag:0,breath:0,blush:0,pitch:0,raise:0,lick:0,jaw:0,stride:288,step:0,lean:0,nod:0,pose:'sit',hs:1.125,stretch:1,...param};
 const {x,y,s,dir,t,pose,step,stretch,hs,tilt,turn,pitch}=D, low=pose==='low',moving=pose==='run'||pose==='walk',run=pose==='run';
 const straight=pose==='rush',side=moving&&turn===1,ob=pose==='warm';
 const bob=straight?abs(sin(tau*step))*39:moving?abs(sin(step*tau))*(run?36:14):0;
 const hx=(ob?88:side?115:moving?96:0)+D.lean,hy=(ob?-258:straight?-362:low?-249:moving?-363:-482)*stretch+D.nod-D.breath*6-bob;
 const point=(a,b)=>[x+s*dir*(hx+hs*(a*cos(tilt)-b*sin(tilt))),y+s*(hy+hs*(a*sin(tilt)+b*cos(tilt)))];
 const pins={mouth:point(side?149:78*turn,side?63:79+pitch),nose:point(side?211:78*turn,side?0:30+pitch),tongue:point(78*turn+(2+151*D.lick)*(1-.13*turn),82+pitch+56*D.lick),head:point(0,0),crown:point(0,-165),chin:point(0,151),paw:[x+s*dir*mix(75,204,D.raise),y+s*stretch*mix(-8,-300,D.raise)],scale:s*hs,tilt,dir};
 grp(x,y,s*dir,0,()=>{
  if(!D.noTail)grp(ob?-93:straight?56:moving?-58:0,straight?-93:moving?-84:0,straight?.68:1,0,()=>plume(low||ob));
  if(ob)oblique();else if(straight)headOn();else if(low)cuddle();else if(moving)gait(step,run);else grp(0,0,1,0,()=>seated(),stretch);
  // Continuous neck between sternum and moving skull
  let x0=ob?56:moving?66:0,y0=ob?-145:straight?-218:low?-128:moving?-226:-332*stretch;
  const neck=`M${x0} ${y0} L${hx} ${hy+58}`;if(moving||straight){L(neck,dl,211);L(neck,FUR,205)}else if(low||ob){L(neck,FUR,174)}else {L(neck,FUR,202);O(x0,y0+9,98,88,V(y0-42,y0+92,'#e2a85c','#fff2d5','#fff3d8'))}
  grp((hx+x0)*.5,hy+478,ob?.82:low?.84:1,tilt*.25,()=>kerchief(),ob?1.075:low?1.1:1);
  grp(hx,hy,hs,tilt,()=>{
   if(side)profile();else dogFace(D.mood)
  });
  if(D.reach)reach(D.reach);
  if(D.raise>.01)grp(0,0,1,0,()=>raised(D.raise),stretch);
  if(typeof D.inMouth==='function')grp(hx,hy,hs,tilt,()=>grp(side?149:78*turn,side?63:79+pitch,1,0,D.inMouth));
 },s);
 return pins
}
return {paint,head:o=>{D=o;dogFace(o.mood)},toes};}
module.exports={create,dynamics,FUR,MILK,dl};
