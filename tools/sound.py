"""All music and sounds, made from nothing but physics and numbers: plucked kantele strings, bowed strings, voices, a frame drum, wind, snow, sea, a whale.
python tools/sound.py [music:0 music:1 music:2 drum bed fx] -> public/sound/*.mp3. 72 beats a minute, loops of eight bars (26.667 s); every loop is periodic, so it may be entered anywhere."""
import numpy as np, os, sys, subprocess, wave, math; from numba import njit; import imageio_ffmpeg
O = os.path.join(os.path.dirname(__file__), '../public/sound/'); os.makedirs(O, exist_ok=True); SR = 44100; BEAT = 60 / 72; T = 32 * BEAT; N = int(round(T * SR)); PRE, POST = int(.35 * SR), int(.45 * SR)
F = lambda m: 440 * 2 ** ((m - 69) / 12)
def out(name, x, kbps=96, loop=True, peak=None):
    x = np.atleast_2d(x.T).T if x.ndim == 1 else x; x = x - x.mean(0)
    if peak: x = x * peak / np.abs(x).max()
    if loop: x = np.concatenate([x[-PRE:], x, x[:POST]])
    assert np.abs(x).max() <= 1, name; p = f'/tmp/{os.getpid()}_{name}.wav'; w = wave.open(p, 'wb'); w.setnchannels(x.shape[1]); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).round().astype('<i2').tobytes()); w.close(); subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), '-y', '-loglevel', 'error', '-i', p, '-c:a', 'libmp3lame', '-b:a', f'{kbps}k', O + name + '.mp3'], check=True); os.remove(p); print(f'{name:10s} {x.shape[0] / SR:6.2f} s  {x.shape[1]} ch  peak {np.abs(x).max():.2f}  rms {20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9):6.1f} dB  {os.path.getsize(O + name + ".mp3") // 1024} kB', flush=True)
def band(x, lo, hi, n=2):                                   # soft band by the spectrum, for a whole (periodic) signal
    f = np.fft.rfftfreq(len(x), 1 / SR); g = 1 / (1 + (np.maximum(f, 1e-3) / hi) ** (2 * n)) / (1 + (lo / np.maximum(f, 1e-3)) ** (2 * n)) if lo else 1 / (1 + (f / hi) ** (2 * n)); return np.fft.irfft(np.fft.rfft(x, axis=0) * (g if x.ndim == 1 else g[:, None]), len(x), axis=0)
def hall(sec=4.6, seed=1, dark=1.):
    """a big cold room: each band dies at its own speed, left and right are different"""
    r = np.random.default_rng(seed); n = int(sec * SR); t = np.arange(n) / SR; y = np.zeros((n, 2))
    for lo, hi, rt, g in ((60, 250, 3.6, .8), (250, 800, 3.9, 1.), (800, 2200, 3.0 / dark, .8), (2200, 5200, 1.9 / dark, .42), (5200, 12000, .9 / dark, .16)): y += band(r.standard_normal((n, 2)), lo, hi) * np.exp(-6.91 * t / rt)[:, None] * g
    y *= (1 - np.exp(-t / .035))[:, None]; 
    for _ in range(14): i = int(r.uniform(.012, .085) * SR); y[i, r.integers(2)] += r.uniform(.5, 1.4) * 9
    return y / np.sqrt((y ** 2).sum(0)).mean()
def wet(x, mix, ir=None, n=None):                           # circular: the tail of the end rings into the beginning
    ir = hall() if ir is None else ir; x = np.stack([x, x], 1) if x.ndim == 1 else x; n = n or len(x); X = np.fft.rfft(x, n, axis=0) * np.fft.rfft(ir, n, axis=0); return x[:n] * (1 - mix * .55) + np.fft.irfft(X, n, axis=0) * mix
@njit(fastmath=True)
def ks(ex, fr, n, decay, bright):
    """one string: a ring of L samples read a fraction fr ahead, and a loss that eats the high notes first"""
    L = len(ex); buf = ex.copy(); y = np.zeros(n); lp = 0.; i = 0
    for k in range(n):
        j = i + 1 if i + 1 < L else 0; v = buf[i] * (1 - fr) + buf[j] * fr; lp = v * bright + lp * (1 - bright); y[k] = v; buf[i] = lp * decay; i = j
    return y
def string(f, bright):
    """length of the ring and the fraction, so that ring + loss filter together last exactly one period"""
    w = 2 * math.pi * f / SR; c = 1 - bright; late = math.atan2(c * math.sin(w), 1 - c * math.cos(w)) / w; d = SR / f - late; L = math.ceil(d); return L, L - d
def pluck(m, dur=3.2, vel=1., bright=.5, pos=.22, seed=0):
    """kantele: a pair of steel strings, a little apart, over a thin wooden box"""
    r = np.random.default_rng(seed * 131 + int(m * 10)); n = int(dur * SR); y = np.zeros(n)
    for cents, g in ((-1.6, 1.), (1.9, .8)):
        f = F(m) * 2 ** (cents / 1200); L, fr = string(f, bright); e = r.standard_normal(L) * .5; e = e + np.where(np.arange(L) < L * pos, 1., -pos / (1 - pos)) * 1.1; k = np.exp(-np.arange(-6, 7) ** 2 / (2 * (.5 + 1.8 * (1 - vel)) ** 2)); e = np.convolve(np.concatenate([e[-6:], e, e[:6]]), k / k.sum(), 'valid')[:L]; e -= e.mean(); rt = 3.4 * (220 / f) ** .42 + .5; y += ks(e, fr, n, .001 ** (1 / (f * rt)), bright) * g
    b = np.zeros(n); t = np.arange(int(.12 * SR)) / SR                                           # the box answers
    for f0, q, g in ((182, 26, .5), (297, 34, .34), (455, 40, .2), (710, 60, .13)): b[:len(t)] += np.sin(2 * np.pi * f0 * t) * np.exp(-t * q) * g
    y[:len(t)] += b[:len(t)] * .22 * vel; a = int(.0012 * SR); y[:a] *= np.linspace(0, 1, a); y[-int(.05 * SR):] *= np.linspace(1, 0, int(.05 * SR)); y = y - np.convolve(y, np.ones(401) / 401, 'same') * .6; return y * vel * .42
def slow(n, r, sec): k = max(3, int(n / SR / sec)); p = r.standard_normal(k); return np.interp(np.arange(n) / n * k, np.arange(k + 1), np.append(p, p[0]))
def voices(m, dur, vowel, seed, players=7, bow=False):
    """many of one kind: each a little late, a little off, each with a vibrato of its own"""
    r = np.random.default_rng(seed * 977 + int(m * 10)); n = int(dur * SR); t = np.arange(n) / SR; y = np.zeros((n, 2)); f0 = F(m)
    for p in range(players):
        vb = (.0035 if bow else .0055) * np.minimum(1, t / 1.6) * np.sin(2 * np.pi * r.uniform(4.6, 5.7) * t + r.uniform(0, 6.28)); dr = 2 ** ((r.normal(0, 4.5) + 5 * slow(n, r, 1.3)) / 1200); ph = np.cumsum(f0 * dr * (1 + vb)) / SR * 2 * np.pi; s = np.zeros(n); K = int(min((5200 if bow else 4200) / f0, 26))
        for k in range(1, K + 1):
            f = k * f0
            if bow: g = k ** -1.15 * (1 / (1 + (f / 1500) ** 2.4)) * (1 + .5 * math.exp(-((f - 480) / 160) ** 2) + .35 * math.exp(-((f - 1100) / 300) ** 2))
            else: g = k ** -.75 * (sum(a * math.exp(-.5 * ((f - c) / w) ** 2) for c, w, a in vowel) + .012)
            s += g * np.sin(k * ph + r.uniform(0, 6.28))
        late = r.uniform(0, .16); at, rl = (1.1, 1.4) if bow else (1.25, 1.6); e = np.clip((t - late) / at, 0, 1); e = e * e * (3 - 2 * e); q = np.clip((dur - t) / rl, 0, 1); e *= q * q * (3 - 2 * q); e *= 1 + .14 * slow(n, r, .7); pan = (p + .5) / players * 1.5 - .75; y[:, 0] += s * e * math.cos((pan + 1) * math.pi / 4); y[:, 1] += s * e * math.sin((pan + 1) * math.pi / 4)
    return y / players ** .6
AH, OO = ((700, 130, 1.), (1120, 160, .55), (2600, 260, .10)), ((330, 90, 1.), (760, 140, .30), (2350, 300, .035))
def lay(mix, x, at, g=1.):                                  # write into the ring
    i = int(round(at * SR)) % N; k = 0
    while k < len(x): c = min(len(x) - k, N - i); mix[i:i + c] += x[k:k + c] * g; k += c; i = 0
SETS = [                                                     # eight bars each: (bass, strings, voices, notes the kantele may take)
  # the coast and the town: G, wide and warm
  [(43, (55, 62, 67, 71), (74, 79), (67, 69, 71, 74, 79)), (42, (57, 62, 66, 69), (74, 78), (66, 69, 74, 78, 81)), (40, (55, 59, 64, 66), (71, 79), (64, 67, 71, 74, 79)), (36, (55, 60, 64, 67), (72, 79), (64, 67, 72, 74, 79)), (43, (55, 62, 67, 69), (74, 83), (67, 71, 74, 79, 83)), (45, (57, 60, 64, 67), (72, 76), (64, 69, 72, 76, 79)), (36, (55, 60, 62, 67), (74, 79), (67, 72, 74, 76, 79)), (38, (57, 62, 64, 69), (74, 81), (66, 69, 74, 76, 81))],
  # the fjords: D minor, deep and dark
  [(38, (50, 57, 65, 69), (69, 77), (65, 69, 72, 74, 77)), (34, (53, 58, 62, 69), (70, 77), (65, 70, 74, 77, 79)), (41, (53, 60, 65, 69), (72, 77), (65, 69, 72, 77, 79)), (36, (55, 60, 64, 67), (72, 76), (64, 67, 72, 74, 76)), (38, (50, 57, 60, 65), (69, 77), (65, 69, 72, 74, 77)), (43, (55, 58, 62, 69), (70, 74), (67, 70, 74, 77, 79)), (34, (53, 58, 62, 65), (70, 74), (65, 70, 74, 77, 82)), (33, (52, 57, 62, 64), (69, 76), (64, 69, 74, 76, 81))],
  # the far north: B minor, thin air
  [(35, (54, 59, 66, 69), (66, 74), (66, 69, 71, 74, 78)), (43, (55, 59, 62, 66), (67, 74), (67, 71, 74, 78, 79)), (38, (57, 62, 66, 69), (69, 78), (66, 69, 74, 78, 81)), (33, (57, 61, 64, 69), (69, 76), (64, 69, 73, 76, 81)), (40, (55, 59, 64, 66), (71, 79), (64, 67, 71, 76, 79)), (43, (55, 59, 62, 69), (71, 74), (67, 71, 74, 79, 83)), (38, (57, 62, 64, 69), (69, 78), (66, 69, 74, 76, 81)), (42, (57, 61, 66, 69), (69, 73), (66, 69, 73, 78, 81))]]
def music(s):
    C = SETS[s]; bar = 4 * BEAT; ir = hall(5.0, 3 + s); r = np.random.default_rng(40 + s); pad = np.zeros((N, 2)); cho = np.zeros((N, 2)); plu = np.zeros((N, 2))
    for b, (bass, st, vo, no) in enumerate(C):
        at = b * bar; t = np.arange(int((bar + 1.2) * SR)) / SR; e = np.clip(t / .5, 0, 1) * np.clip((bar + 1.2 - t) / 1.2, 0, 1); f = F(bass); lay(pad, np.repeat(((np.sin(2 * np.pi * f * t) + .55 * np.sin(4 * np.pi * f * t + .3) + .22 * np.sin(6 * np.pi * f * t + 1)) * e * e)[:, None], 2, 1), at - .2, .16)
        for i, m in enumerate(st): lay(pad, voices(m, bar + 1.7, None, b * 7 + i, 6, True), at - .55 + .05 * i, .085)
        for i, m in enumerate(vo): lay(cho, voices(m, bar + 1.5, OO if i == 0 else AH, 50 + b * 5 + i, 7), at - .5, .15 if i else .17)
        if b % 2 == 0: lay(cho, voices(st[1] + (12 if st[1] < 57 else 0), 2 * bar + 1, OO, 90 + b, 5), at - .5, .10)
        # a quiet figure of eighths that never insists
        fig = [(0, st[0]), (1, st[2]), (2, st[3]), (3, no[1]), (4, no[2]), (5, st[3]), (6, no[0]), (7, st[2])] if b % 2 == 0 else [(0, st[0]), (1, st[1]), (2, st[3]), (3, no[0]), (4, no[2]), (6, st[3])]
        for k, m in fig: v = (.62 if k == 0 else .40 if k % 2 == 0 else .30) * r.uniform(.85, 1.1); x = pluck(m, 3.6, v, .46, .2 + .06 * r.random(), b * 8 + k); p = .5 + .32 * math.sin(k * 1.9 + b); lay(plu, np.stack([x * math.sqrt(1 - p), x * math.sqrt(p)], 1) * 1.3, at + k * BEAT / 2 + r.normal(0, .006), 1.)
    # the song of the fox, twice in eight bars, high and far
    song = {0: [(0, 0, 79, 1.5), (0, 1.5, 78, .5), (0, 2, 74, 2), (1, 1, 76, 1), (1, 2, 78, 1), (1, 3, 81, 1), (2, 0, 79, 3), (4, 0, 83, 1.5), (4, 1.5, 81, .5), (4, 2, 79, 1), (4, 3, 76, 1), (5, 0, 76, 2), (5, 2, 79, 2), (6, 0, 74, 4)], 1: [(0, 0, 77, 1.5), (0, 1.5, 76, .5), (0, 2, 74, 1), (0, 3, 69, 1), (1, 0, 74, 3), (2, 0, 77, 1), (2, 1, 79, 1), (2, 2, 81, 2), (3, 0, 76, 3), (4, 0, 81, 1.5), (4, 1.5, 79, .5), (4, 2, 77, 1), (4, 3, 76, 1), (5, 0, 74, 2), (5, 2, 70, 2), (6, 0, 74, 4)], 2: [(0, 0, 78, 2), (0, 2, 81, 1), (0, 3, 83, 1), (1, 0, 79, 3), (2, 0, 78, 1), (2, 1, 76, 1), (2, 2, 74, 2), (3, 0, 76, 4), (4, 0, 79, 2), (4, 2, 76, 1), (4, 3, 78, 1), (5, 0, 74, 3), (6, 0, 78, 1), (6, 1, 76, 1), (6, 2, 74, 2), (7, 0, 73, 4)]}[s]
    for b, q, m, l in song: x = pluck(m, 4.2, .74 if q == 0 else .6, .62, .16, 300 + b * 8 + int(q * 2)); lay(plu, np.stack([x * .66, x * .75], 1), b * bar + q * BEAT + r.normal(0, .004), .95)
    pad, cho, plu = wet(band(pad, 32, 5200), .62, ir), wet(band(cho, 120, 7500), .80, ir), wet(band(plu, 60, 11000), .40, ir)
    g = lambda x, db: x * 10 ** (db / 20) / np.sqrt((x ** 2).mean()); lim = lambda x: np.tanh(x * 1.05) / 1.05 if np.abs(x).max() > .9 else x
    out(f'm{s}_pad', lim(g(pad, -21)), 96); out(f'm{s}_song', lim(g(plu, -23)), 112); out(f'm{s}_choir', lim(g(cho, -22)), 88)
def drum():
    r = np.random.default_rng(5); y = np.zeros((N, 2)); n = int(1.1 * SR); t = np.arange(n) / SR
    def hit(v, hi=0.): f = 58 + 34 * np.exp(-t * 26) + hi; b = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 5.2) + .35 * np.sin(2 * np.pi * np.cumsum(f * 1.593) / SR) * np.exp(-t * 9) + .18 * np.sin(2 * np.pi * np.cumsum(f * 2.14) / SR) * np.exp(-t * 13); s = band(r.standard_normal(n), 300, 2600) * np.exp(-t * 48) * .9; return np.repeat(((b * np.minimum(1, t / .003) + s * .5) * v)[:, None], 2, 1)
    def brush(v, l=.10): m = int(.25 * SR); q = np.arange(m) / SR; x = band(r.standard_normal((m, 2)), 3800, 12000) * (np.minimum(1, q / .018) * np.exp(-np.maximum(0, q - .02) / (l * .4)))[:, None]; return x * v
    for b in range(8):
        for q, v, h in ((0, 1., 0), (1.5, .42, 9), (2, .74, 3), (3.5, .34, 12)) if b % 4 != 3 else ((0, 1., 0), (1.5, .42, 9), (2, .74, 3), (2.75, .36, 10), (3, .5, 6), (3.5, .6, 12)): lay(y, hit(v * r.uniform(.93, 1.05), h), b * 4 * BEAT + q * BEAT + r.normal(0, .004), .30)
        for k in range(8): lay(y, brush(.5 if k % 2 else .26), (b * 4 + k / 2) * BEAT + r.normal(0, .005), .16)
    out('drum', np.tanh(wet(y, .22, hall(2.6, 9)) * 1.1) * .82, 88)
def bed():
    """wind, and the snow under the fox: short loops (12 s), entered anywhere"""
    global N; n = 12 * SR; r = np.random.default_rng(8); per = lambda x: np.fft.irfft(x, n, axis=0); f = np.fft.rfftfreq(n, 1 / SR); Z = lambda: r.standard_normal((len(f), 2)) + 1j * r.standard_normal((len(f), 2))
    w = np.zeros((n, 2)); gu = lambda sec: np.stack([slow(n, r, sec)] * 2, 1)
    for c, q, a in ((170, .55, 1.), (420, .35, .7), (900, .22, .34), (1900, .3, .10)): w += per(Z() * (np.exp(-.5 * (np.log(np.maximum(f, 1) / c) / q) ** 2) / np.sqrt(np.maximum(f, 20)))[:, None]) * (1 + .5 * gu(1.7)) * a
    out('wind', w * .16 / np.sqrt((w ** 2).mean()), 64, True)
    s = per(Z() * (np.exp(-.5 * (np.log(np.maximum(f, 1) / 3600) / .62) ** 2))[:, None]); gr = np.zeros(n); i = r.integers(0, n, 5200); gr[i] = r.random(5200) ** 3; k = np.exp(-np.arange(int(.018 * SR)) / (.0042 * SR)); gr = np.fft.irfft(np.fft.rfft(gr) * np.fft.rfft(k, n), n); s = s * (.28 + gr[:, None] * 1.9); out('snow', np.tanh(s * .13 / np.sqrt((s ** 2).mean())), 72, True)
def fx():
    """everything short, in one file after the other; the table says where"""
    ir = hall(3.4, 21); dry = hall(1.2, 22, 1.6); L, TAB, at = [], {}, 0.; r = np.random.default_rng(77)
    def put(name, x, mix=.3, room=ir, peak=.7, tail=1.2):
        nonlocal at; x = np.stack([x, x], 1) if x.ndim == 1 else x; n = len(x) + int(tail * SR); y = wet(np.concatenate([x, np.zeros((n - len(x), 2))]), mix, room, n); e = int(.06 * SR); y[-e:] *= np.linspace(1, 0, e)[:, None]; y *= peak / np.abs(y).max(); TAB[name] = [round(at, 3), round(n / SR, 3)]; L.append(y); gap = int(.12 * SR); L.append(np.zeros((gap, 2))); at += (n + gap) / SR
    ns = lambda sec: r.standard_normal((int(sec * SR), 2)); tm = lambda sec: np.arange(int(sec * SR)) / SR; env = lambda t, a, d: np.minimum(1, t / a) * np.exp(-np.maximum(0, t - a) / d)
    for m in (62, 66, 70, 74, 78, 82, 86): put(f'n{m}', pluck(m, 2.6, .95, .66, .17, 500 + m), .42, ir, .62, 1.0)
    t = tm(2.2); g = sum(a * np.sin(2 * np.pi * 1174.66 * q * t + p) * np.exp(-t / d) for q, a, d, p in ((1, .5, .9, 0), (2.0, .42, .7, 1), (2.99, .28, .5, 2), (4.1, .16, .32, 0), (5.43, .08, .2, 1))); put('glass', g * np.minimum(1, t / .004), .55, ir, .5)
    for i in range(3): t = tm(.5); x = band(ns(.5), 900 + 250 * i, 8200) * env(t, .05, .09)[:, None] + band(ns(.5), 90, 420) * env(t, .012, .06)[:, None] * 1.3; put(f'soft{i}', x, .16, dry, .55, .5)
    t = tm(.7); put('hard', np.repeat((np.sin(2 * np.pi * np.cumsum(50 + 60 * np.exp(-t * 30)) / SR) * np.exp(-t * 9) * 1.5)[:, None], 2, 1) + band(ns(.7), 250, 5200) * env(t, .006, .10)[:, None] * 1.1, .2, dry, .75, .6)
    t = tm(.55); put('leap', band(ns(.55), 500, 5200) * (np.sin(np.pi * np.clip(t / .5, 0, 1)) ** 2 * np.clip(t / .12, 0, 1))[:, None] * .8 + band(ns(.55), 1800, 9000) * env(t, .01, .05)[:, None], .2, dry, .42, .5)
    for i in range(4): t = tm(.20); gr = np.zeros(len(t)); k = r.integers(0, int(.07 * SR), 46); gr[k] = r.random(46) ** 2; gr = np.convolve(gr, np.exp(-np.arange(900) / 130))[:len(t)]; put(f'paw{i}', band(ns(.2), 1300, 9500) * gr[:, None] + band(ns(.2), 110, 380) * env(t, .004, .022)[:, None] * .8, .06, dry, .5, .1)
    t = tm(1.5); put('splash', band(ns(1.5), 300, 9000) * (env(t, .02, .22) + .45 * env(np.maximum(0, t - .22), .1, .35) * (t > .22))[:, None] + band(ns(1.5), 70, 300) * env(t, .01, .12)[:, None] * 1.4, .3, ir, .7)
    t = tm(.8); dr = np.zeros(len(t)); [dr.__setitem__(slice(k, k + 700), dr[k:k + 700] + np.sin(2 * np.pi * np.cumsum(np.linspace(a, a * 1.9, 700)) / SR) * np.exp(-np.arange(700) / 130)) for k, a in zip(r.integers(0, int(.5 * SR), 26), r.uniform(700, 2400, 26))]; put('skim', band(ns(.8), 1400, 9000) * (env(t, .03, .16))[:, None] * .6 + dr[:, None] * .12, .3, ir, .45)
    t = tm(2.6); put('storm', band(ns(2.6), 34, 130) * (np.minimum(1, t / .25) * np.exp(-t / .9) * (1 + .5 * np.sin(t * 19) * np.sin(t * 7)))[:, None], .5, ir, .8, 1.6)
    t = tm(3.4); put('blow', band(ns(3.4), 180, 2600) * (env(t, .09, .42))[:, None] + band(ns(3.4), 60, 260) * env(t, .05, .3)[:, None], .6, ir, .62, 2.)
    t = tm(4.6); f = np.interp(t, [0, .5, 1.3, 1.9, 2.5, 3.3, 4.1, 4.6], [150, 262, 236, 310, 178, 205, 120, 96]); ph = 2 * np.pi * np.cumsum(f * (1 + .012 * np.sin(2 * np.pi * 5.1 * t))) / SR; e = np.interp(t, [0, .25, 1.2, 1.5, 1.75, 2.6, 3., 4.1, 4.6], [0, 1, .8, .12, .9, .6, .8, .35, 0]); put('whale', sum(a * np.sin(k * ph) for k, a in ((1, 1), (2, .5), (3, .32), (4, .12), (5, .08))) * e, .85, hall(4.6, 31), .6, 3.)
    t = tm(1.9); x = np.zeros((len(t), 2))                                                           # the bells of the herd
    for k in range(9): i = int(r.uniform(0, 1.3) * SR); f0 = r.choice([830, 990, 1180, 1330, 1560]); q = t[:len(t) - i]; s = sum(a * np.sin(2 * np.pi * f0 * m * q) * np.exp(-q / d) for m, a, d in ((1, .6, .22), (1.52, .5, .16), (2.44, .4, .10), (3.1, .22, .06))) * r.uniform(.3, 1); p = r.random(); x[i:, 0] += s * (1 - p); x[i:, 1] += s * p
    put('bells', x, .45, ir, .34, 1.4)
    t = tm(1.4); fl = np.zeros(len(t)); [fl.__setitem__(slice(k, k + 1300), fl[k:k + 1300] + np.hanning(1300) * v) for k, v in [(int((.02 + i * .043 + .02 * j) * SR), np.exp(-i * .07)) for j in range(3) for i in range(24)] if k + 1300 < len(t)]; put('wings', band(ns(1.4), 350, 3600) * fl[:, None], .35, ir, .42)
    t = tm(.09); put('tick', (np.sin(2 * np.pi * 640 * t) * np.exp(-t / .010) + .5 * np.sin(2 * np.pi * 1490 * t) * np.exp(-t / .006)) * np.minimum(1, t / .0008), .12, dry, .3, .2)
    y = np.concatenate(L); out('fx', y, 112, False); import json; json.dump(TAB, open(O + 'fx.json', 'w')); print(len(TAB), 'sounds')
if __name__ == '__main__':
    for a in sys.argv[1:] or ['music:0', 'music:1', 'music:2', 'drum', 'bed', 'fx']: music(int(a[6:])) if a.startswith('music') else dict(drum=drum, bed=bed, fx=fx)[a]()
