"""Real elevation, as terrarium tiles of the Terrain Tiles on AWS (Norway: (c) Kartverket), in metres on web mercator pixels."""
import numpy as np, cv2, urllib.request, os, math
from concurrent.futures import ThreadPoolExecutor
D = os.environ.get('DEM', '/root/w/dem/'); os.makedirs(D, exist_ok=True)
def tile(z, x, y):
    f = f'{D}{z}_{x}_{y}.png'
    if not os.path.exists(f):
        for k in range(4):
            try:
                b = urllib.request.urlopen(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png', timeout=40).read(); open(f, 'wb').write(b); break
            except Exception as e: err = e
        else: raise err
    a = cv2.imread(f)[:, :, ::-1].astype(np.float32); return a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
def px(lat, lon, z):
    n = 256 * 2 ** z; return (lon + 180) / 360 * n, (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n
def area(z, x0, y0, x1, y1):
    """heights between two mercator pixels, and the pixel of the corner"""
    a, b, c, d = int(x0 // 256), int(y0 // 256), int(x1 // 256), int(y1 // 256); L = [(x, y) for y in range(b, d + 1) for x in range(a, c + 1)]
    with ThreadPoolExecutor(12) as p: T = list(p.map(lambda q: tile(z, *q), L))
    w = c - a + 1; return np.vstack([np.hstack(T[i * w:(i + 1) * w]) for i in range(d - b + 1)]), (a * 256, b * 256)
def metres(lat, z): return 156543.034 * math.cos(math.radians(lat)) / 2 ** z
