"""Decoded-image and actual-AAC audit. No mock timing or synthetic chart values."""
import os,sys,json,subprocess as sp, math, re, wave
from pathlib import Path
from fractions import Fraction as F
from concurrent.futures import ThreadPoolExecutor
import av,numpy as np
from PIL import Image, ImageDraw, ImageFont
from build import B,probe,N,command
q=B/'proof-final';q.mkdir(exist_ok=True);vid=B/'Ep01_V2_1.mp4';fps=60;sr=48000;duration=64
picks=[170,895,1136,1424,1493,2223,2809,3420]
K=[i/fps for i in picks];titles=['正脸特写 · 冰到了！','纯侧跟拍 · 冲向卧室','迎面冲镜 · 成双的袜子','迎面冲镜 · 还差小鸭','垂直俯拍 · 摆好暖脚阵','反向侧跑 · 叼回宝贝','斜侧 35° · 肚皮捂脚','正脸特写 · 飞机耳']
markers=[(2.5,'结冰'),(367/60,'舔手'),(8.95,'试冰'),(13.39,'灵光'),(16.76,'拖鞋'),(20.02,'摆正'),(24.37,'小鸭'),(27.4,'怕冷'),(34.65,'咕嘟'),(38.46,'递骨'),(42,'弦乐'),(45.85,'扑通'),(50.67,'竖耳'),(56.25,'揉耳'),(61.1,'摇尾')]
def font(size):
 paths=[os.environ.get('SC_FONT',''),'C:/Windows/Fonts/msyhbd.ttc','C:/Windows/Fonts/NotoSansSC-VF.ttf','/System/Library/Fonts/PingFang.ttc','/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc']
 for p in paths:
  if p and Path(p).exists():return ImageFont.truetype(p,size)
 raise RuntimeError('Set SC_FONT to a local Chinese font')
def tx(d,x,y,s,n=26,c='#56312d',a='lm'):d.text((x,y),s,font=font(n),fill=c,anchor=a)
def video():
 data=[];prev=None;count=0;stasis=0;worst=0;exact=0;firstBad=None;cuts=[]
 get=set(picks)|{0,N-1,2714,2809,3007,3071,3250,3331,3552,3562,3614,3750,3790}|{f+d for f in (483,1719,2712,3552) for d in (-10,-6,-3,-1,0,1,3,6,10)}|{round(t*60) for t in [.3,1.3,2.47,2.5,2.65,2.99,3.14,4.6,6.11,6.81,7.51,8.95,9.85,11.03,11.78,13.42,15.85,16.95,17.51,18.14,19.9,20.82,21.76,22.35,23.01,24.52,25.6,26.38,27.51,28.96,30.88,31.75,33.35,34.65,36.04,38.45,39.68,40.54,41.47,42.15,43,44.4,45.24,45.5,45.85,47.2,48.73,50.46,52.9,54.6,56.25,57.25,58.65,59.75,61.7,63.52]}
 for i in picks:get.update(i+j for j in [-12,-4,-1,1,4,12])
 with av.open(str(vid)) as f:
  st=f.streams.video[0];st.thread_type='AUTO';st.codec_context.thread_count=5
  for frame in f.decode(st):
   i=count;count+=1
   if frame.pts*frame.time_base!=F(i,fps):raise AssertionError((i,frame.pts,frame.time_base))
   if i in get:
    pic=frame.to_image();pic.save(q/f'{i}.jpg',quality=95,subsampling=0)
    if i in picks:pic.save(q/f'frame_{i:04}.png',compress_level=3)
   # Decode and integrate the full central region, excluding caption and end-title rows.
   l=frame.planes[0];a=np.frombuffer(l,dtype=np.uint8).reshape(-1,l.line_size)[:1920,:1080];b=a[528:1536:6,24:1056:6].astype(np.int16)
   if prev is not None:
    d=np.abs(b-prev);m=float(d.mean());stasis=stasis+1 if m<.105 else 0;worst=max(worst,stasis);exact+=int(m==0)
    if m>18:cuts.append(i)
    data.append(m)
   else:data.append(0.)
   prev=b
 assert count==N and worst<=72,(count,worst)
 return np.array(data),dict(video_frames=count,constant_frame_pts=True,analysis='decoded Y, x=24:1056 y=528:1536 every sixth pixel. MAD < 0.105/255',longest_near_static_frames=worst,exact_repeated_samples=exact,large_changes=cuts)
def pcm(path):
 z=sp.check_output(['ffmpeg','-v','error','-xerror','-i',str(path),'-map','0:a:0','-vn','-ar','48000','-ac','1','-f','f32le','-']);return np.frombuffer(z,dtype='<f4')
def audio():
 snd=pcm(vid);ref=pcm(B/'mix.wav');assert len(ref)==duration*sr and 0<=len(snd)-len(ref)<1024
 count=len(snd);snd=snd[:len(ref)];stems=[pcm(B/(n+'.wav'))[:len(ref)] for n in ['music','foley']];records=[]
 for t,name in markers:
  i=round(t*sr);sz=32768;arr=ref[i-8192:i-8192+sz].astype(float);s=snd[i-8192:i-8192+sz].astype(float)
  cc=np.fft.irfft(np.conj(np.fft.rfft(arr))*np.fft.rfft(s));lag=int(np.argmax(cc));lag=lag if lag<=sz//2 else lag-sz
  r=float(cc.max()/np.sqrt((s@s)*(arr@arr)+1e-25));records.append(dict(at=t,event=name,offset_samples=lag,correlation=round(r,5)));assert lag==0 and r>.86,records[-1]
 lr=sp.run(['ffmpeg','-v','info','-nostats','-i',str(vid),'-vn','-af','ebur128=peak=true:framelog=verbose','-f','null','-'],stderr=sp.PIPE,check=True).stderr.decode('utf-8','replace');tail=lr.split('Summary:')[-1];print(tail,flush=True);lufs=float(re.search(r'I:\s*([-\d.]+) LUFS',tail)[1]);pk=float(re.search(r'Peak:\s*([-\d.]+) dBFS',tail)[1]);assert pk<0
 return [snd]+stems,dict(decoded_audio_samples=count,master_samples=len(ref),lufs=lufs,true_peak_dbtp=pk,aac_vs_master=records)
def rendergraph(tracks,motion,report):
 W,H=2100,1250;im=Image.new('RGB',(W,H),'#fff7e6');d=ImageDraw.Draw(im);left,right=185,2032
 tx(d,70,77,'摇尾巴日记   /   EP.01     全部借给你',47);tx(d,2030,79,'V2.1  导演剪辑版  ·  声画核验',29,'#915338','rm');tx(d,73,152,'64 秒   /   3,840 帧   /   60 fps    ·    48 kHz 双声道    ·    解码后实测',27,'#a05a3c');
 x=lambda t:round(left+(right-left)*t/64)
 for t in range(0,65,4):
  xx=x(t);d.line((xx,251,xx,1057),fill='#ead8bd',width=2);tx(d,xx,1092,f'{t//60:02d}:{t%60:02d}',20,'#79504a','mm')
 for j,(t,name) in enumerate(markers):
  xx=x(t);tx(d,xx,211,name,23,'#a15535','mm');d.line((xx,236,xx,1044),fill='#d4a572',width=2);d.ellipse((xx-5,232,xx+5,242),fill='#ca7650')
 for i,(ar,co,na) in enumerate(zip(tracks+ [motion],['#236765','#bc6740','#8d5773','#3b6884'],['成片混音','钢琴配乐','动作音效','画面变化'])):
  cy=344+195*i;tx(d,32,cy,na,26,co);d.line((left,cy,right,cy),fill='#dcc5ab',width=1)
  if i<3:
   mx=max(float(abs(ar).max()),1e-7);s=79/mx;bins=np.linspace(0,len(ar),right-left+1,dtype=int)
   for j in range(len(bins)-1):
    sample=ar[bins[j]:bins[j+1]];d.line((j+left,cy-float(sample.max())*s,j+left,cy-float(sample.min())*s),fill=co)
  else:
   edges=np.linspace(0,len(ar),right-left+1,dtype=int)
   for j in range(len(edges)-1):d.line((left+j,cy+45,left+j,cy+45-min(141,float(np.log1p(ar[edges[j]:edges[j+1]].max()))*39)),fill=co)
 for t in K:
  xx=x(t);d.polygon([(xx-8,1044),(xx+8,1044),(xx,1030)],fill='#cc5432')
 d.rounded_rectangle((61,1139,2037,1214),radius=21,fill='#f4e4ca');sync=report['aac_vs_master'];tx(d,84,1176,f"响度 {report['lufs']:.1f} LUFS    ·    真峰值 {report['true_peak_dbtp']:.1f} dBTP    ·    {len(sync)} 个混音对照窗最大偏移 {max(abs(x['offset_samples']) for x in sync)} 采样    ·    波形各自归一化，画面为相邻帧亮度差",25)
 im.save(q/'08_waveform.png')
def board():
 out=Image.new('RGB',(1800,1872),'#fcf1dc');d=ImageDraw.Draw(out)
 tx(d,48,69,'摇尾巴日记   /   EP.01    全部借给你',46)
 tx(d,1752,70,'V2.1   导演剪辑版',33,'#964627','rm')
 tx(d,51,133,'成片关键帧     ·     00:00:00  =  分 : 秒 : 帧',23,'#995b40');tx(d,1752,132,'1080 × 1920     /     60 fps     /     64 秒     /     39 镜',24,'#995b40','rm')
 for j,f in enumerate(picks):
  x=45+(j%4)*432;y=187+(j//4)*840;img=Image.open(q/f'frame_{f:04}.png').resize((414,736),Image.Resampling.LANCZOS)
  mask=Image.new('L',img.size);ImageDraw.Draw(mask).rounded_rectangle((0,0,413,735),radius=16,fill=255);out.paste(img,(x,y),mask)
  tx(d,x+1,y+777,f'{f//3600:02d}:{f//60%60:02d}:{f%60:02d}',23,'#aa5030');tx(d,x+411,y+777,titles[j],24,'#50302b','rm')
 out.save(q/'contact.jpg',quality=96,subsampling=0)

def audit_shots(pins):
 cuts=json.loads(Path('cuts.json').read_text(encoding='utf8'))
 actual=[[i/60,z['camera'],z['key']] for i,z in enumerate(pins) if i==0 or pins[i-1]['key']!=z['key']]
 assert actual==cuts and len(cuts)==39 and all(a[1]!=b[1] for a,b in zip(cuts,cuts[1:]))
 assert 'head' in pins[0] and 'head' in pins[18] and pins[150]['key']=='shock'
 assert sum(key=='lick' for _,_,key in cuts)==1
 group=lambda k:[z for z in pins if z['key']==k]
 assert all(z['turn']==0 and 1.7<=z['zoom']<=2.1 and abs(z['head'][0]-540)<60 for k in ('shock','breath','pet') for z in group(k))
 assert all(z['turn']==1 and z['profile'] for z in pins if z['camera']=='side')
 assert all(z['angle']==35 for z in group('settle'))
 for k in ('socks','duck'):
  s=group(k);assert s[-1]['size']>2*s[0]['size'] and all(z['turn']==0 for z in s)
 montage=round(group('nod')[0]['t']-group('fetch')[0]['t'],3);assert montage<=12
 cues=json.loads((B/'cues.json').read_text(encoding='utf8'));starts={c['sample'] for c in cues}
 assert all(round(t*sr) in starts for t,name in markers)
 assert sum('湿舌' in c['cue'] for c in cues)==3
 slots=[c for c in cues if 'slot' in c];assert all(c['sample']==800*c['frame'] for c in slots)
 assert {c['slot'] for c in slots}=={'bark','sniff','pant','whine','snore'}
 trans={z['transition']['cut']:z['transition']['frames'] for z in pins if 'transition' in z}
 assert len(trans)==len(cuts)-2 and 150 not in trans and trans[3552]>=24
 return dict(eased_cuts=trans,shots=len(cuts),consecutive_same_camera=0,ice_frame=150,montage_seconds=montage,cues=len(cues),dog_cues=len(slots),dog_sources={c['slot']:c['source'] for c in slots})
def main():
 st=probe(vid);assert len(st)==2;v,a=st;assert v['codec_name']=='h264' and v['width']==1080 and v['height']==1920 and v['avg_frame_rate']=='60/1' and v['pix_fmt']=='yuv420p' and a['channels']==2 and int(a['sample_rate'])==48000
 for s in st:assert abs(float(s['duration'])-duration)<1/60 and float(s['start_time'])==0
 with ThreadPoolExecutor(max_workers=2) as pool:
  f=pool.submit(video);g=pool.submit(audio);motion,m=f.result();tracks,a=g.result()
 pins=json.loads((B/'landmarks.json').read_text());assert len(pins)==N;chin=max((z['chin'],z['t']) for z in pins if z and 'head' in z and z['os'] and 0<z['head'][0]<1080);assert chin[0]<1580
 report=dict(streams=st,**m,**a,**audit_shots(pins),caption_chin_y_max=chin[0],caption_top_y=1610,keyframes=dict(zip(titles,picks)));rendergraph(tracks,motion,report);board();(q/'audit.json').write_text(json.dumps(report,indent=2,ensure_ascii=False),encoding='utf8');print(json.dumps(report,ensure_ascii=False),flush=True)
if __name__=='__main__':main()