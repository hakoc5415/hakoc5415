"""Skies with real cloud physics: a volume of vapour above a round earth, lit by the sun through itself.
sky.py <name> [w h]  -> out/w/sky_<name>.npy (front sector, linear) and out/w/env_<name>.npy (whole sphere, small)"""
import numpy as np, numba as nb, sys, time, math
from numba import njit, prange
R = 6.36e6
# ---------- tileable noise volumes
def perlin3(n, f, seed):
    r = np.random.default_rng(seed); g = r.normal(size=(f, f, f, 3)); g /= np.linalg.norm(g, axis=3, keepdims=True); x = np.arange(n) / n * f; i = x.astype(int); t = x - i; s = t * t * t * (t * (t * 6 - 15) + 10); out = np.zeros((n, n, n), np.float32)
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                G = g[np.ix_((i + dx) % f, (i + dy) % f, (i + dz) % f)]; w = (s if dx else 1 - s)[:, None, None] * (s if dy else 1 - s)[None, :, None] * (s if dz else 1 - s)[None, None, :]
                out += (w * (G[..., 0] * (t - dx)[:, None, None] + G[..., 1] * (t - dy)[None, :, None] + G[..., 2] * (t - dz)[None, None, :])).astype(np.float32)
    return out
@njit(parallel=True, cache=True)
def worley3(n, f, P):
    o = np.empty((n, n, n), np.float32)
    for a in prange(n):
        for b in range(n):
            for c in range(n):
                x, y, z = a / n * f, b / n * f, c / n * f; ix, iy, iz = int(x), int(y), int(z); m = 9.
                for i in range(-1, 2):
                    for j in range(-1, 2):
                        for k in range(-1, 2):
                            q = P[(ix + i) % f, (iy + j) % f, (iz + k) % f]; d = (ix + i + q[0] - x) ** 2 + (iy + j + q[1] - y) ** 2 + (iz + k + q[2] - z) ** 2
                            if d < m: m = d
                o[a, b, c] = 1 - math.sqrt(m)
    return o
def wor(n, f, s): return worley3(n, f, np.random.default_rng(s).random((f, f, f, 3)))
def remap(x, a, b, c, d): return c + (x - a) / (b - a) * (d - c)
def volumes(n=128):
    try: z = np.load('/root/work/out/w/noise.npz'); return z['a'], z['b']
    except Exception: pass
    p = sum(perlin3(n, f, 10 + f) * a for f, a in ((4, 1.), (8, .5), (16, .25), (32, .125))); p = (p - p.min()) / np.ptp(p); w = wor(n, 4, 1) * .625 + wor(n, 8, 2) * .25 + wor(n, 16, 3) * .125; a = np.clip(remap(p, 0, 1, np.clip(w, 0, 1), 1), 0, 1); a = np.clip(remap(p, 1 - np.clip(w, 0, 1) - .25, 1, 0, 1), 0, 1); a = (a - a.min()) / np.ptp(a)
    d = np.clip(wor(64, 4, 5) * .625 + wor(64, 8, 6) * .25 + wor(64, 16, 7) * .125, 0, 1); np.savez('/root/work/out/w/noise.npz', a=a.astype(np.float32), b=d.astype(np.float32)); return a.astype(np.float32), d.astype(np.float32)
def fbm2(n, seed, beta=1.7, lo=1, hi=60):
    r = np.random.default_rng(seed); f = np.fft.fftfreq(n) * n; k = np.hypot(*np.meshgrid(f, f)); k[0, 0] = 1; x = np.fft.ifft2(np.fft.fft2(r.normal(size=(n, n))) * k ** -beta * ((k >= lo) & (k <= hi))).real; x = (x - x.mean()) / x.std(); return x.astype(np.float32)
@njit(cache=True, fastmath=True)
def tri(V, x, y, z):
    n = V.shape[0]; x = (x - math.floor(x)) * n; y = (y - math.floor(y)) * n; z = (z - math.floor(z)) * n; i, j, k = int(x), int(y), int(z); a, b, c = x - i, y - j, z - k; i %= n; j %= n; k %= n; I, J, K = (i + 1) % n, (j + 1) % n, (k + 1) % n
    return ((V[i, j, k] * (1 - a) + V[I, j, k] * a) * (1 - b) + (V[i, J, k] * (1 - a) + V[I, J, k] * a) * b) * (1 - c) + ((V[i, j, K] * (1 - a) + V[I, j, K] * a) * (1 - b) + (V[i, J, K] * (1 - a) + V[I, J, K] * a) * b) * c
@njit(cache=True, fastmath=True)
def bil(M, x, y):
    n = M.shape[0]; x = (x - math.floor(x)) * n; y = (y - math.floor(y)) * n; i, j = int(x), int(y); a, b = x - i, y - j; i %= n; j %= n; I, J = (i + 1) % n, (j + 1) % n; return (M[i, j] * (1 - a) + M[I, j] * a) * (1 - b) + (M[i, J] * (1 - a) + M[I, J] * a) * b
@njit(cache=True, fastmath=True)
def dens(V, D, W, P, x, y, h, fine):
    # h 0..1 inside the layer. P: base, top, cover, scale, detail, density, anvil, flat, windx
    cov = min(max(P[2] + .22 * bil(W, x / 46000., y / 46000.) + .10 * bil(W, x / 13000. + .3, y / 13000.), 0.), 1.); x = x + h * P[8]; s = P[3]; n = tri(V, x / s, y / s, h * (P[1] - P[0]) / s + .13)
    lo = min(h / P[7], 1.); hi = min(max((1. - h) / (1. - P[6]), 0.), 1.); g = lo * lo * (3 - 2 * lo) * hi ** .7; q = n * g - (1 - cov)
    if q <= 0: return 0.
    q /= max(cov, .05)
    if fine:
        m = tri(D, x / (s * .37) + .21, y / (s * .37), h * (P[1] - P[0]) / (s * .37)); q -= (1 - m) * .34 * (1 - q) * min(h * 5, 1.)
        if q <= 0: return 0.
    if fine and q < .75:
        e = tri(D, x / (s * .16), y / (s * .16), h * (P[1] - P[0]) / (s * .16)); e = e * .72 + .28 * tri(D, x / (s * .043), y / (s * .043), h * (P[1] - P[0]) / (s * .043)); e = (1 - e) * min(h * 4, 1.) + e * (1 - min(h * 4, 1.)); q -= e * P[4] * (1 - q)
    return max(q, 0.) * P[5]
@njit(cache=True, fastmath=True)
def hg(c, g): return (1 - g * g) / (12.566 * (1 + g * g - 2 * g * c) ** 1.5)
@njit(parallel=True, cache=True, fastmath=True)
def march(dirs, sky, V, D, W, P, sun, sunc, amb0, amb1, haze, hz, steps, ox, oy, eps):
    N = dirs.shape[0]; out = np.empty((N, 4), np.float32)
    for p in prange(N):
        dx, dy, dz = dirs[p, 0], dirs[p, 1], dirs[p, 2]; r = 0.; g = 0.; b = 0.; T = 1.; dist = 0.; wt = 0.
        if dz > -.02:
            z = max(dz, .0005); a = R * z; t0 = -a + math.sqrt(a * a + 2 * R * P[0] + P[0] ** 2); t1 = -a + math.sqrt(a * a + 2 * R * P[1] + P[1] ** 2); t1 = min(t1, t0 + 60000.); 
            if t0 < 190000.:
                n = int(min(max((t1 - t0) / 130., steps * .5), steps * 3.)); dt = (t1 - t0) / n; t = t0 + dt * eps[p % eps.shape[0]]; c = dx * sun[0] + dy * sun[1] + dz * sun[2]; ph0 = .72 * hg(c, .78) + .28 * hg(c, -.22); ph1 = .7 * hg(c, .40) + .3 * hg(c, -.1); ph2 = hg(c, .15)
                for i in range(n):
                    x, y = ox + dx * t, oy + dy * t; alt = math.sqrt(R * R + 2 * R * dz * t + t * t) - R; h = (alt - P[0]) / (P[1] - P[0])
                    if 0. < h < 1.:
                        q = dens(V, D, W, P, x, y, h, True)
                        if q > 1e-5:
                            od = 0.; ls = 42.; X, Y, Z = x, y, alt
                            for j in range(7):
                                X += sun[0] * ls; Y += sun[1] * ls; Z += sun[2] * ls; H = (Z - P[0]) / (P[1] - P[0])
                                if H >= 1.: break
                                od += dens(V, D, W, P, X, Y, max(H, 0.), j < 3) * ls; ls *= 1.75
                            l = math.exp(-od * 1.25) * ph0 * 1.15 + math.exp(-od * .52) * ph1 * .55 + math.exp(-od * .17) * ph2 * .26; l *= 1 - .62 * math.exp(-q * 620.) * min(max((.75 - c) * 1.6, 0.), 1.)
                            e = math.exp(-q * dt); w = T * (1 - e); A = h ** .6; k = 12.566 * l
                            r += w * (sunc[0] * k + amb0[0] * (1 - A) + amb1[0] * A); g += w * (sunc[1] * k + amb0[1] * (1 - A) + amb1[1] * A); b += w * (sunc[2] * k + amb0[2] * (1 - A) + amb1[2] * A); dist += w * t; wt += w; T *= e
                            if T < .004: break
                    t += dt
        if wt > 0:
            f = 1 - math.exp(-(dist / wt) / hz); f = min(f, 1.); u = (1 - T); r = r * (1 - f) + sky[p, 0] * u * f * haze; g = g * (1 - f) + sky[p, 1] * u * f * haze; b = b * (1 - f) + sky[p, 2] * u * f * haze
        out[p, 0] = r + sky[p, 0] * T; out[p, 1] = g + sky[p, 1] * T; out[p, 2] = b + sky[p, 2] * T; out[p, 3] = 1 - T
    return out

def clear(el, az, alt=5, air=1., dust=1., ozone=1., w=1024, name='x'):
    """cloudless sky from Blender's atmosphere, row 0 = top, centre = forward; sun disc left out"""
    f = f'/root/work/out/w/clear_{name}.npy'
    try: return np.load(f)
    except Exception: pass
    import bpy; bpy.ops.wm.read_factory_settings(use_empty=True); W = bpy.data.worlds.new('w'); S = bpy.context.scene; S.world = W; W.use_nodes = True; nt = W.node_tree; s = nt.nodes.new('ShaderNodeTexSky')
    s.sky_type = 'MULTIPLE_SCATTERING'; s.sun_disc = False; s.sun_elevation = math.radians(el); s.sun_rotation = math.radians(az); s.altitude = alt; s.air_density = air; s.ozone_density = ozone
    for k in ('dust_density', 'aerosol_density'):
        if hasattr(s, k): setattr(s, k, dust)
    nt.links.new(s.outputs[0], nt.nodes['Background'].inputs[0]); c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); S.collection.objects.link(o); S.camera = o; o.rotation_euler = (math.pi / 2, 0, 0); c.type = 'PANO'; c.panorama_type = 'EQUIRECTANGULAR'
    S.render.engine = 'CYCLES'; S.cycles.samples = 4; S.cycles.use_denoising = False; S.render.resolution_x = w; S.render.resolution_y = w // 2; S.render.image_settings.file_format = 'OPEN_EXR'; S.render.filepath = f[:-4] + '.exr'; bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(f[:-4] + '.exr'); a = np.zeros(w * (w // 2) * 4, np.float32); im.pixels.foreach_get(a); a = a.reshape(w // 2, w, 4)[::-1, :, :3]; np.save(f, a); return a
def sample(pano, d):
    h, w = pano.shape[:2]; u = (np.arctan2(d[:, 0], d[:, 1]) / (2 * np.pi) + .5) * w - .5; v = (.5 - np.arcsin(np.clip(d[:, 2], -1, 1)) / np.pi) * h - .5; i, j = np.floor(u).astype(int), np.clip(np.floor(v).astype(int), 0, h - 2); a, b = (u - i)[:, None], np.clip(v - j, 0, 1)[:, None]; p = lambda y, x: pano[y, x % w]; return ((p(j, i) * (1 - a) + p(j, i + 1) * a) * (1 - b) + (p(j + 1, i) * (1 - a) + p(j + 1, i + 1) * a) * b).astype(np.float32)
SECT = (60., -3., 42.)   # +- azimuth, lowest and highest elevation of the sharp front part
def rays(w, h, full=False):
    x, y = (np.arange(w) + .5) / w, (np.arange(h) + .5) / h
    if full: a, e = (x - .5) * 2 * np.pi, (.5 - y) * np.pi
    else: a, e = np.radians((x - .5) * 2 * SECT[0]), np.radians(SECT[2] + (SECT[1] - SECT[2]) * y)
    A, E = np.meshgrid(a, e); return np.stack([np.sin(A) * np.cos(E), np.cos(A) * np.cos(E), np.sin(E)], -1).reshape(-1, 3).astype(np.float32)
#        sun el, az   clear sky args                 base top cover scale detail density anvil flat shear   sun colour*k      light from below / above   haze, haze length, seed, view offset
SKY = dict(
  fjord=dict(sun=(25, 62), clear=dict(air=1., dust=1.4), P=(1500, 3600, .50, 9500, .72, .0055, .25, .10, 1500), k=.9, amb=(.55, 1.0), hz=60000, off=(43000, 9000)),
  ocean=dict(sun=(34, 28), clear=dict(air=1., dust=.8), P=(900, 3400, .53, 8200, .74, .0065, .30, .08, 900), k=.95, amb=(.5, 1.0), hz=52000, off=(61000, 34000)),
  storm=dict(sun=(26, 14), clear=dict(air=1.6, dust=3.), grade=(.13, .9, (.80, 1., 1.20)), P=(420, 4200, .99, 8200, .85, .0080, .60, .05, 2600), k=.42, amb=(.42, 1.25), hz=30000, off=(39000, 50000)),
  ice=dict(sun=(7, -26), clear=dict(air=1., dust=.7), P=(2300, 4500, .76, 13000, .80, .0030, .2, .22, 5000), k=1., amb=(.5, .8), hz=90000, off=(52000, 22000)),
  coast=dict(sun=(3.2, 16), clear=dict(air=1.1, dust=1.6), P=(1900, 4100, .86, 11000, .80, .0042, .2, .20, 4200), k=2., amb=(.5, .7), hz=120000, off=(30000, 42000)),
  oslo=dict(sun=(42, -48), clear=dict(air=1., dust=.7), P=(1300, 3100, .43, 7400, .74, .0060, .3, .08, 700), k=1., amb=(.5, 1.0), hz=60000, off=(50000, 1000)),
)
def make(name, w, h, full, steps):
    s = SKY[name]; el, az = s['sun']; pano = clear(el, az, name=name, **s['clear']); e, a = math.radians(el), math.radians(az); sun = np.array([math.sin(a) * math.cos(e), math.cos(a) * math.cos(e), math.sin(e)]); V, D = volumes(); W2 = fbm2(512, 77 + len(name)); d = rays(w, h, full); sky = sample(pano, np.stack([d[:, 0], d[:, 1], np.maximum(d[:, 2], .012)], 1)); gr = s.get('grade')
    if gr: L = sky @ np.array([.3, .6, .1], np.float32); sky = (sky * (1 - gr[1]) + L[:, None] * gr[1] * np.array(gr[2], np.float32)) * gr[0]; pano = pano * gr[0]
    zen = pano[:pano.shape[0] // 4].mean((0, 1)); hor = pano[int(pano.shape[0] * .46):pano.shape[0] // 2].mean((0, 1)); t = max(math.sin(e), .02); m = 1 / (t + .15 * (el + 3.885) ** -1.253); tr = np.exp(-m * np.array([.055, .125, .29]) * s['clear'].get('air', 1) - m * .05 * s['clear'].get('dust', 1)); sunc = tr * 5.4 * s['k'] * float(zen.mean() * 1.6 + hor.mean() * .6)
    amb1 = (zen * .75 + hor * .25) * s['amb'][1] * 1.5; amb0 = (hor * .55 + zen * .2) * s['amb'][0]; eps = (np.arange(4096) * .754877666) % 1.; eps = np.random.default_rng(1).random(65521).astype(np.float32)
    o = march(d, sky, V, D, W2, np.array(s['P'], np.float64), sun, sunc.astype(np.float64), amb0.astype(np.float64), amb1.astype(np.float64), 1., float(s['hz']), steps, float(s['off'][0]), float(s['off'][1]), eps); print(name, 'sun', sunc.round(2), 'zen', zen.round(3), 'hor', hor.round(3), 'mean', o[:, :3].mean().round(3)); return o.reshape(h, w, 4), sun, sunc
def show(a, f, k=1.):
    import cv2; x = a[..., :3] * k; x = np.clip((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0, 1) ** (1 / 2.2); cv2.imwrite(f, (x[..., ::-1] * 255).astype(np.uint8))
if __name__ == '__main__':
    t = time.time(); n = sys.argv[1]; w, h, st = (int(x) for x in sys.argv[2:5]) if len(sys.argv) > 4 else (3072, 1152, 150)
    a, sun, sc = make(n, w, h, False, st); np.save(f'/root/work/out/w/sky_{n}.npy', a.astype(np.float32)); b, _, _ = make(n, 512, 256, True, 60); np.save(f'/root/work/out/w/env_{n}.npy', b[..., :3]); np.save(f'/root/work/out/w/sun_{n}.npy', np.concatenate([sun, sc])); show(a, f'/root/work/out/w/sky_{n}.png', .62 / max(np.percentile(a[..., :3], 60), 1e-3) * .55); print('sec', round(time.time() - t, 1))
