// Frame-addressable change of focus on the cut. No dissolving titles, no time-stretch.
const {createCanvas,make,sm,lim}=require('./ink'),cuts=require('./cuts.json');
const {sin,PI,abs,round}=Math;
const anchors=cuts.map(([s,,k],i)=>({i,f:round(60*s),key:k,
 // Keep the one jump-scare cut exactly on the crack. Allow longer releases towards the end.
 h:i===0||k==='shock'?0:k==='finale'?30:s>=41?12:s>=26?9:s>=14&&s<26?6:8}));
module.exports=function(can,scene){
 const ctx=can.getContext('2d'),fx=require('./effects')(make(ctx));
 const tile=createCanvas(360,640),tc=tile.getContext('2d'),soft=createCanvas(400,680),sc=soft.getContext('2d');

 function capture(){tc.drawImage(can,0,0,360,640)}
 return f=>{
  const edit=anchors.find(a=>a.h>0&&abs(a.f-f)<a.h);
  if(!edit)return scene(f);
  const {i,h,f:cut}=edit, t=f/60, u=(f-cut+h)/(2*h),mix=sm(lim((u-.095)/.81));
  // Both views sampled at the live frame. The shutter eases out at both ends.
  const v=sin(PI*u)**2, blend=f<cut?mix:1-mix;
  // The last camera move is rendered by one continuous actor, without a dissolve.
  if(edit.key==='finale'){
   const meta=scene(f);meta.transition={cut,frames:2*h,opacity:sm(u),type:'dolly'};return meta;
  }
  if(blend>.001){scene(f,f<cut?i:i-1,true);capture()}
  const info=scene(f,-1,true);
  if(blend>.001){ctx.save();ctx.globalAlpha=blend;ctx.drawImage(tile,0,0,1080,1920);ctx.restore()}
  const defocus=(h===6?2.5:h>9?4.0:3.35)*v*v;
  if(defocus>.085){
   capture();sc.clearRect(0,0,400,680);
   sc.save();sc.filter='blur('+defocus.toFixed(2)+'px)';sc.drawImage(tile,20,20);sc.restore();
   ctx.save();ctx.globalAlpha=sm(lim(v*1.48));const z=1+.031*v;
   ctx.translate(540,960);ctx.scale(z,z);ctx.drawImage(soft,20,20,360,640,-540,-960,1080,1920);ctx.restore();
  }
  fx.grade(t);fx.titles(t);info.transition={cut,frames:2*h,opacity:mix};return info;
 }
};
