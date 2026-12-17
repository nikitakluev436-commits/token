"""Original procedural event art and stereo sound. Requires numpy, scipy and Pillow."""
from pathlib import Path
import numpy as np
from scipy.ndimage import zoom
from PIL import Image, ImageDraw
from scipy.signal import butter, sosfilt
from scipy.io import wavfile

ROOT=Path(__file__).resolve().parents[1]/'spectacle_assets'
ROOT.mkdir(exist_ok=True)
rng=np.random.default_rng(61723)
N=1024
y,x=np.mgrid[-1:1:complex(N),-1:1:complex(N)].astype('float32')
r=np.hypot(x,y)
a=np.arctan2(y,x)
def field():
    v=np.zeros((N,N),np.float32)
    for n,amp in [(5,.38),(11,.25),(23,.17),(47,.10),(97,.065),(199,.04),(401,.025),(1024,.012)]:
        q=rng.random((n,n),dtype=np.float32)-.5
        v+=zoom(q,(N/n,N/n),order=1)[:N,:N]*amp
    return v
def save(name,rgb,alpha=None):
    data=np.clip(rgb,0,255).astype('uint8')
    if alpha is not None: data=np.dstack((data,np.clip(alpha,0,255).astype('uint8')))
    Image.fromarray(data).save(ROOT/(name+'.png'),compress_level=6)
def rgbmix(lo,hi,t):
    return np.array(lo,dtype='float32')+t[...,None]*(np.array(hi,dtype='float32')-np.array(lo,dtype='float32'))
# Prismatic foil with tiny engraved facets and glints.
n=field()
u=(x+1)*48; v=(y+1)*48
facets=(np.sin(np.floor(u)*31.31+np.floor(v)*79.73)*43758.3)%1
h=(a*.48+r*2.4+n*2+facets*.14)%1
rgb=np.stack([.55+.42*np.cos(2*np.pi*(h+k)) for k in (0,.33,.67)],-1)*255
edge=(np.minimum(u%1,1-u%1)<.035)|(np.minimum(v%1,1-v%1)<.035)
rgb[edge]*=.42
rgb*=np.clip(.86+n[...,None]*1.8+facets[...,None]*.20,.32,1.35)
save('prism_foil',rgb)
# Swirling cloud bands for the cyclone and its transparent ribbons.
n=field(); fil=(np.sin(a*9+r*52+n*18)+1)*.5
cloud=np.clip(.46+n*2.5+fil*.23,0,1)
rgb=rgbmix((25,71,117),(185,247,255),cloud)
save('cyclone_cloud',rgb)
# Pitted meteor rock with layered impact melt and raised crater rims.
n=field(); crater=np.zeros_like(r)
for _ in range(125):
    cx,cy=rng.uniform(-1,1,2); rad=rng.uniform(.012,.115)
    d=np.hypot(x-cx,y-cy)/rad
    crater+=-.42*np.exp(-d*d*2.8)+.20*np.exp(-((d-.88)*6)**2)
rock=np.clip(.43+n*2.3+crater+rng.normal(0,.018,r.shape),0,1)
save('meteor_stone',rgbmix((32,21,48),(255,143,57),rock))
# Ground sigil with crisp concentric markings and radial illumination.
n=field()
marks=np.zeros_like(r)
for rad,w in [(.25,.006),(.43,.005),(.68,.009),(.73,.003),(.90,.006),(.94,.003)]:
    marks=np.maximum(marks,np.exp(-((r-rad)/w)**2))
ticks=(np.cos(a*72)> .80)*(r>.76)*(r<.86)
rays=(np.cos(a*16+r*12)>.94)*(r>.46)*(r<.65)
marks=np.maximum(marks,np.maximum(ticks*.88,rays*.7))
glow=np.clip(marks*.9+np.maximum(0,1-r)*.12+np.maximum(0,n)*.12,0,1)*(r<1)
save('event_sigil',rgbmix((28,92,205),(255,226,140),np.clip(marks*.72+.22+n,0,1)),glow*255)
# Soft fire and vapor sprite, with turbulent edges.
n=field()
density=np.clip((1-r)*1.8+n*2.8,0,1)
save('fire_vapor',rgbmix((255,61,18),(255,239,156),np.clip(density+n*.7,0,1)),density**1.8*255)

RATE=44100
def audio(kind,seconds):
    t=np.arange(int(RATE*seconds))/RATE
    out=np.zeros((len(t),2),dtype=np.float64)
    def add(sig,pan=0):
        out[:,0]+=sig*np.sqrt((1-pan)/2)
        out[:,1]+=sig*np.sqrt((1+pan)/2)
    def note(start,dur,f,vol,pan,style='bell'):
        i=int(start*RATE); count=min(int(dur*RATE),len(t)-i)
        if i<0 or count<=0:return
        q=np.arange(count)/RATE
        if style=='bass':
            phase=2*np.pi*(f*q+f*.12*(1-np.exp(-q*20))/20)
            s=(np.sin(phase)+.28*np.sin(phase*2)+.12*np.sin(phase*3))
            env=(1-np.exp(-q*80))*np.exp(-q*5)
        elif style=='pad':
            phase=2*np.pi*f*q
            s=(np.sin(phase)+.3*np.sin(phase*1.003)+.22*np.sin(phase*2.002))
            env=np.sin(np.pi*np.minimum(1,q/dur))**1.2
        else:
            phase=2*np.pi*f*q
            s=np.sin(phase)*np.exp(-q*2.2)+.30*np.sin(phase*2.01)*np.exp(-q*4)+.12*np.sin(phase*3.97)*np.exp(-q*9)
            env=(1-np.exp(-q*120))*np.exp(-q*1.8)
        out[i:i+count,0]+=s*env*vol*np.sqrt((1-pan)/2)
        out[i:i+count,1]+=s*env*vol*np.sqrt((1+pan)/2)
    noise=rng.normal(0,1,len(t))
    def band(lo,hi):
        return sosfilt(butter(3,[lo,hi],fs=RATE,btype='bandpass',output='sos'),noise)
    if kind=='disco':
        beat=.43; scale=[0,3,5,7,10,12,15,17]
        for k in range(int(seconds/beat)):
            s=k*beat; note(s,.34,55 if k%4 else 65.4,.38,0,'bass')
            for j in range(2):
                st=s+j*beat/2
                if st<seconds: note(st,.65,220*2**(scale[(k*3+j*2)%8]/12),.10,(-1 if j else 1)*.65)
        add(band(5000,10000)*(.018+.018*np.sin(2*np.pi*t/beat)**2),.3)
    elif kind=='tornado':
        wind=band(90,2800)
        add(wind*(.22+.12*np.sin(t*1.7)**2),.1)
        for k in range(14):
            s=k*1.1
            if s<seconds:note(s,2.4,[55,65.4,73.4,82.4][k%4],.13,(-1)**k*.6,'pad')
        add(band(35,110)*(.45+.2*np.sin(t*2)),0)
    elif kind=='supply':
        for k in range(12):
            st=k*.61
            if st<seconds:
                note(st,1.4,[392,494,587,659,784,659][k%6],.12,(-1)**k*.55)
        add(band(300,1800)*np.exp(-t*.36)*.14,.2)
    elif kind=='rift':
        for k in range(10):
            st=k*.75
            if st<seconds:note(st,2.1,[110,130.8,164.8,207.7,220][k%5],.16,(-1)**k*.7,'pad')
        add(band(800,4200)*(.025+.035*np.sin(t*6)**2),.3)
    elif kind=='ice':
        add(band(1700,8500)*(.025+.025*np.sin(t*4)**2),-.25)
        for k in range(16):
            st=k*.47
            if st<seconds:note(st,.65,[880,1046.5,1174.7,1318.5][k%4],.065,(-1)**k*.7)
    elif kind=='crab':
        for k in range(20):
            st=k*.36
            if st<seconds:
                note(st,.3,[55,73.4,65.4,82.4][k%4],.34,0,'bass')
                note(st,.5,[220,261.6,329.6][k%3],.08,(-1)**k*.6)
        add(band(350,900)*np.exp(-((t%1.44-.05)/.09)**2)*.32,0)
    else:
        rum=band(32,220)
        add(rum*(.12+.16*np.sin(t*1.3)**2),0)
        for k in range(9):
            s=k*1.7
            if s<seconds:note(s,2.6,[110,130.8,146.8,164.8,220][k%5],.13,(-1)**k*.52,'pad')
        add(band(1300,6500)*np.exp(-((t-4.6)/.65)**2)*.32,.3)
        add(band(40,180)*np.exp(-np.maximum(0,t-4.7)*2)*(t>=4.7)*.85,0)
    # Short fade guards the start and end, and soft limiting prevents clipping.
    env=np.minimum(1,t/.09)*np.minimum(1,(seconds-t)/.22)
    out=np.tanh(out*1.25)*env[:,None]*.82
    wavfile.write(ROOT/('event_'+kind+'.wav'),RATE,(out*32767).astype(np.int16))
for k in ['disco','tornado','meteor']:audio(k,16)
for k in ['supply','rift','crab','ice']:audio(k,8)
print('Generated',ROOT)
