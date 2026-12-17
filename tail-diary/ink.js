'use strict';
// Native 2D Canvas vector vocabulary. All measurements in 1080 x 1920 design units.
const {createCanvas,Path2D,GlobalFonts}=require('@napi-rs/canvas');
const {sin,cos,PI,abs,sqrt,min,max,floor}=Math;const tau=PI*2;
const lim=(x,a=0,b=1)=>max(a,min(x,b)),mix=(a,b,u)=>a+(b-a)*u,sm=u=>(u=lim(u),u*u*(3-2*u)),e=(t,a,b)=>sm((t-a)/(b-a)),bell=(t,x,d)=>Math.exp(-(((t-x)/d)**2)),win=(t,a,b,f=.24)=>e(t,a,a+f)*e(t,b,b-f),frac=x=>x-floor(x);
function at(t,...p){for(let i=2;i<p.length;i+=2)if(t<=p[i])return mix(p[i-1],p[i+1],e(t,p[i-2],p[i]));return p[p.length-1]}
const rand=i=>frac(sin(i*312.131+284.7)*9333.173);
function make(ctx){let c=ctx;c.lineJoin='round';c.lineCap='round';
function grp(x,y,s,a,fn,ys=s){c.save();c.translate(x,y);c.rotate(a);c.scale(s,ys);fn();c.restore()}
function flip(x,y,s,a,fn){grp(x,y,-s,a,fn,s)}
function style(p,f,b,w=3){if(f){c.fillStyle=f;c.fill(p)}if(b){c.strokeStyle=b;c.lineWidth=w;c.stroke(p)}}
function P(d,f,b,w){style(new Path2D(d),f,b,w)}function L(d,b,w){P(d,null,b,w)}
function O(x,y,w,h,f,b,l){let p=new Path2D();p.ellipse(x,y,w,h,0,0,Math.PI*2);style(p,f,b,l)}
function R(x,y,w,h,f){c.fillStyle=f;c.fillRect(x,y,w,h)}
function clip(d,fn){c.save();c.clip(new Path2D(d));fn();c.restore()}
function stops(g,arr){arr.forEach((q,i)=>g.addColorStop(Array.isArray(q)?q[0]:i/(arr.length-1),Array.isArray(q)?q[1]:q));return g}
function G(x,y,xx,yy,...a){return stops(c.createLinearGradient(x,y,xx,yy),a)}function V(y,yy,...a){return G(0,y,0,yy,...a)}function A(x,y,r,...a){return stops(c.createRadialGradient(x,y,0,x,y,r),a)}
function bloom(x,y,r,rgb,ac='6f'){O(x,y,r,r,A(x,y,r,rgb+ac,rgb+'00'))}function spark(x,y,d,f,a=0){grp(x,y,d,a,()=>P('M0 -1 C.06 -.32 .17 -.16 .78 0 C.17 .12 .07 .3 0 1 C-.07 .29 -.21 .11 -.78 0 C-.17 -.13 -.06 -.27 0 -1Z',f))}
function clippedEllipse(x,y,w,h,fn){c.save();c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.clip();fn();c.restore()}

function fade(a,fn){if(a<=.001)return;c.save();c.globalAlpha*=lim(a);fn();c.restore()}
function rr(x,y,w,h,r,col,edge,l=3){c.beginPath();c.roundRect(x,y,w,h,r);if(col){c.fillStyle=col;c.fill()}if(edge){c.strokeStyle=edge;c.lineWidth=l;c.stroke()}}
function shadow(x,y,w,h,col='#5d2738',q=.56){fade(q,()=>grp(x,y,w,0,()=>O(0,0,1,1,A(0,0,1,col+'ef',col+'a2',col+'00')),h))}
function dash(d,b,w,a=10,g=11){c.save();c.setLineDash([a,g]);L(d,b,w);c.restore()}
function label(s,x,y,n,f,b,w=4,font='Noto Sans SC',weight=800,align='center'){c.save();c.font=`${weight} ${n}px "${font}"`;c.textAlign=align;c.textBaseline='middle';if(b){c.lineWidth=w;c.strokeStyle=b;c.strokeText(s,x,y)}c.fillStyle=f;c.fillText(s,x,y);c.restore()}
function heart(x,y,r,col='#fa6170',a=0){grp(x,y,r,a,()=>{P('M0 .95 C-.2 .71 -1.12 .16 -.98 -.46 Q-.7 -1.24 0 -.55 Q.68 -1.23 .98 -.48 C1.16 .08 .3 .8 0 .95Z',col,'#fff4d9',.095);O(-.55,-.4,.13,.085,'#fff5ce')})}
function pad(x,y,r,col,a=0){grp(x,y,r,a,()=>{P('M-.57 .1 Q-.03 -.72 .57 .1 C1.18 .92 .41 .98 0 .8 C-.37 .96 -1.2 .86 -.57 .1Z',col);for(let i=0;i<4;i++)O((i-1.5)*.53,i===1||i===2?-.7:-.35,.2,.286,col)})}
return {c,grp,flip,style,P,L,O,R,clip,G,V,A,bloom,spark,clippedEllipse,fade,rr,shadow,dash,label,heart,pad}}
module.exports={make,createCanvas,Path2D,GlobalFonts,sin,cos,PI,tau,abs,sqrt,min,max,floor,lim,mix,sm,e,bell,win,frac,at,rand};
