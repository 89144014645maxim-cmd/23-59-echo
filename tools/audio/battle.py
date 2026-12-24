"""Battle sounds from real recordings, all CC0 (Freesound by way of FSD50K). python battle.py <clips dir> <out dir>
Every slot has several takes; everything is packed into two files with a table of offsets (js/bank.js)."""
import sys, os, json, subprocess, urllib.request, numpy as np, librosa, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve
SR = 44100; D, O = sys.argv[1:3]; _c = {}
def raw(k):
    if k not in _c:
        p = f'{D}/{k}.wav'
        if not os.path.exists(p):
            for s in ('dev', 'eval'):
                try: urllib.request.urlretrieve(f'https://huggingface.co/datasets/Fhrozen/FSD50k/resolve/main/clips/{s}/{k}.wav', p); break
                except Exception: pass
        _c[k] = librosa.load(p, sr=SR)[0]
    return _c[k]
def eq(y, lo=None, hi=None, o=2):
    if lo: y = sosfilt(butter(o, lo, 'hp', fs=SR, output='sos'), y)
    if hi: y = sosfilt(butter(o, hi, 'lp', fs=SR, output='sos'), y)
    return y
def fade(y, i=.002, o=.1, p=1.6):
    y = y.copy(); a, b = min(len(y), int(i * SR)), min(len(y), int(o * SR)); y[:a] *= np.linspace(0, 1, a); y[len(y) - b:] *= np.linspace(1, 0, b) ** p; return y
def C(k, a, d, r=1., lo=None, hi=None, g=1., i=.002, o=None):
    """a take: clip, start, length, speed (pitch), filters, gain; levelled by its loudest 40 ms"""
    y = raw(k)[int(a * SR):int((a + d * r) * SR)]
    if r != 1: x = np.arange(0, len(y) - 1, r); y = np.interp(x, np.arange(len(y)), y)
    y = eq(fade(y, i, o or d * .55), lo, hi); w = int(.04 * SR); e = np.sqrt(np.convolve(y ** 2, np.ones(w) / w, 'same').max()) + 1e-9; return y / e * .2 * g
def L(*q, d=None):
    """layers: (offset seconds, take)"""
    n = max(int(t * SR) + len(y) for t, y in q); m = np.zeros(n)
    for t, y in q: s = int(t * SR); m[s:s + len(y)] += y
    return fade(m[:int(d * SR)], .001, .12) if d else m
g = np.random.default_rng(7)
def hall(y, w, t, hi=5200):
    n = int(t * SR); ir = g.standard_normal(n) * np.exp(-np.arange(n) / SR * 6.2 / t); ir = eq(ir, 160, hi); ir /= np.sqrt((ir ** 2).sum()); z = fftconvolve(y, ir)[:len(y) + n]; o = np.zeros(len(z)); o[:len(y)] = y; return o + z * w
def rev(y): return y[::-1].copy()
thud = lambda k=0: [C(405705, .01, .22, 1.1, 60, 2500), C(13860, 0, .2, 1, 60, 3000), C(13902, 0, .2, 1, 60, 3000), C(13865, 0, .2, .9, 60, 2800)][k % 4]
sub = lambda k=0, d=1.2: C([366088, 398283, 251759][k % 3], [.0, 0, .095][k % 3], d, .7, 28, 140, 1.)
B = {  # small sounds of the fight: short, many takes
 'shoot': [C(k, a, .2, r, 300, 9000) for k, a, r in ((254866, 3.835, 1.25), (254866, 4.85, 1.2), (347550, .045, 1.35), (402181, .045, 1.3), (249151, .08, 1.3))],
 'light': [L((0, thud(i) * .8), (0, C(k, a, .22, r, 1200, None, .45))) for i, (k, a, r) in enumerate(((181269, 7.585, 1.3), (246056, 8.47, 1.4), (246056, 6.57, 1.2), (246055, 6.26, 1.4)))],
 'fire': [L((0, C(k, a, .42, r, 90, 9000)), (0, thud(i) * .25)) for i, (k, a, r) in enumerate(((124372, .99, 1.1), (267887, .17, 1.2), (386162, .005, 1.1), (386164, .005, 1.15)))],
 'ice': [L((0, C(k, a, .36, r, 200)), (0, C(gk, ga, .24, 1.3, 2200, None, .28))) for k, a, r, gk, ga in ((135446, 12.81, 1, 203373, 0), (119452, .565, 1, 118198, .33), (177214, 1.35, 1, 378568, .34), (422623, 3.01, 1, 328611, .36))],
 'storm': [C(k, a, .32, 1, 200) for k, a in ((341612, 1.43), (341612, 1.02), (341609, 8.09), (396240, 1.63))],
 'garden': [L((0, C(k, a, .42, r, 150)), (0, C(sk, sa, .2, 1.1, 150, 5000, .35))) for k, a, r, sk, sa in ((362253, 4.125, 1, 148972, .19), (347557, 2.33, 1, 402402, .04), (403646, .045, 1, 360942, 0), (368453, 6.035, 1, 148972, .19))],
 'water': [C(k, a, .42, 1, 120) for k, a in ((273223, 10.41), (269010, .165), (190092, .27), (269009, .225))],
 'steel': [L((0, C(k, a, .36, r, 300, None)), (0, thud(i) * .3)) for i, (k, a, r) in enumerate(((326841, 0, 1), (118796, .085, 1), (59317, 1.84, 1), (118795, .37, 1)))],
 'stone': [L((0, C(k, a, .34, r, 70, 6000)), (0, thud(i) * .8)) for i, (k, a, r) in enumerate(((398515, 0, .8), (366086, .35, 1.1), (398515, .165, .75)))],
 'wind': [C(k, a, .34, r, 200, 8000) for k, a, r in ((398608, .2, 1.1), (377134, 1.785, 1.), (263595, .05, 1.))],
 'echo': [L((0, C(k, a, .3, r, 500, 9000, .8)), (0, rev(C(246055, .5, .16, 1.2, 900, None, .5)))) for k, a, r in ((118979, 11.1, 1.2), (246055, .45, 1.3), (181269, 12.95, 1.3))],
 'kill': [L((0, C(k, a, .42, r, 120)), (0, thud(i) * .45), (.03, C(406643, 1.24, .3, 1.2, 300, 7000, .25))) for i, (k, a, r) in enumerate(((403645, .12, 1), (263925, 3.015, .9), (403642, .13, 1), (183453, 1.015, 1), (177214, 1.06, .85)))],
 'crit': [L((0, C(369074, .01, .4, .9, 40, 3500, 1.2)), (0, C(k, a, .34, r, 300, None, .8)), (.01, C(gk, ga, .3, 1.3, 2000, None, .4))) for k, a, r, gk, ga in ((144945, .34, .9, 156578, .01), (183451, .75, 1, 118198, .33), (386224, 0, 1, 328611, .36))],
 'dash': [C(k, a, .4, r, 120, 8000) for k, a, r in ((398608, .17, .9), (398608, 2.99, .95), (263595, 1.09, .85))],
 'hurt': [L((0, C(k, a, .4, 1, 50, 5000)), (0, C(369096, .065, .3, .8, 40, 1200, .8))) for k, a in ((346693, .87), (346694, .56), (346695, .64))],
 'puff': [C(k, a, .4, r, 200, 8000) for k, a, r in ((406643, 1.225, 1), (242867, .29, 1), (406644, 1.87, 1))],
 'pop': [L((0, C(k, a, .8, r, 45, 7000)), (0, sub(i, .5) * .6), (.04, C(398515, 0, .5, .8, 300, 6000, .4))) for i, (k, a, r) in enumerate(((186929, 0, 1.2), (165911, .66, 1.3), (251759, .095, 1.2)))],
 'zap': [L((0, C(k, a, 1.1, 1, 60, None)), (0, C(341612, sa, .35, 1, 700, None, .4))) for k, a, sa in ((240230, 1.13, 1.43), (188767, .25, 1.02), (238690, .44, 1.43), (234737, .94, 1.02))],
 'freeze': [L((0, C(135446, 12.79, .8, 1, 250)), (0, C(246055, .43, .9, 1.2, 1500, None, .5)), (.05, C(422623, .85, .4, .9, 200, None, .7)))],
 'gust': [L((0, C(407010, 6.6, 1.2, 1.3, 150, 7000, .7, .1)), (0, C(398608, .16, .7, .7, 120, 7000)))],
 'rock': [C(366086, .3, 1.1, .9, 45, 5500), C(366086, 2.5, 1.1, 1, 45, 5500)],
 'flame': [L((0, C(244926, .19, .9, .9, 80, 7000)), (.1, C(239639, 4.6, .7, 1, 1500, None, .3))), C(267887, .04, 1., 1, 80, 7000)],
 'splash': [C(190080, .5, .8, .9, 80, 8000), C(316744, .01, .9, 1, 60, 8000)],
 'wings': [C(164475, .94, .7, .8, 80, 7000), C(164476, .78, .7, .75, 80, 7000)],
 'chime': [C(k, a, 1., r, 700, None, .7) for k, a, r in ((246056, 8.47, 1), (246055, 6.26, 1), (181269, 7.585, 1.05))],
 'tick': [C(336328, 8.6, .16, 1, 500, 8000), C(340552, .075, .16, 1, 500, 8000)],
}
rise = lambda d=1.1: fade(C(153095, max(0, 0), d, 1, 200, None, .6, .3, .05), .4, .04)
boom = lambda k=0, d=3.2: L((0, C([366088, 398283, 186949][k % 3], [.25, 0, .1][k % 3], d, .85, 30, 6500, 1.25)), (0, sub(k + 1, 1.8) * 1.1), (.0, C(369394, .005, 2.2, .8, 35, 3500, .8)))
E = {  # the great spells: the call and the final blow
 'c_sun': L((0, C(244926, .19, 1.4, .7, 60, 7000)), (.1, C(267887, .04, 1.2, .8, 60, 7000, .7))),
 'c_sand': L((0, C(407010, 6.5, 2.4, 1.1, 100, 6500, .9, .4)), (.1, C(218301, 7.19, 1.6, 1, 900, None, .3, .3))),
 'c_storm': L((0, C(237411, .35, 3., 1, 40, 9000)), (.05, C(341612, 1.0, .5, 1, 700, None, .3))),
 'c_raven': L((0, C(328846, 13.34, .9, .9, 300)), (.05, C(164475, .94, 1., .7, 80, 7000, .8)), (.7, C(328846, 14.485, .8, .85, 300, None, .6))),
 'c_hand': L((0, C(119545, .515, 2.6, .8, 50, 6000)), (0, C(336328, 8.57, 1.2, .8, 400, 7000, .35, .1))),
 'c_dragon': L((0, C(185069, 7.7, 2.6, .85, 60, 7500, 1.1, .05)), (.1, C(164476, .78, 1., .5, 40, 4000, .8)), (0, sub(1, 1.6) * .6)),
 'c_garden': L((0, C(235755, .28, .8, .8, 200, None, .6)), (.1, C(246055, .42, 2., .8, 600, None, .7)), (.25, C(411070, 3.4, 1., 1, 300, None, .4, .1))),
 'c_ice': L((0, C(135446, 12.785, 1.2, .8, 150)), (.05, C(246056, 6.57, 1.8, .9, 1200, None, .6)), (.12, C(329744, 6.555, .7, .7, 100, None, .7))),
 'c_star': L((0, C(119545, .52, 2.2, 1.1, 80, 7000, .7)), (0, C(118979, 7.69, 2., .9, 600, None, .7))),
 'f_sun': L((0, boom(1)), (0, C(244926, .19, 2., .6, 60, 7000, .9)), (.15, C(366086, .3, 2.4, .8, 40, 4000, .45))),
 'f_sand': L((0, boom(2, 2.8)), (0, C(366086, .3, 2.8, .85, 60, 6000, .9)), (.1, C(407010, 3.5, 2.4, 1, 120, 6000, .5, .1))),
 'f_ice': L((0, C(378568, .34, 1.8, .8, 200, None, 1.)), (0, C(112213, 11.505, 2., .75, 300, None, .8)), (0, boom(0, 2.2) * .7), (.12, C(246055, .42, 2.4, 1, 1500, None, .5))),
 'f_storm': L((0, C(240230, 1.09, 3.6, .8, 30, 9000, 1.3)), (0, C(188767, .25, 2.4, .9, 40, None, .9)), (0, C(341612, 1.0, .7, .9, 600, None, .4)), (.05, sub(0, 2.) * .6)),
 'f_raven': L((0, C(328846, 13.34, 1.2, .55, 150, None, .9)), (0, C(267887, .04, 1.6, .7, 60, 7000)), (.1, C(164475, .94, 1.4, .5, 50, 5000, .8)), (0, C(240745, .01, 2.6, 1, 150, 6000, .6)), (0, C(373928, 0, 1.8, 1, 40, 4000, .8))),
 'f_hand': L((0, C(365035, 1.7, 3.6, .8, 40, 7000, 1.2)), (0, C(119545, .515, 3.4, .7, 35, 6000, 1.1)), (0, boom(1, 2.) * .4)),
 'f_dragon': L((0, boom(1, 3.4) * 1.1), (0, C(244926, .19, 2.2, .55, 50, 7000, .9)), (.05, C(320345, 2.995, 2.6, .8, 60, 6500, .8, .05)), (.2, C(366086, .3, 2.6, .8, 40, 4000, .5))),
 'f_garden': L((0, C(246055, .42, 3., .75, 500, None, .8)), (0, C(240745, .01, 2.8, 1.12, 150, 7000, .7)), (0, C(373928, 0, 1.8, 1.1, 40, 4000, .8)), (.05, C(235754, .1, .9, .8, 200, None, .5))),
 'f_star': L((0, boom(2, 2.6)), (0, C(118979, 7.69, 2.4, .8, 700, None, .6)), (0, C(155462, .06, 2.4, .8, 60, 6000, .5))),
 'rise': rise(),
}
def loop(y, f=1.5): n = int(f * SR); a = y[:-n].copy(); k = np.linspace(0, 1, n); a[:n] = a[:n] * np.sqrt(k) + y[-n:] * np.sqrt(1 - k); return a
Y = {  # who lives in the yard
 'cat': [C(214759, 1.515, .9, 1.08, 200), C(260179, .005, .9, 1.05, 200), C(262312, .035, .9, 1.05, 200)], 'purr': [C(255588, 14.9, 1.9, 1, 60, 6000, 1, .1)],
 'chick': [C(116135, .065, .5, r, 900, None, 1) for r in (1.25, 1.4, 1.12)], 'frog': [C(361117, 1.145, .5, 1.1, 150), C(149092, 1.785, .6, 1.15, 200)],
 'owl': [C(415153, .48, 1.6, 1, 150, 5000), C(72718, 10.26, 1.6, 1, 150, 5000)], 'drake': [C(343937, .05, .5, .8, 200, 7000), C(24731, .205, .5, .7, 200, 7000)], 'egg': [C(144890, 1.105, .15, 1.2, 300, 8000, .6)],
 'water': [loop(C(276279, .1, 9.5, 1, 150, 9000, 1, .001, .001))],
}
def level(y, t): w = int(.05 * SR); e = np.sqrt(np.convolve(y ** 2, np.ones(w) / w, 'same').max()) + 1e-9; return y / e * t
def soft(y):
    """a rounded ceiling: quiet parts stay, peaks bend under .92"""
    a = np.abs(y); return np.where(a < .6, y, np.sign(y) * (.6 + .32 * np.tanh((a - .6) / .32)))
def pack(S, f, br):
    out = [np.zeros(int(.06 * SR))]; p = len(out[0]); T = {}
    for k, ys in S.items():
        for y in ys: T.setdefault(k, []).append([round(p / SR, 4), round(len(y) / SR, 3)]); out += [y, np.zeros(int(.06 * SR))]; p += len(y) + int(.06 * SR)
    y = np.concatenate(out); print(f, round(len(y) / SR, 1), 's peak', round(np.abs(y).max(), 2)); sf.write(f'{O}/_t.wav', np.clip(y, -.99, .99), SR); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{O}/_t.wav', '-ac', '1', '-b:a', br, f'{O}/{f}.mp3'], check=True); os.remove(f'{O}/_t.wav'); return T
LV = {'shoot': .10, 'light': .15, 'echo': .11, 'chime': .12, 'tick': .10, 'puff': .14, 'pop': .26, 'zap': .24, 'crit': .24, 'hurt': .26, 'rock': .24, 'flame': .22}
T1 = pack({k: [soft(level(fade(y, .001, .04), LV.get(k, .18))) for y in v] for k, v in B.items()}, 'battle', '96k')
T2 = pack({k: [soft(level(fade(hall(y, .28 if k[0] == 'c' else .4, 1.3 if k[0] == 'c' else 2.4) if k != 'rise' else y, .002, .5 if k != 'rise' else .03), .24 if k[0] == 'c' else .2 if k == 'rise' else .36))] for k, y in E.items()}, 'epic', '112k')
T3 = pack({k: [soft(level(y if k == 'water' else fade(hall(y, .12, .7), .002, .2), .12 if k in ('water', 'purr') else .2)) for y in v] for k, v in Y.items()}, 'yard', '80k')
open(f'{O}/bank.json', 'w').write(json.dumps({'battle': T1, 'epic': T2, 'yard': T3}, separators=(',', ':')))
