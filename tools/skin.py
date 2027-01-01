"""Where the rock shows through the snow, worked out once instead of in every picture. Reads what land.py wrote, adds two channels to <place>.m.webp:
red moonlight, green how bare the ground is, blue the grain of the rock. python tools/skin.py [place ...]"""
import numpy as np, cv2, json, os, sys
L = os.path.join(os.path.dirname(__file__), '../public/land/'); rock = cv2.imread(L + 'rock.webp')[..., ::-1].astype(np.float32) / 255
def tex(t, u, v):                                            # repeating picture, smooth
    h, w = t.shape[:2]; return cv2.remap(np.pad(t, ((0, 2), (0, 2)) + ((0, 0),) * (t.ndim - 2), 'wrap'), (np.mod(u, 1) * w).astype(np.float32), (np.mod(v, 1) * h).astype(np.float32), cv2.INTER_LINEAR)
G = np.random.default_rng(3).random((256, 256)).astype(np.float32)
def n2(x, y): i, j = np.floor(x), np.floor(y); f, g = x - i, y - j; f, g = f * f * (3 - 2 * f), g * g * (3 - 2 * g); q = lambda a, b: G[(b.astype(int) % 256), (a.astype(int) % 256)]; return (q(i, j) * (1 - f) + q(i + 1, j) * f) * (1 - g) + (q(i, j + 1) * (1 - f) + q(i + 1, j + 1) * f) * g
for p in sys.argv[1:] or [f[:-5] for f in sorted(os.listdir(L)) if f.endswith('.json')]:
    J = json.load(open(L + p + '.json')); hp = cv2.imread(L + p + '.h.webp', -1)[..., :3].astype(np.float32); H = J['lo'] + (hp[..., 2] * 256 + hp[..., 1]) / 65535 * (J['hi'] - J['lo']); N = cv2.imread(L + p + '.n.webp')[..., ::-1].astype(np.float32) / 255; M = cv2.imread(L + p + '.m.webp').astype(np.float32); M = M[..., 2] if M.ndim == 3 else M; h, w = N.shape[:2]; rows = np.array(J['rows'][:H.shape[0]])
    x = np.arange(w) / w * J['len']; z = np.interp(np.arange(h) / 2, np.arange(len(rows)), rows); X, Z = np.meshgrid(x, z); Y = cv2.resize(H, (w, h), interpolation=cv2.INTER_LINEAR); nx, nz, op = N[..., 0] * 2 - 1, N[..., 1] * 2 - 1, N[..., 2]; ny = np.sqrt(np.clip(1 - nx * nx - nz * nz, .02, 1)); st = 1 - ny
    side = np.abs(nx) > np.abs(nz); u, v = np.where(side, Z, X) * .0125 + .4, Y * .0125 + .4; r2 = tex(rock, u, v)[..., 2]; ledge = n2((X + Z) * .10, Y * .62 + n2(X * .05, Z * .05) * 6)
    b = st + (r2 - .43) * .42 - (op - .6) * .10 + (ledge - .55) * .17; g = np.clip((b + .1) / .9, 0, 1); grain = np.clip((r2 - .12) / .83, 0, 1); grain = grain * grain * (3 - 2 * grain)
    M = cv2.resize(M, (w, h), interpolation=cv2.INTER_LINEAR); cv2.imwrite(L + p + '.m.webp', np.dstack([grain * 255, g * 255, M]).round().clip(0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 88]); print(p, (w, h), os.path.getsize(L + p + '.m.webp') // 1024, 'kB, bare %.0f %%' % (100 * (b > .27).mean()))
