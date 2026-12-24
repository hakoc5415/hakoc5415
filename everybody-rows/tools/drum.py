# Makes assets/drum.wav: a big war drum that is still a drum on the small loudspeaker of a phone.
# The deep part was there before (tools/drum-deep.wav), but a phone cannot play anything that deep. On top of it come its own overtones, the
# ringing of the skin, and the slap of the beater, all in the range a phone plays well.   python3 tools/drum.py
import numpy as np, wave, os
here = os.path.dirname(os.path.abspath(__file__)); sr = 44100
w = wave.open(here + '/drum-deep.wav'); deep = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(float) / 32768; assert w.getframerate() == sr and w.getnchannels() == 1
n = len(deep); t = np.arange(n) / sr; rng = np.random.default_rng(26)
def band(x, lo, hi, s=.35):   # soft edges, no ringing
    X = np.fft.rfft(x, 2 * n); f = np.fft.rfftfreq(2 * n, 1 / sr) + 1e-9; g = 1 / (1 + (lo / f) ** (2 / s)) / (1 + (f / hi) ** (2 / s)); return np.fft.irfft(X * g)[:n]
on = int(np.argmax(np.abs(deep) > .05)); tt = np.maximum(0, t - on / sr); live = (t >= on / sr) * 1.
over = band(np.tanh(deep * 7), 170, 1500) * np.exp(-tt * 7)
skin = np.zeros(n)
for k, (r, a, d) in enumerate([(1, 1, 7), (1.59, .9, 9), (2.14, .8, 11), (2.3, .55, 12), (2.65, .6, 14), (2.92, .5, 16), (3.5, .42, 20), (4.06, .36, 24), (5.1, .28, 30), (6.2, .2, 36)]):
    f = 172 * r; skin += a * np.sin(2 * np.pi * (f * tt + f * .22 * .022 * (1 - np.exp(-tt / .022))) + k * 1.7) * np.exp(-tt * d) * live
noise = rng.standard_normal(n); slap = band(noise, 700, 3400) * np.exp(-tt / .016) * live + .5 * band(noise, 350, 1100) * np.exp(-tt / .045) * live
norm = lambda x: x / np.abs(x).max(); rise = np.minimum(1, tt / .0012)
mix = norm(deep) * .40 + (norm(over) * .40 + norm(skin) * .62 + norm(slap) * .66) * rise
mix = np.tanh(mix * 1.7); mix *= .95 / np.abs(mix).max(); mix[-2000:] *= np.linspace(1, 0, 2000)
o = wave.open(here + '/../assets/drum.wav', 'wb'); o.setnchannels(1); o.setsampwidth(2); o.setframerate(sr); o.writeframes((mix * 32767).astype(np.int16).tobytes()); o.close()
X = np.abs(np.fft.rfft(mix)) ** 2; f = np.fft.rfftfreq(n, 1 / sr); print('onset ms', round(on / sr * 1000, 1), 'share %', [round(100 * X[(f >= a) & (f < b)].sum() / X.sum(), 1) for a, b in [(20, 120), (120, 300), (300, 700), (700, 1500), (1500, 4000), (4000, 12000)]])
