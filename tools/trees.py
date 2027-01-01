"""Mountain birch and spruce, grown twig by twig, snowed on, and seen from the front: colour + cover, and which way every bit of them looks.
python tools/trees.py -> public/life/trees.webp (colour, alpha), trees_n.webp (normal x, normal y, open sky). Eight trees in one row of four by two; 0-3 birch, 4-7 spruce."""
import numpy as np, cv2, os, math; from numba import njit
O = os.path.join(os.path.dirname(__file__), '../public/life/'); CW, CH, SS = 256, 384, 4                                   # a cell is 1 wide and 1.5 high

@njit(fastmath=True)
def splat(P, R, C, w, h, sc):
    """round bits with a depth buffer. P: x right, y up, z to the eye"""
    Z = np.full((h, w), -1e9); col = np.zeros((h, w, 3)); nor = np.zeros((h, w, 2)); A = np.zeros((h, w))
    for i in range(len(P)):
        cx, cy, r = (P[i, 0] + .5) * sc, h - 1 - P[i, 1] * sc, max(R[i] * sc, .55)
        for y in range(max(0, int(cy - r)), min(h, int(cy + r) + 2)):
            for x in range(max(0, int(cx - r)), min(w, int(cx + r) + 2)):
                dx, dy = (x - cx) / r, (cy - y) / r; q = dx * dx + dy * dy
                if q > 1: continue
                z = P[i, 2] + R[i] * math.sqrt(1 - q)
                if z > Z[y, x]: Z[y, x] = z; A[y, x] = 1; nor[y, x, 0] = dx; nor[y, x, 1] = dy; col[y, x] = C[i]
    return col, nor, A, Z

class Bits:
    def __init__(s, seed): s.P, s.R, s.C, s.r = [], [], [], np.random.default_rng(seed)
    def line(s, a, b, ra, rb, col, step=None):
        L = np.linalg.norm(b - a); n = max(2, int(L / (step or max(.0016, min(ra, rb) * .6)))); t = np.linspace(0, 1, n)[:, None]; s.P.append(a + (b - a) * t); s.R.append(ra + (rb - ra) * t[:, 0]); s.C.append(np.repeat(np.array(col, float)[None], n, 0) * (1 + .22 * np.interp(np.arange(n), np.arange(0, n + 6, 6), s.r.normal(0, 1, len(np.arange(0, n + 6, 6)))))[:, None].clip(.45, 1.35))
    def blob(s, c, r, col): s.P.append(np.array([c])); s.R.append(np.array([r])); s.C.append(np.array([col], float))
    def done(s): return np.concatenate(s.P), np.concatenate(s.R), np.concatenate(s.C)
SNOW, FROST = (.84, .89, .97), (.58, .64, .74)

def birch(seed):
    b = Bits(seed); r = b.r; stems = r.integers(1, 4)
    def grow(p, d, L, rad, lv):
        n = 5 if lv < 2 else 3; q = p.copy()
        for i in range(n):
            d = d + r.normal(0, .10 + .05 * lv, 3) + np.array([0, .10 if lv < 2 else -.05 * (lv > 3), 0]); d /= np.linalg.norm(d); e = q + d * L / n; a, c = rad * (1 - .5 * i / n), rad * (1 - .5 * (i + 1) / n)
            bark = (.46, .45, .43) if lv == 0 else (.16, .13, .125) if lv < 2 else (.13, .085, .085); b.line(q, e, a, c, bark)
            if abs(d[1]) < .93: b.line(q + [0, a * .8, .0], e + [0, c * .8, .0], max(a * .75, .0016), max(c * .75, .0016), SNOW if lv < 3 else FROST)                 # snow and rime on top
            q = e
            if lv < 5 and (i > 0 or lv > 0):
                for _ in range(1 if lv < 3 else 2):
                    a_ = r.uniform(0, 2 * math.pi); s_ = r.uniform(.55, 1.05); o = np.array([math.cos(a_), .35, math.sin(a_)]); nd = d * math.cos(s_) + o * math.sin(s_); nd /= np.linalg.norm(nd); grow(q, nd, L * r.uniform(.50, .74), max(rad * .50, .0011), lv + 1)
    for _ in range(stems): a = r.uniform(-.28, .28) * (stems > 1); grow(np.array([r.uniform(-.03, .03), 0, r.uniform(-.03, .03)]), np.array([a, 1, r.uniform(-.2, .2)]), r.uniform(.52, .66), r.uniform(.012, .017), 0)
    return b.done()

def spruce(seed):
    b = Bits(seed); r = b.r; H = r.uniform(1.28, 1.42); W = r.uniform(.25, .34); load = r.uniform(.55, 1.0); b.line(np.array([0., 0, 0]), np.array([0., H, 0]), .016, .003, (.12, .085, .07)); y = .10
    while y < H - .02:
        t = y / H; L = W * (1 - t) ** .82 * r.uniform(.82, 1.12) + .012; n = int(7 + 5 * (1 - t)); ph = r.uniform(0, 6.28)
        for k in range(n):
            a = ph + k / n * 6.2832 + r.normal(0, .14); l = L * r.uniform(.72, 1.1); dr = .55 * (1 - t) + .10 + .25 * load; pts = []; m = max(4, int(l / .022))
            for i in range(m + 1): u = i / m; pts.append(np.array([math.cos(a) * l * u, y - dr * l * u + .22 * l * u * u, math.sin(a) * l * u]))
            for i in range(m):
                p, q = pts[i], pts[i + 1]; u = i / m; b.line(p, q, .0032, .0026, (.060, .050, .036)); w = l * .42 * (1 - u) ** .7 * min(1, u * 5 + .25) + .010; side = np.array([-math.sin(a), 0, math.cos(a)])
                for sg in (-1, 1):
                    for _ in range(3):
                        o = p + (q - p) * r.random(); e = o + side * sg * w * r.uniform(.55, 1) + (q - p) * r.uniform(.5, 1.6) + np.array([0, -w * r.uniform(.25, .7), 0]); g = r.uniform(.75, 1.25); b.line(o, e, .0046, .0024, (.030 * g, .052 * g, .038 * g), .004)
                        if r.random() < .55 * load: b.line(o + [0, .0055, 0], o + (e - o) * r.uniform(.45, .95) + [0, .006, 0], .0068, .0036, SNOW, .004)
                if r.random() < load and u > .10: b.blob(p + [r.normal(0, .004), .010, r.normal(0, .004)], r.uniform(.009, .019) * (.55 + .65 * (1 - t)), SNOW)
        y += .030 + .030 * (1 - t) * r.uniform(.8, 1.2)
    b.blob(np.array([0, H, 0]), .007, SNOW); return b.done()

col = np.zeros((CH * 2, CW * 4, 3)); nor = np.zeros((CH * 2, CW * 4, 3)); al = np.zeros((CH * 2, CW * 4))
for k in range(8):
    P, R, C = (birch if k < 4 else spruce)(20 + k * 7); P = P.copy()
    if k < 4: P[:, :] *= 1.40 / P[:, 1].max(); sc = min(1, .47 / np.abs(P[:, 0]).max()); P[:, 0] *= sc; P[:, 2] *= sc
    w, h = CW * SS, CH * SS; c, n, a, z = splat(P, R, C, w, h, w); zz = np.where(a > 0, z, 0); rad = np.abs((np.arange(w) + .5) / w - .5)[None]; yy = (h - np.arange(h)[:, None]) / w
    if k >= 4:                                                                                                            # open sky: inside the crown it is dark, and under every branch
        up = np.zeros_like(a); acc = np.zeros(w)
        for y in range(h): acc = np.maximum(acc * .965, 0); up[y] = acc; acc = acc + a[y] * .035 * (c[y].sum(1) < 1.2)
        ao = np.clip(.45 + 2.6 * np.maximum(zz, 0) + 1.1 * rad, 0, 1) * np.clip(1.05 - .55 * up, .25, 1)
    else: ao = np.full_like(a, .88)
    dn = lambda q: cv2.resize(q.astype(np.float32), (CW, CH), interpolation=cv2.INTER_AREA); A = dn(a); D = lambda q: np.dstack([dn(q[..., i] * a) for i in range(q.shape[2])]) / np.maximum(A, 1e-4)[..., None]; y0, x0 = (k // 4) * CH, (k % 4) * CW; s_ = np.s_[y0:y0 + CH, x0:x0 + CW]; cc, nn = D(c), D(np.dstack([n, ao]))
    m = (A > .02).astype(np.uint8); cc, nn = cc.copy(), nn.copy()                                                         # colour runs on under the edge, so that small trees do not get dark rims
    for _ in range(14): k3 = np.ones((3, 3), np.float32); w3 = cv2.filter2D(m.astype(np.float32), -1, k3); f = (m == 0) & (w3 > 0); cf, nf = cv2.filter2D(cc * m[..., None], -1, k3) / np.maximum(w3, 1)[..., None], cv2.filter2D(nn * m[..., None], -1, k3) / np.maximum(w3, 1)[..., None]; cc[f], nn[f] = cf[f], nf[f]; m[f] = 1
    col[s_], nor[s_], al[s_] = cc, nn, A; print(k, 'birch' if k < 4 else 'spruce', len(P), 'bits, cover %.2f' % A.mean())
im = np.dstack([np.sqrt(col[..., ::-1].clip(0, 1)), np.clip(al * 1.25, 0, 1)]); cv2.imwrite(O + 'trees.webp', (im * 255).round().astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 88]); nn = np.dstack([nor[..., 2], nor[..., 1] * .5 + .5, nor[..., 0] * .5 + .5]); cv2.imwrite(O + 'trees_n.webp', (nn * 255).clip(0, 255).round().astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 82])
print([os.path.getsize(O + f) // 1024 for f in ('trees.webp', 'trees_n.webp')], 'kB'); bg = np.array([.34, .22, .14]); L = np.clip(nor[..., 0] * -.4 + nor[..., 1] * .6 + .55, 0, 1)[..., None] * nor[..., 2:]; cv2.imwrite('/root/w/trees.png', ((np.sqrt(np.clip(col * L * 1.1, 0, 1))[..., ::-1] * al[..., None] + bg * (1 - al[..., None])) * 255).clip(0, 255).astype(np.uint8))
