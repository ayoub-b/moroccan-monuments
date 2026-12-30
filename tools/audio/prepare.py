"""Re-cut the original Sound takes. The shipped bank needs no Python at runtime."""
import json, sys, subprocess
from pathlib import Path
import numpy as np
from scipy.io.wavfile import read
from scipy.signal import butter, sosfilt

root = Path(__file__).resolve().parents[2]
src = Path(sys.argv[1])
sheet = root/'docs/audio/cuts.json'
# Each city's source reels can be kept separately. Preserve the other city's cuts.
city = sys.argv[2] if len(sys.argv)>2 else 'all'
if city not in ('all','rabat','marrakech','cat','places'):
    sys.exit('prepare.py WAV_DIRECTORY [rabat|marrakech|cat|places]')
index = {} if city == 'all' else json.loads(sheet.read_text())
updated = set()

def cut(name, take, *windows):
    reel = 'buntingB' if take == 'bunting-pairs' else take
    rate, pcm = read(src / (reel + '.wav'))
    # Some stereo takes cancel substantially when summed.
    a = pcm.astype(float) / 32768
    mono = a[:,0] if np.corrcoef(a.T)[0,1] < 0 else a.mean(axis=1)
    wide = name in ('river','surf','roll','voices','square','nightfall','fronds','soar','avenue','dakka')
    # Music of the circles: whole bars, cut by the ear. Neither trimmed nor faded, so that takes follow on the beat.
    tune = name in ('gnaoua','ghaita','tale','drums','dakka')
    # Preserve the original left/right field for distributed sources.
    audio = a if wide else mono
    audio = sosfilt(butter(2,29,'highpass',fs=rate,output='sos'),audio,axis=0)
    if name in ('pad','silk','fronds','fur','down','grain','bead','peck'):
        audio = sosfilt(butter(2,155,'highpass',fs=rate,output='sos'),audio,axis=0)
    if name == 'nightfall':
        # Leave space for the low rustle of the palms below the crickets.
        audio = sosfilt(butter(2,1550,'highpass',fs=rate,output='sos'),audio,axis=0)
    if name == 'soar':
        audio = sosfilt(butter(2,135,'highpass',fs=rate,output='sos'),audio,axis=0)
    if name not in updated:
        index[name] = []
        updated.add(name)
    family = index[name]
    if name == 'ghaita':
        # Tame the piercing reed resonance at 2.5 kHz by 3 dB.
        w = 2*np.pi*2500/rate
        alpha, A = np.sin(w)/(2*1.4), 10**(-3/40)
        b = -2*np.cos(w)
        audio = sosfilt([[1+alpha*A,b,1-alpha*A,1,b/(1+alpha/A),(1-alpha/A)/(1+alpha/A)]],audio)/(1+alpha/A)

    # Two answering phrases assembled from the short calls on the second reel.
    if take == 'bunting-pairs':
        first, second = audio[:round(.58*rate)], audio[4*rate:round(4.5*rate)]
        pause = np.zeros(round(.17*rate))
        audio = np.concatenate((first,pause,second,pause,second,pause,first))

    for start, end in windows:
        y = audio[round(start*rate):round(end*rate)].copy()
        if name not in ("fur","down","grain","bead","peck","flyby","glide","palm","slipper","bark","avenue","trill","dust","pad","splash","bill","soar","fronds","nightfall","swift","ripple","silk","twig",
                        "hoof","jingle","snort","sizzle","cups","press","bunting","horn","click","applause","purr","voices","whisper","jet","river","surf","road","roll","leaves","tea",
                        "wheels","moped","square","grill") and not tune:
            frame = rate//100
            energy = np.mean(y[:len(y)//frame*frame].reshape(-1,frame)**2,axis=1)
            active = np.where(energy > energy.max()*.016)[0]
            first = max(0,(active[0]-3)*frame)
            end = min(end,start+(active[-1]+9)*frame/rate)
            y = y[first:round((end-start)*rate)]
            start = round(start+first/rate,3)
            end = round(end,3)
        t = np.arange(len(y))/rate
        fade = np.clip(np.minimum(t/.006,(t[-1]-t)/min(.18,end*.05,len(y)/rate*.18)),0,1)
        if tune: fade = np.clip(np.minimum(t/.002,(t[-1]-t)/.002),0,1)
        y *= fade[:,None] if wide else fade
        # Match the most active 100 ms, preserving headroom on sharp transients.
        w = min(len(y),rate//10)
        ref = y.mean(axis=1) if wide else y
        peak = np.sqrt(np.mean(ref[:len(y)//w*w].reshape(-1,w)**2,axis=1).max())
        # The three movements share one master. Independent normalization
        # would pull the quiet calls up to the level of the finale.
        y *= .54 if name == 'dakka' else min(.59/np.max(np.abs(y)),.105/peak)
        key = name + '-' + str(len(family)+1)
        subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(rate),
                        '-ac','2' if wide else '1','-i','-','-map_metadata','-1','-codec:a','libmp3lame','-q:a','1',
                        str(root/'public/audio'/f'{key}.mp3')],input=y.astype('<f4').tobytes(),check=True)
        family.append({'file':key,'take':take,'in':start,'out':end})

if city in ('all','rabat'):
    cut('meow','chat',(.55,1.66))
    cut('meow','trilles',(1.72,3.3),(4.5,6.42),(6.45,7.63))
    cut('call','appel',(.07,1.87),(6.35,8.24))
    cut('purr','ronron',(.6,9.98))
    cut('lap','lap',(.92,1.46),(1.72,2.24),(2.57,3.12),(4.02,4.54),(5.14,5.62),(6.26,6.95))
    cut('claw','griffe',(.2,.62),(.88,1.49),(1.72,2.14),(2.68,3.05),(5.58,5.96))
    cut('grass','herbe',(0,.39),(.67,1.08),(1.12,1.6),(2.18,2.58),(3.17,3.65),(5.34,5.94))
    cut('wood','bois',(.03,.44),(3.42,3.98),(4,4.39),(6.44,6.99))
    cut('stone','paves',(.31,.82),(1.02,1.62),(2.78,3.24),(5.02,5.54),(6.74,7.28))
    cut('wing','ailes',(4.07,5.1),(6.05,7.05),(8.05,9.31))
    cut('feather','plumes',(2.53,3.8),(4.35,5.84),(6.56,7.83))
    cut('flock','envol',(0,3.65))
    cut('coo','pigeons',(.05,1.63),(1.64,3.36),(4.37,5.83))
    cut('gull','goeland',(.31,1.8),(1.9,3.41),(3.58,5.39))
    cut('nest','bec',(.24,1.55),(2.38,4.55),(4.77,6.77))
    cut('leaves','feuilles',(0,2.68),(2.72,5.66))
    cut('jet','eau',(0,3.72),(4.32,12.68))
    cut('river','fleuve',(.12,12.5),(12.66,27.87))
    cut('surf','mer',(.12,10.38),(10.7,16.98))
    cut('row','rame',(.78,2.55),(4.74,6.34))
    cut('row','aviron',(.28,1.98),(3.35,4.96),(6.22,7.65),(9.38,10.75),(12.48,13.97),(15.46,17.13))
    cut('moor','amarrage',(2.33,2.95),(3.25,4.02),(6.52,7.38),(9.92,10.49))
    cut('hull','barque',(.25,1.76),(2.01,3.26),(7.73,9.56),(10.05,12.71))
    cut('hull','bois',(1.21,2.59))
    cut('bell','cloche',(0,2.23))
    cut('roll','tram',(2.16,7.76),(7.87,10.6))
    cut('joint','rail',(4.94,5.72),(5.79,6.62),(7.57,8.45),(9.05,9.95))
    cut('road','moto',(.35,9.97))
    cut('voices','foule',(.03,8.65),(8.71,17.92))
    cut('whisper','souffle',(.9,5.15),(5.35,10.7))
    cut('glass','the',(.14,.81),(7.85,8.47),(8.53,9.88))
    cut('tea','verse',(1.14,5.98))
    cut('tile','zellige',(0,.59),(2.21,2.84),(4.76,5.69))
    cut('paper','papier',(1.04,2.46),(3.07,4.71))

if city in ('all','marrakech'):
    cut('hoof','hoof',(.69,.88),(1.69,1.92),(3.59,3.8),(5.63,5.87),
        (2.61,2.8),(4.61,4.81),(6.70,6.91),(8.88,9.08))
    cut('wheels','wheels',(.38,10.43),(10.45,20.44))
    cut('jingle','jingle',(.10,.64),(.73,1.5),(3,3.72),(3.9,4.56),(6.66,7.44))
    cut('square','square',(.1,15.2),(15.25,29.3))
    # Whole 4/4 bars. Keep the attack a few ms inside the edge fade.
    def bars(name, bpm, start, lengths):
        edges = start + np.cumsum([0,*lengths])*240/bpm
        cut(name, name, *zip(edges,edges[1:]))
    bars('drums',112,2.113,[8,8,8])
    edges = np.cumsum([0,8,8,10])*240/112
    cut('dakka','affous',*zip(edges,edges[1:]))
    bars('ghaita',132,3.588,[8,8,10])
    cut('grill','grill',(.35,9.22),(9.82,19.5))
    cut('sizzle','sizzle',(0,1.78),(5.62,7.35))
    cut('sizzle','sizzleB',(.28,1.34),(1.02,2.42))
    cut('press','press',(8.24,10.42))
    cut('press','pressB',(2.43,4.55),(7.12,8.92))
    cut('cups','cups',(0,1.08),(4,5.34),(7.15,8.42))
    cut('cups','cupsB',(1.59,2.32),(4.88,5.72))
    cut('moped','moped',(.1,8.87),(12.48,18.96))
    cut('snort','snort',(.26,1.34),(1.54,2.72),(4.4,5.79))
    cut('bunting','bunting',(4.92,6.67))
    cut('bunting','buntingB',(0,.81),(4,4.86))
    cut('bunting','bunting-pairs',(0,1.25),(1.42,2.67))
    cut('tale','taleB',(0,16.3),(16.4,31.9),(32,48.95))
    cut('horn','horn',(.38,1.06),(3.6,4.93),(5.97,6.79))
    cut('click','click',(.03,.54),(1.76,2.28),(3.31,3.99),(4.83,5.59))
    cut('applause','applause',(7.1,10.86))

    # Close-miked gestures. Each paw or beak strike has one attack.
    cut('trill','trill',(.57,1.43),(2.28,3.54),(4.68,5.63),(7.35,8.4))
    cut('pad','pad',(.12,.29),(.68,.85),(1.54,1.72),(2.18,2.38),(3.53,3.72),
        (4.49,4.7),(5.49,5.69),(6.33,6.53))
    cut('dust','dust',(2.075,2.33),(4.05,4.33),(5.78,6.03))
    cut('splash','splash',(.36,1.07),(3,3.66),(5.96,6.53))
    cut('silk','silk',(1.97,2.57),(2.86,3.47),(3.7,4.4),(4.67,5.26),(5.5,6.11))
    cut('bill','bill',(3.419,3.503),(3.67,3.75),(3.96,4.048),(4.436,4.52),
        (4.709,4.80),(4.811,4.896),(5.646,5.735),(5.765,5.86))
    cut('twig','twig',(1.41,2.13),(2.35,3.62),(4.5,5.14),(6.49,7.27))
    cut('swift','scree',(1.4,3.35),(3.42,5.24),(7.4,9.52))
    cut('soar','soar',(1,11.3),(11.4,21.8))
    cut('fronds','palm',(.28,9.6),(10.2,20.56))
    cut('ripple','pool',(.2,10.48),(10.58,20.82))
    cut('nightfall','nightfall',(.35,11.8),(11.91,23.72))
    # Keep the wash before the isolated horn on the source reel.
    cut('avenue','avenue',(.2,9.7),(9.8,19.5))
    # Hands and leather soles, separate from the music. Keep the attack at +10 ms.
    cut('palm','palmsfx',(.22,.40),(1.60,1.79),(2.86,3.05),(4.18,4.37),
        (5.50,5.69),(6.68,6.87),(7.87,8.06),(9.03,9.22),(10.20,10.39))
    cut('slipper','dancefx',(.33,.86),(1.35,1.88),(2.51,3.04),(3.79,4.32),
        (4.82,5.35),(5.89,6.42),(7.04,7.57),(8.17,8.7),(9.44,9.97))
    cut('bark','bark',(.26,.46),(2.61,2.88),(4.9,5.16),(7.24,7.56),(9.62,9.93))

# Small movements shared by the two cities. Keep the onset just inside the fade.
if city in ('all','cat'):
    cut('fur','fur',(.869,1.186),(1.764,2.06),(2.706,3.018))
    cut('down','fur',(.227,.36),(3.705,3.997))
    cut('grain','grains',(.363,1.276),(2.008,2.988))
    cut('bead','drops',(.549,.702),(1.78,1.932),(2.878,3.02),(5.307,5.491))
    cut('peck','peck',(.342,.5),(1.477,1.815),(2.518,2.818),(3.748,4.107))
    cut('flyby','pass',(.527,.9),(.899,1.235),(1.238,1.724))
    cut('glide','overflight',(.57,1.46))

if city in ('all','places'):
    from places import prepare
    prepare(src, root, index)
    cut('billroll','billroll',(2.85,4.12),(9.34,11.94))

sheet.write_text(json.dumps(index,indent=2)+'\n')
(root/'src/audio/bank.js').write_text('// Generated by tools/audio/prepare.py\nexport const counts = '+json.dumps({k:len(v) for k,v in index.items()},indent=2)+';\n')
print(sum(map(len,index.values())), 'cuts in',len(index),'families')
