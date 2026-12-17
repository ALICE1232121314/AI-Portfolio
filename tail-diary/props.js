const {make,createCanvas,Path2D,GlobalFonts,sin,cos,PI,tau,abs,sqrt,min,max,floor,lim,mix,sm,e,bell,win,frac,at,rand}=require('./ink');
module.exports=function(ink){
const {c,grp,flip,style,P,L,O,R,clip,G,V,A,bloom,spark,clippedEllipse,fade,rr,shadow,dash,label,heart,pad}=ink;

const edge='#61362d',red='#c64f36',moss='#3a6260',milk='#fff2d5',skin='#ffcf9b',out='#8c4736',navy='#33425b';
function duck(){
 P('M-58 -17 Q-95 -100 -19 -104 Q32 -102 34 -40 Q58 -31 95 -61 C107 14 72 58 -3 59 Q-116 59 -58 -17Z',V(-103,59,'#fff8a0','#ffcd29','#f79523'),edge,5);
 P('M-22 1 C-20 -19 13 1 49 -20 Q70 2 27 21 Q-9 39 -22 1Z','#ffdc4f','#ca701b',3);O(-46,-65,8,11,'#392223');O(-43,-69,3,3,'#fff');O(-27,-43,12,7,'#ff9764');P('M-68 -53 Q-113 -57 -102 -42 Q-82 -24 -63 -37Z','#f36b25',edge,3);L('M-43 -90 Q-14 -106 5 -79','#ffffca',6);dash('M-49 28 Q15 71 76 3','#fff2a6',3,6,6)
}
function sock(color=red){
 P('M-47 -80 L56 -80 L53 20 C53 86 -19 79 -81 75 C-130 69 -117 6 -73 8 L-46 8Z',V(-80,77,'#fedbbb','#fff4d5','#ffeaba','#e6945f'),edge,5);
 P('M-75 10 Q-97 37 -82 73 Q-119 67 -111 36 Q-104 10 -75 10Z M53 21 Q15 21 12 71 Q50 65 53 21Z',color);rr(-57,-86,122,38,12,color,edge,4);for(let i=-41;i<64;i+=15)L(`M${i} -78 v22`,'#ffd397',3);L('M-47 -31 H53',color,8);pad(4,4,20,color,.18)
}
function slipper(){
 rr(-100,-98,202,195,89,'#b24935',edge,6);O(0,-38,86,57,'#6a3637');P('M-105 9 Q-112 85 -53 97 Q93 121 103 57 Q125 -5 64 -26 Q-3 -47 -105 9Z',V(-24,96,'#ffaf60','#ec6546','#bc453b'),edge,5);P('M-98 28 Q-133 14 -113 -18 Q-118 -43 -86 -44 Q-71 -69 -44 -57 Q-14 -79 11 -58 Q48 -73 64 -48 Q99 -52 101 -25 Q131 -6 100 28 Q3 -19 -98 28Z',V(-65,28,'#fff8df','#ffe7ae','#e7aa70'),edge,4);pad(1,53,31,milk,.02);dash('M-85 62 Q-64 104 61 82 Q83 75 90 61','#ffc584',3)
}
function bone(){
 P('M-78 -27 C-135 -89 -183 -1 -133 6 C-163 59 -96 80 -72 30 L79 31 L92 11 L74 -3 L96 -15 L74 -30Z',V(-58,59,'#fff2bd','#edb75d','#bb6932'),edge,5);P('M74 -28 L92 -15 L73 -4 L90 11 L79 29 L58 29 L70 7 L51 -7 L65 -28Z','#ffe09c');dash('M-56 -17 Q-38 0 -55 19 M-41 -17 Q-23 0 -40 19','#a96336',3,5,5);L('M-125 -29 Q-118 -44 -99 -31 M-20 -19 H37','#fff2bd',6);for(let i=0;i<7;i++)O(rand(i)*82-27,rand(i+8)*27-9,2.8,3,'#c88036')
}
const toys={duck,sock,blue:()=>sock('#518d88'),slipper,bone};
function item(key,x,y,s=1,a=0){grp(x,y,s,a,toys[key])}
function bed(x,y,s){grp(x,y,s,0,()=>{shadow(0,109,491,73);rr(-395,-141,790,282,140,V(-138,147,'#9bbea2','#50847c','#2f4e52'),navy,7);O(0,-41,358,100,'#34555b',navy,5);O(0,-16,337,76,V(-85,60,'#ac643d','#efae63','#eb864c'),edge,4);P('M-387 -43 Q-303 76 0 57 Q303 76 387 -43 Q392 97 314 123 Q41 183 -318 123 Q-393 87 -387 -43Z',V(-27,140,'#95b899','#5d9a8c','#387074'),navy,5);dash('M-360 18 Q-193 156 0 131 Q247 133 356 20','#fdde98',4);rr(-102,64,204,64,22,'#efb760',edge,4);label('大 黄',0,93,42,edge,null,0,'Noto Sans SC',850);for(let i of [-1,1])pad(i*234,69,28,'#afd0aa',i*-.18)})}
function blanket(x,y,s){grp(x,y,s,-.14,()=>{P('M-150 -5 Q-118 -90 17 -99 Q167 -102 195 -28 L180 72 L-155 106Z',V(-99,102,'#ffb879','#cf5a47','#96313a'),edge,4);for(let i=-3;i<4;i++)L(`M${i*42} -61 l12 134`,'#ffd49080',10);for(let j=-1;j<2;j++)L(`M-132 ${j*37+13} l309 -30`,'#ffda9b9e',6);dash('M-140 90 L169 52','#ffe5be',3)})}
function leg(x,y,s,a,flipS=1){grp(x,y,s*flipS,a,()=>{
 P('M-69 -178 Q-108 -348 -71 -454 Q-58 -537 19 -559 Q119 -563 263 -503 L438 -478 L415 -275 Q263 -262 103 -317 L73 -118Z',G(-87,-372,121,-328,'#425271','#738295','#8c9ca5','#536484'),navy,6);
 L('M-57 -176 Q-73 -351 -41 -452 Q-16 -519 81 -518 Q205 -510 351 -460','#c7c5b3',3);L('M-66 -227 Q-1 -197 38 -212 M8 -310 Q78 -324 90 -362','#455373',5);
 P('M-68 -199 L-85 -65 Q-146 6 -86 44 Q6 81 77 31 Q105 8 66 -66 L71 -169Z',V(-196,53,'#c7b6b7','#fff8df','#ffecc3','#ce8971'),edge,5);rr(-91,-227,181,79,23,'#667994',navy,5);dash('M-85 -206 Q-27 -194 81 -206','#efe1b2',3);
 for(let j of [-125,-102])L(`M-72 ${j} q58 23 141 1`,'#d66a53',11);
 P('M-103 9 Q-2 -31 88 -3 Q113 77 -46 54 Q-104 48 -103 9Z','#d86b54',edge,4);pad(-8,-39,21,'#be5f48');L('M-99 14 Q-8 -27 84 0','#ffe297',4)
 },s)}
function feet(x,y,s,t,shiver=0){grp(x+shiver*6*sin(t*37),y,s,0,()=>{for(let i of [-1,1])shadow(i*107,46,152,31);leg(-105,-18-7*sin(2*t),1,.08+.05*shiver*sin(24*t));leg(111,10+6*sin(t*2),1,.15+.05*shiver*sin(24*t))})}
function cuff(){
 P('M215 -90 Q300 -90 347 -112 L1150 -234 L1150 103 L226 89Z',V(-133,86,'#ffb25e','#ee7c44','#bb4638'),edge,5);
 for(let j=0;j<6;j++)grp(350+j*101,-5-j*14,1,-.1,()=>{for(let k of [-1,1])P(`M0 ${k*24} l21 -22 l21 22 l-21 22Z`,'#ffd18c8a')});
 rr(204,-103,103,209,30,V(-110,106,'#ffc872','#fb9856','#be5337'),edge,5);for(let i=0;i<9;i++)L(`M219 ${i*21-80} h72`,'#aa493362',5);L('M215 -66 v122','#ffdfa8',5)
}
// Anchor is the fingertip. For handoffs the prop sits on the palm behind the closing digits.
function hand(x,y,s,a=0,style='touch',close=0,held=null,flip=1){grp(x,y,s,a,()=>{grp(0,0,1,0,()=>{
 if(style==='palm'){
  P('M234 -59 Q189 -52 156 -61 L33 -56 Q-19 -57 7 -14 Q-17 3 8 19 Q-2 40 28 51 Q46 83 129 84 L245 59Z',V(-102,94,'#ffe2b5',skin,'#ee946d'),out,4);
  L('M7 -14 Q18 -8 68 -10 M8 19 Q39 23 74 15 M26 52 Q46 51 77 44','#c67451',3);
  if(close<.42)grp(166,-45,1,-.47-close*1.69,()=>rr(-22,-97,50,111,23,skin,out,3.8));
  if(held)held();
  for(let j=0;j<4;j++){let yy=-35+j*31,u=lim(close*1.18-j*.05);if(u<.01)continue;grp(30,yy,1,-u*.27,()=>{rr(-20,-16,38+u*(92-j*7),37,17,V(-14,18,'#ffe5ba','#f5a074'),out,3.4)})}
  if(close>=.42)grp(180,-56,.94,-close*.51,()=>{rr(-82,-22,104,48,23,skin,out,3.3)});
 }else if(style==='pet'){
  P('M231 -71 Q163 -93 97 -67 Q37 -54 4 -18 C-16 5 1 28 21 15 Q2 36 31 46 Q35 67 64 56 Q74 80 102 63 L148 38 Q128 80 155 82 Q177 82 192 58 L231 55Z',V(-80,88,'#ffe4b4',skin,'#f39871'),out,4);
  L('M21 15 Q49 -11 84 -18 M31 46 Q62 11 97 4 M64 56 Q85 33 114 23 M148 38 L159 20','#be694c',3.3)
 }else{
  P('M234 -66 Q185 -64 155 -64 L23 -55 C-13 -52 -16 -13 21 -11 L64 -9 Q42 13 70 25 Q60 52 96 54 Q97 78 135 73 L246 54Z',V(-63,75,'#ffe2b7',skin,'#ed9873'),out,4.4);
  L('M64 -9 L121 -9 M70 25 L126 22 M96 54 L137 50','#bb624e',3.3);O(27,-39,14,8,'#fff1d1');
  P('M170 6 Q152 -14 118 -14 C68 -16 61 -53 97 -57 L166 -60',V(-63,6,'#ffdfae','#ffc698'),out,3.6)
 }
 cuff();
 },flip)})}

// Legs as seen from above or three-quarter down. Origin = centre of the coloured sock toe.
// A single seated figure: the lap continues into the sweater at the sofa edge.
// Keep both knees behind the dog and the two toes in front of the rug.
function sitting(t,reach=0){
 const sway=3.7*sin(t*2.8)+reach*10;
 shadow(932,964,436,81,'#452936',.66);
 // The cushion extends beneath the sitter on the right.
 rr(773,826,655,184,59,V(826,1010,'#b6c496','#7da28c','#42695f'),moss,5);
 L('M800 945 q284 55 489 -16','#c8c77f',4);
 // Far leg and seat. Edges tangent to each sock cuff, never an open-ended thigh.
 P('M398 1179 C454 1044 468 878 531 801 Q564 758 634 736 Q831 666 1101 690 C1291 734 1211 923 1051 958 L684 947 Q616 1071 568 1247Z',G(539,720,671,1109,'#94a5ae','#657f96','#405979','#425475'),navy,6);
 L('M454 1087 Q524 764 614 770 M501 1033 q43 22 78 4','#bdc8c8',4);
 P('M610 1231 Q658 1103 690 925 C701 838 741 805 808 793 Q991 751 1190 715 C1240 812 1200 924 1141 958 Q1087 987 912 983 Q907 1030 860 1110 L776 1293Z',G(695,802,880,1137,'#99abb7','#718aa2','#566f89','#405777'),navy,6);
 P('M772 1239 Q852 1107 858 972 Q899 955 933 930 Q879 976 1028 970 L1191 899 Q1140 1007 915 982 Q906 1040 775 1285Z','#2c3a5833');
 L('M703 1013 Q716 866 768 844 Q807 822 895 824 M824 1059 Q836 1017 865 997 M909 985 Q912 966 946 944','#bbc8ca',4);
 L('M821 931 Q857 957 911 954 M877 1090 Q850 1100 816 1083','#455e78',4);
 dash('M788 1216 Q885 1024 881 930 Q962 948 1138 908','#b7c3cc',3,9,11);
 // Continuous warm knit torso: crop it at the top/right, with a soft ribbed waist.
 grp(0,sway,1,0,()=>{
 const torso='M915 -306 C942 -93 889 153 846 371 C824 479 830 579 800 646 Q774 686 796 733 L797 796 Q969 876 1257 797 L1410 -310Z';
 P(torso,G(784,191,1150,345,'#ffbb70','#ee8d50','#dc663e','#ac4935'),edge,6);
 c.save();c.clip(new Path2D(torso));
 P('M813 450 Q881 540 935 554 Q844 555 835 528 Q904 664 1107 712 Q1027 735 792 681 L733 580Z','#af49344a');
 L('M846 530 q29 52 105 65 M798 671 Q852 697 936 679','#a6493591',5);
 grp(981,266,1,.14,()=>{
  L('M-230 -106 Q-33 -37 309 -91 M-206 39 Q9 103 304 64','#ffcf9370',7);
  for(let j=-3;j<=4;j++){let k=j*81;grp(k,9-.00046*k*k,1,-.00083*k,()=>{P('M0 -41 L34 0 L0 41 L-34 0Z','#ffcc895c');P('M0 -20 L16 0 L0 20 L-16 0Z','#d7664680');O(40,-37,4,4,'#ffdc9a')})}
 });
 for(let i=0;i<13;i++)L(`M${834+26*i} 412 q-29 104 -9 188`,'#f6b06733',3);
 P('M775 703 Q931 774 1261 711 L1255 806 Q958 889 786 796Z',V(703,850,'#d4693e','#e5894d','#b44e34'),edge,5);
 for(let i=0;i<22;i++){let x=802+i*20,y=718+(.38*(x-801)-.00077*(x-801)**2);L(`M${x} ${y} l-4 87`,'#a746326b',5)}
 L('M791 717 Q955 782 1218 736','#ffbf79',5);c.restore();
 });
 winterFoot(389,1411,1.12,.43);winterFoot(597,1462,1.13,.45);
}
function winterFoot(x,y,s,a=0,top=false,side=1){grp(x,y,s,a,()=>{
 shadow(14,-84,124,203,'#6c2929',.46);
 if(top){P('M-75 -162 L-118 -1253 L107 -1253 L80 -143Z',G(-95,-256,89,-221,'#364768','#8193a2','#536584'),navy,6);dash('M-64 -200 L-93 -742','#adbac3',3)}
 P('M-73 -215 Q-78 -140 -93 -71 Q-114 49 -34 65 C29 77 104 58 99 -28 L72 -200Z',G(-89,-109,83,-99,'#d9ae83','#fff1d7','#fff6e5','#e6b681'),edge,5);
 P('M-94 -29 Q4 -78 98 -27 Q109 71 -9 68 Q-97 68 -94 -29Z',V(-45,64,'#de5c44','#d85743','#a63c38'),edge,4);L('M-81 -12 Q-9 -51 83 -15','#ffb67b',5);pad(0,13,25,'#ffe6b1',-.09);for(let i=0;i<2;i++)L(`M-80 ${-129+i*20} q70 27 158 3`,red,9);
 rr(-95,-238,186,86,27,V(-238,-147,'#637a99','#8299ac','#58677e'),navy,5);dash('M-85 -176 Q8 -160 78 -177','#f9dda8',3)
 },s)}
function pawTop(x,y,s,a=0){grp(x,y,s,a,()=>{P('M-76 -24 Q-74 -134 -62 -1280 L66 -1280 Q78 -211 78 -36Z',G(-69,-195,71,-171,'#c67b3a','#edb358','#ffd080'),edge,6);P('M-70 -86 Q-21 -58 5 -94 L20 -68 L67 -103 Q130 33 27 53 Q-101 76 -70 -86Z',V(-103,60,'#ffdf99','#fff5dc','#edb775'),edge,5);L('M-34 45 Q-41 19 -24 9 M33 48 Q43 15 21 8','#b96c3a',4)})}
return {item,toys,bed,blanket,feet,hand,winterFoot,pawTop,sitting};};