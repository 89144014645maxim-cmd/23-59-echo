"""The theme of the story: a music box waltz over a ticking clock. python score.py outdir"""
import sys; from synth import *; from takes import *
O = sys.argv[1]; TK = ticks(); print('ticks', len(TK))
def tk(i, v=1.): y = rate(TK[int(rng.integers(len(TK)))], (1.06 if i % 2 else .80) * (1 + rng.uniform(-.04, .04))); return y * v * rng.uniform(.88, 1.1)
def tale():
    bpm = 112; b = 60 / bpm; bar = 3 * b; N = 24; L = N * bar; m = Mix(L); rnd = lambda k=.008: float(rng.normal(0, k))
    at = lambda i, q: max(0, i * bar + q * b + rnd())
    # Dm | Bb | Gm | A ... mystery; F | C | Bb | A: a smile; the last bars hang on the clock
    CH = ['Dm','Dm','Bb','Bb','Gm','Gm','A','A', 'F','C','Dm','Bb','F','C','Bb','A', 'Dm','A/C#','C','G/B','Bb','F/A','Gm','A']
    V = {'Dm':(38,62,65,69),'Bb':(34,62,65,70),'Gm':(31,62,67,70),'A':(33,61,64,69),'F':(41,60,65,69),'C':(36,60,64,67),'A/C#':(37,61,64,69),'G/B':(35,62,67,71),'F/A':(33,60,65,69)}
    # (beat, midi, length) - a tune that asks, peeks round the corner and giggles
    A1 = [[(0,74,1),(1,77,.5),(1.5,76,.5),(2,74,1)],[(0,81,2),(2.5,80,.5)],[(0,81,1),(1,79,.5),(1.5,77,.5),(2,76,1)],[(0,77,2.5)],[(0,70,1),(1,74,.5),(1.5,73,.5),(2,70,1)],[(0,79,1.5),(1.5,77,.5),(2,76,.5),(2.5,74,.5)],[(0,73,1),(1,76,1),(2,79,1)],[(0,76,1.5),(2,69,.33),(2.33,71,.33),(2.66,73,.34)]]
    B1 = [[(0,77,.5),(.5,81,.5),(1,84,1),(2,81,.5)],[(0,79,.5),(.5,76,.5),(1,79,1.5)],[(0,77,.5),(.5,74,.5),(1,77,1),(2,81,.5)],[(0,82,1),(1,81,.5),(1.5,79,.5),(2,77,1)],[(0,77,.5),(.5,81,.5),(1,84,1),(2,86,.5),(2.5,84,.5)],[(0,88,1),(1,84,1),(2,79,1)],[(0,82,.5),(.5,81,.5),(1,79,.5),(1.5,77,.5),(2,79,.5),(2.5,77,.5)],[(0,76,1),(1,73,.5),(2,69,.5)]]
    C1 = [[(0,74,2),(2,76,1)],[(0,77,2),(2,76,1)],[(0,79,2),(2,77,1)],[(0,83,2.5)],[(0,82,1),(1,81,1),(2,77,1)],[(0,81,1.5),(1.5,77,.5),(2,72,1)],[(0,74,1),(1,79,1),(2,82,1)],[(0,81,2.6)]]
    for i, c in enumerate(CH):
        bs, *tr = V[c]; sec = i // 8
        for q in range(3): m.add(tk(i*3 + q, 1 if q == 0 else .7), i*bar + q*b, .34, .3 if q % 2 else -.3, .35)
        if sec: m.add(tk(1, .5), i*bar + 2.5*b, .22, .5, .4)
        m.add(cello(bs + (12 if bs < 36 else 0), 1.0, 1.3, .02) * np.exp(-T(1.0) * 4.5), at(i, 0), .85, -.05, .22)
        for q in (1, 2):
            for k, n in enumerate(tr): m.add(harp(n, 1.3, .62), at(i, q) + k*.011, .27, -.45 + k*.16, .34)
        if sec: [m.add(shaker(.8 if q else 1.1), at(i, q), .22, .45, .2) for q in (0, 1, 1.5, 2)]
        for k, n in enumerate(tr): m.add(cello(n - (12 if k == 0 else 0), bar + .5, .9, .6), i*bar, (.30, .38, .55)[sec], (-.6, 0, .6)[k], .6)
        mel = (A1, B1, C1)[sec][i % 8]
        for q, n, l in mel:
            if sec == 0: m.add(glock(n + 12, 1.4, .8), at(i, q), .42, .15, .6); m.add(harp(n, 2.2, .8), at(i, q), .34, -.1, .5)
            elif sec == 1: m.add(harp(n, 1.9, 1), at(i, q), .62, -.12, .4); m.add(glock(n + 12, 1.1, .6), at(i, q), .20, .4, .6)
            else: m.add(cello(n - 12, l*b + .3, 1.5, .09), at(i, q), .72, 0, .5); m.add(glock(n + 12, 1.4, .7), at(i, q), .30, .2, .6); m.add(harp(n, 2, .7), at(i, q), .28, -.3, .5)
        if i in (3, 7, 15, 23): [m.add(harp(n, 1.8, .7), at(i, 1 + k*.25), .30, .5 - k*.12, .6) for k, n in enumerate([tr[0]+12, tr[1]+12, tr[2]+12, tr[0]+24])]
    y = bp(m.out(2.2, loop=L), 38); save(O + '/music_tale.wav', y, lufs=-18); print('tale', L)
def stings():
    def S(n, d, f, room=1.6, l=-18, tail=1.2):
        m = Mix(d); f(m); y = m.out(room, tail=tail); k = int(.25*SR); y[-k:] *= np.linspace(1, 0, k)[:, None]; save(O + '/' + n + '.wav', y, .8, l)
    # the hand of the great clock trembles and cannot make its last step
    def stuck(m):
        m.add(cut('eerie_wind', 0, 5.8, .8, 1.6), 0, .30, 0, .5); m.add(bp(cut('canyon_wind', 1, 6.8, 1, 1.5), None, 700), 0, .45, 0, .3); m.add(rate(cut('church_hill', 1.05, 7, .003, 2), .5), .15, .22, 0, 1)
        for i in range(6): t = .35 + i*.86; m.add(rate(tk(0), .55), t, .75, -.1, .9); m.add(rate(cut('clock_key', .2, .55, .003, .08), .7), t + .10, .26, .1, .8); m.add(rate(tk(1), .75), t + .42, .45, .15, .9)
        for t, a in ((1.3, .5), (3.6, 1.3)): m.add(rate(cut('door_creak', a, a + .55, .05, .2), .6), t, .10, .3, .9)
    S('st_stuck', 5.9, stuck, 3.2, -22)
    def shop(m):
        m.add(cut('windup', 0, 6.4, .3, .8), 0, .30, -.6, .3); m.add(cut('table_clock', 0, 6.4, .3, .8), .07, .34, .6, .35); m.add(rate(cut('wall_old', 0, 7, .3, .8), .9), .02, .5, .1, .45); m.add(cut('musicbox_key', 1.7, 3.1, .02, .2), 1.7, .16, -.3, .3); m.add(cut('door_creak', .5, 1.0, .08, .2), 4.2, .05, .6, .4)
    S('st_shop', 6, shop, .7, -27, .6)
    def lamp(m):
        m.add(bp(cut('match', .25, 2.2, .003, .9), 200), .0, .5, 0, .25); m.add(cut('windchime', 1.3, 4.6, .05, 1.6), .5, .22, .3, .7)
        for i, n in enumerate((62, 66, 69, 74, 78, 81, 86, 90)): m.add(harp(n, 2.6, .85), .45 + i*.07, .40, -.5 + i*.14, .7)
        for i, n in enumerate((86, 90, 93)): m.add(glock(n, 1.4, .8), 1.05 + i*.13, .28, .3, .9)
        m.add(cello(50, 2.6, 1, .5), .35, .7, -.3, .7); m.add(cello(57, 2.6, 1, .6), .35, .6, .3, .7)
    S('st_lamp', 3.1, lamp, 2, -19)
    def puff(m):
        m.add(peak(cut('fabric', .1, .6, .003, .1)), 0, .8, 0, .3); m.add(peak(cut('whoosh', 0, .9, .01, .3)), 0, .35, .2, .3); m.add(cut('windchime', .6, 2.2, .01, 1), .06, .4, 0, .7); [m.add(glock(n, .9, .7), .1 + i*.055, .26, .4 - i*.2, .8) for i, n in enumerate((93, 98, 91, 100, 95))]
    S('st_puff', 1.5, puff, 1.1, -19, .9)
    def echo(m):
        r = sum(np.pad(harp(98 - i*3 - 12, .8, .9)[:int(.8*SR)], (int(i*.09*SR), int((8 - i)*.09*SR)))[:int(1.45*SR)] for i in range(8))[::-1]; m.add(r, 0, .5, 0, .6)
        m.add(rate(cut('musicbox_key', 1.7, 3.3, .02, .1), 1.4)[::-1], 0, .22, -.4, .4); m.add(rate(peak(cut('whoosh', 0, 1.2, .02, .3)), .8)[::-1], .1, .40, .2, .5); m.add(rate(cut('church_old', .02, 3, .002, 1), .7), 1.3, .26, 0, .9)
        for i in range(3): [m.add(harp(n, 1.8, .9), 1.34 + i*.24, .36 / (1 + i*.8), (-.6, .6, 0)[i], .9) for n in (69, 74, 78)]
    S('st_echo', 3.2, echo, 2.2, -20)
    def hat(m):
        m.add(peak(cut('fabric', .05, .6, .003, .1)), 0, .7, -.2, .2); m.add(tk(0), .34, .6, .1, .3)
        for n, t in [(62, 0), (66, .13), (69, .26), (74, .40), (78, .40), (81, .40)]: m.add(harp(n, 2, 1), .44 + t, .50, -.4 + t, .45)
        for n in (86, 93): m.add(glock(n, 1.3, .9), .84, .26, .3, .7)
        m.add(cello(50, 1.5, 1.2, .08), .84, .8, 0, .5)
    S('st_hat', 1.9, hat, 1.6, -19)
    def run(m):
        m.add(bp(cut('run_marble', 0, 2.45, .01, .5), 160), 0, .75, -.1, .6); m.add(rate(peak(cut('whoosh', 0, 1.2, .02, .3)), .7), .3, .16, 0, .4)
        m.add(rate(cut('church_old', .02, 4.4, .002, 1.8), .84), 1.1, 1, 0, .8); m.add(cello(38, 3, 1.2, .2), 1.1, .8, 0, .6); [m.add(harp(n, 2.4, .9), 1.12 + i*.05, .34, -.3 + i*.2, .8) for i, n in enumerate((62, 69, 74, 81))]
    S('st_title', 4.4, run, 3.2, -18, 1.6)
def slow(name, bpm, dark):
    b = 60 / bpm; bar = 3 * b; N = 16; L = N * bar; m = Mix(L); at = lambda i, q: max(0, i * bar + q * b + float(rng.normal(0, .012)))
    CH = ['Dm','Dm','Eb','Dm','Gm','Dm','A','A','Dm','Eb','Bb','Gm','Dm','Eb','A','Dm'] if dark else ['F','C','Dm','Bb','F','C','Bb','C','Dm','A','Bb','F','Gm','F','C','F']
    V = {'Dm':(38,57,62,65),'Eb':(39,58,63,67),'Gm':(43,58,62,67),'A':(33,57,61,64),'Bb':(34,58,62,65),'F':(41,57,60,65),'C':(36,55,60,64)}
    ML = [[(0,74,3)],[(2,69,1)],[(0,75,2),(2,74,1)],[],[(0,70,3)],[(1,69,1),(2,65,1)],[(0,64,3)],[(0,61,2)],[(0,74,2),(2,77,1)],[(0,75,3)],[(0,74,1),(1,70,2)],[(0,67,3)],[(0,69,3)],[(0,70,2),(2,67,1)],[(0,64,1.5),(1.5,61,1.5)],[(0,62,3)]] if dark else [[(0,77,1),(1,81,1),(2,84,1)],[(0,79,2.5)],[(0,77,1),(1,74,1),(2,81,1)],[(0,82,1),(1,81,1),(2,77,1)],[(0,84,2),(2,81,1)],[(0,79,1),(1,76,1),(2,79,1)],[(0,82,2),(2,81,1)],[(0,79,3)],[(0,81,2),(2,77,1)],[(0,76,1),(1,73,1),(2,76,1)],[(0,77,2),(2,74,1)],[(0,72,2),(2,77,1)],[(0,79,1),(1,82,1),(2,79,1)],[(0,81,2),(2,77,1)],[(0,79,1.5),(1.5,76,1.5)],[(0,77,3)]]
    for i, c in enumerate(CH):
        bs, *tr = V[c]; m.add(cello(bs + (12 if bs < 36 else 0), bar + .8, 1.2 if dark else .9, .5), i*bar, .75 if dark else .45, -.2, .6)
        for k, n in enumerate(tr[1:] if dark else tr): m.add(cello(n, bar + .6, .7, .8), i*bar, .34, -.5 + k*.5, .7)
        if dark:
            for q in range(3): m.add(rate(tk(q, 1), .5), i*bar + q*b, .5 if q == 0 else .25, .2 - q*.2, .9)
            if i % 4 == 0: m.add(rate(peak(cut('gong', 0, 5, .01, 2)), .7), i*bar, .10, 0, .8)
            for q, n, l in ML[i]: m.add(harp(n, 3, .7), at(i, q), .40, .1, .9); m.add(harp(n - 12, 3, .6), at(i, q) + .02, .25, -.2, .8)
        else:
            for q, n in zip((0, .5, 1, 1.5, 2, 2.5), (bs + 12, tr[0], tr[1], tr[2], tr[1], tr[0])): m.add(harp(n, 2.2, .62), at(i, q), .30, -.4 + q*.25, .5)
            for q, n, l in ML[i]: m.add(harp(n, 2.6, .95), at(i, q), .46, .05, .6); i > 7 and m.add(glock(n + 12, 1.4, .5), at(i, q), .16, .35, .8); i > 7 and m.add(cello(n - 12, l*b + .3, 1.2, .15), at(i, q), .42, 0, .6)
    save(O + f'/{name}.wav', bp(m.out(3 if dark else 2.4, loop=L), 34), lufs=-19); print(name, L)
def more():
    def S(n, d, f, room=1.8, l=-20, tail=1.2):
        m = Mix(d); f(m); y = m.out(room, tail=tail); k = int(.25*SR); y[-k:] *= np.linspace(1, 0, k)[:, None]; save(O + '/' + n + '.wav', y, .8, l)
    ad = lambda m, *L: [m.add(*q) for q in L]; A = lambda m, N, t, dt, f=harp, g=.4, d=2.4: [m.add(f(n, d, .85), t + i*dt, g, -.4 + i*.8/max(1, len(N)-1), .7) for i, n in enumerate(N)]
    S('st_fall', 3, lambda m: (ad(m, (cut('canyon_wind', 2, 5, .3, 1.5), 0, .4, 0, .3), (rate(loud('thud', .5), .6), .1, .5, 0, .6)), [m.add(rate(loud('thud', .25), .45), t, .5, 0, .2) for t in (.9, 1.15, 1.9, 2.15)]))
    S('st_crumble', 2.4, lambda m: ([m.add(rate(loud(('crack1','stick','crack2','clink')[i % 4], .3), rng.uniform(.7, 1.3)), t, .5 / (1 + t), rng.uniform(-.6, .6), .4) for i, t in enumerate(np.sort(rng.uniform(0, 1.5, 11)))], m.add(rate(loud('thud', .5), .8), 0, .7, 0, .4)), 1.4)
    S('st_toy', 3, lambda m: (m.add(cut('musicbox_key', 1.7, 2.7, .02, .1), 0, .3, -.3, .3), [m.add(glock(n, 1.4, .7), .95 + t, .36, .2, .7) for n, t in ((93, 0), (98, .28), (96, .56), (93, .84), (89, 1.2))]), 1.6)
    S('st_mem', 3, lambda m: (m.add(cut('windchime', 1.3, 5, .2, 2), 0, .25, .2, .8), A(m, (65, 69, 72, 77, 81), .1, .16, harp, .32)), 2.6, -23)
    S('st_gear', 2.4, lambda m: (m.add(cut('chains', .2, 2.4, .05, .6), 0, .30, -.2, .4), m.add(cut('cogwheel', .4, 2.2, .05, .4), .1, .22, .3, .4), m.add(loud('anvil', .8), 1.5, .28, 0, .7)), 2)
    S('st_ghost', 3.4, lambda m: (m.add(sum(cello(n, 3.2, .8, 1.2) for n in (57, 58, 64))[::-1], 0, .5, 0, .9), m.add(rate(harp(74, 2, .8), .5)[::-1], .2, .3, .3, .9), [m.add(rate(tk(i), .5), .6 + i*.8, .4, .2, .9) for i in range(3)]), 3)
    S('st_night', 4, lambda m: (m.add(rate(peak(cut('gong', 0, 5, .02, 2)), .8), 0, .3, 0, .8), m.add(cut('eerie_wind', 0, 4, .3, 1.5), 0, .35, 0, .5), m.add(cello(38, 3.6, 1, 1), 0, .6, 0, .5)), 3)
    S('st_rage', 3.6, lambda m: (m.add(rate(peak(cut('gong', 0, 5, .002, 2)), 1), .0, .5, 0, .6), m.add(rate(loud('growl', 1.6), .6), .05, .4, 0, .7), m.add(rate(cut('church_old', .02, 4, .002, 1.5), .5), 0, .5, 0, .7), [m.add(cello(n, 3, 1.4, .05), 0, .5, 0, .5) for n in (38, 44)]), 3, -18)
    S('st_crack', 3, lambda m: (m.add(loud('shatter', 1.8), 0, .45, .1, .6), m.add(rate(loud('crack2', .5), .6), 0, .6, -.2, .5), A(m, (81, 77, 74, 69, 62), .4, .13, harp, .25)), 2.4)
    S('st_clockstop', 3.6, lambda m: ([m.add(rate(tk(i), .6), sum(.32 + .09*j for j in range(i)), .7 - i*.07, -.2 + .4*(i % 2), .7) for i in range(6)], m.add(rate(loud('anvil', 1), .5), 2.9, .5, 0, .9), m.add(cello(38, 3.4, .9, 1.5), .1, .4, 0, .5)), 3)
    S('st_minute', 2.8, lambda m: (A(m, (65, 69, 72, 77, 81, 84, 89), 0, .07, harp, .42), [m.add(glock(n, 1.4, .8), .5 + i*.09, .26, .3, .8) for i, n in enumerate((89, 93, 96, 101))], m.add(cello(53, 2.4, 1, .3), .1, .5, 0, .6), m.add(cello(60, 2.4, 1, .3), .1, .4, .2, .6)), 2, -19)
    S('st_dawn', 4.8, lambda m: ([m.add(cello(n, 4.6, 1.2, 1.6), 0, .5, p, .7) for n, p in ((41, 0), (53, -.4), (60, .4), (65, -.2), (69, .3))], A(m, (65, 72, 77, 81, 84, 89, 93), 1.1, .09, harp, .4), m.add(rate(cut('church_hill', 1.05, 8, .003, 2.5), .79), 1.7, .5, 0, .9)), 3, -18)
    S('st_bite', 2, lambda m: (m.add(rate(loud('crack2', .6), .8), .05, .8, 0, .5), m.add(rate(loud('branches', .6), .9), .1, .5, .2, .4), [m.add(rate(loud('dry_leaves', .25, i), 1.2), .5 + i*.22, .35, .2 - i*.1, .3) for i in range(4)]), 1.6)
    S('st_breath', 4, lambda m: (m.add(rate(cut('dying', 0, 2.4, .2, .8), .55), 0, .7, 0, .7), m.add(cello(38, 3.6, 1, 1), 0, .5, 0, .5)), 3.4, -23)
    S('st_roar', 3.2, lambda m: (m.add(rate(loud('growl', 1.8, 0, .05), .5), 0, .9, -.2, .6), m.add(rate(loud('growl', 1.8, 0, .05), .62), .06, .6, .3, .6), m.add(rate(peak(cut('gong', 0, 4, .002, 2)), .6), .1, .3, 0, .7)), 3, -17)
    B = lambda n, d, f, room=.9, l=-19: S(n, d, f, room, l, .45)
    B('b7w', .7, lambda m: ([m.add(rate(loud('wing', .25), 1), t, .6, 0, .2) for t in (0, .2, .4)], m.add(cut('door_creak', .5, .9, .05, .2), .1, .15, 0, .2)))
    B('b7s', .7, lambda m: [m.add(rate(bp(play('harp', n, .3, 1), 200), 1), t, .3, 0, .2) or m.add(loud('owl', .22) if t < .1 else rate(loud('owl', .26), .8), t, .8, 0, .4) for n, t in ((76, 0), (72, .24))])
    B('b8w', .8, lambda m: (m.add(cut('chains', .5, 1.3, .03, .3), 0, .5, 0, .3), m.add(rate(tk(0), .5), .1, .6, 0, .3), m.add(rate(tk(1), .5), .5, .7, 0, .3)))
    B('b8s', .9, lambda m: (m.add(rate(peak(cut('whoosh', 0, .6, .01, .3)), .7), 0, .5, 0, .3), m.add(rate(loud('anvil', .9), .55), .08, .5, 0, .6)))
    B('b12w', .7, lambda m: [m.add(rate(loud('crack1', .09), rng.uniform(1.3, 1.8)), t, .5, rng.uniform(-.7, .7), .2) for t in np.arange(0, .6, .06)])
    B('b12s', .6, lambda m: (m.add(rate(loud('crack2', .35), 1), 0, .6, 0, .3), m.add(rate(loud('thud', .3), .8), .01, .6, 0, .3), m.add(rate(loud('whip', .2), 1.4), 0, .3, 0, .2)))
    B('b13w', .8, lambda m: (m.add(rate(loud('clink', .7), .8)[::-1], 0, .5, 0, .5), m.add(glock(94, .8, .6)[::-1], .05, .25, 0, .5)))
    B('b13s', .9, lambda m: m.add(loud('shatter', .8), 0, .6, 0, .4))
    B('b25w', .8, lambda m: (m.add(loud('branches', .7, 0, .05), 0, .5, -.2, .3), m.add(loud('dry_leaves', .6, 0, .05), .1, .4, .3, .3)))
    B('b25s', .6, lambda m: (m.add(loud('whip', .3), 0, .7, 0, .3), m.add(rate(loud('stick', .25), .8), .05, .6, 0, .3)))
    B('b29w', .8, lambda m: m.add(rate(loud('bath', .7, 0, .08), .6), 0, .7, 0, .4))
    B('b29s', .8, lambda m: (m.add(rate(loud('splash', .7), .75), 0, .8, 0, .3), m.add(loud('paper', .3), .05, .25, .3, .2)))
    B('b35w', .9, lambda m: m.add(rate(loud('purr', .8, 0, .08), .45), 0, .9, 0, .5))
    B('b35s', 1, lambda m: (m.add(rate(peak(cut('gong', 0, 2, .002, 1)), 1.3), 0, .35, 0, .5), m.add(rate(loud('thud', .4), .5), 0, .7, 0, .4)))
    B('b38w', .9, lambda m: m.add(loud('tawny', .8, 0, .03), 0, .7, 0, .5))
    B('b38s', .7, lambda m: (m.add(rate(loud('wing2', .3), .8), 0, .8, -.2, .3), m.add(rate(loud('wing2', .3), .9), .13, .6, .2, .3), m.add(glock(98, .8, .6), .02, .15, 0, .6)))
    B('b39w', 1.1, lambda m: (m.add(rate(loud('pigs', .6, 0, .03), .55), 0, .8, 0, .4), m.add(rate(loud('thud', .3), .6), .6, .5, .2, .3)))
    B('b39s', 1, lambda m: (m.add(rate(loud('cows', .8, 0, .03), .62), 0, .5, 0, .5), m.add(rate(loud('thud', .5), .45), 0, .8, 0, .4), m.add(rate(loud('anvil', .5), .8), .02, .2, 0, .4)))
    B('b3w', 1.2, lambda m: (m.add(rate(cut('church_old', .02, 1.1, .002, .4), .9)[::-1], 0, .5, 0, .7), m.add(rate(tk(0), .6), 0, .6, 0, .5), m.add(rate(tk(1), .6), .5, .6, 0, .5)), 2)
    B('b3s', 1.6, lambda m: (m.add(rate(cut('church_old', .02, 2, .002, 1), .75), 0, .7, 0, .6), m.add(rate(peak(cut('gong', 0, 2, .002, 1)), .9), 0, .25, 0, .5)), 2)
W = sys.argv[2:] or ['tale', 'stings', 'mem', 'dark', 'more']
if 'tale' in W: tale()
if 'stings' in W: stings()
if 'mem' in W: slow('music_mem', 84, False)
if 'dark' in W: slow('music_dark', 72, True)
if 'more' in W: more()
