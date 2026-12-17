// node film.js proof [seconds ...]  |  node --expose-gc film.js block START_FRAME END_FRAME OUTPUT.mp4
'use strict';const fs=require('fs'),path=require('path'),{spawn}=require('child_process'),{once}=require('events'),{createCanvas,make}=require('./ink');
const mode=process.argv[2], args=process.argv.slice(3),video=mode==='block',W=video||mode==='key'?1080:432,H=W*16/9,fps=60;
const can=createCanvas(W,H),ctx=can.getContext('2d');ctx.scale(W/1080,W/1080);const draw=require('./edit')(can,require('./story')(make(ctx)));
fs.mkdirSync('build/V2',{recursive:true});
async function main(){
if(!video){let samples=args.length?args.map(Number):require('./cuts.json').map(([s],i,cuts)=>(s+(cuts[i+1]?.[0]||64))/2);
fs.mkdirSync('build/V2/proof',{recursive:true});let metrics=[];for(let t of samples){let f=Math.round(t*fps),pin=draw(f);metrics.push(pin);fs.writeFileSync(`build/V2/proof/${f}.jpg`,can.toBuffer('image/jpeg',96))}fs.writeFileSync('build/V2/poses.json',JSON.stringify(metrics));return}
let a=+args[0],b=+args[1],out=args[2];if(!(a>=0&&a<b&&b<=3840))throw Error('bad span');
let opts=['-v','error','-y','-f','rawvideo','-pix_fmt','rgba','-s','1080x1920','-framerate','60','-i','pipe:0','-an','-vf','scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p','-c:v','libx264','-threads','4','-preset','veryfast','-crf','16','-bf','0','-g','120','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-video_track_timescale','60000','-movflags','+faststart',out];
const enc=spawn('ffmpeg',opts,{stdio:['pipe','ignore','inherit']}),ended=once(enc,'exit');const begin=Date.now();let metrics=[];
for(let f=a;f<b;f++){let pin=draw(f);metrics.push(pin);const rgba=ctx.getImageData(0,0,W,H).data;if(rgba.length!==W*H*4)throw Error('bad frame');
 if(!enc.stdin.write(Buffer.from(rgba.buffer,rgba.byteOffset,rgba.byteLength)))await once(enc.stdin,'drain');
 if(f%16===0){await new Promise(r=>setImmediate(r));global.gc?.()}
}enc.stdin.end();if((await ended)[0])throw Error('encoder failed');fs.writeFileSync(out+'.json',JSON.stringify(metrics));console.log(a,b,((Date.now()-begin)/1e3).toFixed(2)+'s',(process.memoryUsage().rss/1048576).toFixed(1)+' MiB');
}main().catch(e=>{console.error(e);process.exit(1)});