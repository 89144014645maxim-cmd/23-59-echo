"""Chosen takes -> game files: trims, levels, puts every speaker into the same room. python master.py picks.json out"""
import sys, json, subprocess, os, numpy as np, librosa, soundfile as sf
from synth import SR, Mix, bp; from takes import raw, rate, peak
J = json.load(open(sys.argv[1])); O = sys.argv[2]; os.makedirs(O, exist_ok=True)
AF = {'narr': 'highpass=f=75,equalizer=f=180:t=q:w=1:g=1.5,equalizer=f=9500:t=q:w=1.2:g=2', 'orin': 'highpass=f=60,equalizer=f=140:t=q:w=1:g=2,equalizer=f=3000:t=q:w=1.4:g=1.5', 'spark': 'highpass=f=160,equalizer=f=3400:t=q:w=1.4:g=-1.5,equalizer=f=9000:t=q:w=1:g=3',
 'leya': 'highpass=f=130,equalizer=f=8000:t=q:w=1:g=1.5', 'night': 'highpass=f=50,equalizer=f=160:t=q:w=1:g=3,equalizer=f=7000:t=q:w=1:g=2', 'rahu': 'highpass=f=35,equalizer=f=90:t=q:w=1:g=4,equalizer=f=2500:t=q:w=1.2:g=2.5', 'orinE': 'highpass=f=140,lowpass=f=5200', 'sphinx': 'highpass=f=50,equalizer=f=140:t=q:w=1:g=2.5', 'aster': 'highpass=f=40,equalizer=f=110:t=q:w=1:g=3,equalizer=f=2800:t=q:w=1.2:g=2', 'dream': 'highpass=f=160,lowpass=f=3800', 'cub': 'highpass=f=200'}
WET = {'narr': (.05, 1.1), 'orin': (.10, .7), 'spark': (.16, 1.3), 'leya': (.08, .8), 'night': (.34, 3.2), 'rahu': (.42, 3.6), 'orinE': (.60, 2.8), 'sphinx': (.28, 2.2), 'aster': (.26, 2.6), 'dream': (.45, 2.4), 'cub': (.15, 1)}
TUNE = {'rahu': .88, 'aster': .95, 'night': .97}  # a touch slower and lower
def sneeze(p=1.):  # ah... ah... CHOO: one real sneeze, small as a firefly
    y = raw('sneeze'); a = y[int(.24*SR):int(.60*SR)].copy(); k = int(.05*SR); a[:k] *= np.linspace(0, 1, k); a[-k:] *= np.linspace(1, 0, k); z = lambda t: np.zeros(int(t*SR))
    full = y[int(.24*SR):int(.98*SR)].copy(); full[:k] *= np.linspace(0, 1, k); full[-k:] *= np.linspace(1, 0, k); return np.concatenate([rate(a, 1.12*p)*.8, z(.10), rate(a, 1.28*p), z(.07), rate(full, 1.34*p)*1.0, z(.30)])
for id, (who, f) in J.items():
    if who == 'cub': y = peak(sneeze(1.35), .8)
    else: y, _ = librosa.load(f, sr=SR); y = rate(y, TUNE.get(who, 1))
    y, _ = librosa.effects.trim(y, top_db=38); y = np.concatenate([np.zeros(int(.03*SR)), y, np.zeros(int(.1*SR))]); k = int(.08*SR); y[-k:] *= np.linspace(1, 0, k)
    if id in ('prologue_3', 'dawn_8'): y = np.concatenate([peak(sneeze(), np.abs(y).max()*.95), y])
    w, room = WET[who]; m = Mix(len(y)/SR); m.add(y, 0, 1, 0, w); y = m.out(room, 6500, tail=.35 if w < .3 else 1.1).mean(1); k = int((.2 if w < .3 else .8)*SR); y[-k:] *= np.linspace(1, 0, k); sf.write(O + '/_v.wav', y / np.abs(y).max() * .8, SR)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', O + '/_v.wav', '-af', AF[who] + ',acompressor=threshold=-22dB:ratio=2.5:attack=8:release=140,loudnorm=I=-17:TP=-1.5:LRA=11', '-ar', '44100', '-ac', '1', '-b:a', '80k', f'{O}/{id}.mp3'], check=True); print(id, round(len(y)/SR, 2))
os.remove(O + '/_v.wav')
