# -*- coding: utf-8 -*-
"""Dahuang V2. Original music: edit on bar lines. Optional WAV cues replace only their own voice.
The short remix path reuses locked picture and non-dog beds, not old dog sounds.
"""
import os, hashlib, tempfile, time, sys
from pathlib import Path
import json, math, re, subprocess
import numpy as np
import soundfile as sf

HOME = Path(__file__).resolve().parent
OUT = HOME / 'build' / 'V2'
OUT.mkdir(parents=True,exist_ok=True)
SRC=HOME/'audio_src'
ORIG=HOME/'build'/'music.wav'
SR, LEN = 48000, 64
N = SR * LEN
TAU = 2 * np.pi
sin, exp, sqrt = np.sin, np.exp, np.sqrt
rng = np.random.default_rng(211224)
rand = rng.uniform
music, fx = [np.zeros((N, 2), dtype=np.float32) for _ in range(2)]
cues = []


def mark(start, end, name, bus='foley'):
    cues.append(dict(start=round(start, 5), end=round(end, 5), stem=bus, cue=name))


def sec(d):
    return np.arange(round(d*SR)) / SR


def amp(db): return 10**(db/20)
def unit(x): return x / (sqrt(np.mean(x*x))+1e-12)
def ramp(x): return np.minimum(1., np.maximum(0., x))


def edge(t, a=.002, r=.004):
    return ramp(t/a) * ramp((t[-1]-t)/r)


def curve(t, v):
    return np.interp(t, np.linspace(0, t[-1], len(v)), v)


def osc(hz, phase=0.):
    return sin(TAU/SR*np.cumsum(hz) + phase)


def flutter(t, speed):
    return curve(t, rng.normal(size=max(3, round(t[-1]*speed)+1)))


def band(x, low, high, power=2.):
    n = 1 << (len(x)-1).bit_length()
    f = np.fft.rfftfreq(n, 1/SR)
    g = (1+(f/high)**(2*power))**-.5
    if low: g *= (1+(low/(f+.0001))**(2*power))**-.5
    return np.fft.irfft(np.fft.rfft(x, n)*g, n)[:len(x)]


def noise(t, low, high, power=2.):
    return unit(band(rng.normal(size=len(t)), low, high, power))


def put(track, at, x, g=1, pan=0):
    i = round(at*SR)
    k = min(len(x), N-i)
    if k < 1: return
    if np.ndim(pan): pan = pan[:k]
    track[i:i+k,0] += x[:k]*(g*sqrt(.5-.5*pan))
    track[i:i+k,1] += x[:k]*(g*sqrt(.5+.5*pan))


# 6/8, 32 bars of 2.75s. In the melody notation 0..6 marks eighths in a bar;
# a plus is an accent, a dash a feathered answer. The original four-note cell
# D–F#–E–A is shortened, inverted and finally opened out an octave at the hug.
BAR = 2.75
BEAT = BAR/6
PITCH = {'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}


def midi(n):
    if type(n) is int: return n
    return (int(n[-1])+1)*12 + PITCH[n[0]] + n.count('#') - n.count('b')


def hz(n): return 440*2**((midi(n)-69)/12)
def chamber(track, rt, amount, delay):
    t = sec(rt*1.09)
    m = 1 << (len(t)-1).bit_length()
    for c in (0,1):
        ir = (noise(t,145,5500)*exp(-t*11/rt)+noise(t,125,2150)*exp(-t*6.91/rt))
        ir *= ramp((t-delay)/(.026*rt))*edge(t,.001,.06)
        ir *= .84/sqrt(np.sum(ir**2))
        for j,a in enumerate([.28,-.21,.17,.17,-.13,.12,-.10,.09]):
            ir[round((delay+(.002+.006*j+rand(0,.004))*rt)*SR)] += a
        irspec = np.fft.rfft(ir,2*m)
        wet = np.zeros(N+m,np.float32)
        for i in range(0,N,m):
            x=track[i:i+m,c]*.76+track[i:i+m,1-c]*.24
            y=np.fft.irfft(np.fft.rfft(x,2*m)*irspec,2*m)
            wet[i:i+m+len(x)]+=y[:m+len(x)]
        if c==0: left=wet[:N]
        else:
            track[:,0]+=amount*left
            track[:,1]+=amount*wet[:N]


def dbscan(track):
    cmd=['ffmpeg','-nostdin','-hide_banner','-nostats','-f','f32le','-ar',str(SR),'-ac','2','-i','pipe:0',
         '-af','ebur128=peak=true:framelog=quiet','-f','null','-']
    raw = subprocess.run(cmd,input=track.astype('<f4',copy=False).tobytes(),stderr=subprocess.PIPE,check=True)
    report=raw.stderr.decode('utf-8',errors='replace').split('Summary:')[-1]
    return tuple(float(re.search(k+r':\s+([-0-9.]+)',report)[1]) for k in ('I','Peak','LRA'))


def bus_limiter(g):
    # Stereo-linked. One shared automation curve, so exported stems null
    # against the print. 1ms local peaks, anticipatory attack, 82ms release.
    signal = np.maximum.reduce([np.max(abs(x),axis=1) for x in (music,fx,music+fx)])
    p=signal.reshape(-1,48).max(axis=1)*g
    strength=np.maximum(0,20*np.log10(np.maximum(1e-8,p))+1.85)
    duck = np.zeros_like(strength)
    pad=np.pad(strength,(95,20))
    for i in range(-92,15):
        duck=np.maximum(duck,pad[95+i:95+i+len(p)]*min(1,(i+92)/82,(15-i)/10))
    duck=np.convolve(duck,np.hanning(9)/4,'same')
    print('Peak control, maximum dB:',round(float(duck.max()),2),flush=True)
    return (g*amp(-np.interp(np.arange(N),np.arange(len(duck))*48+23.5,duck))).astype('f')[:,None]



# FOLEY -----------------------------------------------------------------------
# Levels are dB relative to a full-scale sine peak (reference amplitude 1),
# metered as maximum 50ms energy, not per-sample normalisation. This keeps a
# small hard claw, a velvety rub and a sustained vowel on predictable planes.
def spot(at,x,db,pan=0):
    x = x-np.mean(x)
    x[:16] *= np.linspace(0,1,16)
    x[-16:] *= np.linspace(1,0,16)
    k = min(len(x),2400)
    y = np.cumsum(np.r_[0.,x*x])
    level = sqrt(np.max(y[k:]-y[:-k])/k)
    put(fx,at,x,amp(db)/(level+1e-12),pan)


def ticks(t, f, ratios, weights, decay):
    x=np.zeros_like(t)
    for i,(r,w) in enumerate(zip(ratios,weights)):
        x+=w*sin(TAU*t*f*r*rand(.986,1.014)+rand(-.5,.5))*exp(-t*(1+.22*i)/decay)
    return x


def tap(at,db,pan=0,f=138,soft=.5,length=.20):
    t=sec(length)
    tone=osc(f*(1+.62*exp(-t*94)))+.5*osc(f*1.57*(1+.45*exp(-t*117)))
    dull=noise(t,95,480)*.65+noise(t,260,1300)*.4
    hit=noise(t,900,4800)*.49*exp(-t*112)*(1.4-soft)
    x=(tone*.63+dull)*exp(-t*5.9/length)+hit
    spot(at,x*edge(t,.0008+.007*soft,.011),db,pan)


def click(at,db,pan,f=1090,decay=.014):
    t=sec(5.5*decay)
    w=ticks(t,f,[1,1.69,2.74,3.14],[1,.62,.45,.27],decay)
    w+=.8*noise(t,670,4900)*exp(-t*1.8/decay)
    spot(at,w*edge(t,.00055,.005),db,pan)


def brush(at,d,db,pan,lo=270,hi=3300,grit=.3,shape=(0,.95,.6,0)):
    t=sec(d)
    body=noise(t,lo,hi)+.26*noise(t,hi*.6,min(11600,hi*2))
    grain=ramp(.76+.14*flutter(t,38)+grit*flutter(t,170))
    spot(at,body*edge(t)*grain*curve(t,shape),db,pan)


def breeze(at,d,db,pan,shape=(0,.47,1,.34,0),mouth=1.):
    t=sec(d)
    a=ramp(curve(t,shape)*(.92+.08*flutter(t,33)))
    x=(noise(t,105,470)*.69+noise(t,370*mouth,730*mouth,4)+
       noise(t,900*mouth,1370*mouth,5)*.63+noise(t,2300,6200)*.24)
    spot(at,x*edge(t)*a,db,pan)


def run_paws(a,b,left,right,name,rate=.119,db=-19.3,spin=False,carry=False):
    mark(a,b,name)
    # Unequal fore/hind pairs with an air gap. The nail catches a few ms
    # before each pad, with room tone and a fuzzy brushed layer behind it.
    n=max(3,round((b-a)/rate))
    positions=np.cumsum([0]+[rand(.91,1.09)*[.74,1.18,.79,1.29][i%4] for i in range(n-1)])
    for j,v in enumerate(positions/positions[-1]):
        s=a+(b-a-.096)*v
        pan=.22+.46*sin(v*TAU*2.63) if spin else left+v*(right-left)
        pan+=.032*(-1)**j
        depth=abs(pan)*6
        gain=db+rand(-1.25,1.25)+[0,-1.8,.4,-2.65][j%4]-depth
        tap(s,gain,pan,rand(154,218),rand(.2,.57),rand(.109,.154))
        click(s+rand(0,.009),gain-6.9,pan,rand(950,1560),rand(.008,.016))
        if j%3!=1: click(s+rand(.014,.024),gain-10,pan,rand(1270,1990),.011)
        if j%2==0: brush(s,.122,gain-10,pan,425,2300)
        if carry and j%3==1: brush(s+.012,.17,gain-5,pan,147,1800,.4)
        if spin and j%6==2: brush(s,.19,gain-3,pan,775,3800,.37)


def bubble(at,db,pan,f0,f1,d):
    # Water cavity with a quick pitch fold at release.
    t=sec(d)
    hz0=f0*(f1/f0)**((t/d)**1.39)*(1+.024*flutter(t,125))
    x=osc(hz0)+.32*osc(hz0*2.03)+.19*noise(t,650,2600)
    spot(at,x*edge(t,.0016,.004)*exp(-t*2.6/d),db,pan)


def sniff(at,db=-18.6,pan=.16,d=.228):
    mark(at,at+d,'鼻尖 · 嗤')
    t=sec(d)
    x=curve(t,[.22,.5,.7,.94,1,.7,0])
    air=noise(t,415,920,4)*x+noise(t,1370,2400,4)+noise(t,2750,6250)*(.34+.5*x)
    shape=curve(t,[0,.12,.41,.95,.91,1,.28,.16,0])*(1+.11*flutter(t,130))
    spot(at,air*edge(t)*shape,db,pan)
    bubble(at+.012,db-8,pan,750,1420,.058)
    brush(at+d*.72,.078,db-6,pan,180,800,.54)


def lick(at,pan,db=-16.1):
    mark(at,at+.332,'湿舌 · 吧唧')
    u=rand(.91,1.06)
    tap(at,db-5,pan,232*u,.46,.091)
    # A low suction cavity opens on contact. Irregular little rising droplets
    # follow the tongue; the broad final lip smack closes it again.
    bubble(at+.008,db-3,pan,690*u,310*u,.099)
    brush(at+.018,.212,db-3,pan,460,2350,.53,(.22,1,.54,.86,.4,0))
    for j in range(11):
        s=rand(.02,.21)
        f=rand(520,1900)
        bubble(at+s,db-rand(9,16),pan+rand(-.06,.06),f,rand(1.13,2.23)*f,rand(.012,.042))
    bubble(at+.124,db-3,pan,405*u,1050*u,.102)
    slap=at+rand(.196,.225)
    click(slap,db-5,pan,1650*u,.008)
    brush(slap,.083,db-3,pan,580,5200,.45,(0,1,.41,.26,0))
    bubble(slap+.011,db-6,pan,1030*u,2020*u,.037)


def shatter(at,pan,db=-15.6):
    mark(at,at+.68,'结冰 · 裂纹与冰晶')
    tap(at,db-.5,pan,211,.1,.23)
    for j,s in enumerate([0,.023,.048,.082,.11,.151,.195,.26,.342]):
        p=pan+rand(-.24,.24)
        click(at+s,db-1.7-j*1.42,p,rand(830,1800),rand(.01,.023))
        t=sec(.095)
        spot(at+s,noise(t,1700,7800)*exp(-t*90)*edge(t,.0008,.004),db-5-j*1.34,p)
    for j,f in enumerate([1479,2217,2959,3520,4435,2637,3951,2349,3136]):
        t=sec(.37)
        x=ticks(t,f,[1,1.48,2.33],[1,.31,.18],rand(.044,.098))
        spot(at+.046+rand(0,.285),x*edge(t,.001,.064),db-rand(9.5,15.3),pan+rand(-.38,.38))


def chime(at,notes,label,db=-20):
    mark(at,at+1.04,label)
    for j,k in enumerate(notes):
        t=sec(1.0)
        x=ticks(t,hz(k),[1,2.003,3.02,4.13],[1,.38,.13,.06],.25)
        spot(at+j*.078,x*edge(t,.004,.18),db-.9*j,-.05+j*.12)


def muzzle(at,d,pitches,shape,db,pan,kind):
    # Periodic glottis with independent pitch perturbation, chest/subharmonic
    # rasp and moving nasal/oral resonances. The whine breaks into head voice.
    bark=kind=='bark'
    mark(at,at+d,{'bark':'惊跳 · 汪？！','whine':'哼唧呜 · 长鼻音','yip':'歪头 · 疑问鼻音','sad':'失落 · 低呜'}[kind])
    t=sec(d)
    env=curve(t,shape)*edge(t,.004,.018)
    trem=sin(TAU*(5.35*t+.08*sin(12*t))+.14*flutter(t,4))
    pitch=curve(t,pitches)*(1+.016*trem+.015*flutter(t,31)+(.023 if bark else .007)*flutter(t,550))
    phase=np.cumsum(TAU/SR*pitch)
    opening=curve(t,[.12,.93,1,.75,.38,.1,.04]) if bark else curve(t,[.14,.67,.55,.35,.26,.42,.12])
    x=np.zeros_like(t)
    for k in range(1,17):
        h=k*pitch
        gain=(.64*(k==1)+.85*exp(-((h-510-460*opening)/355)**2)+
              .6*exp(-((h-1510-255*opening)/352)**2)+.29*exp(-((h-3230)/610)**2))
        x+=gain*(1 if bark else k**(-.69))*sin(k*phase+.18*k**1.3)
    x=unit(x)*(.93+.07*trem)
    x+=unit(sin(.5*phase)+.36*sin(1.5*phase))*(.3 if bark else .085)*(1+.32*flutter(t,44))
    rasp=.32*noise(t,430,1860)+.175*noise(t,1650,5300)
    x+=rasp*(1 if bark else .29)
    x=np.tanh((1.03 if bark else .61)*x)*(1+(.25 if bark else .073)*flutter(t,105))
    spot(at,band(x*env,155,6100)*edge(t),db,pan)
    breeze(at,d*.93,db-(7 if bark else 13),pan,(.1,1,.54,.22,0),1.3)


def snore(at,d,db):
    t=sec(d)
    ph=np.cumsum(TAU/SR*curve(t,[33,42,46,41,37,25])*(1+.1*flutter(t,44)))
    flap=((1+sin(ph))*.5)**2
    tone=osc(curve(t,[129,154,146,127,110])*(1+.026*flutter(t,43)))
    breath=noise(t,166,425)*.87+noise(t,450,850)*.57+noise(t,1100,2550)*.19
    x=(breath+tone*.83)*(.31+flap)+.33*sin(3*ph)+.14*sin(5*ph)
    spot(at,x*curve(t,[0,.42,.83,.94,1,.56,.18,0])*edge(t),db,.12)
    breeze(at+d+.063,d*.71,db-4,.11,(0,.73,1,.76,.22,0),.74)


def toy(at,mode):
    d=.29 if mode==0 else .393
    mark(at,at+d,'橡皮鸭 · 压扁' if mode==0 else '橡皮鸭 · 回弹')
    t=sec(d)
    ph=np.cumsum(TAU/SR*curve(t,([546,733,828,850,812,690,485] if not mode else
                                  [720,900,1010,862,792,589,447]))*(1+.012*flutter(t,67)))
    x=np.tanh(1.8*(sin(ph)+.82*sin(2*ph)+.44*sin(3*ph+.62)+.26*sin(ph*4.02)))
    x+=.13*noise(t,1400,3100)
    spot(at,x*curve(t,[.03,.96,1,.94,.74,.26,0])*edge(t,.01,.04),-17.3-mode,.13)
    brush(at-.015,d,-26,.14,410,2260)


def owner():
    # Sole voice asset. Keep the natural tones, draw out the last vowel, and
    # ride the three syllables separately: the first one is much louder raw.
    a=27.4
    y,r = sf.read(HOME/'audio_src'/'haoleng.wav',dtype='float32')
    t=sec(1.08)
    # WSOLA changes timing while retaining the original voice register.
    cmd=['ffmpeg','-nostdin','-hide_banner','-loglevel','error','-f','f32le','-ar',str(r),
         '-ac','1','-i','pipe:0','-af','atempo=0.84,aresample=48000','-f','f32le','pipe:1']
    audio = subprocess.run(cmd,capture_output=True,input=y[round(.096*r):round(1.14*r)].tobytes(),check=True)
    x=np.frombuffer(audio.stdout,'<f4')[:len(t)].astype(float)
    x*=np.interp(t,[0,.107,.159,.30,.382,.6,.78,.89,1.08],[2.2,1.9,.47,.56,2.1,2.13,2.31,2.48,1])
    x=band(np.tanh(2.5*x),100,7300,3)
    spot(a,x*edge(t,.014,.042),-11.9,-.21)
    breeze(a-.15,.22,-29,-.22,mouth=.94)
    breeze(a+.79,.54,-25.8,-.2,(0,.9,.73,.43,.29,0),.91)
    mark(a,a+1.08,'画外 · 好冷啊……','foley')




SLOTS=('bark','sniff','whine','pant','snore')
def read_slot(p):
    """Bounded decode; cut edge silence, preserve transients, collapse phase-safe to mono."""
    if not p.is_file():return None
    try:
        with sf.SoundFile(p) as inp:
            sr=inp.samplerate
            if not 4000<=sr<=384000 or inp.channels>16: raise ValueError('unsupported format')
            wave=inp.read(min(len(inp),int(24*sr)),dtype='float32',always_2d=True)
        if len(wave)<sr*.022 or not np.isfinite(wave).all(): raise ValueError('empty or invalid')
        wave-=wave.mean(axis=0); mono=wave.mean(axis=1);energy=(wave**2).mean(axis=0)
        if (mono**2).mean()<.1*max(energy):mono=wave[:,int(np.argmax(energy))]
        if np.max(abs(mono))<1e-4:raise ValueError('silence')
        if sr!=SR:
            cmd=['ffmpeg','-nostdin','-v','error','-f','f32le','-ar',str(sr),'-ac','1','-i','pipe:0','-af','aresample=48000:filter_size=48','-ar','48000','-f','f32le','pipe:1']
            mono=np.frombuffer(subprocess.run(cmd,input=mono.astype('<f4').tobytes(),capture_output=True,check=True).stdout,'<f4')
        mono=band(mono,54,13300,3)
        # Keep 2.5 ms of attack, 45 ms of decay; detect on a 5 ms moving block.
        v=mono[:len(mono)//240*240].reshape(-1,240);rms=np.sqrt(np.mean(v*v,axis=1));
        good=np.where(rms>max(1e-5,rms.max()*.031))[0]
        if not len(good):raise ValueError('too quiet')
        x=mono[max(0,int(good[0])*240-120):(int(good[-1])+10)*240]
        if len(x)<960:raise ValueError('event too short')
        return x.astype(float)
    except (ValueError,RuntimeError,IndexError,OSError,subprocess.SubprocessError) as exc:
        print('fallback:',p.name,str(exc)[:80],flush=True);return None

# frame / slot / maximum natural duration / max-50 ms RMS dB / equal-power pan / music dip
EVENTS=[(87,'sniff',.28,-18.6,.26,2.8),(108,'sniff',.28,-19.6,.23,2.7),(160,'bark',.62,-14.5,.04,5.3),
 (367,'pant',.36,-22.5,.24,2.5),(409,'pant',.355,-23.5,.2,2.3),(451,'pant',.35,-23.4,.15,2.4),
 (701,'whine',1.41,-18.9,-.07,4.1),(901,'pant',.4,-21.6,-.25,2.2),(1095,'pant',.53,-21.1,.04,2.4),
 (1374,'pant',.55,-21,.035,2.4),(1737,'whine',.94,-19.4,-.08,3.4),(2005,'sniff',.31,-19.7,.12,2.4),
 (2222,'pant',.42,-22.4,.35,2.1),(3162,'snore',1.04,-21.4,-.12,2.9),(3408,'snore',1.11,-22.6,-.08,2.8),
 (3582,'snore',1.06,-23.5,.02,2.6),(3711,'snore',1.25,-24.5,.07,2.3)]
def soften(t,stem,amt,dur):
    a=max(0,round((t-.082)*SR));b=min(N,round((t+dur+.203)*SR));q=np.arange(a,b)/SR-t
    v=ramp((q+.082)/.082)*ramp((dur+.203-q)/.203);stem[a:b]=np.minimum(stem[a:b],amp(-amt*v*v*(3-2*v)))

def voices(bank):
    # A fresh stream per cue means swapping one file cannot perturb another bus/event.
    global rng,rand
    duck=np.ones(N,dtype='f')
    for f,kind,d,db,pan,dip in EVENTS:
        a=f/60; x=bank[kind]; rng=np.random.default_rng(933487+f);rand=rng.uniform;old=len(cues)
        if x is not None:
            x=x[:round(d*SR)].copy();n=len(x);t=np.arange(n)/SR;d=n/SR
            x-=np.mean(x);x*=edge(t,min(.002,d*.05),min(.04,d*.17))
            # maximum moving 50ms energy, with a separate transient safety ceiling
            k=min(n,2400);z=np.cumsum(np.r_[0.,x*x]);lvl=sqrt(np.max(z[k:]-z[:-k])/k)
            gain=min(amp(db)/max(1e-8,lvl),.77/max(1e-8,abs(x).max()))
            put(fx,a,x,gain,pan)
        else:
            if kind=='sniff':sniff(a,db-1.2,pan,d)
            elif kind=='bark':
                d=.37;muzzle(a,d,[249,390,500,538,461,387,302,252,213],[0,.67,1,.78,.61,.27,.12,.04,0],db-1.4,pan,'bark')
            elif kind=='whine':muzzle(a,d,[280,389,472,462,400,369,454,539,530,434,362,311,239], [0,.5,.7,.48,.26,.72,.94,1,.77,.54,.3,.11,0],db-1.2,pan,'whine')
            elif kind=='pant':breeze(a,d,db-1.4,pan,(0,.37,1,.67,.4,.14,0),.82)
            elif kind=='snore':snore(a,d*.69,db-.7)
        del cues[old:];soften(a,duck,dip if x is not None else .71*dip,d)
        cues.append(dict(start=round(a,6),end=round(a+d,6),frame=f,sample=f*800,stem='foley',cue='大黄 · '+kind,slot=kind,pan=pan,db=db,source='sample' if x is not None else 'synth',duck_db=round(dip if x is not None else .71*dip,2)))
    soften(27.4,duck,4.1,1.16);soften(34.65,duck,2.4,.55);soften(45.85,duck,1.5,.43)
    music[:]*=duck[:,None]

# In/out points in the preserved V1 studio stem and their V2 destinations.
EDL=[(0,13.75,0,14.2,'门厅'),(24.75,38.50,14.2,27.25,'搬运'),
     (49.5,66,27.25,42,'宝贝'),(66,88,42,64,'把我借给你')]
def recut():
    original,sr=sf.read(ORIG,dtype='float32',always_2d=True)
    assert original.shape==(88*SR,2) and sr==SR,'Expected original 88s stereo build/music.wav'
    for a,b,c,d,name in EDL:
        # Keep natural note attacks on downbeats. Crossfade *into* the bar, not after it.
        k=round(c*SR);end=round(d*SR);r=(b-a)/(d-c);pre=0 if c==0 else round(.11*SR)
        take=original[round(a*SR-pre*r):round((b+.09)*SR)]
        if r!=1:
            cmd=['ffmpeg','-nostdin','-v','error','-f','f32le','-ar',str(SR),'-ac','2','-i','pipe:0','-af',f'atempo={r:.10f}','-f','f32le','pipe:1']
            take=np.frombuffer(subprocess.run(cmd,input=take.astype('<f4').tobytes(),capture_output=True,check=True).stdout,'<f4').reshape(-1,2)
        assert len(take)>=end-k+pre
        if pre:
            phase=np.linspace(0,math.pi/2,pre)[:,None]
            music[k-pre:k]=music[k-pre:k]*np.cos(phase)+take[:pre]*np.sin(phase)
        music[k:end]=take[pre:pre+end-k]
        mark(c,d,'原曲 · '+name,'music')

def soundstage():
    # A faint, continuous room floor; the outdoor air disappears with the door.
    for c in (-.68,.68):
        for j in range(0,LEN,8):
            t=sec(8.32)
            v=noise(t,76,274)*.76+noise(t,270,1030)*.33+noise(t,1200,4600)*.073
            spot(j,v*(.91+.07*flutter(t,.8))*edge(t,.32,.32),-47,c)
    mark(.12,2.68,'冬门 · 锁舌、合页、冷风与轻掩')
    click(.12,-17.8,-.62,887,.022)
    tap(.168,-15.2,-.56,109,.25,.29)
    click(.203,-23,-.64,1660,.017)
    t=sec(.66)
    phase=np.cumsum(TAU/SR*curve(t,[173,240,303,286,273,220,231])*(1+.034*flutter(t,93)))
    hinge=sin(phase)+.58*sin(1.99*phase)+.64*sin(3*phase)+.27*sin(5.02*phase)
    spot(.237,hinge*curve(t,[0,.65,.87,.49,1,.41,.24,0])*edge(t)*(.8+.28*flutter(t,45)),-24,curve(t,[-.64,-.33]))
    for p in [-.67,.4]:
        t=sec(2.42)
        wind=noise(t,54,242)+.4*noise(t,290,600,4)+.18*noise(t,840,3250)
        wind+=.12*osc(curve(t,[410,494,527,460,425]))
        spot(.2,wind*curve(t,[0,.67,1,.9,.54,.78,.53,.12,.03,0])*edge(t),-26.1,p)
    tap(2.037,-21,-.65,83,.75,.35)
    click(2.085,-26.5,-.66,510,.034)
    mark(.8,1.70,'来回搓手 · 布袖摩擦')
    for i in range(7):
        brush(.8+.115*i,.206,-19.3+rand(-1.1,1.1),-.27+.055*(-1)**i,388,rand(2580,4600),.42)
    run_paws(.05,1.06,-.19,.04,'迎门小跑',.14,-20)
    shatter(2.5,.09,-16.8)
    brush(2.61,.345,-24,.27,225,1540)
    mark(3.14,3.48,'惊跳落地 · 前后爪')
    tap(3.14,-16.4,.06,116,.39,.29);tap(3.207,-19.5,.12,172,.4,.17)
    click(3.214,-23,.12);brush(3.206,.21,-25,.11)
    chime(4.4,['A5','D6'],'歪头 · 问号',-24.4)
    for i,f in enumerate([367,409,451]):lick(f/60,.15-.035*i,-19.1+.29*i)
    mark(8.73,8.89,'爪尖 · 轻试');tap(8.73,-19,.125,197,.39,.16);click(8.739,-25,.12,1320)
    shatter(8.95,.08,-18.2)
    run_paws(9.45,11.55,0,0,'打转 · 急步与打滑',.105,-19.5,True)
    brush(11.32,.31,-20,.26,355,2460,.38)
    chime(13.39,['B5','D6','A6'],'灵光一闪 · 第一招',-20.8)
    run_paws(14.20,15.45,.43,-.69,'侧跑 · 找拖鞋',.115,-18.9)
    mark(15.79,16.13,'叼起拖鞋');tap(15.79,-20.4,-.15,162,.72);brush(15.79,.34,-21,-.15)
    mark(16.76,17.27,'拖鞋 · 鞋底翻落')
    tap(16.76,-15.3,-.13,92,.62,.355);tap(16.85,-20.5,-.15,170,.34,.17);brush(16.776,.372,-20,-.14,173,1570,.37)
    run_paws(17.4,19.15,-.28,.03,'迎面 · 叼袜子',.117,-19.5,carry=True)
    for j,a in enumerate([19.47,20.02]):
        p=[-.16,.16][j]
        mark(a,a+.28,'袜子 · 轻拍' if not j else '爪尖 · 挪正')
        tap(a,-18-j*.91,p,144+j*22,.83,.22);brush(a,.242,-20-j,p,230,2190,.54,(.45,1,.47,.31,0))
    chime(20.75,['A5','D6','F#6'],'还少一个',-21.8)
    run_paws(21.35,22.15,.32,-.64,'侧跑 · 找小鸭',.109,-18.7)
    run_paws(22.15,23.85,-.31,.02,'迎面 · 叼小鸭',.122,-19.4,carry=True)
    tap(24.36,-20,.11,216,.55,.13);toy(24.37,0);toy(24.64,1)
    for j,a in enumerate([26.36,26.87]):
        mark(a,a+.28,'点头 · 毛发与小鼻息')
        brush(a,.198,-21,.2,240,1820)
        t=sec(.178)
        spot(a+.016,osc(curve(t,[510,405,352,306])*(1+.024*flutter(t,84)))*edge(t,.036,.086),-23-j,.17)
        click(a+.128,-27-j,.17,821+j*230,.023)
    owner()
    run_paws(30.05,31.25,.45,-.68,'跑向宝贝',.128,-18.9)
    mark(31.38,32.66,'扒开藏物 · 褶皱与碎屑')
    for i in range(4):
        a=31.38+.222*i
        tap(a,-23,-.36,164,.52,.148)
        brush(a,.359,-19.32+i*.48,-.4+.05*i,224,rand(1850,4050),.66)
        for j in range(5): click(a+rand(.01,.26),rand(-35,-29),-.37,rand(870,2060),.006)
    mark(34.65,35.43,'咕咚 · 吞咽与喉头回落')
    breeze(34.41,.22,-27,-.21,(0,.41,.84,0),.72)
    tap(34.65,-18.4,-.18,185,.79,.23)
    t=sec(.511)
    glot=curve(t,[265,235,171,148,132,170,250,271,216,147,113,94])
    glot*=1+.04*flutter(t,88)
    x=osc(glot)+.67*osc(glot*1.98)+.4*osc(glot*3.06)+.31*noise(t,330,1250)
    spot(34.65,x*curve(t,[0,.65,.94,.42,.18,.43,.86,1,.64,.31,.13,0])*edge(t),-14.2,-.21)
    bubble(34.696,-19.4,-.19,625,277,.115)
    bubble(34.848,-17.9,-.19,320,910,.143)
    bubble(34.971,-21,-.19,618,217,.123)
    breeze(35.09,.34,-26,-.21,mouth=.89)
    mark(35.81,36.13,'咬起骨头 · 牙尖碰响')
    click(35.81,-17.6,-.216,815,.023)
    click(35.839,-21,-.23,1520,.019)
    tap(35.826,-18.3,-.22,243,.32,.146)
    bubble(35.88,-22,-.22,790,1160,.076)
    run_paws(36.35,37.90,-.43,.52,'侧跑 · 叼骨头回来',.122,-19.1,carry=True)
    mark(38.46,38.86,'骨头落在掌心')
    tap(38.46,-16.8,.056,159,.76,.228)
    click(38.464,-22,.04,976,.028)
    click(38.544,-28,.031,880,.019)
    brush(38.47,.352,-23,.07,270,2150)
    for j,a in enumerate([39.69,40.54]):
        mark(a,a+.586,'鼻尖蹭手心')
        p=.06-.05*j
        brush(a,.444,-22.4,p,193,1820,.36,(0,.8,.98,.55,.82,.24,0))
        breeze(a+.061,.438,-22.1,p,(0,.7,1,.34,.22,0),1.42)
        bubble(a+.12,-27,p,615,804,.047)
    mark(41.18,41.83,'轻轻打颤 · 袖口与呼气')
    for i in range(5):
        brush(41.18+.098*i,.148,-23.25-i*.46,-.1,245,2030,.51)
    breeze(41.2,.63,-24.3,-.11,(0,1,.6,.97,.32,.71,.1,0),1.18)
    mark(42.2,43.24,'用力吸一口气')
    breeze(42.2,1.04,-15.7,.1,(0,.25,.54,.67,.91,.83,1,.7,.02,0),1.29)
    brush(42.33,.88,-24,.14,650,3900,.18)
    run_paws(44.1,45.12,.27,-.045,'郑重靠近 · 慢步',.27,-16.9)
    mark(45.85,46.72,'扑入怀里 · 软落与衣料回弹')
    brush(45.58,.375,-22,.06,185,2400)
    tap(45.85,-13.4,-.051,84,.953,.42)
    tap(45.911,-17.91,.09,132,.81,.29)
    brush(45.85,.70,-17.6,.017,175,1730,.42,(.33,1,.52,.32,.34,.23,0))
    brush(46.338,.368,-24,-.04,155,1200)
    mark(47.14,48.36,'放松 · 长叹气')
    breeze(47.14,1.22,-17.41,.014,(0,.85,1,.8,.47,.42,.27,.14,0),.826)
    t=sec(.682)
    breath=osc(curve(t,[268,327,306,241,210,183,153])*(1+.022*flutter(t,32)))
    spot(47.17,breath*edge(t,.069,.487),-23.5,.02)
    mark(48.6,49.14,'爪尖压住袜子');brush(48.6,.49,-22.9,.08,205,1800);tap(48.72,-22,.04,190,.85)
    breeze(50.02,1.72,-30.2,-.42,mouth=.92);mark(50.02,51.74,'门缝里的风')
    mark(50.67,50.98,'耳朵竖起 · 两下毛尖轻弹')
    for i in range(2):
        brush(50.67+i*.091,.158,-20-i*.7,.03+i*.13,567,4780)
        click(50.676+i*.092,-27,.04+i*.11,1327+i*320,.011)
    for a in [56.25,57.45,59.46]:
        mark(a,a+.575,'掌心轻揉耳朵')
        brush(a,.511,-21.53,.01,290,2450,.47,(0,.73,1,.41,.9,.56,0))
        brush(a+.156,.37,-25,.14,453,4450,.37)
    for i in range(16):
        a=56.9+i*.42
        mark(a,a+.239,'尾巴轻敲 · %02d'%(i+1))
        gain=-19.4-.17*i-8*(i/15)**3
        p=.27+.042*(-1)**i
        tap(a,gain,p,rand(104,129),.72,.233)
        brush(a,.107,gain-4,p,184,1620,.37,(.36,1,.56,.23,0))
        brush(a-.072,.082,gain-10,p,340,1760)


def dump(name,obj):
    tmp=OUT/('.'+name+'.tmp')
    tmp.write_text(json.dumps(obj,indent=2,ensure_ascii=False),encoding='utf8');tmp.replace(OUT/name)

def bed(quick):
    global rng,rand
    signature=hashlib.sha256()
    for path in [Path(__file__),ORIG,SRC/'haoleng.wav']:
        signature.update(path.read_bytes())
    key=signature.hexdigest();tracks=[('score_base.wav',music),('actions_base.wav',fx)]
    if quick:
        try:
            cache=json.loads((OUT/'base.json').read_text(encoding='utf8'))
            if cache['key']==key:
                for name,track in tracks:
                    data,rate=sf.read(OUT/name,dtype='float32',always_2d=True)
                    if data.shape!=(N,2) or rate!=SR or not np.isfinite(data).all(): raise ValueError(name)
                    track[:]=data
                cues[:]=cache['cues'];print('Loaded clean score and actions.');return True
        except (OSError,RuntimeError,ValueError,KeyError):pass
    rng=np.random.default_rng(211224);rand=rng.uniform
    music.fill(0);fx.fill(0);cues.clear();recut();soundstage();chamber(fx,.61,.155,.011)
    for name,track in tracks:sf.write(OUT/name,track,SR,subtype='FLOAT')
    dump('base.json',dict(key=key,cues=cues));return False

def main(quick=False):
    t0=time.perf_counter();cached=bed(quick)
    bank={name:read_slot(SRC/f'dog_{name}.wav') for name in SLOTS};voices(bank)
    sources={name:('sample' if value is not None else 'synth') for name,value in bank.items()}
    print('Sources:',sources,flush=True)
    fx[:]*=edge(np.arange(N)/SR,.03,.43)[:,None]
    target=-16.6
    g=amp(target-dbscan(music+fx)[0]);gain=bus_limiter(g)
    val,tp,lra=dbscan((music+fx)*gain);fine=min(target-val,-1.50-tp);gain*=amp(fine)
    music[:]*=gain;fx[:]*=gain
    for label,x in [('music',music),('foley',fx),('mix',music+fx)]:
        assert np.isfinite(x).all() and np.max(np.abs(x))<1,label
        temp=OUT/('.'+label+'.wav');sf.write(temp,x,SR,subtype='PCM_24');temp.replace(OUT/(label+'.wav'))
    for c in cues:
        c.setdefault('sample',round(c['start']*SR));c.setdefault('frame',round(c['start']*60))
        assert 0<=c['start']<c['end']<=LEN,c
    dump('cues.json',sorted(cues,key=lambda a:a['start']))
    dump('slots.json',dict(sources=sources,events=[c for c in cues if 'slot' in c],score_edl=EDL))
    if not quick:
        x,r=sf.read(OUT/'mix.wav',dtype='float32');assert r==SR and x.shape==(N,2)
        err=abs(x-sum(sf.read(OUT/n,dtype='float32')[0] for n in ['music.wav','foley.wav'])).max()
        assert err<=2**-22,err
        val,tp,lra=dbscan(x);print('Master:',val,'LUFS,',tp,'dBTP, LRA',lra,'LU; null max',err)
        assert tp<-1 and -17.6<val<-15.6
    print(len(cues),'cues;',N,'samples/ch; cache:',cached,'mix %.2fs'%(time.perf_counter()-t0),flush=True)
if __name__=='__main__':main('--quick' in sys.argv)
