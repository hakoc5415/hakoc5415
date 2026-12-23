"""where water runs over the edge: follow the steepest way down from the rim"""
import numpy as np, json, sys; from fjord_h import C, X0, Y0; from scipy.ndimage import gaussian_filter
H = np.load('/root/work/out/w/fjord_h.npy'); G = gaussian_filter(H, 1.5); h, w = H.shape; gy, gx = np.gradient(G, C); sl = np.hypot(gx, gy); eye = np.array([0, 40, 6.]); R = np.random.default_rng(5); out = []
def seen(p):
    d = eye - p; t = np.linspace(.03, .97, 120)[:, None]; q = p + d * t; ix = np.clip(((q[:, 0] - X0) / C).astype(int), 0, w - 1); iy = np.clip(((q[:, 1] - Y0) / C).astype(int), 0, h - 1); return (H[iy, ix] < q[:, 2] + 3).mean() > .985
best = []
for k in range(4000):
    j, i = R.integers(10, h - 10), R.integers(10, w - 10); x, y = X0 + i * C, Y0 + j * C
    if not (120 < y < 1500 and abs(x) < y * .55 + 60 and 170 < H[j, i] < 620): continue
    pts = []; px, py = float(i), float(j); 
    for s in range(900):
        a, b = int(py), int(px)
        if not (2 < a < h - 3 and 2 < b < w - 3): break
        pts.append((X0 + px * C, Y0 + py * C, float(G[a, b]))); g = np.array([gx[a, b], gy[a, b]]); n = np.hypot(*g)
        if G[a, b] < 1.5 or n < .12: break
        px -= g[0] / n * .6; py -= g[1] / n * .6
    P = np.array(pts)
    if len(P) < 30: continue
    drop = P[0, 2] - P[-1, 2]; run = np.hypot(np.diff(P[:, 0]), np.diff(P[:, 1])).sum(); vis = np.mean([seen(q + [0, 0, 4]) for q in P[:: max(1, len(P) // 12)]])
    if drop < 110 or vis < .8: continue
    best.append((drop / (run + 40) * vis * min(drop, 330) / (300 + P[:, 1].mean() * .4), P))
best.sort(key=lambda q: -q[0]); keep = []
for s, P in best:
    az = np.degrees(np.arctan2(P[:, 0].mean(), P[:, 1].mean() - 40))
    if any(abs(az - a) < 6 for a, _ in keep): continue
    keep.append((az, P)); print(round(s, 2), 'az', round(az, 1), 'y', P[:, 1].mean().round(), 'from', P[0, 2].round(), 'to', P[-1, 2].round())
    if len(keep) == 6: break
F = []
for az, P in keep:
    P = P[:: max(1, len(P) // 26)]; d = np.hypot(P[:, 0], P[:, 1] - 40); k = np.linspace(0, 1, len(P)); W = (4.5 + 5 * k) * np.clip(d / 420, .6, 1.8); F.append([[round(float(x), 1), round(float(z + 2.2), 1), round(float(-(y - 3.5)), 1), round(float(q), 1)] for (x, y, z), q in zip(P, W)])
import struct; f = '/home/user/hakoc5415/everybody-rows/assets/sea/fjord.bin'; b = open(f, 'rb').read(); n = struct.unpack('<I', b[:4])[0]; J = json.loads(b[4:4 + n]); J['falls'] = F; q = json.dumps(J).encode(); q += b' ' * (-len(q) % 4); open(f, 'wb').write(struct.pack('<I', len(q)) + q + b[4 + n:]); print('falls', len(F))
