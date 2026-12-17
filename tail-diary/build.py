"""Reproducible frame-addressed build. Run in this folder with Python 3.11+ and Node 20+."""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import hashlib, subprocess as sp, json, os, sys, tempfile
ROOT=Path(__file__).resolve().parent
os.chdir(ROOT)
B=ROOT/'build'/'V2';B.mkdir(parents=True,exist_ok=True);N=64*60;BLOCK=240
SOURCES=['edit.js','story.js','dahuang.js','ink.js','film.js','effects.js','room.js','props.js','package-lock.json','cuts.json','os.json']
def command(*cmd):sp.run(list(map(str,cmd)),check=True)
def probe(p,count=False):
 args=['ffprobe','-v','error']+(['-count_frames'] if count else [])+['-show_entries','stream=codec_type,codec_name,width,height,avg_frame_rate,duration,start_time,nb_frames,nb_read_frames,pix_fmt,time_base,sample_rate,channels','-of','json',str(p)]
 return json.loads(sp.check_output(args))['streams']
def visual():
 ver=hashlib.sha256(b''.join(Path(f).read_bytes() for f in SOURCES)).hexdigest()[:14];cache=B/ver;cache.mkdir(exist_ok=True)
 def block(a):
  b=min(N,a+BLOCK);dest=cache/f'v{a:04}.mp4';tmp=dest.with_suffix('.tmp.mp4');m=dest.with_suffix('.json')
  if not dest.exists() or not m.exists() or int(probe(dest)[0]['nb_frames'])!=b-a:
   command('node','--expose-gc','film.js','block',a,b,tmp)
   v=probe(tmp,True)[0];assert int(v['nb_read_frames'])==b-a and v['avg_frame_rate']=='60/1' and v['width']==1080 and v['height']==1920,v
   tmp.replace(dest);Path(str(tmp)+'.json').replace(m)
  return dest,b-a,json.loads(m.read_text())
 with ThreadPoolExecutor(max_workers=int(os.getenv('WORKERS','4'))) as pool:chunks=list(pool.map(block,range(0,N,BLOCK)))
 poses=[p for _,_,pack in chunks for p in pack];assert len(poses)==N
 (B/'landmarks.json').write_text(json.dumps(poses));summary=[(i,z['chin']) for i,z in enumerate(poses) if z and 'head' in z and z['os'] and z['head'][0]>0 and z['head'][0]<1080]
 print('Maximum chin with captions',max(summary,key=lambda x:x[1]),'caption top = 1610',flush=True)
 assert max(y for x,y in summary)<1580
 with (B/'concat.ffconcat').open('w',encoding='ascii') as f:
  f.write('ffconcat version 1.0\n');
  for dest,n,_ in chunks:f.write(f'file {dest.relative_to(B).as_posix()}\nduration {n/60:.10f}\n')
 command('ffmpeg','-y','-v','error','-f','concat','-safe','1','-i',B/'concat.ffconcat','-c:v','copy','-an','-video_track_timescale','60000','-movflags','+faststart',B/'silent.mp4')
 v=probe(B/'silent.mp4')[0];assert int(v['nb_frames'])==N and abs(float(v['duration'])-64)<.001;print(v,flush=True)
def mux():
 target=B/'Ep01_V2_1.mp4';final=B/'.next.mp4';source=B/'silent.mp4'
 if not source.is_file():source=target
 if not source.is_file():raise SystemExit('No V2 video cache. Run python build.py first.')
 command('ffmpeg','-v','error','-y','-i',source,'-i',B/'mix.wav','-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','256k','-ar','48000','-video_track_timescale','60000','-metadata','title=摇尾巴日记 Ep.01 · 全部借给你 / V2.1 导演剪辑版','-metadata','artist=摇尾巴日记','-movflags','+faststart',final)
 v,a=probe(final);print(v,a,flush=True)
 assert (v['width'],v['height'],v['avg_frame_rate'],int(v['nb_frames']))==(1080,1920,'60/1',N)
 assert a['sample_rate']=='48000' and a['channels']==2 and all(float(i['start_time'])==0 and float(i['duration'])==64 for i in [v,a])
 final.replace(target);print(target,flush=True)
if __name__=='__main__':
 mode=sys.argv[1] if len(sys.argv)>1 else 'all'
 if mode not in ('all','video','audio','remix','mux','check'):raise SystemExit('Usage: python build.py [all|video|audio|remix|mux|check]')
 if mode=='remix':command(sys.executable,'sound.py','--quick')
 if mode in ('all','video'):visual()
 if mode in ('all','audio'):command(sys.executable,'sound.py')
 if mode in ('all','mux','remix'):mux()
 if mode in ('all','check'):command(sys.executable,'verify.py')