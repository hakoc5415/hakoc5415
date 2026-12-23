"""Mountains: a glacier's valley, then a hundred thousand raindrops that carve it."""
import numpy as np, numba as nb, math, cv2
from numba import njit, prange
def noise(shape, cell, seed, beta=1.9, octs=(1, 64)):
    h, w = shape; r = np.random.default_rng(seed); fy, fx = np.fft.fftfreq(h) * h * cell, np.fft.fftfreq(w) * w * cell; ky, kx = np.meshgrid(np.fft.fftfreq(h, cell), np.fft.fftfreq(w, cell), indexing='ij'); k = np.hypot(kx, ky); k[0, 0] = 1; lo, hi = octs; m = (k > 1 / lo) if False else (k >= 1. / hi) & (k <= 1. / lo); x = np.fft.ifft2(np.fft.fft2(r.normal(size=shape)) * k ** -beta * m).real; return ((x - x.mean()) / x.std()).astype(np.float32)
def ridged(shape, cell, seed, size, octs=6):
    o = np.zeros(shape, np.float32); a = 1.; tot = 0; w = np.ones(shape, np.float32)
    for i in range(octs): n = noise(shape, cell, seed + i, 1.6, (size * .6 / 2 ** i, size * 1.6 / 2 ** i)); r = 1 - np.clip(np.abs(n) * .9, 0, 1); r = r * r * w; w = np.clip(r * 1.6, 0, 1); o += r * a; tot += a; a *= .52
    return o / tot
@njit(cache=True, fastmath=True)
def rain(H, hard, drops, seed, cell, life=90, inertia=.06, cap=4.5, mincap=.01, ero=.32, dep=.30, evap=.012, rad=2):
    np.random.seed(seed); h, w = H.shape; g = 4.
    for d in range(drops):
        x, y = np.random.random() * (w - 3) + 1, np.random.random() * (h - 3) + 1; dx = dy = 0.; v = 1.; wa = 1.; s = 0.
        for i in range(life):
            ix, iy = int(x), int(y); u, t = x - ix, y - iy
            if ix < 1 or iy < 1 or ix >= w - 2 or iy >= h - 2: break
            a, b, c, e = H[iy, ix], H[iy, ix + 1], H[iy + 1, ix], H[iy + 1, ix + 1]; gx = (b - a) * (1 - t) + (e - c) * t; gy = (c - a) * (1 - u) + (e - b) * u; z = a * (1 - u) * (1 - t) + b * u * (1 - t) + c * (1 - u) * t + e * u * t
            dx = dx * inertia - gx * (1 - inertia); dy = dy * inertia - gy * (1 - inertia); l = math.sqrt(dx * dx + dy * dy)
            if l < 1e-6: break
            dx /= l; dy /= l; x += dx; y += dy; jx, jy = int(x), int(y)
            if jx < 1 or jy < 1 or jx >= w - 2 or jy >= h - 2: break
            uu, tt = x - jx, y - jy; z2 = H[jy, jx] * (1 - uu) * (1 - tt) + H[jy, jx + 1] * uu * (1 - tt) + H[jy + 1, jx] * (1 - uu) * tt + H[jy + 1, jx + 1] * uu * tt; dh = z2 - z
            if z2 < -8: break
            c_ = max(-dh / cell, mincap) * v * wa * cap
            if s > c_ or dh > 0:
                q = min(dh, s) if dh > 0 else (s - c_) * dep; s -= q; H[iy, ix] += q * (1 - u) * (1 - t); H[iy, ix + 1] += q * u * (1 - t); H[iy + 1, ix] += q * (1 - u) * t; H[iy + 1, ix + 1] += q * u * t
            else:
                q = min((c_ - s) * ero, -dh) * hard[iy, ix]; W = 0.
                for m in range(-rad, rad + 1):
                    for n in range(-rad, rad + 1): W += max(0., rad - math.sqrt(m * m + n * n))
                for m in range(-rad, rad + 1):
                    for n in range(-rad, rad + 1):
                        yy, xx = iy + m, ix + n
                        if 0 <= yy < h and 0 <= xx < w: H[yy, xx] -= q * max(0., rad - math.sqrt(m * m + n * n)) / W
                s += q
            v = math.sqrt(max(v * v - dh / cell * g * .25, .01)); v = min(v, 6.); wa *= 1 - evap
    return H
@njit(cache=True)
def slump(H, n, tan, cell):
    """loose stone slides until it rests"""
    h, w = H.shape
    for _ in range(n):
        for y in range(1, h - 1):
            for x in range(1, w - 1):
                for m, k in ((0, 1), (1, 0), (0, -1), (-1, 0)):
                    d = H[y, x] - H[y + m, x + k] - tan[y, x] * cell
                    if d > 0: H[y, x] -= d * .22; H[y + m, x + k] += d * .22
    return H
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def slope(H, cell): gy, gx = np.gradient(H, cell); return np.hypot(gx, gy)
def envexr(name, k):
    """the computed sky for Blender: rolled so that +y looks at the picture's middle"""
    import os; f = f'/root/work/out/w/envb_{name}.hdr'; os.environ['OPENCV_IO_ENABLE_OPENEXR'] = '1'; e = np.load(f'/root/work/out/w/env_{name}.npy') * k; e = np.roll(e, -e.shape[1] // 4, 1); cv2.imwrite(f, e[..., ::-1].astype(np.float32)); return f
