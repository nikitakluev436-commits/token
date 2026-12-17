"""Generate short original stereo game cues. Requires NumPy, SciPy and ffmpeg."""
from pathlib import Path
from tempfile import NamedTemporaryFile
import subprocess
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter,sosfilt

root=Path(__file__).resolve().parents[1]/'sfx'
rate=44100
rng=np.random.default_rng(981)
patterns={
 'match_found':([392,523.25,659.25,783.99],.085),
 'place_1':([392,493.88,587.33,783.99,987.77,1174.66],.13),
 'place_2':([329.63,440,554.37,659.25],.13),
 'place_3':([293.66,369.99,440,587.33],.14),
 'eliminated':([392,311.13,233.08,174.61],.12),
 'shield_drink':([440,554.37,659.25,880],.10),
 'shield_throw':([659.25,880,1174.66],.055),
 'shield_dome':([220,329.63,440,659.25],.09),
}
for name,(notes,beat) in patterns.items():
 seconds=len(notes)*beat+1.1
 t=np.arange(int(seconds*rate))/rate
 out=np.zeros((len(t),2))
 for j,f in enumerate(notes):
  start=j*beat;offset=int(start*rate);u=t[:len(t)-offset]
  phase=2*np.pi*(f*u+(.006*f)*(1-np.exp(-u*14))/14)
  env=(1-np.exp(-u*100))*np.exp(-u*(3.2 if 'place' in name else 4.7))
  sig=(np.sin(phase)+.34*np.sin(phase*2.01)+.13*np.sin(phase*3.97))*env*.18
  pan=(-1 if j%2 else 1)*.52
  out[offset:,0]+=sig*np.sqrt((1-pan)/2);out[offset:,1]+=sig*np.sqrt((1+pan)/2)
 u=t
 bass=105 if name!='eliminated' else 85
 phase=2*np.pi*(bass*u+35*(1-np.exp(-u*15))/15)
 pulse=np.sin(phase)*(1-np.exp(-u*90))*np.exp(-u*4)*.23
 noise=sosfilt(butter(2,[1100,5200],fs=rate,btype='bandpass',output='sos'),rng.normal(size=len(t)))
 out[:,0]+=pulse+noise*np.exp(-u*9)*.035;out[:,1]+=pulse-noise*np.exp(-u*9)*.025
 out*=np.minimum(1,(seconds-t)/.12)[:,None]
 with NamedTemporaryFile(suffix='.wav',dir=root,delete=False) as tmp:path=Path(tmp.name)
 try:
  wavfile.write(path,rate,(np.tanh(out)*29000).astype(np.int16))
  subprocess.run(['ffmpeg','-loglevel','error','-y','-i',str(path),'-c:a','libmp3lame','-b:a','192k',str(root/(name+'.mp3'))],check=True)
 finally:path.unlink(missing_ok=True)
