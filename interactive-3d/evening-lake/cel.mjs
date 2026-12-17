// Written for the live room. Lighting calculations and ramps use the original sRGB palette.
export const base = `
uniform float tm,day,gold,cover,wet,snow,bulbs,minutes;
uniform vec3 sun;
float sat(float x){return clamp(x,0.,1.);}
float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float sq(float a){return a*a;}
float gau(vec2 p){return exp(-dot(p,p));}
float noise2(vec2 p){vec2 i=floor(p), f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
`;
export const materialVS =
  base +
  `
attribute float mid,seed,grain;
uniform float kind;
uniform mat4 sunMat;
uniform sampler2D dyes;
varying vec3 wp,N,lo,local,hi;
varying vec4 sm;
varying float mat,wood;
void main(){
 vec3 p=position;
 if(kind==1.){float g=smoothstep(0.,3.6,3.82-p.y);float s=(sin(tm*1.32+p.x*.91+p.y*.32)+.34*sin(tm*2.6+p.y*1.4))*(.72+wet*.38);p.z+=g*(s*.053+.024);p.x+=s*g*.025;}
 if(kind==2.){float g=clamp(2.45-p.y,0.,.48);p.x+=g*(.16*sin(1.95*tm)+.059*sin(3.8*tm));p.z+=g*.089*cos(tm*2.3);}
 if(kind==3.){float a=tm*.66+seed*29.;p+=vec3(.145*sin(a),.079*cos(a)+.036*sin(2.*a),.054*sin(2.24*a));}
 if(kind==4.){p.x+=.006*sin(p.y*3.+p.x+tm)*min(1.,p.y);}
 if(kind==5.||kind==6.){float t=minutes*6.2831853/(kind==5.?60.:720.);vec2 o=vec2(-1.12,3.065);p.xy=o+mat2(cos(t),sin(t),-sin(t),cos(t))*(p.xy-o);}
 wp=p;N=normal;mat=mid;wood=grain;float u=(mid+.5)/33.;
 lo=texture2D(dyes,vec2(u,1./6.)).rgb;local=texture2D(dyes,vec2(u,.5)).rgb;hi=texture2D(dyes,vec2(u,5./6.)).rgb;
 sm=sunMat*vec4(p,1.);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`;
export const materialFS =
  base +
  `
uniform sampler2D depthTex;
uniform float kind,px;
varying vec3 wp,N,lo,local,hi;
varying vec4 sm;
varying float mat,wood;
float shade(vec3 n){
 vec3 v=sm.xyz*.5+.5;
 if(v.z>1.||v.z<0.||max(abs(v.x-.5),abs(v.y-.5))>.499)return 1.;
 float vdepth=v.z-(.000147+.00102*(1.-abs(dot(n,sun))));
 vec2 f=fract(v.xy/px-.5);vec2 q=v.xy-px*f;
 float a=step(vdepth,texture2D(depthTex,q).r),b=step(vdepth,texture2D(depthTex,q+vec2(px,0.)).r),c=step(vdepth,texture2D(depthTex,q+vec2(0.,px)).r),d=step(vdepth,texture2D(depthTex,q+px).r);
 float midSample=mix(mix(a,b,f.x),mix(c,d,f.x),f.y);
 float d0=step(vdepth,texture2D(depthTex,q+vec2(-px,0.)).r)+step(vdepth,texture2D(depthTex,q+vec2(0.,-px)).r);
 float d1=step(vdepth,texture2D(depthTex,q+vec2(px*2.,px)).r)+step(vdepth,texture2D(depthTex,q+vec2(px,px*2.)).r);
 return .68*midSample+.19*mix(d0,d1,.5*(f.x+f.y))*.5+.13*(a+b+c+d)*.25;
}
float bulb(vec3 pt,vec3 n,float w){vec3 d=pt-wp;return (0.44+0.56*max(0.,dot(normalize(d),n)))/(1.+dot(d,d)*w);}
float contact(vec3 p){
 float ao=1.;
 if(p.y<.055){
  ao-=.42*gau((p.xz-vec2(-.12,3.21))/vec2(.578,.54));
  ao-=.57*gau((p.xz-vec2(-1.12,1.861))/vec2(.587,1.21));
  ao-=.51*gau((p.xz-vec2(.79,1.81))/vec2(.32,.222));
  ao-=.48*gau((p.xz-vec2(1.554,.979))/vec2(.86,.38));
  ao-=.42*gau((p.xz-vec2(.79,3.735))/vec2(.22,.20));
  ao-=.39*gau((p.xz-vec2(-1.997,3.48))/vec2(.255));
  ao-=.34*gau((p.xz-vec2(.86,5.37))/vec2(.971,.39));
  ao-=.35*gau((p.xz-vec2(2.161,3.83))/vec2(.4,.82));
  ao-=.21*(smoothstep(2.09,2.425,abs(p.x))+smoothstep(5.32,5.679,p.z));
 }
 if(abs(p.y-.426)<.009){
  ao-=.58*gau((p.xz-vec2(.106,3.123))/vec2(.163,.143));
  ao-=.56*gau((p.xz-vec2(-.194,3.365))/vec2(.267,.19));
  ao-=.53*gau((p.xz-vec2(-.336,3.008))/vec2(.163,.177));
 }
 return max(.35,ao);
}
void main(){
 if(kind==7.){gl_FragColor=vec4(mix(vec3(.066,.041,.109),vec3(.209,.102,.146),day),1.);return;}
 vec3 n=normalize(N);if(!gl_FrontFacing)n=-n;
 vec3 eye=normalize(cameraPosition-wp);float nd=dot(n,sun);float shadow=shade(n);
 float direct=shadow*smoothstep(.068,.248,nd)*(1.-cover*.97)*day;
 float top=dot(n,normalize(vec3(-.25,1.,-.53)));
 float lit=smoothstep(-.21,.14,top+.04+direct*.44);
 float b=bulbs*(1.95*bulb(vec3(-1.995,1.72,3.48),n,1.32)+1.92*bulb(vec3(1.411,1.57,5.36),n,2.)+1.62*bulb(vec3(.24,3.04,3.59),n,.52));
 float warm=sat(b*.79);
 vec3 core=mix(lo,local,.19+.72*lit);core=mix(core,hi,direct*(.70+.29*max(nd,0.)));
 vec3 ambient=mix(vec3(.31,.36,.59),vec3(.97,1.,1.025),day);ambient*=mix(vec3(1.),vec3(.71,.815,.976),cover*day);
 ambient*=mix(vec3(1.),vec3(1.08,.98,.992),day*gold*(1.-cover));
 vec3 col=core*ambient+vec3(.011,.024,.082)*(1.-day)+vec3(.0,.032,.065)*cover;
 col=mix(col,max(col,mix(local,hi,smoothstep(.42,1.28,b))*vec3(1.04,.843,.632)),warm);
 col+=b*vec3(.115,.053,.016);
 if(kind==8.)col=mix(col,vec3(1.,.796,.507)+.13*abs(n.y),bulbs*.97);
 if(kind==1.)col=mix(col,vec3(1.,.883,.72)*(.55+.52*day),(.175+.31*day)*(.6+.4*max(0.,-nd))*(1.-cover*.7));
 if(kind==4.)col+=vec3(.04,.104,.025)*day*max(0.,-nd);
 if(mat<7.9){vec2 xy=abs(n.y)>.5?wp.xz:vec2(wp.x+wp.z,wp.y);if(abs(n.x)>.65)xy=xy.yx;
  float wave=sin(182.*xy.y+3.7*sin(4.*xy.x+12.*xy.y)+sin(11.*xy.x+19.*xy.y)*1.9);
  col*=.972+.029*wave-.045*smoothstep(.76,1.,wave)+.03*noise2(xy*vec2(8.,126.));
 }
 if(kind==9.)col=mix(col,vec3(.82,.9,.98)*(.32+.68*day),snow*smoothstep(.55,.98,n.y)*.96);
 float fres=pow(1.-sat(abs(dot(eye,n))),4.);col+=vec3(1.,.73,.43)*fres*(.075+.245*direct+.105*b);
 col*=contact(wp)*(1.-.102*(1.-smoothstep(.0,.24,wp.y))*step(.058,wp.y));
 if(kind==3.)col+=vec3(.2,.063,.047)*day;
 gl_FragColor=vec4(col,1.);
}`;
export const skyVS = `varying vec3 worldRay;void main(){worldRay=position;vec4 q=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=q.xyww;}`;
export const skyFS =
  base +
  `
varying vec3 worldRay;uniform sampler2D horizon;uniform vec2 orb,moon;uniform float sunRise;
float star(vec2 p,float k){vec2 cell=floor(p);float s=hash(cell);vec2 f=fract(p)-.17-.66*vec2(hash(cell+3.4),hash(cell-5.2));return step(k,s)*(1.-smoothstep(.0,.123,length(f)))*(.67+.33*cos(tm*1.7+55.*s));}
void main(){
 vec3 rd=normalize(worldRay);float lon=atan(rd.x,-rd.z);float elev=atan(rd.y,length(rd.xz));
 vec2 pr=vec2(lon,elev);vec2 coord=vec2(.5,.62667)+vec2(.665,-1.095)*pr;
 coord+=vec2(cameraPosition.x,(cameraPosition.y-1.36)*-1.65)*.0108;
 float y=coord.y;
 float water=smoothstep(.618,.684,y);float sky=1.-smoothstep(.476,.603,y);
 vec2 uv=coord;uv.x+=.00029*sin(uv.y*978.+tm*1.2)*water*(1.-smoothstep(.69,.76,y))+.0038*sin(.058*tm+.76)*sky;
 uv.x=.998-abs(mod(uv.x,1.996)-.998);uv.y=clamp(uv.y,.001,.999);
 vec3 c=texture2D(horizon,uv).rgb;
 float L=dot(c,vec3(.25,.58,.17));float yellow=smoothstep(-.01,.32,c.r-c.b);
 float cloudShape=smoothstep(-.201,.12,c.r-c.b)*smoothstep(.21,.77,L);
 vec3 blue=mix(vec3(.095,.34,.796),vec3(.55,.886,1.),sat((y+.048)*1.64));
 vec3 cloud=mix(vec3(.395,.53,.87),vec3(1.,.996,.94),smoothstep(.38,.91,L));
 vec3 midday=mix(blue,cloud,cloudShape);midday=mix(vec3(.04,.16,.412)+L*vec3(.346,.742,.81),midday,sky);
 float land=smoothstep(.72,.79,y);midday=mix(midday,c*vec3(.827,.986,1.137)+vec3(.024,.062,.033),land*.86);
 vec3 dusk=c;vec3 sunlight=mix(midday,dusk,gold);
 float fogHigh=sin(lon*2.-tm*.024)+sin(elev*7.+1.);vec3 grey=mix(vec3(.21,.292,.474),vec3(.808,.866,.964),L*.97+.06*fogHigh);
 grey=mix(grey,vec3(.59,.72,.869),(.20+.28*wet+.37*snow)*smoothstep(.34,.612,y)*(1.-smoothstep(.7,.99,y)));
 grey*=vec3(1.)-wet*vec3(.38,.29,.226);grey+=snow*vec3(.042,.050,.048);
 vec3 night=(vec3(.022,.029,.108)+L*vec3(.156,.235,.41))*(.88-.12*cover);
 night+=vec3(.016,.025,.08)*smoothstep(.4,.62,y);
 float town=smoothstep(.715,.753,y)*smoothstep(.73,.87,L)*smoothstep(.06,.137,c.r-c.b)*.44;
 vec2 townGrid=uv*vec2(422.,242.);vec2 cell=fract(townGrid)-.5;
 float townspark=smoothstep(.684,.756,y)*step(.39,L)*step(.727,hash(floor(townGrid)))*gau(cell*vec2(4.2,5.1));
 night+=vec3(1.,.723,.36)*(town*.65+townspark*1.37);
 vec3 col=mix(night,mix(sunlight,grey,cover),day);
 col=mix(col,mix(vec3(.017,.02,.074),mix(vec3(.07,.181,.601),vec3(.27,.36,.484),cover),day),1.-smoothstep(-.31,.02,y));
 col=mix(col,mix(vec3(.042,.072,.131),vec3(.076,.223,.244),day)+.086*noise2(pr*vec2(66.,98.)),smoothstep(.967,1.04,y));
 vec2 d=pr-orb;
 float sunVisible=(1.-cover)*sunRise;
 float cloudMask=1.-cloudShape*.52;
 float radius=length(d);float disk=1.-smoothstep(.0188,.0206,radius);
 vec3 halo=vec3(1.,.704,.259)*exp(-radius*8.8)*.86+vec3(.87,.63,.41)*exp(-radius*22.);
 float rays=exp(-abs(d.y)*732.-abs(d.x)*10.)*.84+exp(-abs(d.x+d.y)*576.-radius*31.)*.57;
 col+=sunVisible*cloudMask*(halo*.785+vec3(1.,.8,.47)*rays);col=mix(col,vec3(1.,1.,.978),sunVisible*disk);
 float sunFlux=day*(1.-cover)*smoothstep(.125,.66,gold)*(.4+.6*(1.-sunRise));
 col+=vec3(.21,.065,.017)*sunFlux*gau((pr-vec2(orb.x,.05))*vec2(2.7,6.8));
 vec2 dm=pr-moon;float starshine=(star(pr*125.,.953)*.677+star(pr*71.,.94))*(1.-.83*cloudShape)*sky;
 col+=(1.-day)*(1.-cover*.91)*vec3(.88,.963,1.)*(starshine+.29*exp(-length(dm)*16.)+.95*(1.-smoothstep(.024,.025,length(dm))));
 float shimmer=sin(uv.y*1701.+tm*1.33+2.*sin(uv.x*311.+tm*.6))*0.5+.5;
 float path=exp(-abs(lon-mix(moon.x,orb.x,day))*13.);
 float spec=water*(1.-smoothstep(.726,.790,y))*(1.-cover*.91);
 col+=spec*mix(vec3(.23,.415,.762),vec3(.98,.665,.21),day)*path*(.53+.53*shimmer+.34*smoothstep(.63,.77,L));
 col+=spec*star(pr*vec2(68.,218.),.895)*(.34+path);
 vec2 p2=pr*vec2(44.,59.);float h=hash(floor(p2));vec2 delta=fract(p2)-.5;
 float blink=pow(max(0.,cos(3.21*tm+77.*h)),4.);
 float spike=gau(delta*vec2(4.8,36.))+gau(delta*vec2(31.,4.));
 col+=spec*step(.58,h)*(.25+.85*path)*blink*spike*vec3(1.,.971,.87);
 gl_FragColor=vec4(col,1.);
}`;
