"""Spectrograms and levels of the wav files that sound.mjs wrote. python3 spec.py -> WORK/spec.png"""
import os; ROOT = os.environ.get('REPO') or os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..')); WORK = os.environ.get('WORK') or ROOT + '/shots'; os.makedirs(WORK, exist_ok=True)
import wave,numpy as np
from PIL import Image
rows=[]
for k in ['clatter','claps','coo','gull']:
    w=wave.open(WORK+'/'+k+'.wav');a=np.frombuffer(w.readframes(w.getnframes()),'<i2').reshape(-1,2)/32768
    m=a.mean(1);n=512;h=120;F=np.abs(np.array([np.fft.rfft(m[i:i+n]*np.hanning(n)) for i in range(0,len(m)-n,h)])).T[:190]
    e=[np.sqrt((m[i:i+400]**2).mean()) for i in range(0,len(m)-400,400)]
    print(k,'peak L/R',np.abs(a).max(0).round(3),'rms L/R',np.sqrt((a**2).mean(0)).round(4),'silence rms',np.sqrt((m[:8000]**2).mean()).round(5))
    D=20*np.log10(F+1e-4);D=np.clip((D+45)/65,0,1);im=Image.fromarray((D[::-1]*255).astype('uint8')).resize((1400,240));rows.append(im)
    if k=='clatter':
        env=np.abs(m);env=np.convolve(env,np.ones(60)/60,'same');t=[];last=-1e9
        for i in range(1,len(env)-1):
            if env[i]>.012 and env[i]>=env[i-200 if i>200 else 0:i+200].max() and i-last>700: t.append(i/24000);last=i
        t=np.array(t);print('knocks',len(t),'rate per half second',[int(((t>=s)&(t<s+.5)).sum()*2) for s in np.arange(.5,6.6,.5)])
I=Image.new('L',(1400,960))
for i,r in enumerate(rows):I.paste(r,(0,240*i))
I.save(WORK+'/spec.png')
