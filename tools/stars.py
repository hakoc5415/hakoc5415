"""The real stars of the northern sky, down to magnitude 5.8, and the Milky Way. python tools/stars.py <d3-celestial/data>"""
import json, sys, numpy as np, cv2, os; from scipy.ndimage import gaussian_filter; D = sys.argv[1]; O = os.path.join(os.path.dirname(__file__), '../public/sky/'); os.makedirs(O, exist_ok=True)
R = []
for f in json.load(open(D + '/stars.6.json'))['features']:
    (lo, la), p = f['geometry']['coordinates'], f['properties']; m = p['mag']
    if la < -28 or m > 5.8: continue
    try: bv = float(p['bv'])
    except ValueError: bv = .6
    a, d = np.radians(lo), np.radians(la); R.append((m, np.cos(d) * np.cos(a), np.cos(d) * np.sin(a), np.sin(d), bv))
R.sort(); A = np.array(R); q = np.zeros((len(A), 5), np.int16); q[:, :3] = np.round(A[:, 1:4] * 32000); q[:, 3] = np.round((A[:, 0] + 2) * 1000); q[:, 4] = np.round(np.clip(A[:, 4], -.4, 2) * 1000); q.tofile(O + 'stars.bin'); print(len(A), 'stars,', os.path.getsize(O + 'stars.bin') // 1024, 'kB')
W, H = 1024, 512; M = np.zeros((H, W), np.float32)
for f in json.load(open(D + '/milkyway.json'))['features']:
    for poly in (f['geometry']['coordinates'] if f['geometry']['type'] == 'MultiPolygon' else [f['geometry']['coordinates']]):
        L = np.zeros((H, W), np.float32)
        for k, ring in enumerate(poly):
            r = np.array(ring, float); x = (r[:, 0] % 360) / 360 * W; y = (90 - r[:, 1]) / 180 * H; j = np.abs(np.diff(x)) > W / 2
            if j.any(): x = np.where(x < W / 2, x + W, x)
            for o in (0, -W, W): cv2.fillPoly(L, [np.round(np.stack([x + o, y], 1)).astype(np.int32)], 0. if k else 1.)
        M += L
M = gaussian_filter(M, 5, mode=('nearest', 'wrap')); g = np.random.default_rng(2).standard_normal((H, W)); n = sum(gaussian_filter(g, s, mode=('nearest', 'wrap')) * s for s in (2, 4, 8)); n /= n.std(); M = np.clip(M / M.max() * (1 + .22 * n), 0, 1); cv2.imwrite(O + 'milky.webp', (M * 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 80])
