"""Tileable asphalt and paving: rg = normal, b = height, a = albedo"""
import numpy as np, cv2; from scipy.spatial import cKDTree
N = 1024; rng = np.random.default_rng(3); D = '/home/user/hakoc5415/rorush/assets/'
def fnoise(beta, seed, lo=1, hi=400):
    r = np.random.default_rng(seed); f = np.fft.fftfreq(N) * N; k = np.hypot(*np.meshgrid(f, f)); k[0, 0] = 1; a = k ** (-beta) * ((k >= lo) & (k <= hi)); x = np.fft.ifft2(np.fft.fft2(r.normal(size=(N, N))) * a).real; return (x - x.mean()) / x.std()
def voro(n, seed):
    r = np.random.default_rng(seed); p = r.random((n, 2)); q = np.concatenate([p + [i, j] for i in (-1, 0, 1) for j in (-1, 0, 1)]); t = cKDTree(q); g = (np.stack(np.meshgrid(np.arange(N), np.arange(N)), -1) + .5) / N; d, i = t.query(g.reshape(-1, 2), 2); return d[:, 0].reshape(N, N), d[:, 1].reshape(N, N), (i[:, 0] % n).reshape(N, N)
def pack(h, alb, k, name, q=90):
    gx = np.roll(h, -1, 1) - np.roll(h, 1, 1); gy = np.roll(h, -1, 0) - np.roll(h, 1, 0); n = np.stack([-gx * k, -gy * k, np.ones_like(h)], -1); n /= np.linalg.norm(n, axis=2, keepdims=True)
    H = (h - h.min()) / np.ptp(h); im = np.stack([n[..., 0] * .5 + .5, n[..., 1] * .5 + .5, H, np.clip(alb, 0, 1)], -1); cv2.imwrite(D + name + '.webp', (im[..., [2, 1, 0, 3]] * 255).round().astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, q])
d1, d2, i = voro(26000, 1); e = np.clip((d2 - d1) * N / 2.2, 0, 1); tone = np.random.default_rng(5).random(26000)[i]
dome = np.sqrt(np.clip(1 - (d1 * 165) ** 2, 0, 1)); wear = fnoise(1.6, 7, 1, 30); h = dome * e * (.6 + .5 * tone) * np.clip(.75 + .35 * wear, .2, 1.3) + .25 * fnoise(1., 8, 8, 200)
alb = .30 + .20 * tone * e + .05 * wear - .10 * (1 - e) + .10 * (tone > .93) * e
# cracks sealed with tar
c1, c2, _ = voro(9, 12); w = (c2 - c1) + .012 * fnoise(1.4, 15, 3, 60); cr = np.exp(-(w / .0035) ** 2) * (fnoise(1.6, 21, 1, 6) > .1); alb = alb * (1 - .75 * cr); h = h * (1 - cr) + .2 * cr; h = cv2.GaussianBlur(np.pad(h, 8, 'wrap'), (0, 0), .8)[8:-8, 8:-8]
pack(h, alb, 1.5, 'asphalt')
g = fnoise(.9, 31, 4, 400); s1, s2, j = voro(9000, 33); pit = np.exp(-(s1 * 260) ** 2) * (np.random.default_rng(6).random(9000)[j] > .7); h = .30 * g - pit * .9; alb = .56 + .045 * fnoise(1.7, 34, 1, 40) + .03 * g - .22 * pit; gum = np.zeros((N, N)); 
for x, y, r in rng.random((34, 3)): cv2.circle(gum, (int(x * N), int(y * N)), int(3 + r * 5), 1., -1, cv2.LINE_AA)
pack(h, alb * (1 - .45 * gum), .8, 'paving')
