#version 300 es
precision highp float;precision highp int;
in vec3 N,W,P;in vec2 U;in vec4 L;
uniform sampler2D caster;uniform vec3 key;uniform int mat,pass,mask;uniform float ink,shadowOn;out vec4 col;
const float pi=3.14159265;
float sat(float x){return clamp(x,0.,1.);}float sq(float x){return x*x;}
float band(float x,float a,float b){return smoothstep(a,b,x);}
float stroke(float d,float w){float e=max(.0001,fwidth(d)*.66);return 1.-smoothstep(w-e,w+e,abs(d));}
float spot(vec2 p,float r){return 1.-smoothstep(r-.006,r+.006,length(p));}
float hue(float v){return .5+.5*cos(v);}
vec3 eye(vec2 p){
 float r=length(p);float aa=max(.003,fwidth(r)*.62);if(r>1.+aa)discard;
 float a=atan(p.y,p.x),d=length(vec2(p.x*1.11,p.y*.90));float bottom=band(p.y,-.52,.98);
 vec3 c=mix(vec3(.339,.253,.447),vec3(.732,.639,.921),band(p.y,-.47,.42));c=mix(c,vec3(.917,.839,1.),band(p.y,.32,.99));
 float fil=(.5*sin(a*49.+r*6.)+.25*cos(a*83.-r*5.)+.25*cos(a*113.+sin(7.*a)))*band(r,.28,.49)*(1.-band(r,.75,.98));c+=fil*vec3(.118,.103,.098)*(.26+.74*bottom);
 c+=vec3(.095,.065,.114)*stroke(r-.51-.032*sin(13.*a),.022)*bottom;
 c=mix(c,vec3(.305,.188,.476),band(r,.81,.98)*.80);c=mix(c,vec3(.205,.143,.321),.78*(1.-band(d,.275,.414)));c=mix(c,vec3(.176,.138,.295),1.-band(d,.207,.267));
 c=mix(c,vec3(.324,.218,.398),.45*(1.-band(p.y,-.11,.055)));
 float cres=band(p.y,.22,.48)*stroke(length(p-vec2(.02,-.125))-.761,.028+.029*abs(sin(2.4*a)));c=mix(c,vec3(.989,.925,1.),cres*.71);
 float lo=stroke(r-.887,.015)*band(p.y,.45,.69);c+=vec3(.1,.089,.135)*lo;
 vec2 g=p*vec2(W.x<0.?-1.:1.,1.);vec2 s=g-vec2(-.47,-.075);s=mat2(.95,.31,-.31,.95)*s;
 c+=vec3(.21,.18,.28)*exp(-dot(s,s)*24.);c=mix(c,vec3(1.,.991,1.),spot(s*vec2(.91,1.3),.145));
 c=mix(c,vec3(1.),spot((g-vec2(-.27,.047))*vec2(.9,1.2),.037));c=mix(c,vec3(.999,.983,1.),spot((g-vec2(.56,.43))*vec2(1.,1.32),.081));
 c+=vec3(.16,.13,.2)*spot((g-vec2(.43,.52)),.031);c=mix(c,vec3(.966,.929,.993),band(r,1.-aa,1.+aa));return c;
}
float shadow(){vec3 q=L.xyz/L.w*.5+.5;float sh=0.;for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++)sh+=step(texture(caster,q.xy+vec2(i,j)*.00072).r+.0007,q.z);return sh*.04*shadowOn;}
float brooch(vec2 p){float m=1.;for(int i=0;i<5;i++){float a=float(i)*1.256637+1.27;vec2 q=mat2(cos(a),sin(a),-sin(a),cos(a))*p-vec2(.32,0.);q=mat2(.82,.572,-.572,.82)*q;m=min(m,abs(length(q*vec2(1.,1.6))-.46));}return m;}
void main(){
 if(pass==2){col=vec4(1.);return;}
 if(mask>0){
  if(pass==1||mat!=2){col=vec4(0.,0.,0.,1.);return;}
  float r=length(U);float x=abs(W.x)/1.83;
  col=vec4(r<.32?1.:0.,r<1.?1.:0.,x<8.93||x>34.27?1.:0.,1.);return;
 }
 if(pass==1){col=vec4(mix(vec3(.174,.139,.22),vec3(.40,.335,.483),ink),1.);return;}
 vec3 n=normalize(N);if(dot(n,normalize(-P))<0.)n=-n;float l=dot(n,normalize(vec3(-.415,.702,.585)));float fr=pow(1.-max(0.,dot(n,normalize(-P))),3.);float sp=dot(n,normalize(vec3(-.38,.81,1.45)));float lit=band(l,.09,.144),halfL=band(l,-.37,-.28);
 vec3 white=vec3(.999,.992,1.),lilac=vec3(.839,.802,.923),deep=vec3(.643,.585,.759);vec3 c=mix(mix(deep,lilac,halfL),white,lit);
 if(mat==0){float x=U.x;float threshold=1.-key.z+(W.x*key.x<0.?.31:-.32)*abs(key.x);float border=sqrt(max(.001,(.92-threshold-.48*max(0.,U.y-.78))/.76));float faceSDF=border-abs(x);float shade=1.-smoothstep(-.037,.037,faceSDF);shade=max(shade,band(U.y,.964,1.)*.22);c=mix(vec3(1.,.954,.932),vec3(.968,.823,.834),shade*.78);float blush=exp(-sq((x-.585)*4.4)-sq((U.y-.767)*17.));c=mix(c,vec3(1.,.668,.73),.30*blush);c=mix(c,vec3(.764,.68,.834),shadow()*.36);}
 else if(mat==1){c=mix(vec3(.961,.932,1.),vec3(1.,.994,.995),band(U.y,.01,.48));c-=vec3(.177,.18,.117)*(1.-band(U.y,-.34,-.145));}
 else if(mat==2)c=eye(U);
 else if(mat==3)c=mix(vec3(.184,.121,.203),vec3(.319,.218,.333),.36*abs(W.x/80.));
 else if(mat==4)c=vec3(.529,.318,.395);
 else if(mat==5)c=vec3(.868,.657,.697);
 else if(mat==6)c=vec3(.541,.373,.486);
 else if(mat==7)c=vec3(.56,.283,.321);
 else if(mat==8)c=vec3(.726,.442,.435);
 else if(mat==9||mat==10||mat==11){c=mix(mix(vec3(.816,.544,.653),vec3(.987,.81,.807),halfL),vec3(1.,.937,.91),lit);if(mat==10){float inner=sin(U.x*pi)*max(0.,cos(U.y));c=mix(c,vec3(.865,.569,.65),band(inner,.23,.42)*.9);c=mix(c,vec3(1.,.843,.826),band(inner,.88,.94)*.43);}if(mat==11)c=mix(c,vec3(1.,.96,.969),.21);c+=fr*.048;}
 else if(mat==12||mat==13){float fiber=sin(U.x*31.416+U.y*1.54);float fade=smoothstep(-.11,.0,l+.035*fiber);float high=smoothstep(.34,.427,l+.047*fiber);c=mix(mix(vec3(.637,.577,.759),vec3(.816,.777,.916),fade),vec3(.985,.977,1.),high);c+=.027*fiber*band(l,.17,.58);float gl=band(sin(12.*U.y+U.x*2.4+sin(40.*U.x)*.48),.78,.98);c+=.053*vec3(.88,.795,1.)*gl;c+=fr*.106;if(mat==13)c*=vec3(.905,.877,.976);}
 else if(mat==14||mat==15||mat==16){float sheen=pow(max(0.,sp),22.);c=mix(mix(vec3(.651,.578,.737),vec3(.867,.825,.919),halfL),vec3(.994,.982,.997),lit);c+=.08*sheen+fr*.083;
 if(mat==14){float rings=fract(8.*U.y+.35);float seam=stroke(rings-.501+.034*cos(12.566*U.x),.015);c=mix(c,vec3(.449,.396,.535),seam*.76);c-=.063*(1.-smoothstep(.46,.58,rings));c+=.073*stroke(rings-.59,.036);}
 if(mat==16){vec2 q=vec2(U.x,U.y*31.);float h=abs(fract(q.x)-.5)+abs(fract(q.y)-.5);float s=stroke(h-.5,.024);c=mix(c,vec3(.596,.492,.685),.65*s);c-=.07*band(h,.58,.96);c+=.062*stroke(h-.42,.037);}}
 else if(mat==17||mat==18||mat==19){float k=n.y*.8+n.x*.35+n.z*.55;float a=.43+.24*sin(7.*k)+.16*cos(13.*k)+.12*n.z;float b=band(k,.76,.797)-band(k,.91,.96)+band(k,-.27,-.22)-band(k,-.09,-.04);c=mix(vec3(.286,.242,.354),vec3(.954,.947,.998),sat(a));c+=.29*b+.21*fr;if(mat==18)c*=vec3(.697,.588,.941);if(mat==19)c=mix(c,vec3(.527,.469,.609),.51);}
 else if(mat==20){float g=U.y*(.29+.71*sin(pi*U.x));c=mix(vec3(.65,.566,.766),vec3(.966,.928,.994),.26+.67*g);c+=lit*.055+.057*fr;c-=.12*(1.-band(min(U.x,1.-U.x),.0,.085));}
 else if(mat==21)c=vec3(.393,.318,.477);
 else{float satin=pow(sat(sp),12.);c=mix(mix(vec3(.642,.587,.747),vec3(.832,.784,.892),halfL),vec3(.979,.969,.999),lit);c+=.046*sat(l)+fr*.089+vec3(.054,.048,.058)*satin;
 if(mat==23)c*=vec3(.854,.803,.92);
 if(mat==24){float drape=cos(14.*pi*U.x+1.42*U.y+.28*sin(4.*pi*U.x));float crest=cos(24.*pi*U.x-.82*U.y);float fold=(1.-band(drape,-.78,-.48))*.104+(1.-band(crest,-.92,-.74))*.052;c-=vec3(1.,1.14,.63)*fold*(.29+.71*band(U.y,.0,.65));float h=1.-U.y;vec2 uv=vec2(U.x*7.,h);float d=abs(fract(uv.x*2.)-.5);float wave=.016+.012*cos(uv.x*12.566);float stripe=max(stroke(h-wave-.022,.004),stroke(h-.018,.002));stripe=max(stripe,stroke(abs(h-.06)*14.+d-.42,.033));c=mix(c,vec3(.685,.611,.766),stripe*.57);vec2 q=vec2((fract(uv.x)-.5)*5.3,(h-.107)*22.);float K=brooch(q);c=mix(c,vec3(.352,.297,.433),1.-smoothstep(.094,.128,K));c=mix(c,vec3(.987,.95,1.),1.-smoothstep(.027,.058,K));c=mix(c,vec3(.593,.507,.7),stroke(abs(q.y-1.14)+abs(q.x*1.77)-.27,.061)*.85);}
 if(mat==25){c=mix(c,vec3(.976,.945,1.),.045);c-=vec3(.068,.082,.037)*(1.-band(cos(U.y*20.+U.x*2.6),-.62,-.39));}if(mat==26)c=mix(c,vec3(.774,.698,.857),.33*stroke(fract(U.x*8.)-.5,.05));if(mat==27)c*=vec3(.958,.927,.993);}
 col=vec4(c,1.);
}
