"""Compile dry, normalized mono game effects from the four source WAVs."""
from pathlib import Path
import array, math, sys, wave
base=Path(sys.argv[1])
out=Path(sys.argv[2])
takes={'squeaks':[(.448,.82),(2.734,3.13),(5.009,5.39),(7.215,7.84)],
       'yelps':[(.197,.71),(2.36,2.92),(6.202,6.73)],
       'foley':[(1.305,1.79),(3.015,3.46),(4.792,5.3),(7.217,7.69)],
       'sprint':[(.26,3.35)]}
pack=array.array('h')
for name, windows in takes.items():
 with wave.open(str(base/(name+'.wav')),'rb') as f:
  hz=f.getframerate();n=f.getnchannels()
  frames=array.array('h',f.readframes(f.getnframes()))
  assert hz==48000 and f.getsampwidth()==2
  samples=[sum(frames[i:i+n])/n for i in range(0,len(frames),n)]
 for a,b in windows:
  part=samples[round(a*hz):round(b*hz)]
  gain=24500/max(map(abs,part))
  if name=='foley':
   peak=max(map(abs,part))
   start=next(i for i,x in enumerate(part) if abs(x)>.07*peak)
   part=part[max(0,start-220):]
  print(name,len(pack)/hz,round(len(part)/hz,4))
  pack.extend(int(x*gain*min(1,i/80,(len(part)-i)/1900)) for i,x in enumerate(part))
  if name!='sprint': pack.extend([0]*(round(.7*hz)-len(part)))
with wave.open(str(out),'wb') as dest:
 dest.setparams((1,2,hz,len(pack),'NONE','none'));dest.writeframes(pack.tobytes())
