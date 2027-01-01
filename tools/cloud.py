"""Storm clouds out of a real volume, lit from six sides once and for all: the game mixes the six pictures into any light it needs.
python tools/cloud.py -> public/sky/cloud.webp (light from left, right, above; cover) and cloud2.webp (from the eye, from below, from behind). Four clouds side by side."""
import numpy as np, cv2, os; from scipy.ndimage import gaussian_filter, zoom
O = os.path.join(os.path.dirname(__file__), '../public/sky/'); NX, NY, NZ = 224, 152, 112; W, H = 288, 200
def fbm(r, oct=6):
    v = np.zeros((NX, NY, NZ), np.float32); a = 1.
    for o in range(oct):
        n = np.array([3, 2.1, 1.8]) * 2 ** o; n = np.minimum(np.ceil(n).astype(int) + 3, [NX, NY, NZ]); g = r.standard_normal(n).astype(np.float32); z = zoom(g, (NX / (n[0] - 2) * 1.02, NY / (n[1] - 2) * 1.02, NZ / (n[2] - 2) * 1.02), order=1 if o > 3 else 2)[:NX, :NY, :NZ]; v += z * a; a *= .56
    return v / v.std()
A, B = [], []
for k in range(4):
    r = np.random.default_rng(60 + k); x, y, z = np.meshgrid(np.linspace(-1.38, 1.38, NX), np.linspace(-1, 1, NY), np.linspace(-1, 1, NZ), indexing='ij'); d = np.full(x.shape, -9., np.float32)
    big = [(np.array([q, -.28 + .30 * (1 - abs(q)) * r.random(), r.normal(0, .12)]), .40 * (1.12 - .55 * abs(q))) for q in np.linspace(-.80, .80, 6) + r.normal(0, .06, 6)]; bl = list(big)
    for c, s in big:
        for _ in range(7): u = r.normal(0, 1, 3); u[1] = abs(u[1]) * 1.1 - .2; u /= np.linalg.norm(u); f = s * r.uniform(.36, .62); c2 = c + u * s * .88; bl.append((c2, f)); u2 = r.normal(0, 1, 3); u2[1] = abs(u2[1]); u2 /= np.linalg.norm(u2); bl.append((c2 + u2 * f * .85, f * r.uniform(.4, .62)))
    for c, s in bl: d = np.maximum(d, (s - np.sqrt((x - c[0]) ** 2 + ((y - c[1]) * 1.06) ** 2 + (z - c[2]) ** 2)) / .22)
    flat = np.clip((y + .60 + .05 * np.sin(x * 9)) / .14, 0, 1); n = fbm(r, 4); b = np.abs(fbm(r, 6)); b2 = np.abs(fbm(r, 6)[::-1]); e = np.clip(d * .95 + .26 - .34 * b - .22 * b2 + .10 * n, 0, 1) * flat; e *= np.clip((1.34 - np.abs(x)) / .2, 0, 1) * np.clip((.97 - np.abs(y)) / .12, 0, 1) * np.clip((.97 - np.abs(z)) / .12, 0, 1); e = e ** .85 * .34                # towers on towers, torn edges, a flat floor
    lit = lambda ax, rev: np.exp(-(np.flip(np.cumsum(np.flip(e, ax), ax), ax) if rev else np.cumsum(e, ax)) * .30) * .86 + np.exp(-(np.flip(np.cumsum(np.flip(e, ax), ax), ax) if rev else np.cumsum(e, ax)) * .06) * .14; L = [lit(0, False), lit(0, True), lit(1, True), lit(2, True), lit(1, False), lit(2, False)]
    t = np.exp(-(np.flip(np.cumsum(np.flip(e, 2), 2), 2) - e) * 1.0); w = t * (1 - np.exp(-e)); cover = 1 - np.exp(-e.sum(2)); m = np.maximum(w.sum(2), 1e-4); P = [(w * gaussian_filter(q, .5)).sum(2) / m for q in L]
    im = lambda q: cv2.resize(np.flipud(q.T), (W, H), interpolation=cv2.INTER_AREA); A.append(np.dstack([im(P[2]), im(P[1]), im(P[0]), im(cover)])); B.append(np.dstack([im(P[5]), im(P[4]), im(P[3])])); print(k, 'cover', round(float(cover.mean()), 2))
a, b = np.hstack(A), np.hstack(B); cv2.imwrite(O + 'cloud.webp', (a * 255).clip(0, 255).round().astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 90]); cv2.imwrite(O + 'cloud2.webp', (b * 255).clip(0, 255).round().astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 86]); print([os.path.getsize(O + f) // 1024 for f in ('cloud.webp', 'cloud2.webp')], 'kB')
c = np.array([.30, .17, .10]); q = a[..., :1] * np.array([.30, .26, .22]) + a[..., 1:2] * np.array([.10, .25, .08]) + b[..., 2:3] * .04; cv2.imwrite('/root/w/s.png', (np.vstack([np.sqrt(c * (1 - a[..., 3:]) + q * a[..., 3:]), np.sqrt(c * (1 - a[..., 3:]) + b[..., :1] * np.array([.7, .5, .5]) * a[..., 3:])]) * 255).clip(0, 255).astype(np.uint8))
