const {make,createCanvas,Path2D,GlobalFonts,sin,cos,PI,tau,abs,sqrt,min,max,floor,lim,mix,sm,e,bell,win,frac,at,rand}=require('./ink');
module.exports=function(ink){
const {c,grp,flip,style,P,L,O,R,clip,G,V,A,bloom,spark,clippedEllipse,fade,rr,shadow,dash,label,heart,pad}=ink;

function star(x,y,r,col,a=0,n=12){let d='';for(let j=0;j<n*2;j++){let rad=j%2?r*.74:r,theta=PI*j/n+a;d+=(j?'L':'M')+(x+rad*cos(theta))+' '+(y+rad*sin(theta))}P(d+'Z',col,'#ffefc1',6)}
function bubble(x,y,t,start,end,key,s=1){
 if(t<start||t>end)return;let h=t-start,u=(1-Math.exp(-11*h)*cos(16*h))*e(t,end,end-.21);if(u<.003)return;
 grp(x,y+7*sin(6*t),s*u,.09*sin(5*h),()=>{
 const ch=key==='!',idea=key==='bulb';bloom(0,0,169,idea?'#ffdf66':'#fff2bd','b4');
 if(ch){star(0,0,116,'#ffe581',.1,11);grp(1,-8,1,.1,()=>{P('M-28 -62 Q0 -83 28 -62 L15 19 Q0 31 -15 19Z','#ef413c','#fff9e5',8);O(1,51,19,19,'#ed3b33','#fff9e5',7);L('M-12 -53 L-10 -19','#ffac86',6)});return}
 if(idea){for(let i=0;i<8;i++)grp(0,0,1,i*PI/4+.04*sin(t*6),()=>L('M0 -84 v-25','#fff5ad',11));O(0,-18,58,59,'#ffcf38','#70432a',6);P('M-34 27 L-22 57 H22 L34 27','#ffcf38');L('M-14 49 L-22 -9 Q-7 8 0 -9 Q10 7 21 -9 L13 49','#fff4be',6);rr(-27,44,54,35,10,'#618f87','#513f31',5);L('M-22 64 L21 56','#d6ece4',5);O(-22,-47,14,8,'#fff9da');return}
 O(2,5,85,88,'#fff6de','#a46036',6);P('M-49 67 L-60 103 L-21 79','#fff6de','#a46036',5);L('M-33 -28 C-32 -74 46 -66 40 -22 C38 6 -1 -3 -1 25','#3e7979',19);O(-1,55,11,11,'#3e7979');
 })
}
function snowflake(x,y,r,a=0,col='#fff'){grp(x,y,r/40,a,()=>{for(let j=0;j<6;j++)grp(0,0,1,j*PI/3,()=>L('M0 0 V-40 M-9 -31 L0 -22 L9 -31',col,4.7))})}
function cold(x,y,t,s=1){
 if(t<0||t>2.7)return;let k=1-e(t,1.18,2.7),f=e(t,0,.39);
 fade(k,()=>{grp(x,y,s,0,()=>{bloom(0,0,315,'#8fefff','e2');O(0,0,70+f*120,70+f*120,'#b6ebff37','#c5f9ff',8);
 for(let j=0;j<17;j++){let a=j*tau/17,r=(51+f*117),z=.67+.44*rand(j);grp(r*cos(a),r*sin(a),z,a+PI*.5,()=>{P('M-22 7 L-30 -19 L-21 -14 L-3 -94 L17 -43 L31 -63 L21 0Z',V(-90,8,'#edfdff','#8edaff','#52a6cf'),'#f6feff',4);P('M-17 4 L-4 -87 L5 -22Z','#f2feff');L('M-3 -55 L10 -10','#abe7ff',3)})}
 for(let i=0;i<12;i++){let a=i*2.4+t*.3,rr=81+rand(i)*95+f*125+t*40;snowflake(rr*cos(a),rr*sin(a)+t*27,14+31*rand(141+i),a+t)}
 })});fade(bell(t,.08,.092)*.78,()=>R(-300,-300,1800,2750,'#dffcff'))
}
function shiver(x,y,t,s=1){grp(x,y,s,0,()=>{for(let i=0;i<3;i++){snowflake(36+i*77,3+16*sin(t*7+i*1.8),20+6*i,t*.83+i,'#d4f8ff');}L(`M-22 ${15*sin(22*t)} l-19 -21 l-12 29 l-20 -27`,'#effaff',9);L(`M218 ${15*sin(22*t)} l19 -21 l12 29 l20 -27`,'#effaff',9)})}
function rays(x,y,t,start,len=1,s=1,col='#fff7c2',n=12){let q=(t-start)/len;if(q<0||q>1)return;let u=1-(1-q)**3;fade(1-q*q,()=>{for(let j=0;j<n;j++){let a=j*tau/n-.55,r=s*(57+u*(101+rand(j)*69));spark(x+r*cos(a),y+r*sin(a)+q*q*59,(14+rand(42+j)*20)*s*(1-.6*q),col,a+q)}})}
function dashFX(x,y,d,t){for(let j=0;j<8;j++){let a=frac(3*t+j*.14);fade(sin(a*PI)*.66,()=>{let q=x-d*(126+380*a),v=y-13-19*j-47*a;if(j%3)L(`M${q} ${v} l${d*(86+rand(j)*105)} -1`,'#fff5bd',4+j*.6);else O(q,v,24*a,21*a,'#fff3d5')})}}
function woosh(x,y,t,s){grp(x,y,s,0,()=>{for(let i=0;i<4;i++){let a=t*10+i*1.48;c.beginPath();c.ellipse(0,0,287+24*i,86+24*i,0,a,a+1.02);c.strokeStyle='#fff2bdcf';c.lineWidth=9-i;c.stroke()}})}
function floating(x,y,t,base=0,side=1){for(let i=0;i<10;i++){let u=(t-base-i*.41)/3.35;if(u<0||u>1)continue;let f=sin(PI*u)**.54;fade(f,()=>heart(x+side*(58*sin(i*53+.4+u*4)+u*65),y-u*404,(30+rand(i)*23)*f,i%2?'#ff6765':'#ec4859',sin(u*6+i)*.25))}}
function drops(x,y,t,s=1){for(let j=0;j<3;j++){let u=frac(t*1.79+j*.33);grp(x-71*u*s-40*rand(j),y+u*99*s,s*sin(u*PI),-.32,()=>{P('M0 -30 C-44 24 40 30 0 -30Z','#8ad5ee','#366786',3);O(-4,-1,4,6,'#fff')})}}
function steam(x,y,t,s=1){for(let j=0;j<4;j++){let u=frac(t*.6+j*.25);fade(sin(PI*u)*.56,()=>grp(x+(j-1.5)*36+sin(t*3+j)*17,y-u*166,s*(.55+u),0,()=>L('M0 0 C-24 -25 16 -47 1 -66','#fff9db',7)))}}
function grade(t){let a=e(t,41.87,44.06),b=e(t,55.79,57.9);fade(.2+.065*sin(t*2)+.28*a+.24*b,()=>bloom(925,333,813,'#ffd466','94'));
 for(let j=0;j<41;j++){let x=rand(14+j)*1180-56+23*sin(t+j),y=frac(rand(j*73)+t*(.011+rand(j+111)*.017));if(x>210&&x<820&&y>.33&&y<.75)continue;fade((.25+.53*sin(t*1.71+j)**2)*sin(y*PI),()=>{if(j%6===0)spark(x,1900-y*1900,12+b*7,'#fff3b0');else O(x,1900-y*1900,3+rand(j)*5,3+rand(j)*5,'#fff6bc')})}
 R(0,0,1080,1920,A(540,848,1260,'#81282d00',[.56,'#7c302e03'],'#4d152665'));
 if(b>0)fade(b,()=>{bloom(-75,966,626,'#ffb039','91');bloom(954,1470,456,'#ffbb3f','60');for(let j=0;j<8;j++){let x=(j%2?1040:22)+sin(t*.8+j)*95,y=(j+1)*205+53*sin(t+j);O(x,y,34+rand(j+73)*54,34+rand(j+73)*54,'#fff4af37')}})
}
const text=require('./os.json');
function titles(t){
 const os=text.find(([a,b])=>t>=a&&t<b);
 if(os){let [a,b,str]=os;fade(win(t,a,b,.13),()=>{let sz=min(62,Math.floor(915/str.length)),yy=1664+10*(1-e(t,a,a+.26));R(0,1440,1080,480,V(1440,1900,'#63273200','#53231e7a'));label(str,540,yy+4,sz,'#73422b','#713d2fc7',13);label(str,540,yy,sz,'#fff9eb','#a4613d',9)})}
 if(t<1.61)fade(win(t,0,1.61,.22),()=>{pad(105,151,27,'#fff3c7',-.23);label('摇尾巴日记   /   01',162,151,39,'#fff7da','#793d32',6,'Noto Sans SC',800,'left')});
 if(t<59.2)return;
 fade(e(t,59.2,59.75),()=>{R(0,0,1080,855,V(0,855,'#572632eb','#873128c2','#ab553500'));pad(540,124,31,'#ffe5a9',-.19);for(let j of [-1,1])L(`M${540+j*68} 126 h${j*75}`,'#ffdb99',3)});
 for(let [i,txt] of ['小狗不知道什么是寒冬，','它只知道：','它的毛很厚，肚皮很暖，','全部借给你。'].entries()){
 let u=e(t,[59.23,59.75,60.39,61.17][i],[59.66,60.15,60.88,61.6][i]);fade(u,()=>label(txt,540,240+93*i+(1-u)*22,i===3?81:60,i===3?'#ffdf86':'#fffae9','#7d3c2e',6,'Noto Serif SC',850))}
 fade(e(t,61.55,62.06),()=>{rr(75,1562,930,184,50,'#542a29c9','#f3bd7b',3);label('《摇尾巴日记》Ep.01 ·',540,1610,37,'#ffdb8f');label('评论区交出你家毛孩子最暖的小习惯~',540,1681,44,'#fff5d9')});
}
return {bubble,cold,shiver,rays,dashFX,woosh,floating,drops,steam,grade,titles,snowflake,text};};