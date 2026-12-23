"""Small instrument and foley kit (numpy + scipy): every sound of the story is made here, nothing is sampled."""
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
SR = 44100
rng = np.random.default_rng(2359)
def T(d): return np.arange(int(d * SR)) / SR
def bp(x, lo=None, hi=None, o=2):
    if lo and hi: s = butter(o, [lo, hi], 'band', fs=SR, output='sos')
    elif lo: s = butter(o, lo, 'high', fs=SR, output='sos')
    else: s = butter(o, hi, 'low', fs=SR, output='sos')
    return sosfilt(s, x, axis=0)
def noise(d): return rng.standard_normal(int(d * SR))
def env(d, a=.005, r=None, p=1):
    t = T(d); return np.minimum(1, t / max(a, 1e-4)) * (np.exp(-t / r) if r else 1) * np.minimum(1, np.maximum(0, d - t) / .02)
def hz(m): return 440 * 2 ** ((m - 69) / 12)
class Mix:
    def __init__(s, d): s.x = np.zeros((int(d * SR), 2)); s.w = np.zeros_like(s.x)
    def add(s, y, t, g=1., pan=0., wet=.25):
        i = int(t * SR)
        if i >= len(s.x): return
        n = min(len(y), len(s.x) - i); a = (pan + 1) * np.pi / 4
        st = y[:n] if y.ndim > 1 else np.outer(y[:n], [np.cos(a) * 1.414, np.sin(a) * 1.414])
        s.x[i:i+n] += st * g; s.w[i:i+n] += st * g * wet
    def out(s, room=1.8, bright=5200, loop=None, tail=0):
        n = int(room * 1.6 * SR); t = np.arange(n) / SR
        ir = rng.standard_normal((n, 2)) * np.exp(-t * 6.9 / room)[:, None]; ir = bp(bp(ir, 180), None, bright); ir[:int(.012 * SR)] = 0; ir /= np.sqrt((ir ** 2).sum(0))
        wet = np.stack([fftconvolve(s.w[:, c], ir[:, c]) for c in (0, 1)], 1)[:, :]; y = np.zeros((len(wet), 2)); y[:len(s.x)] += s.x; y += wet * 1.3
        if loop:  # fold the ringing end back to the start: a seamless loop
            L = int(loop * SR); o = y[:L].copy(); r = y[L:]; k = 0
            while k * L < len(r): q = r[k * L:(k + 1) * L]; o[:len(q)] += q; k += 1
            return o
        return y[:len(s.x) + int(tail * SR)]
# ---- instruments
def celesta(m, d=1.8, v=1.):
    f = hz(m); t = T(d); y = sum(a * np.sin(2*np.pi*f*r*t + b) * np.exp(-t * k) for r, a, k, b in [(1, 1, 2.6, 0), (2.0, .22, 4, .5), (3.01, .28 * v, 7, 1), (5.4, .13 * v, 16, 0), (8.9, .05 * v, 30, 0)])
    return (y + bp(noise(d), 2500, 7000) * np.exp(-t * 260) * .10 * v) * env(d, .0015) * .34 * v
def musicbox(m, d=2.2, v=1.):
    f = hz(m); t = T(d); y = np.sin(2*np.pi*f*t) * np.exp(-t*3) + .4*np.sin(2*np.pi*f*2.003*t)*np.exp(-t*5) + .22*np.sin(2*np.pi*f*6.27*t)*np.exp(-t*14) + .1*np.sin(2*np.pi*f*1.006*t)*np.exp(-t*2)
    return y * env(d, .001) * .30 * v
def pluck(m, d=1.2, damp=.5, v=1., pos=.18, dec=.996):
    f = hz(m); N = SR / f - damp; n = int(N); fr = N - n; b = rng.uniform(-1, 1, n + 1); b = np.convolve(b, [.25, .5, .25], 'same'); k = max(1, int(n * pos)); b = b - np.roll(b, k)
    L = int(d * SR); y = np.zeros(L + n + 2); y[:n + 1] = b
    # block form of Karplus-Strong: every period is a filtered copy of the last one
    i = n + 1
    while i < L:
        j = min(i + n - 1, L + n); q = np.arange(i, j); a = y[q - n]; c = y[q - n - 1]; y[q] = dec * ((1 - fr * .5 - damp * .5) * a + (fr * .5 + damp * .5) * c); i = j
    return y[:L] * env(d, .001, d * .8) * .42 * v
def strings(m, d, v=1., a=.5, hi=1500):
    t = T(d); y = np.zeros(len(t))
    for c in (-7, -2.5, 3, 8): f = hz(m + c / 100); ph = 2*np.pi*f*t + .012 * f / 5 * np.sin(2*np.pi*(4.9 + c*.05)*t + c); y += sum(np.sin(ph * h + c * h) / h ** 1.35 for h in range(1, 9) if f * h < 9000)
    e = np.minimum(1, t / a) * np.minimum(1, (d - t) / min(.6, d * .4)); return bp(y, 90, hi) * e * .10 * v
def reed(m, d, v=1.):
    t = T(d); f = hz(m); vb = 1 + .0045 * np.sin(2*np.pi*5.2*t) * np.minimum(1, np.maximum(0, t - .18) / .3); ph = 2*np.pi*np.cumsum(f * vb) / SR; y = np.sin(ph) + .33*np.sin(3*ph) + .10*np.sin(2*ph) + .10*np.sin(5*ph)
    return (y + bp(noise(d), 900, 4000) * .035) * np.minimum(1, t / .045) * np.minimum(1, (d - t) / .09).clip(0) * .19 * v
def tick(v=1., f=2300, d=.09):
    t = T(d); return (np.sin(2*np.pi*f*t)*np.exp(-t*120) + .6*np.sin(2*np.pi*f*1.73*t)*np.exp(-t*170) + .5*np.sin(2*np.pi*f*.31*t)*np.exp(-t*75) + bp(noise(d), 1800, 9000)*np.exp(-t*420)*.8) * v * .5
def shaker(v=1.): return bp(noise(.09), 5000, 12000) * env(.09, .02, .022) * .22 * v
def brush(v=1.): return bp(noise(.22), 1500, 7500) * env(.22, .01, .05) * .16 * v
def bell(f=220, d=5, v=1.):
    t = T(d); return sum(a*np.sin(2*np.pi*f*r*t + r)*np.exp(-t*k) for r, a, k in [(.5,.5,.55),(1,.8,.8),(1.19,.5,1.1),(1.5,.35,1.3),(2,.7,1.5),(2.51,.3,2.4),(2.66,.22,2.6),(3.01,.25,3.4),(4.1,.16,5),(5.4,.1,8)]) * env(d, .002) * .3 * v + bp(noise(d), 1500, 6000)*np.exp(-t*90)*.12*v
# ---- foley
def gust(d, lo, hi, a=.3, v=1.):
    t = T(d); x = noise(d); y = np.zeros(len(x)); n = 14; 
    for i in range(n): c = lo * (hi / lo) ** (i / (n - 1)); w = np.exp(-((i / (n - 1) - (.5 + .5 * np.sin(2*np.pi*t/d*1.3 - 1.2))) * 3) ** 2); y += bp(x, c * .85, c * 1.18, 1) * w
    return y * np.sin(np.pi * np.clip(t / d, 0, 1)) ** a * .30 * v
def sweep(d, lo, hi, v=1., q=.22):
    t = T(d); x = noise(d); y = np.zeros(len(x)); n = 18
    for i in range(n): u = i / (n - 1); c = lo * (hi / lo) ** u; y += bp(x, c * .8, c * 1.25, 1) * np.exp(-((t / d - u) / q) ** 2)
    return y * np.sin(np.pi * t / d) ** .7 * .5 * v
def sparkles(d, n, v=1., scale=(0, 2, 4, 7, 9), base=84, up=True):
    m = np.zeros(int((d + 1.2) * SR))
    for i in range(n):
        u = i / n; t0 = d * u ** .9 + rng.uniform(0, .03); k = base + (12 * int(u * 2.2) if up else 0) + scale[rng.integers(len(scale))]; y = celesta(k, .9, .6 + .4 * rng.random()); j = int(t0 * SR); m[j:j + len(y)] += y[:len(m) - j] * (.4 + .6 * (1 - u))
    return m * v * .7
def creak(d, f0, f1, v=1.):
    t = T(d); f = np.linspace(f0, f1, len(t)) * (1 + .12 * np.sin(2*np.pi*3.1*t) + .05*np.interp(t, np.linspace(0, d, 24), rng.standard_normal(24))); ph = np.cumsum(f) / SR; p = (ph % 1 < .08).astype(float); y = bp(np.diff(p, prepend=0), 300, 3800) + .5 * bp(np.diff(p, prepend=0), 850, 1150)
    return y * np.sin(np.pi * t / d) ** .5 * 1.3 * v
def thud(v=1., f=75, d=.35):
    t = T(d); return (np.sin(2*np.pi*(f*t + 22*(1-np.exp(-t*30))/30)) * np.exp(-t*13) + bp(noise(d), 120, 900)*np.exp(-t*45)*.7) * v * .6
def step(v=1.):
    d = .16; t = T(d); return (bp(noise(d), 350, 3200)*np.exp(-t*48) + np.sin(2*np.pi*130*t)*np.exp(-t*50)*.8 + np.roll(bp(noise(d), 2000, 7000)*np.exp(-t*70)*.35, int(.03*SR))) * v * .38
def save(path, y, peak=.89, lufs=None):
    import soundfile as sf
    y = y.copy()
    if lufs is not None:
        import pyloudnorm as pl
        y *= 10 ** ((lufs - pl.Meter(SR).integrated_loudness(y)) / 20)
    m = np.abs(y).max()
    if m > peak: y = np.tanh(y / peak) * peak if lufs is not None and m < peak * 1.6 else y * peak / m
    sf.write(path, y, SR)
