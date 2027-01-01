"""The map of the journey: northern Norway and Svalbard by moonlight, from the same elevation data. python tools/map.py -> public/ui/map.webp and where the places lie on it"""
import numpy as np, cv2, json, os, sys; sys.path.insert(0, os.path.dirname(__file__)); from dem import *; from places import PLACES; from scipy.ndimage import gaussian_filter
O = os.path.join(os.path.dirname(__file__), '../public/ui/'); W = 1000
def part(z, la0, la1, lo0, lo1, w, ex):
    a, b = px(la1, lo0, z), px(la0, lo1, z); H, o = area(z, a[0], a[1], b[0], b[1]); H = H[int(a[1] - o[1]):int(b[1] - o[1]), int(a[0] - o[0]):int(b[0] - o[0])]; r = metres((la0 + la1) / 2, z); sea = H <= .5; h = np.maximum(H, 0); gy, gx = np.gradient(h * ex, r); n = np.dstack([-gx, -gy, np.ones_like(h)]); n /= np.linalg.norm(n, axis=2, keepdims=True); l = np.array([-.62, -.50, .60]); s = np.clip(n @ (l / np.linalg.norm(l)), 0, 1); k = w / H.shape[1]; sz = (w, int(H.shape[0] * k)); f = lambda q: cv2.resize(q.astype(np.float32), sz, interpolation=cv2.INTER_AREA)
    return f(s), f(sea), f(h), (a, b, z, sz)
A = part(8, 67.25, 71.45, 11.6, 28.6, W, 2.4); B = part(6, 76.3, 80.95, 9.5, 29., 560, 2.2); gap = 70; top = 60; hh = top + B[0].shape[0] + gap + A[0].shape[0] + 40; S, E, H = np.zeros((hh, W), np.float32), np.ones((hh, W), np.float32), np.zeros((hh, W), np.float32); by, bx, ay = top, 250, top + B[0].shape[0] + gap
for P, y, x in ((B, by, bx), (A, ay, 0)): q = np.s_[y:y + P[0].shape[0], x:x + P[0].shape[1]]; S[q], E[q], H[q] = P[:3]
land = 1 - E; near = gaussian_filter(land, 16); deep = np.array([.032, .060, .112]); shelf = np.array([.060, .112, .185]); xx, yy = np.meshgrid(np.linspace(0, 1, W), np.arange(hh))
rel = np.clip((S - .60) / .36, -1, 1); rough = np.clip(gaussian_filter(np.abs(S - gaussian_filter(S, 5)), 7) * 26, 0, 1); lit = .20 + .16 * rough + np.clip(rel, 0, 1) * .62 + np.clip(rel, -1, 0) * .17; lit = lit * (.55 + .45 * np.clip(H / 500, 0, 1) ** .5); cool, warm = np.array([.62, .76, .98]), np.array([.92, .94, .98]); t = np.clip(rel, 0, 1)[..., None]; ground = lit[..., None] * (cool * (1 - t) + warm * t)
im = deep + (shelf - deep) * np.clip(near * 1.7, 0, 1)[..., None]; coast = np.clip(gaussian_filter(land, 1.3) * E * 2.2, 0, 1)[..., None] * .10; im = im * E[..., None] + coast + ground * land[..., None]
s_ = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); fade = s_(1.0, .80, xx + .05 * np.sin(yy * .011)) * s_(0, .03, xx) * s_(0, 50, yy) * s_(hh - 42, hh - 190, yy + 70 * (xx - .5))                                    # the land runs out into the dark, it is not cut off
im = deep + (im - deep) * fade[..., None]; cv2.imwrite(O + 'map.webp', (im[..., ::-1] * 255).clip(0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 86]); R = {}
for n, p in PLACES.items():
    la, lo = np.mean(p['way'], 0); P, y, x = (B, by, bx) if la > 75 else (A, ay, 0); (a, b, z, sz) = P[3]; u = px(la, lo, z); R[n] = [round(float((u[0] - a[0]) / (b[0] - a[0]) * sz[0] + x) / W, 4), round(float((u[1] - a[1]) / (b[1] - a[1]) * sz[1] + y) / hh, 4)]
print(W, hh, json.dumps(R), os.path.getsize(O + 'map.webp') // 1024, 'kB')
