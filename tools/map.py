"""The map of the journey: northern Norway and Svalbard by moonlight, from the same elevation data. python tools/map.py -> public/ui/map.webp and where the places lie on it"""
import numpy as np, cv2, json, os, sys; sys.path.insert(0, os.path.dirname(__file__)); from dem import *; from places import PLACES; from scipy.ndimage import gaussian_filter
O = os.path.join(os.path.dirname(__file__), '../public/ui/'); W = 1000
def part(z, la0, la1, lo0, lo1, w, ex):
    a, b = px(la1, lo0, z), px(la0, lo1, z); H, o = area(z, a[0], a[1], b[0], b[1]); H = H[int(a[1] - o[1]):int(b[1] - o[1]), int(a[0] - o[0]):int(b[0] - o[0])]; r = metres((la0 + la1) / 2, z); sea = H <= .5; h = np.maximum(H, 0); gy, gx = np.gradient(h * ex, r); n = np.dstack([-gx, -gy, np.ones_like(h)]); n /= np.linalg.norm(n, axis=2, keepdims=True); l = np.array([-.62, -.50, .60]); s = np.clip(n @ (l / np.linalg.norm(l)), 0, 1); k = w / H.shape[1]; sz = (w, int(H.shape[0] * k)); f = lambda q: cv2.resize(q.astype(np.float32), sz, interpolation=cv2.INTER_AREA)
    return f(s), f(sea), f(h), (a, b, z, sz)
A = part(8, 67.25, 71.45, 11.6, 28.6, W, 2.4); B = part(6, 76.3, 80.95, 9.5, 29., 560, 2.2); gap = 70; top = 60; hh = top + B[0].shape[0] + gap + A[0].shape[0] + 40; S, E, H = np.zeros((hh, W), np.float32), np.ones((hh, W), np.float32), np.zeros((hh, W), np.float32); by, bx, ay = top, 250, top + B[0].shape[0] + gap
for P, y, x in ((B, by, bx), (A, ay, 0)): q = np.s_[y:y + P[0].shape[0], x:x + P[0].shape[1]]; S[q], E[q], H[q] = P[:3]
land = 1 - E; near = gaussian_filter(land, 16); night = np.array([.062, .108, .190]); deep = np.array([.036, .066, .128]); im = deep + (night - deep) * np.clip(near * 1.6, 0, 1)[..., None]; snow = np.clip(.18 + .95 * S ** 1.25, 0, 1)[..., None] * np.array([.60, .70, .84]); im = im * E[..., None] + snow * land[..., None]
ed = np.minimum(np.linspace(0, 1, W) / .05, np.linspace(1, 0, W) / .05).clip(0, 1)[None, :] * np.minimum(np.linspace(0, 1, hh) / .03, np.linspace(1, 0, hh) / .05).clip(0, 1)[:, None]; im = deep + (im - deep) * (ed ** .8)[..., None]; cv2.imwrite(O + 'map.webp', (im[..., ::-1] * 255).clip(0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 84]); R = {}
for n, p in PLACES.items():
    la, lo = np.mean(p['way'], 0); P, y, x = (B, by, bx) if la > 75 else (A, ay, 0); (a, b, z, sz) = P[3]; u = px(la, lo, z); R[n] = [round(float((u[0] - a[0]) / (b[0] - a[0]) * sz[0] + x) / W, 4), round(float((u[1] - a[1]) / (b[1] - a[1]) * sz[1] + y) / hh, 4)]
print(W, hh, json.dumps(R), os.path.getsize(O + 'map.webp') // 1024, 'kB')
