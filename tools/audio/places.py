"""Prepare the ground-level ambiences from the original 48 kHz Sound takes."""
import subprocess
import numpy as np
from scipy.io.wavfile import read
from scipy.signal import butter, sosfilt
from scipy.ndimage import gaussian_filter1d


# Start, end, overlap in seconds. Print the seam into the file so a stalled
# animation frame can never open a hole in the sound.
LOOPS = {
    'colonnade': (.4, 18.9, 1.55),
    'estuary': (.14, 19.86, 1.25),
    'grove': (.16, 17.84, 1.6),
    'canopy': (.35, 16.8, 1.25),
    'tide': (.3, 21.93, 1.55),
    'alley': (.32, 16.7, .72),
    'arch': (.35, 21.95, 1.1),
    'bazaar': (.15, 21.89, 1.33),
    'copper': (.96, 16.74, .22),
    'riad': (.05, 19.8, 1.04),
    'passage': (.1, 15.25, 1.42),
    'rampart': (.25, 19.9, 1.45),
    'cistern': (.36, 17.88, .95),
    'citrus': (.35, 29.8, 2.25),
}


def prepare(src, root, index):
    for name, (start, end, overlap) in LOOPS.items():
        rate, data = read(src / (name+'.wav'))
        x = data[round(start*rate):round(end*rate)].astype(float)/32768
        # The low wind and surf are largely out of phase. Align the
        # channels before narrowing the stereo field for mono playback.
        if np.corrcoef(x.T)[0, 1] < -.10:
            x[:, 1] *= -1
        high = 155 if name in ('copper','alley','cistern','bazaar') else 94
        x = sosfilt(butter(2, high, 'highpass', fs=rate, output='sos'), x, axis=0)
        mid = x.mean(axis=1, keepdims=True)
        if name in ('alley','copper','passage','canopy','colonnade'):
            x = mid
        else:
            x = mid + .55*(x-mid)
        # Presence without excessive sibilance on the little speaker.
        x += .48*sosfilt(butter(1, [430,2900], 'bandpass', fs=rate, output='sos'), x, axis=0)
        if name in ('copper','alley'):
            # Keep the workshop contacts and let the room fall away.
            window = rate//100
            power = np.mean(x.reshape(-1,window)**2, axis=1)
            gate = np.clip(gaussian_filter1d(power, 4)**.5 / (.0009 if name=='copper' else .00028), .08, 1)
            x *= np.interp(np.arange(len(x))/window,np.arange(len(gate))+.5,gate)[:,None]
        n = round(overlap*rate)
        a = np.linspace(0,np.pi/2,n)[:,None]
        x[-n:] = x[-n:]*np.cos(a) + x[:n]*np.sin(a)
        x = x[n:]
        # Slow linked ride over a few seconds. Preserve the dynamics of
        # individual drops, steps, and hammer strokes.
        if name not in ('copper','alley'):
            block = rate//100
            power = np.mean(x.reshape(-1,block,x.shape[1])**2, axis=(1,2))
            avg = gaussian_filter1d(power, 85, mode='wrap')
            ride = (avg.mean()/(avg+1e-16))**.34
            x *= np.interp(np.arange(len(x))/block,np.arange(len(ride))+.5,ride,period=len(ride))[:,None]
        rms = .076 if name in ('alley','copper') else .125
        for _ in range(3):
            x *= rms/np.mean(x*x)**.5
            x = .78*np.tanh(x/.78)
        key = name+'-1'
        subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(rate),
                        '-ac',str(x.shape[1]),'-i','-','-codec:a','libmp3lame','-q:a','3',
                        str(root/'public/audio'/f'{key}.mp3')],input=x.astype('<f4').tobytes(),check=True)
        index[name] = [dict(file=key,take=name,**{'in':start,'out':end,'overlap':overlap})]
