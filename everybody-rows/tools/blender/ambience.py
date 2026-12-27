"""The sound of each place: CC0 field recordings, and a real crowd grown from the recorded RO shouts. Everything is a ring, so it can loop from any point."""
import numpy as np, subprocess, os
SR = 44100; A = '/home/user/hakoc5415/everybody-rows/assets/'; M = [p for p in (f'/root/work/ext/npm/mav/{q}Sounds/' for q in ('', 'package/', 'Runtime/', 'Assets/')) if os.path.isdir(p)] or [os.popen("find /root/work/ext/npm/mav -type d -name Sounds | head -1").read().strip() + '/']; M = M[0]; os.makedirs(A + 'amb', exist_ok=True); R = np.random.default_rng(4)
def load(f, ch=2): return np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', f, '-f', 'f32le', '-ac', str(ch), '-ar', str(SR), '-'], capture_output=True).stdout, np.float32).reshape(-1, ch).copy()
def ring(x, sec, fade=1.2):   # a loop of sec seconds, its end melted into its beginning
    n, f = int(sec * SR), int(fade * SR); x = np.tile(x, (1 + (n + f) // len(x), 1))[:n + f] if len(x) < n + f else x[:n + f]; k = np.sqrt(np.linspace(0, 1, f))[:, None]; y = x[:n].copy(); y[:f] = x[:f] * k + x[n:n + f] * np.sqrt(1 - k ** 2); return y
def filt(x, lo=0, hi=22000, soft=.3): n = len(x); X = np.fft.rfft(x, axis=0); f = np.fft.rfftfreq(n, 1 / SR); g = 1 / (1 + np.exp(-(np.log2(np.maximum(f, 1) / max(lo, 1))) / (soft * .3))) if lo else np.ones_like(f); g = g / (1 + np.exp((np.log2(np.maximum(f, 1) / hi)) / (soft * .3))); return np.fft.irfft(X * g[:, None], n, axis=0).astype(np.float32)
def norm(x, rms): return x * (rms / max(np.sqrt((x ** 2).mean()), 1e-9))
def save(x, name, kb=64, loop=True):
    if loop: x = np.concatenate([x[-SR // 2:], x, x[:SR]])
    x = np.tanh(x * 1.02) if np.abs(x).max() > .98 else x; p = subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-b:a', f'{kb}k', A + 'amb/' + name + '.mp3'], input=x.astype(np.float32).tobytes()); print(name, round(len(x) / SR, 1), 's', os.path.getsize(A + 'amb/' + name + '.mp3') // 1024, 'KB', 'peak', round(float(np.abs(x).max()), 2))
ro = load(A + 'ro-crowd.mp3', 1)[:, 0]; SH = [(0, .5), (1.14, .55), (2.3, .5), (3.36, .55), (4.38, .5), (5.38, .5), (6.34, .7)]
def crowd(sec, per, lo=.75, hi=1.7, smear=.5):
    """thousands of voices: pieces of the shouts, slower and faster, everywhere in time and space"""
    n = int(sec * SR); o = np.zeros((n, 2), np.float32)
    for i in range(int(sec * per)):
        a, l = SH[R.integers(7)]; rate = R.uniform(lo, hi); d = R.uniform(.18, .5) * l / rate + .08; m = int(d * SR); src = (a + .07 + R.uniform(0, .15)) * SR + np.arange(m) * rate; g = np.interp(src, np.arange(len(ro)), ro).astype(np.float32); w = np.sin(np.linspace(0, np.pi, m)) ** .7; g = g * w * R.uniform(.2, 1) ** 2; p = R.uniform(0, 1); q = (R.integers(n) + np.arange(m)) % n; o[q, 0] += g * np.sqrt(1 - p); o[q, 1] += g * np.sqrt(p)
    x = np.random.default_rng(1).normal(size=(int(smear * SR), 2)).astype(np.float32) * np.exp(-np.linspace(0, 5, int(smear * SR)))[:, None]; O = np.fft.rfft(o, axis=0) * np.fft.rfft(np.concatenate([x, np.zeros((n - len(x), 2), np.float32)]), axis=0); s = np.fft.irfft(O, n, axis=0).astype(np.float32); return norm(o, .06) + norm(s, .08)
B = lambda f: load(M + 'Soundscape/' + f); E = lambda f: load(M + 'Effects/' + f)
if __name__ == '__main__':
    S = 14.; stream, wind = ring(B('Bed/Bed-Stream.ogg'), S), ring(B('Bed/Bed-Wind.ogg'), S); t = np.arange(int(S * SR)) / SR; swell = (.65 + .35 * np.sin(2 * np.pi * t * 3 / S))[:, None] * (.8 + .2 * np.sin(2 * np.pi * t * 5 / S + 1))[:, None]
    def gulls(n, sec):
        o = np.zeros((int(sec * SR), 2), np.float32)
        for i in range(n):
            t0 = R.uniform(0, sec); p = R.uniform(.1, .9); f0 = R.uniform(1500, 2300)
            for j in range(R.integers(2, 6)):
                d = R.uniform(.16, .34); m = int(d * SR); u = np.linspace(0, 1, m); f = f0 * (1 + .35 * np.sin(np.pi * u ** .6) - .25 * u); ph = 2 * np.pi * np.cumsum(f) / SR; g = (np.sin(ph) + .6 * np.sin(2 * ph + .4) + .35 * np.sin(3 * ph)) * np.sin(np.pi * u) ** .6 * (1 + .35 * np.sin(2 * np.pi * 55 * u * d)); q = (int((t0 + j * R.uniform(.28, .42)) * SR) + np.arange(m)) % len(o); a = R.uniform(.012, .035); o[q, 0] += g * a * (1 - p); o[q, 1] += g * a * p
        return o
    sea = norm(filt(stream, 90, 2400), .07) * swell + norm(filt(wind, 60, 900), .025); save(sea + gulls(9, S), 'fjord'); save(norm(filt(stream, 50, 1700), .11) * swell + norm(wind, .05) + gulls(2, S), 'ocean'); st = filt(ring(B('Mid/Mid-Rain-Steady-Close.ogg')[int(4 * SR):], S), 200, 9000);   # rain only: thunder is heard when the lightning strikes (voyage.js), not whenever the ring comes round
    save(norm(st, .055) + norm(filt(stream, 40, 900), .08) * swell + norm(wind, .05) + norm(filt(wind, 40, 260), .06) * swell, 'storm', 80); save(norm(filt(stream, 120, 3500), .05) * swell + norm(filt(wind, 200, 2500), .035), 'ice')
    murmur = filt(crowd(S, 26, .8, 1.5), 120, 3200); room = ring(B('Bed/Bed-Room-Tone.ogg'), S); save(norm(murmur, .035) + norm(room, .012) + norm(filt(ring(B('Mid/Mid-Ventilation-Hum.ogg'), S), 60, 800), .008), 'mall'); save(norm(ring(B('Bed/Bed-Crickets-Night.ogg'), S), .03) + norm(filt(wind, 80, 700), .012) + norm(filt(murmur, 150, 1400), .010), 'night'); clock = ring(B('Details/Detail-Clock-Ticking.ogg'), S); save(norm(filt(murmur, 150, 1800), .022) + norm(room, .012) + norm(clock, .010), 'chamber')
    tr = ring(B('Bed/Bed-Distant-Traffic.ogg'), S); save(norm(tr, .05) + norm(murmur, .026), 'street'); big = crowd(S, 150, .7, 1.7, .7); save(norm(filt(big, 90, 5000), .10), 'stands', 80); save(norm(filt(crowd(S, 90, .9, 1.9), 160, 6000), .06) + norm(ring(B('Bed/Bed-Forest-Birds-Wind.ogg'), S), .012), 'parade', 80); save(norm(filt(stream, 60, 1500), .045) * swell + norm(filt(wind, 100, 1800), .04), 'north')
    fire = ring(B('Details/Detail-Fire-Crackles.ogg'), S); save(norm(fire, .06) + norm(ring(B('Bed/Bed-Drone-Deep-Loop.ogg'), S), .03) + norm(filt(murmur, 90, 1100), .02), 'fire')
    # single sounds
    def one(x, n, name, peak=.9, fade=.25): x = x[:int(n * SR)]; k = int(fade * SR); x[-k:] *= np.linspace(1, 0, k)[:, None]; save(x / np.abs(x).max() * peak, name, 80, False)
    first = lambda x, th=.08: x[max(0, int(np.argmax(np.abs(x).max(1) > th * np.abs(x).max())) - 200):]
    z = first(E('Weather/Thunder-Close-Strike.ogg'))[:int(1.6 * SR)]; one(np.tanh(1.5 * (z + 1.1 * filt(z, 350, 3600)) / np.abs(z).max()), 1.5, 'thunder0', .95, .8)   # the thunder drum of the shop: the crack, and just enough of what follows; the middle lifted, for the small loudspeaker of a phone
    one(first(E('Weather/Thunder-Close-Strike.ogg')), 5, 'thunder1', fade=1.5); one(first(E('Weather/Thunder-Mid-Crack-Rumble.ogg')), 5, 'thunder2', fade=1.5); one(first(E('Impacts/Wood-Crack.ogg')), .5, 'knock'); one(first(E('Impacts/Metal-Hit.ogg')), 1., 'metal'); one(first(E('Impacts/Thud-Heavy-Dirt.ogg')), .6, 'thud'); one(first(E('Moments/Whoosh-Stick.ogg')), 1., 'whoosh'); r = E('Moments/Riser-Cymbal-Swell.ogg'); one(r, min(len(r) / SR, 5), 'riser', .6)
    y = crowd(4.2, 420, .8, 2., .6); t = np.arange(len(y)) / SR; y = filt(y, 110, 6500) * (np.minimum(t / .22, 1) * np.exp(-np.maximum(t - 1.2, 0) * .95))[:, None]; one(y, 4.2, 'roar', .95, .4)
    c = np.zeros((int(.5 * SR), 2), np.float32)   # eight hundred pairs of hands
    for i in range(420): m = 700; q = int(abs(R.normal(0, .016)) * SR) + 200; p = R.uniform(); g = R.normal(size=m) * np.exp(-np.arange(m) / R.uniform(70, 190)); q = min(q, len(c) - m); c[q:q + m, 0] += g * (1 - p); c[q:q + m, 1] += g * p
    one(filt(c, 500, 5200), .5, 'hands')
