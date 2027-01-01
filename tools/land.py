"""The coast of a real place, unrolled along the way the fox runs. python tools/land.py <place>|all [look]

1 unit = 10 m. x runs along the way, -z is inland (the mountains), +z the side of the camera.
Out: public/land/<place>.h.webp (height, 16 bit in two channels), <place>.n.webp (normal x, normal z, open sky, moonlight), <place>.json (the ground under the fox)"""
import sys, os, json, math, numpy as np, cv2; sys.path.insert(0, os.path.dirname(__file__)); from dem import *; from places import PLACES
from scipy.ndimage import gaussian_filter, gaussian_filter1d, map_coordinates; from numba import njit, prange
OUT = os.path.join(os.path.dirname(__file__), '../public/land/'); os.makedirs(OUT, exist_ok=True)
DS = .8; W = 2048; L = W * DS; NEAR, FAR = 64., 600.; ROWS = 384                        # fine grid, and the rows of the strip
A, B = .55, .0078                                                                        # rows lie close together where the fox runs
def rows():
    z = [0.]; 
    while z[-1] < FAR: z.append(z[-1] + A + B * z[-1])
    n = [0.]
    while n[-1] < NEAR: n.append(n[-1] + A + B * n[-1])
    r = np.array([-q for q in n[:0:-1]] + z); r = np.interp(np.linspace(0, len(r) - 1, ROWS), np.arange(len(r)), r); return -r      # from +NEAR (camera) to -FAR (inland)
Z = rows()
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def noise(shape, cell, seed, lo, hi, p=1.9):
    """smooth noise with waves between lo and hi units, about -1..1"""
    r = np.random.default_rng(seed); f = np.fft.rfft2(r.standard_normal(shape)); ky = np.fft.fftfreq(shape[0], cell)[:, None]; kx = np.fft.rfftfreq(shape[1], cell)[None]; k = np.hypot(kx, ky); k[0, 0] = 1
    f *= k ** (-p) * (k > 1 / hi) * (k < 1 / lo); n = np.fft.irfft2(f, shape); return (n / (n.std() * 2.2)).astype(np.float32)
def clean(H):
    """thin seams between surveys, single wrong points"""
    m = cv2.medianBlur(H, 5); d = np.abs(H - m); return np.where(d > 14, m, H).astype(np.float32)
def unroll(P, xs, zs):
    z = P.get('zoom', 13); pts = np.array([px(a, b, z) for a, b in P['way']]); m = metres(P['way'][0][0], z)
    d = np.r_[0, np.cumsum(np.hypot(*np.diff(pts, axis=0).T))]; t = np.linspace(0, d[-1], 400); c = np.stack([np.interp(t, d, pts[:, i]) for i in (0, 1)], 1); c = gaussian_filter1d(c, 30, axis=0, mode='nearest')
    d = np.r_[0, np.cumsum(np.hypot(*np.diff(c, axis=0).T))] * m / 10; print(f"  way {d[-1]/100:.1f} km, needed {L/100:.1f}")
    s = xs + P.get('from', 0.); q = np.stack([np.interp(s, d, c[:, i]) for i in (0, 1)], 1); e = s > d[-1]; g0 = (c[-1] - c[-2]) / np.hypot(*(c[-1] - c[-2])); q[e] = c[-1] + g0 * ((s[e] - d[-1]) * 10 / m)[:, None]
    g = np.gradient(q, axis=0); g /= np.hypot(*g.T)[:, None]; n = np.stack([g[:, 1], -g[:, 0]], 1)          # left of the way (y grows southwards)
    X = q[:, 0][None] + n[:, 0][None] * (P.get('inland', 0) - zs[:, None]) * 10 / m; Y = q[:, 1][None] + n[:, 1][None] * (P.get('inland', 0) - zs[:, None]) * 10 / m
    H, o = area(z, X.min() - 8, Y.min() - 8, X.max() + 8, Y.max() + 8); H = clean(H); return map_coordinates(H, [Y - o[1], X - o[0]], order=1, mode='nearest').astype(np.float32) / 10
def ground(P, base, rng):
    """the line the fox runs on: crests and hollows, drawn by hand in places.py, resting on the real land"""
    n = int(L / .5) + 1; x = np.arange(n) * .5; g = np.zeros(n); kind = np.zeros(n, np.uint8); K = [(0., .35 if P.get('edge') == 'ice' else -3.)]; at = 0.; b = np.interp(x, np.arange(len(base)) * DS, base); marks = []
    for sec in P['plan']:
        k, ln = sec[0], sec[1]; o = sec[2] if len(sec) > 2 else {}; end = at + ln; marks.append((k, round(at, 1), round(end, 1), o.get('name', '')))
        if k == 'sea': K += [(at + 10, -3.), (end - 10, -3.)]
        elif k == 'flat': K += [(at + 26, o.get('y', 1.5)), (end - 26, o.get('y', 1.5))]; kind[(x >= at) & (x < end)] = 1        # room for a town
        elif k == 'ice': K += [(at + 6, o.get('y', .35)), (end - 6, o.get('y', .35))]; kind[(x >= at) & (x < end)] = 2
        else:
            amp, wave, lift = o.get('amp', 8.), o.get('wave', 78.), o.get('lift', 1.); q = at + wave * .30; up = True; i = 0; kind[(x >= at) & (x < end)] = 1; rest = lambda u: lift * float(np.interp(u, x, b))
            while q < end - wave * .22:
                a = amp * (1 + .35 * rng.uniform(-1, 1)) * smooth(0, wave * 1.2, q - at + wave * .5) * smooth(0, wave, end - q + wave * .4); K.append((q, rest(q) + (a if up else .8 + .12 * a))); q += wave * .5 * (1 + .30 * rng.uniform(-1, 1)) * (1.12 if up else .88); up = not up
        at = end
    K.append((at, .35 if P.get('edge') == 'ice' else -3.)); K = [k for i, k in enumerate(K) if i == 0 or k[0] > K[i - 1][0] + 4]; kx, ky = np.array(K).T
    for i in range(len(K) - 1):
        m = (x >= kx[i]) & (x <= kx[i + 1]); t = (x[m] - kx[i]) / (kx[i + 1] - kx[i]); g[m] = ky[i] + (ky[i + 1] - ky[i]) * (.5 - .5 * np.cos(np.pi * t))
    g[x > kx[-1]] = K[-1][1]; kind[x >= at] = 2 if P.get('edge') == 'ice' else 0; print(f"  plan {at:.0f} of {L:.0f}"); return x, gaussian_filter1d(g, 3), kind, marks
@njit(parallel=True, fastmath=True)
def shadow(H, c, lx, ly, lz):
    n, m = H.shape; O = np.ones((n, m), np.float32); h = math.hypot(lx, lz); dx, dz, up = lx / h, lz / h, ly / h; top = H.max()
    for i in prange(n):
        for j in range(m):
            y = H[i, j] + .25; s = 1.; t = 1.5
            while True:
                a = i - dz * t; b = j + dx * t; 
                if a < 0 or b < 0 or a >= n - 1 or b >= m - 1: break
                r = y + up * t * c
                if r > top: break
                i0, j0 = int(a), int(b); fa, fb = a - i0, b - j0; q = (H[i0, j0] * (1 - fb) + H[i0, j0 + 1] * fb) * (1 - fa) + (H[i0 + 1, j0] * (1 - fb) + H[i0 + 1, j0 + 1] * fb) * fa
                s = min(s, (r - q) / (t * c) * 22 + .5)
                if s <= 0: s = 0.; break
                t += max(.8, t * .035)
            O[i, j] = max(s, 0.)
    return O
@njit(parallel=True, fastmath=True)
def sky(H, c, nd, reach):
    """how much of the sky a point sees"""
    n, m = H.shape; O = np.zeros((n, m), np.float32)
    for i in prange(n):
        for j in range(m):
            o = 0.
            for d in range(nd):
                a = 6.2831853 * (d + .5) / nd; dx, dz = math.cos(a), math.sin(a); mx = 0.; t = 1.
                while t < reach:
                    u, v = int(i + dz * t), int(j + dx * t)
                    if u < 0 or v < 0 or u >= n or v >= m: break
                    q = (H[u, v] - H[i, j]) / (t * c); mx = max(mx, q); t *= 1.35; t += .5
                o += 1 - mx / math.sqrt(1 + mx * mx)
            O[i, j] = o / nd
    return O
def bake(name, look=False):
    P = PLACES[name]; print(name); rng = np.random.default_rng(P.get('seed', 1)); xs = np.arange(W) * DS; zu = np.arange(NEAR, -FAR - .1, -DS); H = unroll(P, xs, zu)
    if P.get('floor'): H = np.maximum(H - gaussian_filter(np.minimum(H, np.percentile(H, 70)), 90) * .92 - .6, .12)
    H = H * P.get('tall', 1.12); S = H.shape; r0 = int(NEAR / DS)
    base = gaussian_filter1d(np.clip(H[r0 - 6:r0 + 30].mean(0), 0, P.get('high', 9.)), 26); gx, g, kind, marks = ground(P, base, rng)
    X, ZZ = np.meshgrid(xs, zu); d = np.abs(ZZ); land = ZZ < 0
    # fine relief the survey is too coarse for: gullies on steep faces, drifts on flat snow
    sy, sx = np.gradient(gaussian_filter(H, 1.2), DS); st = smooth(.35, 1.1, np.hypot(sx, sy)); rid = 1 - np.abs(noise(S, DS, 7, 2.4, 40, 2.2)) * 1.5; H = H + st * (rid * 1.5 - .5) + (1 - st) * noise(S, DS, 9, 7, 90) * .55 * smooth(.3, 2., H)
    # the strip under the fox: crests run slantwise and lose themselves in the real land
    sk = noise((S[0], 1), DS, 3, 20, 300)[:, :1] * 9; u = X + ZZ * P.get('slant', .55) + sk * smooth(2, 26, d) + noise(S, DS, 21, 30, 160) * 16 * smooth(4, 40, d); G = np.interp(u, gx, g); G0 = np.interp(X, gx, g); mix = smooth(3, 16, d); G = G0 * (1 - mix) + G * mix; G += noise(S, DS, 5, 5, 46) * .32 * smooth(1.4, 9, d) * smooth(-.4, 1.2, G)
    w = np.where(land, 1 - smooth(13, P.get('blend', 52), d), 1 - smooth(8, 46, d)); near = np.minimum(H, G0 - .05 * d); near = np.where(G0 > -1, near, np.minimum(H, -2.)); H2 = np.where(land, H, near); H = np.where(H2 < .05, np.minimum(H2, -2.5), H2); H = G * w + H * (1 - w)
    if P.get('open', True):                                                              # places are joined by open water
        e = smooth(40, 190, X) * smooth(40, 190, L - X); H = H * e + (.35 if P.get('edge') == 'ice' else -4) * (1 - e)
    H = H.astype(np.float32); hs = gaussian_filter(H, .6); dy, dx_ = np.gradient(hs, DS); n = np.stack([-dx_, np.ones_like(H), dy], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)      # dy: along falling z
    M = np.array(P['moon'], float); M /= np.linalg.norm(M); sh = gaussian_filter(shadow(H, DS, *M), .7); sk = gaussian_filter(sky(H[::2, ::2], DS * 2, 16, 130), .8); sk = cv2.resize(sk, (S[1], S[0]), interpolation=cv2.INTER_LINEAR)
    iz = (NEAR - Z) / DS; pick = lambda a: map_coordinates(a, [np.repeat(iz[:, None], W, 1), np.repeat(np.arange(W)[None], ROWS, 0)], order=1, mode='nearest')
    lo, hi = -6., float(H.max() + 1); h = pick(H)[::2, ::2]; q = np.clip((h - lo) / (hi - lo) * 65535, 0, 65535).astype(np.uint16); png = np.dstack([np.zeros_like(q, np.uint8), (q & 255).astype(np.uint8), (q >> 8).astype(np.uint8)]); cv2.imwrite(OUT + name + '.h.webp', png, [cv2.IMWRITE_WEBP_QUALITY, 101])
    N4 = np.dstack([pick(sk) * 255, pick(n[..., 2]) * 127.5 + 127.5, pick(n[..., 0]) * 127.5 + 127.5]).clip(0, 255).astype(np.uint8); cv2.imwrite(OUT + name + '.n.webp', N4, [cv2.IMWRITE_WEBP_QUALITY, 90]); cv2.imwrite(OUT + name + '.m.webp', (pick(sh) * 255).clip(0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 82])
    sky_line = [round(float(v), 1) for v in np.maximum(H[r0 + 30:], 0).max(0)[::16]]
    json.dump(dict(name=name, lo=lo, hi=round(hi, 3), len=L, moon=[round(float(v), 4) for v in M], rows=[round(float(v), 2) for v in Z[::2]], ground=[round(float(v), 2) for v in g[::2]], kind=''.join(str(int(v)) for v in kind[::8]), marks=marks, ridge=sky_line), open(OUT + name + '.json', 'w'), separators=(',', ':'))
    print('  top', round(hi * 10), 'm;', {f: os.path.getsize(OUT + name + f) // 1024 for f in ('.h.webp', '.n.webp', '.m.webp', '.json')}, 'kB')
    if look: view(name, H, n, sh, sk, zu, M)
def view(name, H, n, sh, sk, zu, M):
    """a quick picture from where the camera will stand"""
    w, h = 1100, 620; im = np.zeros((h, w, 3), np.float32); im[:] = (.16, .09, .05); eye = np.array([360., 15., 26.]); yaw = math.radians(38); f = np.array([math.sin(yaw), -.06, -math.cos(yaw)]); f /= np.linalg.norm(f); r = np.cross(f, [0, 1, 0]); r /= np.linalg.norm(r); u = np.cross(r, f); F = .9
    lit = np.clip(n @ M, 0, 1) * sh; snow = smooth(.60, .80, n[..., 1]); al = .07 + .8 * snow; c = al[..., None] * (sk[..., None] * np.array([.42, .27, .16]) + lit[..., None] * np.array([.62, .55, .48])); c[H < .02] = (.10, .07, .03)
    dep = np.full((h, w), 1e9, np.float32); yy, xx = np.mgrid[0:h, 0:w]; d = f[None, None] * F + r[None, None] * ((xx - w / 2) / h)[..., None] + u[None, None] * ((h / 2 - yy) / h)[..., None]; d /= np.linalg.norm(d, axis=-1, keepdims=True); t = np.full((h, w), 2., np.float32); done = np.zeros((h, w), bool); HH = np.maximum(H, 0)
    for k in range(420):
        p = eye + d * t[..., None]; i = (NEAR - p[..., 2]) / DS; j = p[..., 0] / DS; o = (i < 0) | (j < 0) | (i >= H.shape[0] - 1) | (j >= H.shape[1] - 1) | (t > 1100); q = HH[np.clip(i, 0, H.shape[0] - 1).astype(int), np.clip(j, 0, H.shape[1] - 1).astype(int)]; hit = (~done) & (~o) & (p[..., 1] < q)
        if hit.any(): hz = np.exp(-t[hit] / 620)[:, None]; im[hit] = c[i[hit].astype(int), j[hit].astype(int)] * hz + np.array([.22, .13, .08]) * (1 - hz); done |= hit
        done |= o; t = np.where(done, t, t + np.maximum(.35, t * .009))
    cv2.imwrite(f'/root/w/v_{name}.png', (np.clip(im, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8))
if __name__ == '__main__':
    for n in (PLACES if sys.argv[1] == 'all' else sys.argv[1].split(',')): bake(n, len(sys.argv) > 2)
