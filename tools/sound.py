"""Music and sounds of POLARA, cut and mixed from recordings of real instruments and real weather. Everything used is public domain (CC0):
  VCSL       github.com/sgossner/VCSL            harp, psaltery, recorder, glockenspiel, chimes, glasses, cymbal, frame drum, bass drum, ocean drum, sleigh bells
  VSCO 2 CE  github.com/sgossner/VSCO-2-CE       violins, violas, celli, double bass, solo violin, horn, tuba, timpani
  ESC-50     github.com/karolpiczak/ESC-50       only clips marked [CC0]: lwdickens (snow, ice), chrscrwfrd18 (thunder), klangfabrik (wind), Adam_N and rafael45 (water), soundmary (fireworks), monotraum and Carlvus (sea), hybu (drips)
  freesound  the field recordings of Everybody Rows (CC0)
python tools/sound.py <job> ...   jobs: pad:0 move:0 high:0 song:0 (0 to 3)  drum beds fx  ->  public/sound/
72 beats a minute, loops of eight bars (26.667 s), songs sixteen. Loops are mixed in a circle, so each may be entered anywhere."""
import numpy as np, os, sys, subprocess, glob, re, json, functools; import soundfile as sf, imageio_ffmpeg; from scipy.ndimage import map_coordinates; from scipy.signal import butter, sosfilt, sosfiltfilt, fftconvolve
E = os.environ.get; V = E('VCSL', '/home/user/sgossner/vcsl') + '/'; W = E('VSCO', '/home/user/sgossner/vsco-2-ce') + '/'; X = E('ESC50', '/home/user/karolpiczak/esc-50') + '/audio/'; A = E('AMB', '/root/w/rosrc/everybody-rows/assets/amb') + '/'
O = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../public/sound/'); os.makedirs(O, exist_ok=True); SR = 44100; BEAT = 60 / 72; T = 32 * BEAT; N = int(round(T * SR)); PRE, POST = int(.35 * SR), int(.45 * SR); FF = imageio_ffmpeg.get_ffmpeg_exe()
HZ = lambda m: 440 * 2 ** ((m - 69) / 12); rng = np.random.default_rng(7); db = lambda v: 10 ** (v / 20)
S, ID = V + 'Idiophones/Struck Idiophones/', W + 'Strings/'
BOOK = {'vln': (ID + 'Violin Section/susVib', 12), 'vla': (ID + 'Viola Section/susvib', 12), 'vc': (ID + 'Cello Section/susvib', 12), 'cb': (ID + 'Solo Contrabass/SusNV', 12), 'solo': (ID + 'Solo Violin/Arco Vib', 0), 'vcs': (ID + 'Cello Section/spic', 12), 'vlas': (ID + 'Viola Section/spic', 12), 'vlns': (ID + 'Violin Section/Spic', 12),
        'trem': (ID + 'Cello Section/trem', 12), 'horn': (W + 'Brass/F Horn/sus', 12), 'tuba': (W + 'Brass/Tuba/sus', 12), 'harp': (V + 'Chordophones/Composite Chordophones/Folk Harp', 12), 'psb': (V + 'Chordophones/Zithers/Psaltery, Bowed and Plucked/LongBow', 12), 'psp': (V + 'Chordophones/Zithers/Psaltery, Bowed and Plucked/Pluck', 12), 'glock': (S + 'Glockenspiel', 12), 'rec': (V + 'Aerophones/Edge-blown Aerophones/Baroque Tenor Recorder/SusVib', 12)}
PC = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}; SOFT = {'v1', 'p', 'v2', 'soft'}

# ---- reading, filters, loudness ------------------------------------------------------------------------------------------
def hp(x, f, n=2): return sosfilt(butter(n, f / (SR / 2), 'high', output='sos'), x, axis=0)
def lp(x, f, n=2): return sosfilt(butter(n, min(f, SR * .49) / (SR / 2), 'low', output='sos'), x, axis=0)
def bell(x, f, g, q=1.):                                                                                                     # a wide hill or valley in the spectrum
    F = np.fft.rfftfreq(len(x), 1 / SR); k = db(g * np.exp(-.5 * (np.log2(np.maximum(F, 1) / f) * 1.6 * q) ** 2)); return np.fft.irfft(np.fft.rfft(x, axis=0) * (k if x.ndim == 1 else k[:, None]), len(x), axis=0)
@functools.lru_cache(None)
def wav(p):
    if p.endswith('.mp3'): return np.frombuffer(subprocess.run([FF, '-loglevel', 'error', '-i', p, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout, '<f4').astype(float)
    x, sr = sf.read(p, always_2d=True); x = x.mean(1); return warp(x, sr / SR) if sr != SR else x
def warp(x, r):                                                                                                              # r: how fast it is read, a number or a curve over the new length
    if np.isscalar(r):
        if r > 1.02: x = sosfiltfilt(butter(6, .96 / r, 'low', output='sos'), x)
        q = np.arange(int(len(x) / r)) * r
    else: q = np.cumsum(r); q = q[q < len(x) - 1]
    return map_coordinates(x, [q], order=3, mode='nearest')
def one(pat, k=0): L = sorted(glob.glob(pat, recursive=True)); assert L, pat; return wav(L[k % len(L)])
def loud(x, win=.4):
    """loudness as a phone speaker gives it back: nothing below 300 Hz, the ear's hill at 3 kHz; the loudest stretch of 0.4 s"""
    m = x if x.ndim == 1 else x.mean(1); m = np.concatenate([m, np.zeros(int(.4 * SR))]); m = bell(hp(m, 300, 4), 3000, 4, .7); e = np.cumsum(m ** 2); n = int(win * SR); return 10 * np.log10((e[n:] - e[:-n]).max() / n + 1e-12)
def level(x, L, win=.4, top=.92):
    """to one loudness; what would stick out is rounded off, as a tape does it"""
    y = x * db(L - loud(x, win))
    for _ in range(3):
        if np.abs(y).max() <= top: return y
        y = np.tanh(y / top) * top; y = y * min(db(5), db(L - loud(y, win)))
    return y * min(1, top / np.abs(y).max())
CAP = {'soft0': .5, 'soft1': .5, 'soft2': .5, 'soft3': .5, 'hard': 1.2, 'rush': 2.6, 'splash': 1.7, 'storm': 3.6, 'far': 2.8, 'burst': 2., 'blaze': 4.4, 'shield': 2., 'down': 2.6, 'power': 2.2, 'star': 2., 'meteor': 1.6, 'deck': .5, 'iron': .6, 'crack': .9, 'whale0': 4.6, 'whale1': 4.6, 'horn': 4.2, 'gift': 2.6, 'count': 3.2, 'record': 4.2, 'lift': 2., 'boom0': 1.6, 'boom1': 1.6}
@functools.lru_cache(None)
def room(sec, dark, seed=1):
    """a big cold room: each band dies at its own speed, left and right are different, the first echoes come from rock"""
    r = np.random.default_rng(seed); n = int(sec * SR); t = np.arange(n) / SR; y = np.zeros((n, 2)); w = r.standard_normal((n, 2)); F = np.fft.rfftfreq(n, 1 / SR)
    for lo, hi, rt, g in ((90, 250, sec * .74, .55), (250, 800, sec * .80, 1.), (800, 2200, sec * .62 / dark, .85), (2200, 5200, sec * .40 / dark, .5), (5200, 11000, sec * .20 / dark, .22)):
        m = 1 / (1 + (F / hi) ** 6) / (1 + (lo / np.maximum(F, 1)) ** 6); y += np.fft.irfft(np.fft.rfft(w, axis=0) * m[:, None], n, axis=0) * np.exp(-6.91 * t / rt)[:, None] * g
    y *= (1 - np.exp(-t / .03))[:, None]; y /= np.sqrt((y ** 2).sum(0)).mean()
    for _ in range(18): i = int(r.uniform(.008, .09) * SR); y[i, r.integers(2)] += r.choice([-1, 1]) * .16 * np.exp(-i / SR / .05)
    return y
def hall(x, sec=3.4, dark=1., wet=.3, seed=1, tail=None):                                                                     # for single sounds: mono in, mono out, the tail is kept
    h = room(sec, dark, seed).mean(1) * 1.3; n = len(x) + int((tail or sec * .7) * SR); d = np.zeros(n); d[:len(x)] = x; w = fftconvolve(x, h)[:n]; return d + wet * np.pad(w, (0, n - len(w)))

# ---- notes ------------------------------------------------------------------------------------------------------------------
@functools.lru_cache(None)
def shelf(g):
    d, o = BOOK[g]; L = []
    for p in sorted(glob.glob(glob.escape(d) + '/*.wav')):
        q = re.search(r'_([A-G])(#?)(-?\d)_(.*)\.wav$', os.path.basename(p)); 
        if q: L.append((12 * (int(q[3]) + 1) + o + PC[q[1]] + bool(q[2]), q[4].lower(), p))
    if g == 'glock': L = [(12 * (int(q[3]) + 1) + o + PC[q[1]] + bool(q[2]), q[0], p) for p in sorted(glob.glob(glob.escape(d) + '/*.wav')) if (q := re.search(r'(?:soft|medium|loud)_([A-G])(#?)(\d)', os.path.basename(p)))]
    return L
@functools.lru_cache(None)
def tuned(p, m):
    """a recorded note: when it starts, how far it is off, how strong it is"""
    x = wav(p); pk = np.abs(x).max(); on = int(np.argmax(np.abs(x) > pk * .07)); s = x[on + int(.12 * SR):on + int(1.7 * SR)]; s = s if len(s) > 6000 else x[on:]; n = 1 << 19; Q = np.abs(np.fft.rfft(s * np.hanning(len(s)), n)); f = SR / n; best = (-1, 0)
    for c in range(-50, 51, 2):
        f0 = HZ(m + c / 100); e = sum(Q[int(f0 * h / f) - 3:int(f0 * h / f) + 4].max() / h ** .3 for h in range(1, 9) if f0 * h < SR * .47)
        if e > best[0]: best = (e, c)
    i = on + int(.1 * SR); return on, best[1], np.sqrt((x[i:i + int(1.5 * SR)] ** 2).mean()) + 1e-6
def take(g, m, v=.5, k=0):
    """the nearest recording of this note, soft or strong, tuned, as loud as all the others"""
    L = shelf(g); tags = lambda t: 0 if re.search(r'v1|(^|_)p$|soft', t) else 1; want = 1 if v > .55 else 0; C = [q for q in L if tags(q[1]) == want] or L; d = min(abs(q[0] - m) for q in C); C = [q for q in C if abs(q[0] - m) == d]; q = C[k % len(C)]; on, c, r = tuned(q[2], q[0]); x = wav(q[2]); a = max(0, on - int(.012 * SR)); return warp(x[a:], 2 ** ((m - q[0] - c / 100) / 12)) * .1 / r
def bow(g, m, sec, v=.5, k=0, rise=.05, fall=.45, swell=.35):
    """a held note: it breathes, and it lets go slowly enough to meet the next one"""
    x = take(g, m, v, k); n = int((sec + fall) * SR)
    while len(x) < n: c = min(int(.9 * SR), len(x) // 3); z = x[min(int(1.2 * SR), len(x) // 3):]; f = np.linspace(0, 1, c); x = np.concatenate([x[:-c], x[-c:] * np.cos(f * np.pi / 2) + z[:c] * np.sin(f * np.pi / 2), z[c:]])
    x = x[:n].copy(); t = np.arange(n) / SR; u = np.clip(t / sec, 0, 1); x *= np.minimum(1, t / rise) * (1 - swell + swell * np.sin(np.pi * u ** .8)); e = int(fall * SR); x[-e:] *= np.cos(np.linspace(0, np.pi / 2, e)) ** 1.5; return x
def pluck(g, m, sec=3., v=.5, k=0): x = take(g, m, v, k)[:int(sec * SR)].copy(); e = min(len(x), int(.5 * SR)); x[-e:] *= np.linspace(1, 0, e) ** 1.5; return x
class Desk:
    """a round tape: what runs over the end comes in again at the start. Each player has a seat and a distance."""
    def __init__(s, loops=1): s.n = N * loops; s.d = np.zeros((s.n, 2)); s.w = np.zeros((s.n, 2))
    def put(s, x, beat, gain=1., pan=0., far=.3, human=.010):
        i = int((beat * BEAT + rng.normal(0, human)) * SR) % s.n; x = x * gain; a = (pan + 1) * np.pi / 4; j = (i + np.arange(len(x))) % s.n
        for c, q in enumerate((np.cos(a), np.sin(a))): np.add.at(s.d[:, c], j, x * q * (1 - far * .5)); np.add.at(s.w[:, c], j, x * q * far)
    def mix(s, sec=3.6, dark=1.15, wet=1.): h = np.zeros((s.n, 2)); q = room(sec, dark); h[:len(q)] = q; H = np.fft.rfft(h, axis=0); m = np.fft.rfft(s.w * .75 + s.w[:, ::-1] * .25, axis=0); return s.d + wet * np.fft.irfft(m * H, s.n, axis=0)
def out(name, x, kbps, loop=True, mono=False, L=None, win=3.):
    x = x.reshape(-1, 1) if x.ndim == 1 else x; x = x.mean(1, keepdims=True) if mono else x; x = x - x.mean(0)
    if L is not None: x = x * db(L - loud(x, win)); pk = np.abs(x).max(); x = np.tanh(x * 1.0) if .8 < pk < 1.5 else x * min(1, .92 / pk)
    if loop: x = np.concatenate([x[-PRE:], x, x[:POST]])
    assert np.abs(x).max() <= 1, (name, np.abs(x).max()); p = f'/tmp/{os.getpid()}_{name}.wav'; sf.write(p, x, SR, subtype='PCM_16'); subprocess.run([FF, '-y', '-loglevel', 'error', '-i', p, '-c:a', 'libmp3lame', '-b:a', f'{kbps}k', O + name + '.mp3'], check=True); os.remove(p); print(f'{name:10s} {x.shape[0] / SR:6.2f} s  {x.shape[1]} ch  peak {np.abs(x).max():.2f}  on a phone {loud(x, 3.):6.1f} dB  {os.path.getsize(O + name + ".mp3") // 1024} kB', flush=True)

# ---- the scores. Four pieces: the shore (G), the fjord (D minor), the heights (B minor and D), the white land (E minor) ---------
# five voices for every bar: bass, cello, viola, second and first violins; a pair of notes is two halves
PAD = [[(43, 50, 59, 62, (71, 74)), (42, 50, 57, 62, 69), (40, 52, 59, 62, (67, 71)), (48, 52, 60, 64, (67, 76)), (47, 50, 59, 67, 74), (45, 52, 60, 64, (72, 69)), (48, 52, 60, 67, (76, 74)), (38, 50, 57, (67, 66), (74, 69))],
       [(38, 50, 57, 62, (65, 69)), (46, 53, 58, 62, 70), (41, 53, 60, 65, 69), (48, 52, 60, 64, 67), (38, 50, 62, 65, (69, 74)), (43, 50, 58, 62, (70, 67)), (46, 53, 58, 65, (70, 72)), (45, 52, 57, (62, 61), (69, 64))],
       [(47, 54, 59, 62, (66, 71)), (43, 55, 59, 62, 71), (50, 57, 62, 66, (69, 74)), (45, 52, 61, 64, (73, 69)), (40, 52, 59, 62, (67, 71)), (43, 55, 62, 67, (71, 74)), (47, 54, 62, 66, 74), (45, 52, 57, (62, 61), (76, 73))],
       [(40, 52, 55, 59, (66, 71)), (48, 55, 60, 64, 71), (43, 50, 59, 62, (67, 74)), (47, 54, 57, 62, (66, 69)), (45, 52, 60, 64, (67, 72)), (43, 52, 59, 64, (71, 67)), (48, 52, 59, 64, (67, 71)), (50, 57, 62, 64, (69, 66))]]
# the tune: (beat, length, note). First the violin, then for eight bars something older and lonelier answers
TUNE = [[(0, 3, 74), (3, 1, 76), (4, 2, 78), (6, 1, 76), (7, 1, 74), (8, 3, 71), (11, 1, 74), (12, 3.5, 76), (16, 3, 79), (19, .5, 78), (19.5, .5, 76), (20, 2, 76), (22, 2, 72), (24, 2, 74), (26, 1, 76), (27, 1, 79), (28, 2, 81), (30, 1, 79), (31, 1, 78)],
        [(0, 1.5, 74), (1.5, .5, 76), (2, 2, 77), (4, 3, 74), (7, .5, 72), (7.5, .5, 74), (8, 2, 69), (10, 2, 72), (12, 3, 76), (15, 1, 74), (16, 1.5, 77), (17.5, .5, 79), (18, 2, 81), (20, 2, 82), (22, 1, 81), (23, 1, 79), (24, 2, 77), (26, 1, 79), (27, 1, 77), (28, 3.5, 76)],
        [(0, 1, 71), (1, 3, 78), (4, 1, 76), (5, 1, 74), (6, 2, 79), (8, 2, 78), (10, 2, 81), (12, 3, 76), (15, 1, 73), (16, 1, 71), (17, 1, 76), (18, 2, 79), (20, 2, 83), (22, 1, 81), (23, 1, 79), (24, 3, 78), (27, .5, 76), (27.5, .5, 74), (28, 3.5, 76)],
        [(1, 3, 83), (4, 3.5, 79), (8, 1, 74), (9, 1, 79), (10, 2, 81), (12, 3.5, 78), (16, 2, 76), (18, 2, 79), (20, 3, 83), (23, 1, 79), (24, 3.5, 76), (28, 2, 78), (30, 2, 74)]]
ANSWER = [[(2, 2, 79), (4, 3.5, 81), (8, 3, 83), (11, 1, 81), (12, 3.5, 79), (16, 2, 83), (18, 2, 86), (20, 3.5, 84), (24, 2, 83), (26, 2, 79), (28, 3.5, 81)], [(2, 2, 62), (4, 3.5, 65), (8, 3, 69), (11, 1, 67), (12, 3.5, 64), (16, 3, 65), (19, 1, 67), (20, 3.5, 70), (24, 2, 69), (26, 2, 65), (28, 3.5, 64)],
          [(0, 3.5, 78), (4, 3.5, 79), (8, 2, 81), (10, 2, 86), (12, 3.5, 85), (16, 2, 83), (18, 2, 79), (20, 3.5, 83), (24, 2, 78), (26, 2, 86), (28, 3.5, 85)], [(0, 3.5, 71), (4, 3.5, 67), (10, 2, 69), (12, 3.5, 66), (16, 3.5, 64), (20, 2, 67), (22, 2, 71), (24, 3.5, 67), (28, 3.5, 69)]]
WHO = ['psb', 'horn', 'psb', 'rec']; TRI = [False, False, True, False]
def halves(q): return q if isinstance(q, tuple) else (q,)
def pad(k):
    D = Desk(); seats = (('cb', .55, .5, .35), ('vc', .8, .42, .4), ('vla', .7, .12, .45), ('vln', .55, -.30, .5), ('vln', .62, -.52, .5))
    for b, bar in enumerate(PAD[k]):
        v = .36 + .16 * np.sin(np.pi * ((b % 4) + .5) / 4)
        for (g, lv, pan, far), q in zip(seats, bar):
            q = halves(q)
            for i, m in enumerate(q): L = 4 / len(q); D.put(bow(g, m, L * BEAT, v, b + i, rise=.16, fall=.85, swell=.30), b * 4 + i * L - .10, lv * (.8 + .5 * v), pan, far, .018)
    out(f'm{k}_pad', lp(bell(D.mix(3.8, 1.2), 320, -2.5), 9500), 80, L=-25)
def move(k):
    """what walks underneath: short bows of celli and violas, a harp in the low strings"""
    D = Desk(); n = 12 if TRI[k] else 8; pat = [[0, 2, 1, 2, 3, 2, 1, 2], [0, 1, 2, 1, 3, 1, 2, 1], [0, 1, 2, 3, 2, 1, 0, 1, 2, 3, 2, 1], [0, None, 2, None, 1, None, 2, 3]][k]; acc = [1., .5, .62, .5] if not TRI[k] else [1., .5, .6]
    for b, bar in enumerate(PAD[k]):
        t = [halves(q)[0] for q in bar[:4]]; low = [t[1], t[2], t[3], t[1] + 12]; lift = 1 + .22 * ((b % 4) / 3)
        for i in range(n):
            p = pat[i]; 
            if p is None: continue
            m = low[p]; a = acc[i % len(acc)] * lift; g = 'vcs' if m < 62 else 'vlas'; D.put(take(g, m, .3 + .5 * a, b * n + i)[:int(1.2 * SR)], b * 4 + i * 4 / n, .50 * a, .4 if g == 'vcs' else .1, .32, .007)
        D.put(pluck('harp', t[0] if t[0] > 40 else t[0] + 12, 2.4, .7), b * 4, .9, -.2, .3); D.put(pluck('harp', t[1] + (0 if k != 3 else 12), 2.4, .5), b * 4 + 2, .5, -.25, .3)
    out(f'm{k}_move', lp(D.mix(2.6, 1.3), 10500), 64, mono=True, L=-27)
def song(k):
    D = Desk(2)
    def line(notes, g, at, gain, pan, far, v, leg=.28):
        for i, (b, l, m) in enumerate(notes):
            sec = l * BEAT; x = bow(g, m, sec, v + .2 * min(1, l / 3) * (m > 76), i, rise=.05 if l < 1 else .10, fall=.16 if l < 1 else leg, swell=.25 if l < 1 else .5); D.put(x, at + b - (.05 if g != 'psb' else .08), gain * (.82 + .25 * min(1, l / 2)), pan, far, .014)
    line(TUNE[k], 'solo', 0, .8, -.12, .42, .3); g = WHO[k]; line(ANSWER[k], g, 32, {'psb': .55, 'horn': .8, 'rec': .8}[g], .18, .6, .4, .5)
    out(f'm{k}_song', lp(bell(hp(D.mix(4.2, 1.1), 130), 3600, -5 if g == 'psb' else -2, .8), 7500), 64, mono=True, L=-26)
def high(k):
    """when the sky is full: all violins take the tune, horns hold the chords, the kettledrum rolls in"""
    D = Desk(); H = [[59, 62, 67], [57, 62, 66], [59, 64, 67], [60, 64, 67], [59, 62, 67], [57, 60, 64], [60, 64, 67], [57, 62, 66]] if k == 0 else [sorted({(q if q > 55 else q + 12) for q in [halves(v)[-1] for v in bar[1:4]]}) for bar in PAD[k]]
    for i, (b, l, m) in enumerate(TUNE[k]):
        for g, dm, a, pan in (('vln', 0, .8, -.45), ('vla', -12, .6, .2)) + ((('vln', 12, .22, -.6),) if m < 80 else ()): D.put(bow(g, m + dm, l * BEAT, .75, i, rise=.05, fall=.22 if l < 1 else .4, swell=.25), b - .05, a, pan, .45, .012)
    for b, c in enumerate(H):
        for i, m in enumerate(c): D.put(bow('horn', m, 4 * BEAT, .45, i, rise=.12, fall=.6, swell=.5), b * 4 - .04, .34, .35 - .2 * i, .6, .02)
        D.put(bow('tuba', halves(PAD[k][b][0])[0], 4 * BEAT, .3, 0, rise=.12, fall=.5), b * 4, .30, .1, .4)
        n = 12 if TRI[k] else 16; t = [halves(q)[0] for q in PAD[k][b][2:]]; up = [t[0] + 12, t[1] + 12, t[2], t[1] + 12]
        for i in range(n): D.put(take('vlns', up[i % 4] if up[i % 4] > 55 else up[i % 4] + 12, .4, b * n + i)[:int(.9 * SR)], b * 4 + i * 4 / n, .17 * (1. if i % 4 == 0 else .6), -.35, .4, .006)
    for b in (3, 7):
        r = one(W + 'Percussion/Timpani/Rolls/Timpani3_Roll_v3*.wav'); q = r[:int(4 * BEAT * SR)] * np.linspace(0, 1, int(4 * BEAT * SR)) ** 2; D.put(q / np.abs(q).max(), b * 4, .5, .15, .5, 0); c = one(S + 'Suspended Cymbal 1/susCymb1_cresc_2s.wav'); c = c / np.abs(c).max(); i = int(np.argmax(np.abs(c))); D.put(c[:int(6 * SR)], (b + 1) * 4 - i / SR / BEAT, .22, -.1, .5, 0)
    out(f'm{k}_high', lp(D.mix(3.8, 1.1), 12000), 80, L=-24)
def drum():
    FD = V + 'Membranophones/Struck Membranophones/Frame Drum/'; BD = V + 'Membranophones/Struck Membranophones/Bass Drum 1/'; n = lambda x: x / np.abs(x).max()
    for name, tri in (('drum', False), ('drum3', True)):
        D = Desk(); st = 3 if tri else 4
        for b in range(8):
            D.put(n(one(BD + '*v5*', b)), b * 4, .55, 0, .25, .005); D.put(n(one(BD + '*v3*', b)), b * 4 + (2 if not tri else 2), .34, 0, .25, .005)
            P = {0: 1., 3: .42, 4: .5, 6: .62, 8: .9, 11: .42, 12: .5, 14: .6} if not tri else {0: 1., 2: .5, 3: .55, 5: .5, 6: .9, 8: .5, 9: .6, 11: .55}
            if b % 4 == 3: P = {**P, **({13: .5, 15: .7} if not tri else {10: .7})}
            for i, a in P.items(): x = one(FD + ('HDrumL_Hit_v3*' if a > .8 else 'HDrumS_Hit_v3*' if i % 2 == 0 else 'HDrumS_HitMuted_v3*'), b + i); D.put(n(x), b * 4 + i / st, .62 * a, -.15 if i % 2 else .15, .3, .006)
            for i in range(4): D.put(n(one(S + 'Sleigh Bells/Sleighbells_Hit*', i)), b * 4 + i + (.5 if not tri else 2 / 3), .05 + .025 * (i % 2), .3, .3, .008)
        out(name, D.mix(1.8, 1.4), 64, mono=True, L=-25)

# ---- beds: loops of twelve seconds -------------------------------------------------------------------------------------------
B = 12 * SR
def grains(L, sec=2.6, n=B, seed=3):
    """a long even stretch of weather out of short clips: overlapping pieces, each from another moment"""
    r = np.random.default_rng(seed); g = int(sec * SR); hop = n // round(n / (g / 2)); w = np.sin(np.pi * (np.arange(g) + .5) / g); y = np.zeros(n)
    for i in range(0, n, hop):
        x = L[r.integers(len(L))]; a = r.integers(0, max(1, len(x) - g)); q = x[a:a + g]; q = np.pad(q, (0, g - len(q))); q = q / (np.sqrt((q ** 2).mean()) + 1e-6); np.add.at(y, (i + np.arange(g)) % n, q * w)
    return y * .1
def ring(x, n=B): y = np.zeros(n); np.add.at(y, np.arange(len(x)) % n, x); return y
def wet(x, sec, dark, a): h = np.zeros(len(x)); q = room(sec, dark).mean(1); h[:len(q)] = q; return x + a * np.fft.irfft(np.fft.rfft(x) * np.fft.rfft(h), len(x))
def beds():
    wind = grains([wav(X + '3-117504-A-16.wav'), wav(X + '3-117504-B-16.wav')], 3.4, seed=2); out('wind', bell(hp(wind, 140), 900, 5, .8), 56, L=-27)
    oc = [hp(one(V + 'Membranophones/Other Membranophones/Ocean Drum/*Sus_%d*' % i), 500)[3 * SR:12 * SR] for i in (1, 2, 3)]; sn = grains(oc, 1.1, seed=5); cr = grains([hp(wav(X + '5-263501-A-25.wav'), 500), hp(wav(X + '5-263491-A-25.wav'), 500)], .35, seed=6); out('snow', lp(sn + .35 * np.tanh(cr * 3) / 3, 9000), 56, L=-26)
    sea = grains([wav(X + '5-208810-A-11.wav')[SR:], wav(X + '4-182613-A-11.wav')], 3.6, seed=8); out('sea', bell(hp(sea, 90), 500, 2), 56, L=-27)
    # the dark cloud: thunder that does not stop, celli trembling on a wrong interval, wind through a gap. Most of it lies between 200 and 2000 Hz, where phones can speak
    th = grains([wav(X + f'5-156999-{c}-19.wav') for c in 'ABCDE'] + [wav(A + 'thunder1.mp3')[:3 * SR], wav(A + 'thunder2.mp3')[:4 * SR]], 1.7, seed=11); th = np.tanh(bell(hp(th, 120), 420, 10, .55) * 7) / 5; y = np.zeros(B)
    for i, m in enumerate((50, 51, 57, 44)): x = np.concatenate([take('trem', m, .8, j)[int(.3 * SR):int(5 * SR)] * np.hanning(int(4.7 * SR)) for j in range(3)]); y += ring(np.roll(np.pad(x[:B], (0, max(0, B - len(x)))), i * SR * 2)) * (.9, .7, .5, .8)[i]
    gap = grains([warp(wav(X + '3-117504-B-16.wav'), .7)], 2.5, seed=12); out('dread', lp(wet(th * .9 + y * .55 + bell(hp(gap, 300), 700, 8, 1.2) * .5, 2.4, 1.2, .35), 6500), 72, L=-20)
    av = grains([wav(X + '5-117773-A-16.wav')] + [wav(X + f'5-156999-{c}-19.wav') for c in 'BCD'], 1.4, seed=14); hiss = grains(oc, .7, seed=15); rock = grains([wav(X + '5-263491-A-25.wav')], .3, seed=16); out('slide', np.tanh((bell(hp(av, 90), 300, 11, .6) * 1.0 + hiss * .5 + lp(rock, 3000) * .5) * 2.2) / 2, 72, L=-19)
    ice = grains([wav(A + 'ice.mp3')], 4., seed=18) * .5; dr = np.zeros(B); d = [wav(X + '2-139748-A-15.wav'), wav(X + '2-139749-A-15.wav')]
    for i, t in enumerate((.6, 2.1, 2.9, 4.6, 6.4, 7.0, 8.9, 10.3)): q = d[i % 2]; j = int(np.argmax(np.abs(q))); q = q[max(0, j - 400):j + int(.35 * SR)] * np.exp(-np.arange(min(len(q), 400 + int(.35 * SR)))[:len(q[max(0, j - 400):j + int(.35 * SR)])] / SR / .12); np.add.at(dr, (int(t * SR) + np.arange(len(q))) % B, q / np.abs(q).max() * (.3 + .4 * ((i * 7) % 5) / 5))
    out('cave', wet(ice + hp(dr, 400) * .5, 3.4, .8, .8), 56, L=-27)

# ---- single sounds, all in one file -----------------------------------------------------------------------------------------
def cut(x, a, b, fi=.004, fo=.08): q = x[max(0, int(a * SR)):int(b * SR)].copy(); i, o = min(len(q), int(fi * SR)), min(len(q), int(fo * SR)); q[:i] *= np.linspace(0, 1, i); q[-o:] *= np.linspace(1, 0, o) ** 1.6; return q
def peaks(x, n, gap=.3): e = np.abs(x).copy(); L = []; [(L.append(i := int(np.argmax(e))), e.__setitem__(slice(max(0, i - int(gap * SR)), i + int(gap * SR)), 0)) for _ in range(n)]; return sorted(L)
def add(*q):
    n = max(int(a * SR) + len(x) for x, a, _ in q); y = np.zeros(n)
    for x, a, g in q: i = int(a * SR); y[i:i + len(x)] += x * g
    return y
nz = lambda x: x / (np.abs(x).max() + 1e-9)
def fx():
    F = {}; P = lambda name, x, L, win=.4: F.__setitem__(name, level(hp(x if name not in CAP else cut(x, 0, CAP[name], 0, CAP[name] * .4), 45), L, win)); FD = V + 'Membranophones/Struck Membranophones/Frame Drum/'; BD = V + 'Membranophones/Struck Membranophones/Bass Drum 1/'; CY = S + 'Suspended Cymbal 1/susCymb1_'; MT = S + 'Mark Trees/Legacy/windchimes_'; GL = V + 'Idiophones/Friction Idiophones/Wine Glasses/Sustains/**/'
    # halos: a plucked psaltery and a harp on the same note, far walls around them; the background harp; sparks
    for m in (62, 66, 70, 74, 78, 82, 86): P(f'n{m}', cut(hall(add((pluck('psp', max(m, 66), 2.4) if m >= 66 else pluck('harp', m, 2.4, .8), 0, .55), (pluck('harp', m, 2.4, .6), 0, .8), (bow('psb', max(70, m), .5, .4, rise=.12, fall=.9) if m >= 70 else np.zeros(9), .03, .10)), 2.8, .9, .42), 0, 2.5, fo=.9), -19)
    for m in (50, 55, 59, 62, 66, 71, 74, 79, 83): P(f'h{m}', cut(hall(pluck('harp', m, 2.2, .3), 2.6, 1.1, .35), 0, 2.3, fo=.9), -24)
    for m in (84, 91, 96): P(f's{m}', cut(hall(add((pluck('glock', m, .9, .2), 0, .5), (pluck('psp', m - 12, .8), 0, .5)), 1.4, .8, .25), 0, .8, fo=.5), -25)
    # snow under four paws
    wet_, ice, slow = (hp(wav(X + f), 110) for f in ('5-263501-A-25.wav', '5-263491-A-25.wav', '5-263490-A-25.wav')); G = [cut(wet_, i / SR - .04, i / SR + .17, .01, .09) for i in peaks(wet_, 8)]
    for i, q in enumerate(G): P(f'paw{i}', warp(nz(q), 1.18), -27, .1)
    for i in range(4): a, b = G[i * 2], G[i * 2 + 1]; P(f'soft{i}', hall(add((warp(nz(a), .82), 0, .8), (warp(nz(b), .95), .05, .6), (nz(one(BD + '*v3*', i))[:int(.3 * SR)], 0, .55), (cut(hp(one(V + 'Membranophones/Other Membranophones/Ocean Drum/*Sus_2*'), 700), 8, 8.5, .02, .4) * 60, .02, .20)), .9, 1.3, .18, tail=.3), -18)
    P('hard', hall(add((nz(one(BD + '*v7*'))[:SR], 0, .9), (nz(one(FD + 'HDrumL_Hit_v3*')), 0, .7), (warp(nz(cut(ice, 4.55, 4.98, .01, .15)), .7), .01, .7), (wav(A + 'thud.mp3') / 1.3, 0, .5), (warp(nz(G[3]), .6), .04, .7)), 1.4, 1.3, .25, tail=.5), -14)
    wd = wav(X + '3-117504-A-16.wav'); env = lambda n, a, p=1.: np.sin(np.pi * np.linspace(0, 1, n) ** a) ** p; gust = lambda sec, r0, r1, a, f=700, g=9, at=.4: (lambda n: (lambda q: q * env(len(q), a, 1.4))(bell(hp(warp(wd[int(at * SR):], np.linspace(r0, r1, n)), 260), f, g, .8)))(int(sec * SR))
    P('leap', add((nz(gust(.62, 1.3, 2.3, .6, 1400, 9)), 0, .8), (warp(nz(G[5]), 1.05), 0, .5)), -22); P('lift', hall(nz(gust(1.9, 1., 2.4, .9, 1100, 11, 1.)), 1.6, 1, .25, tail=.4), -21); P('rush', hall(add((nz(gust(2.4, 1.6, 3.2, .45, 1800, 11, .2)), 0, 1), (nz(cut(wav(A + 'riser.mp3'), 3.6, 5., .2, .2)), 0, .35), (nz(one(CY + 'hit_mp1.wav'))[:3 * SR], .02, .25)), 2, .9, .25, tail=.6), -18)
    sp = [wav(X + f'3-16459{i}-A-15.wav') for i in (2, 3, 4, 5)]; on = [int(np.argmax(np.abs(q) > .2 * np.abs(q).max())) / SR for q in sp]; C = [nz(cut(q, max(0, o - .01), o + .8, .004, .3)) for q, o in zip(sp, on)]
    P('splash', hall(add((warp(C[1], .62), 0, .9), (warp(C[2], .74), .03, .7), (warp(C[0], .55), .09, .8), (C[2], .28, .3), (nz(one(BD + '*v5*'))[:SR], 0, .5), (nz(cut(wav(X + '5-208810-A-11.wav'), 1.1, 2.6, .05, 1.)), .05, .4)), 1.6, 1.2, .22, tail=.5), -15); P('skim', add((warp(C[2], 1.25), 0, .8), (warp(C[3], 1.0), .07, .6), (warp(C[1], 1.5), .14, .5)), -19)
    # the dark cloud, touched: a crack close by, the rest rolls away through the mountains
    t0, t1, t2 = (nz(wav(A + f'thunder{i}.mp3')) for i in (0, 1, 2)); ty = lambda k, v: nz(one(W + f'Percussion/Timpani/Timpani{k}_Hit_{v}*.wav'))
    P('storm', hall(np.tanh(bell(add((t0, 0, 1.), (cut(t1, 0, 4., .002, 1.5), .03, .8), (ty(2, 'v4'), 0, .5), (nz(one(BD + '*v7*'))[:SR], 0, .5)), 900, 6, .6) * 1.6) / 1.5, 2.6, 1.1, .2, tail=.3)[:int(4.2 * SR)], -11); P('far', hall(cut(lp(bell(t2, 500, 8, .7), 2600), 0, 2.6, .05, 1.4), 3, 1.1, .5, tail=.6), -20)
    P('burst', hall(add((cut(t0, 0, .8, .002, .5), 0, .7), (nz(one(CY + 'hit_f1.wav'))[:3 * SR], 0, .5), (warp(C[2], .8), .02, .25), (nz(gust(1., 2., 1., .3, 1300, 8)), .02, .5)), 2.4, 1, .3, tail=.3), -15)
    # light: chimes, cymbal, harps, a horn in the distance
    chord = lambda ms, g, v=.5, gap=.0, sec=2.8: add(*[(pluck(g, m, sec, v), i * gap, .6) for i, m in enumerate(ms)]); cy = nz(one(CY + 'cresc_1.5s.wav')); pk = np.argmax(np.abs(cy)) / SR; mk = lambda n: nz(one(MT + n + '.wav'))
    P('blaze', hall(add((cut(cy, max(0, pk - .55), pk + 3, .3, 2.), 0, .55), (mk('fastAsc1')[:3 * SR], 0, .35), (ty(1, 'v3'), .5, .6), (nz(one(BD + '*v7*'))[:SR], .5, .6), (add(*[(bow('horn', m, 2.2, .8, rise=.06, fall=1.2), 0, 1) for m in (50, 57, 62, 66)]), .5, .55), (chord((62, 66, 69, 74, 78, 81), 'harp', .8, .05), .5, .6)), 3.4, 1, .4, tail=.6), -14)
    P('power', hall(add((mk('fastAsc1')[:int(2.2 * SR)], 0, .5), (chord((74, 78, 81, 86), 'psp', .5, .055, 2.), .05, .7), (pluck('glock', 98, 1.6, .3), .28, .35)), 2.6, .9, .4, tail=.3), -18); P('ring', hall(add((nz(cut(one(GL + 'glass2*Slow*'), .6, 3., .25, 1.4)), 0, .6), (nz(cut(one(GL + 'glass4*Slow*'), .6, 3., .35, 1.4)), 0, .5)), 2.8, .9, .5, tail=.2), -20); P('shield', hall(add((nz(one(CY + 'hit_bell_mf1.wav'))[:3 * SR], 0, .5), (pluck('glock', 86, 2., .7), 0, .6), (cut(t0, 0, .5, .002, .4), 0, .35)), 2.4, .9, .35, tail=.3), -16)
    P('down', hall(add((mk('slowDesc1')[:int(2.8 * SR)], 0, .5), (warp(bow('vc', 57, 2.2, .5), np.linspace(1., .5, int(2.2 * SR))), 0, .5)), 2.8, 1, .45, tail=.3), -19); P('star', hall(add((mk('asc1')[:int(1.6 * SR)], 0, .4), (pluck('glock', 91, 1.8, .7), .02, .5), (pluck('glock', 98, 1.8, .7), .12, .5), (pluck('glock', 103, 1.6, .5), .22, .35), (chord((79, 83, 86), 'psp', .5, .06, 1.8), 0, .5)), 2.8, .85, .45, tail=.3), -16)
    fwk = wav(X + '2-117616-A-48.wav'); fw2 = wav(X + '2-117615-A-48.wav'); q = peaks(fw2, 3, .5); P('meteor', hall(np.tanh(add((nz(one(BD + '*v7*'))[:SR], 0, .9), (t0, 0, .8), (cut(nz(wav(A + 'fire.mp3')), 2, 3.6, .02, 1.), .03, .6)) * 1.5) / 1.5, 2, 1.2, .25, tail=.3), -12)
    for i, p in enumerate((peaks(fwk, 1)[0], q[0], q[-1])): P(f'boom{i}', hall(lp(cut((fwk, fw2, fw2)[i], p / SR - .03, p / SR + 1., .01, .6), 4200), 3, 1.3, .6, tail=.9), -21)
    P('gift', hall(add((chord((67, 74, 79, 83, 86), 'psp', .5, .075, 2.), 0, .6), (chord((55, 62, 67, 71), 'harp', .5, .075, 2.4), 0, .7), (mk('asc1')[:2 * SR], .1, .22)), 2.6, .9, .35, tail=.3), -19); P('count', hall(chord((55, 62, 67, 71, 74), 'harp', .4, .16, 2.6), 3, 1, .4, tail=.4), -21)
    P('record', hall(add((chord((55, 62, 67, 71, 74, 79), 'harp', .8, .09, 2.8), 0, .7), (add(*[(bow('horn', m, 2.4, .7, rise=.1, fall=1.2), 0, 1) for m in (55, 62, 67, 71)]), .5, .5), (bow('vln', 86, 2.4, .7, rise=.4, fall=1.2), .5, .4), (cut(cy, max(0, pk - .5), pk + 2.5, .3, 1.8), 0, .3)), 3.2, 1, .4, tail=.4), -17)
    P('tick', add((nz(pluck('harp', 83, .16, .3)), 0, .7), (nz(wav(A + 'knock.mp3'))[:int(.05 * SR)], 0, .25)), -25, .1)
    # animals, people, ice
    cb = lambda m, sec: bow('vc', m, sec, .5, rise=.25, fall=.8, swell=.6); bend = lambda x, pts: warp(x, np.interp(np.linspace(0, 1, int(len(x) * .95)), [p[0] for p in pts], [2 ** (p[1] / 12) for p in pts]))
    P('whale0', hall(add((lp(bend(cb(62, 3.2), ((0, -7), (.3, 4), (.62, 5), (1, -9))), 2200), 0, .8), (lp(bend(cb(45, 2.6), ((0, 0), (.5, 3), (1, -5))), 1500), .2, .5)), 4.5, 1.3, 1.3, tail=1.4), -20); P('whale1', hall(add((lp(bend(cb(69, 2.0), ((0, 5), (.4, -3), (1, 7))), 2600), 0, .7), (lp(bend(cb(57, 2.4), ((0, 2), (.5, -6), (1, 3))), 1800), 1.1, .7)), 4.5, 1.3, 1.3, tail=1.4), -20)
    P('blow', hall(nz(bell(hp(wav(X + '5-208810-A-11.wav')[int(1.1 * SR):int(2.5 * SR)], 500), 1600, 6) * np.concatenate([np.linspace(0, 1, int(.06 * SR)) ** .6, np.exp(-np.arange(2 * SR) / SR / .32)])[:int(2.5 * SR) - int(1.1 * SR)]), 2, 1.1, .35, tail=.3), -19)
    sb = one(S + 'Sleigh Bells/sleighbell1_shake1.wav'); P('bells', hall(cut(sb, 0, 2.2, .01, .8), 2, .9, .25, tail=.3), -22); P('wings', add(*[(nz(gust(.16, 2.2, 1.6, .5, 900, 9, .1 + .31 * i)), .085 * i + .01 * (i % 3), .9 - .055 * i) for i in range(13)]), -24)
    P('horn', hall(add((bow('tuba', 38, 2.6, .9, rise=.12, fall=.7, swell=.15), 0, .8), (bow('horn', 45, 2.6, .9, rise=.14, fall=.7, swell=.15), .01, .7)), 4.5, 1.2, 1., tail=1.3), -18); P('deck', hall(add((nz(wav(A + 'knock.mp3')), 0, .7), (nz(one(FD + 'HDrumS_Hit_v3*', 1)), 0, .6)), .7, 1.3, .2, tail=.2), -19); P('iron', hall(add((nz(wav(A + 'metal.mp3')), 0, .5), (nz(wav(A + 'thud.mp3')), 0, .6)), 1.4, 1, .3, tail=.3), -19)
    P('crack', hall(add((nz(cut(ice, 4.55, 4.98, .004, .2)), 0, .9), (warp(nz(cut(ice, .15, .6, .004, .2)), 1.3), .04, .5), (nz(one(FD + 'HDrumS_Hit_v3*')), 0, .35)), 1.8, .9, .35, tail=.3), -17)
    gapn = int(.06 * SR); tab, L, at = {}, [], int(.1 * SR); L.append(np.zeros(at))
    for k, x in F.items(): tab[k] = [round(at / SR, 4), round(len(x) / SR, 4)]; L += [x, np.zeros(gapn)]; at += len(x) + gapn
    for k, x in F.items(): print(f'  {k:7s} {len(x) / SR:5.2f} s  peak {np.abs(x).max():.2f}  on a phone {loud(x):6.1f} dB')
    out('fx', np.concatenate(L), 96, loop=False); 
    # the chords of every half bar, for everything that is played while the game runs
    half = lambda bar, i: sorted({h[min(i, len(h) - 1)] for h in map(halves, bar)}); json.dump({'at': tab, 'chords': [[half(b, i) for b in P_ for i in (0, 1)] for P_ in PAD]}, open(O + 'fx.json', 'w'), separators=(',', ':'))
if __name__ == '__main__':
    for j in sys.argv[1:]: n, _, k = j.partition(':'); globals()[n](*([int(k)] if k else []))
