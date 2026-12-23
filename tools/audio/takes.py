"""Real recordings, all CC0 (public domain), Freesound clips by way of FSD50K. python takes.py <dir> fetches them."""
import os, sys, time, urllib.request, numpy as np
from synth import SR, bp, T
D = os.environ.get('TAKES', 'takes')
SRC = {'harpC5':127155,'harpD5':127157,'harpE5':127158,'harpF5':127159,'harpG5':127160,'harpC6':127156,'celloC2':257749,'celloD2':257996,'glockD':396285,'glockE':396283,'glockG':396287,
 'antique':265577,'hall_clock':366072,'windup':398275,'wall_old':331704,'table_clock':412751,'clock_key':96147,'cogwheel':328740,'musicbox_key':347359,'church_old':76405,'church_hill':321628,'run_marble':118984,'run_wood':392086,'door_creak':323559,'eerie_wind':410369,'canyon_wind':135447,'windchime':399538,'match':339940,'fabric':389170,'whoosh':398608,'sneeze':150231,
 'owl':415153,'tawny':72718,'wing':244978,'wing2':244976,'chains':245462,'chain_drop':147589,'anvil':363169,'crack1':403645,'crack2':403642,'thud':96138,'clink':426596,'shatter':336425,'branches':408612,'dry_leaves':326457,'whip':254871,'stick':367826,'bath':395080,'splash':389997,'paper':404497,'purr':331626,'cows':401636,'pigs':257858,'dying':276577,'gong':389783,'growl':389615}
_c = {}
def raw(n):
    if n not in _c:
        import librosa
        y, _ = librosa.load(f'{D}/{SRC[n]}.wav', sr=SR); _c[n] = y / np.abs(y).max()
    return _c[n]
def cut(n, a=0, b=None, fi=.004, fo=.05):
    y = raw(n)[int(a * SR):int(b * SR) if b else None].copy(); i, o = int(fi * SR), min(len(y), int(fo * SR)); y[:i] *= np.linspace(0, 1, i); y[-o:] *= np.linspace(1, 0, o); return y
def loud(n, d, k=0, fi=.004, fo=None):
    """the k-th loudest stretch of a recording, cut at its onset"""
    y = raw(n); h = int(.01 * SR); r = np.array([np.sqrt((y[i:i + h] ** 2).mean()) for i in range(0, max(1, len(y) - h), h)]); r = r.copy()
    for _ in range(k + 1):
        p = int(r.argmax()); top = r[p]; a = p
        while a > 0 and r[a - 1] > top * .12 and p - a < 25: a -= 1
        b = min(len(r), a + int(d * 100)); r[max(0, a - 5):b] = 0
    return peak(cut(n, a * .01, a * .01 + d, fi, fo or d * .4))
def rate(y, r): x = np.arange(0, len(y) - 1, r); return np.interp(x, np.arange(len(y)), y)
def peak(y, p=1.): return y * p / (np.abs(y).max() + 1e-9)
F = {'harpC5':522,'harpD5':585,'harpE5':656.5,'harpF5':689,'harpG5':776.5,'harpC6':1049,'glockD':1176,'glockE':1318,'glockG':1569,'celloC2':65.7,'celloD2':73.1}
def play(kind, m, d, v=1.):
    f = 440 * 2 ** ((m - 69) / 12); n = min((k for k in F if k.startswith(kind)), key=lambda k: abs(np.log(f / F[k]) + (.12 if f < F[k] else 0))); y = raw(n); t = np.argmax(np.abs(y) > .06); y = y[max(0, t - 60):]
    y = rate(y, f / F[n])[:int(d * SR)].copy(); o = min(len(y), int(.18 * SR)); y[-o:] *= np.linspace(1, 0, o) ** 2
    if v < .8: y = bp(y, None, 2200 + 6000 * v, 1)
    return y * v
def harp(m, d=2., v=1.): return play('harp', m, d, v) * .8
def glock(m, d=1.4, v=1.): return play('glock', m, d, v) * .55
def cello(m, d, v=1., a=.35):
    """held note: overlapping grains of a real bowed string, three players a little apart"""
    n = 'celloC2' if m % 2 == 0 else 'celloD2'; src = raw(n)[int(.7 * SR):int((5.2 if n == 'celloC2' else 3.9) * SR)]; L = int(d * SR); out = np.zeros(L); f = 440 * 2 ** ((m - 69) / 12); w = np.hanning(int(.62 * SR)); g = np.random.default_rng(int(m * 100))
    for c in (-6, 1, 7):
        y = rate(src, f / F[n] * 2 ** (c / 1200)); y = y / (np.sqrt((y ** 2).mean()) + 1e-9); ww = w if len(y) > len(w) * 1.3 else np.hanning(max(64, int(len(y) * .7)))
        for p in range(-len(ww) // 2, L, len(ww) // 2):
            s = g.integers(0, max(1, len(y) - len(ww))); q = y[s:s + len(ww)] * ww; i, j = max(0, p), min(L, p + len(ww))
            if j > i: out[i:j] += q[i - p:j - p]
    t = T(d)[:L]; return bp(out, 60, 4200, 1) * np.minimum(1, t / a) * np.minimum(1, (d - t) / min(.7, d * .4)) * .055 * v
def ticks():
    """tick and tock: slices of a wind-up clock, every one a little different"""
    y = raw('windup'); E = np.abs(bp(y, 1200)); k = int(.004 * SR); e = np.convolve(E, np.ones(k) / k, 'same'); L = []; i = 0
    while i < len(e) - int(.15 * SR):
        if e[i] > .25 * e.max(): j = max(0, i - int(.006 * SR)); q = y[j:j + int(.14 * SR)].copy(); q *= np.exp(-np.arange(len(q)) / SR * 16); L.append(peak(bp(q, 140))); i += int(.2 * SR)
        else: i += 32
    return L
if __name__ == '__main__':
    d = sys.argv[1]; os.makedirs(d, exist_ok=True)
    for i in SRC.values():
        p = f'{d}/{i}.wav'
        if not os.path.exists(p): urllib.request.urlretrieve(f'https://huggingface.co/datasets/Fhrozen/FSD50k/resolve/main/clips/eval/{i}.wav', p); time.sleep(4)
