"""What people built: cabins on poles, fish racks, a church, a lighthouse, boats, the coastal steamer, tents. Modelled plank by plank and darkened where the sky does not reach.
python tools/props.py [name ...] -> public/life/<name>.bin : u32 corners, u32 triangles; per corner position f32x3, normal i8x3, kind u8, colour u8x3, open sky u8; index u16. 1 unit = 10 m, x along the house, z to the camera."""
import numpy as np, struct, os, sys, math; from numba import njit, prange
O = os.path.join(os.path.dirname(__file__), '../public/life/'); os.makedirs(O, exist_ok=True); V = lambda *a: np.array(a, float)
WOOD, WIN, LAMP, SNOW, CLOTH, PAINT, ROOM = 0, 1, 2, 3, 4, 6, 8                                     # PAINT takes the colour of the single house
RED, WHITE, DARK, GREY, TAR = (.34, .042, .028), (.86, .85, .82), (.045, .040, .038), (.22, .21, .20), (.085, .070, .060)
LO = False                                                                                  # the same things again with few corners, for far away
class M:
    def __init__(s, cell=.16): s.q = []; s.cell = cell; s.rng = np.random.default_rng(3)
    def quad(s, a, b, c, d, col, k=WOOD, cell=None):
        a, b, c, d = (np.array(p, float) for p in (a, b, c, d)); cell = 99 if LO else cell or s.cell; n = max(1, math.ceil(max(np.linalg.norm(b - a), np.linalg.norm(c - d)) / cell)); m = max(1, math.ceil(max(np.linalg.norm(d - a), np.linalg.norm(c - b)) / cell)); P = lambda u, v: (a * (1 - u) + b * u) * (1 - v) + (d * (1 - u) + c * u) * v
        for i in range(n):
            for j in range(m): s.q.append((P(i / n, j / m), P((i + 1) / n, j / m), P((i + 1) / n, (j + 1) / m), P(i / n, (j + 1) / m), col, k))
        return s
    def box(s, x0, y0, z0, x1, y1, z1, col, k=WOOD, top=None, skip='', cell=None):
        t = top or (col, k)
        if 'f' not in skip: s.quad((x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1), col, k, cell)
        if 'b' not in skip: s.quad((x1, y0, z0), (x0, y0, z0), (x0, y1, z0), (x1, y1, z0), col, k, cell)
        if 'r' not in skip: s.quad((x1, y0, z1), (x1, y0, z0), (x1, y1, z0), (x1, y1, z1), col, k, cell)
        if 'l' not in skip: s.quad((x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0), col, k, cell)
        if 't' not in skip: s.quad((x0, y1, z1), (x1, y1, z1), (x1, y1, z0), (x0, y1, z0), *t, cell)
        if 'd' not in skip: s.quad((x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1), col, k, cell)
        return s
    def stick(s, a, b, r, col, n=5, r1=None, k=WOOD):
        if LO and r < .013: return s
        if LO: n = 3
        a, b = V(*a), V(*b); r1 = r if r1 is None else r1; d = (b - a) / np.linalg.norm(b - a); u = np.cross(d, (0, 1, 0) if abs(d[1]) < .9 else (1, 0, 0)); u /= np.linalg.norm(u); v = np.cross(d, u); R = lambda c, q, i: c + (u * math.cos(i / n * 2 * math.pi) + v * math.sin(i / n * 2 * math.pi)) * q
        for i in range(n): s.q.append((R(a, r, i), R(b, r1, i), R(b, r1, i + 1), R(a, r, i + 1), col, k))
        return s
    def ring(s, prof, col, n=14, cx=0., cz=0., k=WOOD):                                     # turned shape: [(y, r), ...]
        if LO: n = min(n, 7)
        for (y0, r0), (y1, r1) in zip(prof, prof[1:]):
            for i in range(n): a, b = i / n * 2 * math.pi, (i + 1) / n * 2 * math.pi; s.q.append(((cx + math.cos(b) * r0, y0, cz + math.sin(b) * r0), (cx + math.cos(a) * r0, y0, cz + math.sin(a) * r0), (cx + math.cos(a) * r1, y1, cz + math.sin(a) * r1), (cx + math.cos(b) * r1, y1, cz + math.sin(b) * r1), col, k))
        return s
    def pillow(s, a, b, c, d, t, n=8, m=5, over=.0, rough=.25):
        """snow that lies on a surface: thick in the middle, round at the rim, never the same twice"""
        if LO:
            if t < .035: return s
            n, m, rough = 2, 2, .1
        a, b, c, d = (np.array(p, float) for p in (a, b, c, d)); ph = s.rng.uniform(0, 6.28, 6); P = np.zeros((n + 1, m + 1, 3))
        for i in range(n + 1):
            for j in range(m + 1):
                u, v = i / n, j / m; u2, v2 = .5 - .5 * math.cos(math.pi * u) * (1 + 0), .5 - .5 * math.cos(math.pi * v); u, v = .5 * (u + u2), .5 * (v + v2); p = (a * (1 - u) + b * u) * (1 - v) + (d * (1 - u) + c * u) * v; e = (1 - abs(2 * u - 1) ** 5) * (1 - abs(2 * v - 1) ** 4); w = 1 + rough * (math.sin(u * 7 + ph[0]) * .5 + math.sin(v * 5 + ph[1]) * .3 + math.sin(u * 15 + v * 4 + ph[2]) * .25); P[i, j] = p + V(0, t * (.16 + .84 * e ** .6) * w, 0)
        for i in range(n):
            for j in range(m): s.q.append((P[i, j], P[i + 1, j], P[i + 1, j + 1], P[i, j + 1], (.86, .90, .96), SNOW))
        def lip(E, F):
            for p, q, e, f in zip(E, E[1:], F, F[1:]): s.q.append((e, f, q, p, (.80, .86, .94), SNOW))
        g = lambda p, q, k: [(p * (1 - i / k) + q * i / k) for i in range(k + 1)]
        lip(P[:, 0], [(a * (1 - i / n) + b * i / n) for i in range(n + 1)]); lip(P[::-1, m], [(c * (1 - i / n) + d * i / n) for i in range(n + 1)]); lip(P[n, :], [(b * (1 - i / m) + c * i / m) for i in range(m + 1)]); lip(P[0, ::-1], [(d * (1 - i / m) + a * i / m) for i in range(m + 1)]); return s
    def window(s, c, w, h, n, panes=(2, 2), frame=WHITE, f=.018, sill=True):
        """c: middle of the lower edge, n: which way it looks (axis, sign)"""
        room = (len(s.q) * .6180339887) % 1; ax, sg = n; u = V(sg, 0, 0) if ax == 'z' else V(0, 0, -sg); o = V(0, 0, sg) if ax == 'z' else V(sg, 0, 0); c = V(*c); up = V(0, 1, 0); q = lambda x0, y0, x1, y1, e, col, k: s.q.append((c + u * x0 + up * y0 + o * e, c + u * x1 + up * y0 + o * e, c + u * x1 + up * y1 + o * e, c + u * x0 + up * y1 + o * e, col, k, room))
        panes, sill = ((1, 1), False) if LO else (panes, sill); q(-w / 2 - f, -f, w / 2 + f, h + f, .006, frame, WOOD) if not LO else None; pw, ph = w / panes[0], h / panes[1]; b = f * .36
        for i in range(panes[0]):
            for j in range(panes[1]): q(-w / 2 + i * pw + b, j * ph + b, -w / 2 + (i + 1) * pw - b, (j + 1) * ph - b, .010, (1., .60, .24), WIN)
        if sill: lo = c + o * .004 - up * f; s.pillow(lo - u * (w / 2 + f) + o * .03, lo + u * (w / 2 + f) + o * .03, lo + u * (w / 2 + f), lo - u * (w / 2 + f), .016, 3, 2)
        return s
    def gable(s, L, W, h0, h1, y, col, over=.07, t=.075, thick=.03, k=PAINT, cx=0., trim=WHITE):
        """walls, gables, verge boards and the snow on a saddle roof. L along x, W along z (both half), h0 wall, h1 ridge above wall"""
        x0, x1 = cx - L, cx + L; s.box(x0, y, -W, x1, y + h0, W, col, k, skip='td')
        for sx, x in ((1, x1), (-1, x0)):
            n = 5
            for i in range(n): a, b = i / n, (i + 1) / n; za0, zb0, za1, zb1 = W * (1 - a), W * (1 - b), -W * (1 - a), -W * (1 - b); ya, yb = y + h0 + h1 * a, y + h0 + h1 * b; p = [(x, ya, za0), (x, ya, za1), (x, yb, zb1), (x, yb, zb0)]; s.q.append((*(p if sx > 0 else p[::-1]), col, k))
        sl = h1 / W; zo = W + over; yo = y + h0 - over * sl; r = y + h0 + h1
        for sg in (1, -1):
            A, B, C, D = (x0 - over, yo, sg * zo), (x1 + over, yo, sg * zo), (x1 + over, r, 0), (x0 - over, r, 0); f = (A, B, C, D) if sg > 0 else (B, A, D, C); up = V(0, thick, 0); s.quad(*[V(*p) for p in f[::-1]], TAR)                     # the underside
            e = [V(*A), V(*B)] if sg > 0 else [V(*B), V(*A)]; s.quad(e[0], e[1], e[1] + up, e[0] + up, trim); 
            for x, sx in ((x0 - over, -1), (x1 + over, 1)): a, b = V(x, yo, sg * zo), V(x, r, 0); q = (a, b, b + up, a + up); s.quad(*(q if sx * sg < 0 else (b, a, a + up, b + up)), trim)
            s.pillow(*[V(*p) + up for p in f], t, 9, 5)
        w = .022
        for x in (x0, x1) if not LO else ():
            for z in (-W, W): s.box(x - w, y, z - w, x + w, y + h0, z + w, trim, skip='td', cell=.3)                                                       # corner boards
        return s
    def chimney(s, x, z, y0, y1, r=.045): s.box(x - r, y0, z - r, x + r, y1, z + r, (.20, .15, .13)); s.box(x - r * 1.25, y1, z - r * 1.25, x + r * 1.25, y1 + .02, z + r * 1.25, GREY); s.pillow((x - r * 1.2, y1 + .02, z + r * 1.2), (x + r * 1.2, y1 + .02, z + r * 1.2), (x + r * 1.2, y1 + .02, z - r * 1.2), (x - r * 1.2, y1 + .02, z - r * 1.2), .05, 4, 4); return s
    def door(s, c, w, h, n, col=WHITE): ax, sg = n; u = V(sg, 0, 0) if ax == 'z' else V(0, 0, -sg); o = V(0, 0, sg) if ax == 'z' else V(sg, 0, 0); c = V(*c); up = V(0, 1, 0); q = lambda x0, y0, x1, y1, e, k, kk=WOOD: s.q.append((c + u * x0 + up * y0 + o * e, c + u * x1 + up * y0 + o * e, c + u * x1 + up * y1 + o * e, c + u * x0 + up * y1 + o * e, k, kk)); q(-w / 2 - .016, 0, w / 2 + .016, h + .016, .006, WHITE); q(-w / 2, 0, w / 2, h, .010, col); q(-w / 2 + .025, h * .58, w / 2 - .025, h * .9, .013, (1., .60, .24), WIN); return s
    def save(s, name, floor=0., ground=True):
        name += '_lo' if LO else ''
        P = np.array([[np.array(p, float) for p in q[:4]] for q in s.q]); C = np.array([q[4] for q in s.q]); K = np.array([q[5] for q in s.q]); rooms = np.array([q[6] if len(q) > 6 else .5 for q in s.q]); n = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]); n2 = np.cross(P[:, 2] - P[:, 0], P[:, 3] - P[:, 0]); n = n + n2; l = np.linalg.norm(n, axis=1); ok = l > 1e-9; rooms = rooms[ok]; P, C, K, n = P[ok], C[ok], K[ok], n[ok] / l[ok, None]; m = len(P)
        N = np.repeat(n[:, None], 4, 1); sn = np.nonzero(K == SNOW)[0]                       # snow is smooth, wood has edges
        if len(sn): key = np.round(P[sn].reshape(-1, 3) * 400).astype(int); _, inv = np.unique(key, axis=0, return_inverse=True); inv = inv.ravel(); acc = np.zeros((inv.max() + 1, 3)); np.add.at(acc, inv, np.repeat(n[sn], 4, 0)); acc /= np.linalg.norm(acc, axis=1, keepdims=True) + 1e-9; N[sn] = acc[inv].reshape(-1, 4, 3)
        T = np.concatenate([P[:, [0, 1, 2]], P[:, [0, 2, 3]]]); mid = P.mean(1, keepdims=True); S = P * .86 + mid * .14 + n[:, None] * .004; ao = occ(S.reshape(-1, 3), np.repeat(n, 4, 0), T.astype(np.float64), floor, ground).reshape(m, 4); ao[K == LAMP] = 1; ao[K == ROOM] = rooms[K == ROOM, None]                  # a window of its own: all its panes light up together
        v = P.reshape(-1, 3); ix = np.array([[0, 1, 2], [0, 2, 3]]); F = (np.arange(m)[:, None, None] * 4 + ix[None]).reshape(-1, 3); dg = (np.linalg.norm(np.cross(v[F[:, 1]] - v[F[:, 0]], v[F[:, 2]] - v[F[:, 0]]), axis=1) > 1e-9); F = F[dg]; assert len(v) < 65536
        a = np.concatenate([(N.reshape(-1, 3) * 127).round().clip(-127, 127).astype('i1').view('u1'), np.repeat(K, 4)[:, None].astype('u1'), (np.repeat(C, 4, 0) * 255).round().astype('u1'), (ao.reshape(-1, 1) * 255).round().clip(0, 255).astype('u1')], 1); open(O + name + '.bin', 'wb').write(struct.pack('<II', len(v), len(F)) + v.astype('<f4').tobytes() + a.astype('u1').tobytes() + F.astype('<u2').tobytes()); print(f'{name:9s}{len(v):6d} corners {len(F):5d} triangles {os.path.getsize(O + name + ".bin") // 1024:4d} kB')
@njit(parallel=True, fastmath=True)
def occ(P, N, T, floor, ground):
    """open sky over every corner, with a little light thrown back by the snow"""
    nv, nt, R = len(P), len(T), 96; out = np.zeros(nv); ga = 2.39996323
    e1, e2 = T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]
    for i in prange(nv):
        acc = 0.; tot = 0.
        for r in range(R):
            y = 1 - (r + .5) / R * 2; q = math.sqrt(1 - y * y); d0, d1, d2 = q * math.cos(r * ga), y, q * math.sin(r * ga); c = d0 * N[i, 0] + d1 * N[i, 1] + d2 * N[i, 2]
            if c <= 0: continue
            w = c * (1. if d1 > 0 else .55); tot += c * (1. if d1 > 0 else .55)
            hit = False
            for t in range(nt):
                h0 = d1 * e2[t, 2] - d2 * e2[t, 1]; h1 = d2 * e2[t, 0] - d0 * e2[t, 2]; h2 = d0 * e2[t, 1] - d1 * e2[t, 0]; a = e1[t, 0] * h0 + e1[t, 1] * h1 + e1[t, 2] * h2
                if abs(a) < 1e-12: continue
                f = 1 / a; s0, s1, s2 = P[i, 0] - T[t, 0, 0], P[i, 1] - T[t, 0, 1], P[i, 2] - T[t, 0, 2]; u = f * (s0 * h0 + s1 * h1 + s2 * h2)
                if u < 0 or u > 1: continue
                q0 = s1 * e1[t, 2] - s2 * e1[t, 1]; q1 = s2 * e1[t, 0] - s0 * e1[t, 2]; q2 = s0 * e1[t, 1] - s1 * e1[t, 0]; v = f * (d0 * q0 + d1 * q1 + d2 * q2)
                if v < 0 or u + v > 1: continue
                k = f * (e2[t, 0] * q0 + e2[t, 1] * q1 + e2[t, 2] * q2)
                if k > 1e-4 and k < 3.: hit = True; break
            if not hit: acc += w
        out[i] = acc / max(tot, 1e-6)
    return out
def rorbu():
    m = M(.17); y = .30; m.gable(.56, .34, .40, .36, y, RED)
    for x in (-.34, .0): m.window((x, y + .13, .34), .15, .17, ('z', 1))
    m.door((.33, y, .34), .12, .29, ('z', 1)); m.window((.56, y + .14, .0), .15, .17, ('x', 1)); m.window((.56, y + .44, .0), .10, .12, ('x', 1), sill=False); m.window((-.56, y + .14, .0), .15, .17, ('x', -1))
    for x in (-.3, .3): m.window((x, y + .13, -.34), .15, .17, ('z', -1))
    m.chimney(-.18, -.08, y + .60, y + .94); px, pz0, pz1 = .74, -.36, .80                   # the quay and its poles
    for i in range(9): z = pz0 + (pz1 - pz0) * i / 9; m.box(-px, y - .055, z + .008, px, y - .01, z + (pz1 - pz0) / 9 - .008, (.15, .125, .11), cell=.4)
    m.pillow((-px + .03, y - .012, pz1 - .02), (px * .30, y - .012, pz1 - .02), (px * .22, y - .012, .36), (-px + .03, y - .012, .36), .045, 8, 5); m.pillow((px * .58, y - .012, pz1 - .03), (px - .02, y - .012, pz1 - .03), (px - .02, y - .012, .37), (px * .60, y - .012, .37), .04, 5, 5)
    for x in (-.66, -.22, .22, .66):
        m.box(x - .022, y - .10, pz0, x + .022, y - .055, pz1, TAR, cell=.5)
        for z in (-.30, .20, .70): m.stick((x, -1.3, z), (x, y - .06, z), .026, (.10, .085, .075), 6)
        m.stick((x, -.02, .20), (x, y - .10, .70), .012, TAR, 4)
    for x in (-.66, .22): m.stick((x, -.05, .70), (x + .44, y - .10, .70), .012, TAR, 4)
    for x in (-.70, -.35): m.stick((x, y - .01, .78), (x, y + .17, .78), .010, GREY, 4)
    m.stick((-.70, y + .16, .78), (-.35, y + .16, .78), .009, GREY, 4); m.save('rorbu', 0., False)
def house():
    m = M(.18); m.box(-.52, -.12, -.36, .52, .07, .36, (.20, .20, .21)); m.gable(.50, .34, .52, .36, .07, WHITE)
    for x in (-.30, .30): m.window((x, .22, .34), .14, .18, ('z', 1)); m.window((x, .22, -.34), .14, .18, ('z', -1))
    m.window((.50, .22, -.12), .13, .18, ('x', 1)); m.window((.50, .22, .14), .13, .18, ('x', 1)); m.window((.50, .62, .0), .12, .15, ('x', 1)); m.window((-.50, .22, .0), .14, .18, ('x', -1)); m.window((-.50, .62, .0), .12, .15, ('x', -1))
    m.door((0, .07, .34), .13, .30, ('z', 1), (.16, .22, .20)); m.box(-.15, .0, .34, .15, .07, .50, (.26, .26, .27)); m.pillow((-.15, .07, .50), (-.06, .07, .50), (-.06, .07, .36), (-.15, .07, .36), .03, 3, 3)
    for x in (-.14, .14): m.box(x - .014, .07, .47, x + .014, .44, .498, WHITE, cell=.5)
    for sg in (1, -1): f = [(-.18 * sg, .43, .52), (-.18 * sg, .43, .34), (0, .53, .34), (0, .53, .52)]; f = f if sg > 0 else f[::-1]; m.quad(*f[::-1], TAR); m.pillow(*[(p[0], p[1] + .018, p[2]) for p in ([f[0], f[3], f[2], f[1]] if sg > 0 else [f[0], f[3], f[2], f[1]])], .045, 4, 4)
    m.q.append(((-.17, .435, .521), (.17, .435, .521), (0, .535, .521), (0, .535, .521), WHITE, WOOD)); m.chimney(.14, -.04, .88, 1.14); m.save('house')
def naust():
    m = M(.2); m.gable(.62, .40, .34, .42, .04, RED, trim=RED)
    for sg, a, b in ((1, .02, .24), (-1, -.24, -.02)): m.q.append(((.632, .04, b), (.632, .04, a), (.632, .42, a), (.632, .42, b), (.30, .28, .26), WOOD)); m.stick((.640, .10, a + .02), (.640, .38, b - .02), .008, (.20, .19, .18), 4)
    m.window((-.2, .16, .40), .12, .11, ('z', 1)); m.window((.2, .16, .40), .12, .11, ('z', 1)); m.save('naust')
def rack():
    """hjell: where the cod hangs all winter"""
    m = M(.5); c = (.25, .21, .18); L = 1.25
    for x in np.linspace(-L, L, 6):
        m.stick((x, -.05, .42), (x, .86, -.06), .015, c, 5); m.stick((x, -.05, -.42), (x, .86, .06), .015, c, 5); m.stick((x, .40, -.26), (x, .40, .26), .010, c, 4)
    m.stick((-L - .1, .84, 0), (L + .1, .84, 0), .014, c, 5)
    for y, z in ((.62, .14), (.62, -.14), (.42, .24), (.42, -.24)): m.stick((-L - .08, y, z), (L + .08, y, z), .009, c, 4)
    r = np.random.default_rng(1)
    for y, z in ((.84, .0), (.62, .14), (.62, -.14), (.42, .24), (.42, -.24)):
        for x in np.arange(-L + .05, L, .068): h = .13 + .04 * r.random(); w = .017 + .006 * r.random(); g = .32 + .16 * r.random(); a = r.uniform(-.4, .4); dx, dz = w * math.cos(a), w * math.sin(a); p = ((x - dx, y - h, z - dz), (x + dx, y - h, z + dz), (x + dx * .6, y - .005, z + dz * .6), (x - dx * .6, y - .005, z - dz * .6)); col = (g, g * .92, g * .78); m.q.append((*p, col, WOOD)); m.q.append((*p[::-1], col, WOOD))
    m.pillow((-L - .1, .85, .03), (L + .1, .85, .03), (L + .1, .85, -.03), (-L - .1, .85, -.03), .035, 14, 2); m.save('rack')
def church():
    m = M(.22); m.box(-1.02, -.2, -.50, .74, .08, .50, (.24, .24, .25)); m.gable(.85, .46, .72, .58, .08, WHITE, over=.09, t=.10, k=WOOD, cx=-.14)
    for sg in (1, -1):
        for x in (-.72, -.30, .12): m.window((x, .30, sg * .46), .13, .36, ('z', sg), (2, 3))
    t = 1.00; w = .24; m.box(t - w, -.1, -w, t + w, 1.66, w, WHITE); 
    for s1 in (-1, 1):
        for s2 in (-1, 1): m.box(t + s1 * w - .022, 0, s2 * w - .022, t + s1 * w + .022, 1.66, s2 * w + .022, WHITE, skip='td', cell=.4)
    m.box(t - w - .04, 1.66, -w - .04, t + w + .04, 1.72, w + .04, WHITE); m.pillow((t - w - .03, 1.72, w + .03), (t + w + .03, 1.72, w + .03), (t + w + .03, 1.72, -w - .03), (t - w - .03, 1.72, -w - .03), .03, 5, 5); q = .175; m.box(t - q, 1.72, -q, t + q, 2.05, q, WHITE, skip='td')
    for n in (('z', 1), ('z', -1)): m.window((t, 1.80, q * n[1]), .11, .17, n, (1, 2), sill=False); m.window((t, .95, w * n[1]), .12, .20, n, (2, 2))
    m.window((t + q, 1.80, 0), .11, .17, ('x', 1), (1, 2), sill=False); m.window((t + w, .98, 0), .12, .22, ('x', 1)); m.door((t + w, .02, 0), .20, .44, ('x', 1), (.16, .10, .07)); cu = (.075, .125, .115); r = q + .05; ap = V(t, 3.15, 0)
    b = [V(t - r, 2.05, r), V(t + r, 2.05, r), V(t + r, 2.05, -r), V(t - r, 2.05, -r)]; md = [V(t + (p[0] - t) * .46, 2.34, p[2] * .46) for p in b]
    for i in range(4): j = (i + 1) % 4; m.quad(b[i], b[j], md[j], md[i], cu); m.quad(md[i], md[j], ap, ap, cu)
    m.quad(*b[::-1], TAR); m.stick((t, 3.1, 0), (t, 3.34, 0), .008, (.75, .6, .25), 5); m.stick((t - .05, 3.27, 0), (t + .05, 3.27, 0), .007, (.75, .6, .25), 5); m.save('church')
def light():
    """a cast iron lighthouse, red with two white bands, and the keeper's house"""
    m = M(.25); r = (.40, .040, .030); w = (.88, .88, .86); m.ring([(-.3, .46), (0, .44), (.06, .44), (.06, .37)], (.30, .30, .31), 18); R = lambda y: .345 - .075 * y
    for a, b, c in ((.06, .50, r), (.50, .86, w), (.86, 1.24, r), (1.24, 1.52, w), (1.52, 1.86, r)): m.ring([(a, R(a)), ((a + b) / 2, R((a + b) / 2)), (b, R(b))], c, 18)
    m.ring([(1.86, R(1.86)), (1.92, .30), (1.95, .30), (1.95, .19)], (.10, .10, .11), 18)
    for i in range(14): a = i / 14 * 6.2832; m.stick((math.cos(a) * .285, 1.95, math.sin(a) * .285), (math.cos(a) * .285, 2.09, math.sin(a) * .285), .006, (.1, .1, .11), 4); b = a + 6.2832 / 14; m.stick((math.cos(a) * .285, 2.09, math.sin(a) * .285), (math.cos(b) * .285, 2.09, math.sin(b) * .285), .006, (.1, .1, .11), 4)
    m.ring([(1.95, .17), (2.03, .17)], r, 12); m.ring([(2.03, .165), (2.31, .165)], (1., .86, .58), 12, k=LAMP); 
    for i in range(12): a = i / 12 * 6.2832; m.stick((math.cos(a) * .172, 2.03, math.sin(a) * .172), (math.cos(a) * .172, 2.31, math.sin(a) * .172), .006, r, 4)
    m.ring([(2.31, .20), (2.34, .20), (2.46, .11), (2.53, .03), (2.60, .0)], r, 12); m.ring([(2.345, .19), (2.40, .165), (2.475, .11)], (.86, .90, .96), 12, k=SNOW)
    for y in (.30, 1.0, 1.62): m.window((0, y, R(y) + .002), .07, .11, ('z', 1), (1, 2), sill=False)
    n = len(m.q); m.gable(.44, .30, .36, .32, 0., WHITE, k=WOOD, cx=0.); m.window((-.2, .12, .30), .12, .15, ('z', 1)); m.window((.18, .12, .30), .12, .15, ('z', 1)); m.chimney(.1, 0, .58, .84)
    for i in range(n, len(m.q)): q = m.q[i]; m.q[i] = (*[np.array(p, float) + V(-1.15, 0, .02) for p in q[:4]], q[4], q[5])
    m.save('light')
def hull(m, X, half, keel, deck, flare, up, dn, band, bc, n=5):
    """X: stations, half(x) beam, keel(x), deck(x); painted up above, dn below the water, band at the rail"""
    P = np.zeros((len(X), n + 1, 3))
    for i, x in enumerate(X):
        for j in range(n + 1): t = j / n; y = keel(x) + (deck(x) - keel(x)) * t; P[i, j] = (x + .10 * (t - 1) * (x > X[-1] * .5) * (x / X[-1]) ** 4, y, half(x) * (t ** flare))
    for i in range(len(X) - 1):
        for j in range(n): a, b, c, d = P[i, j], P[i + 1, j], P[i + 1, j + 1], P[i, j + 1]; col = dn if j < 1 else bc if j == n - 1 and band else up; m.q.append((a, b, c, d, col, WOOD)); f = V(1, 1, -1); m.q.append((b * f, a * f, d * f, c * f, col, WOOD))
    return P
def boat():
    """a sjark: the small boat of the winter cod"""
    m = M(.2); X = np.concatenate([np.linspace(-.72, .5, 9), np.linspace(.6, .98, 6)]); half = lambda x: .27 * (1 - max(0, (x - .1) / .90) ** 2.6) * (1 - .10 * max(0, (-x - .3) / .42)); keel = lambda x: -.14 + .20 * max(0, (x - .45) / .53) ** 2.2; deck = lambda x: .20 + .17 * max(0, (x + .1) / 1.08) ** 1.8 + .03 * max(0, (-x - .4) / .32); P = hull(m, X, half, keel, deck, .42, (.80, .80, .78), (.28, .035, .03), True, (.05, .13, .24))
    for i in range(len(X) - 1): a, b = P[i, -1] - V(0, .045, .0), P[i + 1, -1] - V(0, .045, 0); m.q.append((a * V(1, 1, 1), b, b * V(1, 1, -1), a * V(1, 1, -1), (.30, .27, .24), WOOD))
    m.q.append((P[0, 0] * V(1, 1, -1), P[0, 0], P[0, -1], P[0, -1] * V(1, 1, -1), (.80, .80, .78), WOOD)); m.pillow((.30, .24, .15), (.70, .28, .07), (.70, .28, -.07), (.30, .24, -.15), .05, 6, 4); m.box(-.46, .16, -.16, .02, .52, .16, WHITE); m.box(-.49, .52, -.19, .07, .545, .19, (.05, .13, .24)); m.pillow((-.48, .545, .18), (.06, .545, .18), (.06, .545, -.18), (-.48, .545, -.18), .045, 7, 5)
    for s in (1, -1): m.window((-.30, .32, s * .16), .12, .11, ('z', s), (1, 1), WHITE, .012, False); m.window((-.10, .32, s * .16), .12, .11, ('z', s), (1, 1), WHITE, .012, False)
    for z in (-.08, .08): m.window((.02, .32, z), .11, .12, ('x', 1), (1, 1), WHITE, .012, False)
    m.stick((-.20, .55, 0), (-.20, 1.22, 0), .012, (.55, .56, .57), 6, .008); m.stick((-.20, .78, 0), (.44, .96, 0), .008, (.55, .56, .57), 5); m.stick((.92, .36, 0), (-.20, 1.18, 0), .003, GREY, 3); m.stick((-.70, .22, 0), (-.20, 1.18, 0), .003, GREY, 3); m.box(-.225, 1.20, -.025, -.175, 1.25, .025, (1., .88, .66), LAMP)
    for x, z in ((-.62, .10), (-.58, -.08), (.16, .12)): m.ring([(.16, .0), (.19, .05), (.235, .062), (.28, .045), (.30, 0)], (.62, .20, .05), 7, x, z)
    m.save('boat', 0., False)
def ship():
    """the coastal steamer on its way north, long enough to run on"""
    m = M(.5); K = 1.5; X = K * np.concatenate([np.linspace(-6.2, 3.2, 12), np.linspace(3.9, 6.4, 8)]); half = lambda x: .98 * (1 - max(0, (x / K - 1.5) / 4.9) ** 2.4) * (1 - .16 * max(0, (-x / K - 4) / 2.2) ** 2); keel = lambda x: -.35 + .0 * x; deck = lambda x: 1.02 + .55 * max(0, (x / K - 1) / 5.4) ** 2 + .10 * max(0, (-x / K - 3.5) / 2.7); blk = (.030, .032, .038); P = hull(m, X, half, keel, deck, .30, blk, (.30, .03, .03), True, (.46, .035, .03), 6); w = (.88, .88, .86)
    for i in range(len(X) - 1): m.q.append((P[i, -1], P[i + 1, -1], P[i + 1, -1] * V(1, 1, -1), P[i, -1] * V(1, 1, -1), (.72, .78, .86), SNOW))
    m.q.append((P[0, 0] * V(1, 1, -1), P[0, 0], P[0, -1], P[0, -1] * V(1, 1, -1), blk, WOOD))
    for x0, x1, y0, y1, z in ((-5.3 * K, 3.5 * K, 1.05, 1.72, .86), (-4.9 * K, 3.0 * K, 1.72, 2.30, .80), (-4.0 * K, 2.7 * K, 2.30, 2.84, .70), (3.35, 4.3, 2.84, 3.30, .66)):
        m.box(x0, y0, -z, x1, y1, z, w); m.box(x0 - .06, y1, -z - .06, x1 + .06, y1 + .035, z + .06, w); m.pillow((x0, y1 + .035, z), (x1, y1 + .035, z), (x1, y1 + .035, -z), (x0, y1 + .035, -z), .05, 12, 4)
    for y, x0, x1, z, st in ((1.26, -5.1 * K, 3.3 * K, .86, .31), (1.90, -4.7 * K, 2.8 * K, .80, .31), (2.46, -3.8 * K, 2.3 * K, .70, .36)):
        for x in np.arange(x0 + .15, x1, st):
            for s in (1, -1): m.window((x, y, s * z), .17, .20, ('z', s), (1, 1), w, .012, False)
    for x in np.arange(3.46, 4.25, .2):
        for s in (1, -1): m.window((x, 3.02, s * .66), .18, .20, ('z', s), (1, 1), w, .01, False)
    for z in np.arange(-.5, .55, .2): m.window((4.3, 3.0, z), .16, .20, ('x', 1), (1, 1), w, .01, False)
    for x in np.arange(-5.8 * K, 3.4 * K, .42):
        for s in (1, -1): h = half(x) * (.62 ** .30); m.window((x, .50, s * (h + .010)), .085, .085, ('z', s), (1, 1), blk, .004, False)
    m.ring([(1.7, .46), (3.35, .40)], (.46, .035, .03), 14, -6.75); m.ring([(2.95, .425), (3.13, .416)], w, 14, -6.75); m.ring([(3.35, .405), (3.47, .41), (3.47, .30), (3.38, .29)], blk, 14, -6.75)
    m.stick((4.0, 3.3, 0), (4.0, 4.6, 0), .035, w, 6, .02); m.stick((4.0, 4.1, -.35), (4.0, 4.1, .35), .018, w, 5); m.box(3.94, 4.58, -.06, 4.06, 4.70, .06, (1., .95, .84), LAMP); m.stick((-7.6, 1.8, 0), (-7.6, 3.6, 0), .03, w, 6, .018); m.box(-7.65, 3.58, -.05, -7.55, 3.68, .05, (1., .95, .84), LAMP)
    for x in (-4.9, -3.6, -2.3, -1.0, .3, 1.6):
        for s in (1, -1): B = [(x + a, 2.50 + .10 * abs(a) ** 2 * 6, s * .84) for a in (-.36, -.18, 0, .18, .36)]; [m.stick(p, q, r0, (.78, .26, .05), 6, r1) for p, q, r0, r1 in zip(B, B[1:], (.03, .10, .12, .10), (.10, .12, .10, .03))]
    m.save('ship', 0., False)
def bridge():
    """Tromsøbrua, 1960: a thin white line on many legs, rising over the sound"""
    m = M(3.); c = (.50, .52, .54); L = 52.; Y = lambda x: 1.5 + 3.5 * math.exp(-(x / 23.) ** 2); S = np.arange(-L, L + .1, 2.); legs = list(np.arange(-50, -11, 3.5)) + [-8.2, 8.2] + list(np.arange(11.8, 51, 3.5)); dep = lambda x: .13 + .34 * max((max(0, 1 - abs(x - l) / 5.) ** 2 for l in (-8.2, 8.2)))
    for a, b in zip(S, S[1:]):
        for e0, e1 in ((a, (a + b) / 2), ((a + b) / 2, b)):
            y0, y1, d0, d1, w = Y(e0), Y(e1), dep(e0), dep(e1), .42; m.q += [((e0, y0 - d0, .22), (e1, y1 - d1, .22), (e1, y1 - .05, w), (e0, y0 - .05, w), c, WOOD), ((e1, y1 - d1, -.22), (e0, y0 - d0, -.22), (e0, y0 - .05, -w), (e1, y1 - .05, -w), c, WOOD), ((e1, y1 - d1, .22), (e0, y0 - d0, .22), (e0, y0 - d0, -.22), (e1, y1 - d1, -.22), c, WOOD), ((e0, y0 - .05, w), (e1, y1 - .05, w), (e1, y1, w), (e0, y0, w), c, WOOD), ((e1, y1 - .05, -w), (e0, y0 - .05, -w), (e0, y0, -w), (e1, y1, -w), c, WOOD), ((e0, y0, w), (e1, y1, w), (e1, y1, -w), (e0, y0, -w), (.30, .31, .33), WOOD)]
            for z in (w - .01, -w + .01): m.q.append(((e0, y0 + .10, z), (e1, y1 + .10, z), (e1, y1 + .118, z), (e0, y0 + .118, z), (.60, .62, .64), WOOD)); m.q.append(((e1, y1 + .10, z), (e0, y0 + .10, z), (e0, y0 + .118, z), (e1, y1 + .118, z), (.60, .62, .64), WOOD))
    for l in legs:
        big = abs(l) < 9; r = .13 if big else .07
        for z in (-.17, .17): m.box(l - r, -1.5, z - .07, l + r, Y(l) - dep(l) + .02, z + .07, c, cell=2.)
        if big: m.ring([(-.5, .75), (.10, .75), (.16, .66), (.16, 0)], (.40, .41, .42), 12, l)
    for x in np.arange(-L + 1, L, 3.0): z = .40; m.stick((x, Y(x), z), (x, Y(x) + .62, z), .012, (.45, .46, .48), 4); m.stick((x, Y(x) + .62, z), (x, Y(x) + .66, z - .20), .010, (.45, .46, .48), 4); m.box(x - .035, Y(x) + .635, z - .26, x + .035, Y(x) + .665, z - .16, (1., .72, .38), LAMP)
    m.save('bridge', 0., False)
def lavvo():
    """the tent of the reindeer herders: canvas over birch poles, fire inside"""
    m = M(.2); n = 18; H = 1.02; R = .56; r = np.random.default_rng(5); cl = (.60, .52, .40)
    for i in range(n):
        a, b = i / n * 6.2832, (i + 1) / n * 6.2832; p = lambda t, an, sag: (math.cos(an) * (R * (1 - t) + .065 * t) * (1 - sag * math.sin(math.pi * t) * .10), H * t, math.sin(an) * (R * (1 - t) + .065 * t) * (1 - sag * math.sin(math.pi * t) * .10)); mid = (a + b) / 2; dr = i in (3, 4)
        for k in range(5):
            t0, t1 = k / 5, (k + 1) / 5
            for e0, e1, s0, s1 in ((a, mid, 0, 1), (mid, b, 1, 0)): col = (.34, .29, .22) if dr and k < 4 else cl; m.q.append((p(t0, e1, s1), p(t0, e0, s0), p(t1, e0, s0), p(t1, e1, s1), col, CLOTH))
        q = lambda t: (math.cos(a) * (R * (1 - t) + .0 * t), H * 1.0 * t, math.sin(a) * R * (1 - t)); 
        if i % 2 == 0: t1 = 1.16 + .12 * r.random(); m.stick((math.cos(a) * .075, H * .93, math.sin(a) * .075), (-math.cos(a) * .13 * (t1 - 1) * 5, H * t1, -math.sin(a) * .13 * (t1 - 1) * 5), .011, (.20, .15, .11), 5, .008)
    for i in range(n): a, b = i / n * 6.2832, (i + 1) / n * 6.2832; f = lambda an, rr, y: (math.cos(an) * rr, y, math.sin(an) * rr); g = lambda an: 1 + .10 * math.sin(an * 3 + 1) + .07 * math.sin(an * 5); op = lambda an: .2 if 1.0 < an < 1.8 else 1.; m.q.append((f(b, R * 1.38 * g(b), -.02), f(a, R * 1.38 * g(a), -.02), f(a, R * 1.10, .10 * op(a)), f(b, R * 1.10, .10 * op(b)), (.86, .90, .96), SNOW)); m.q.append((f(b, R * 1.10, .10 * op(b)), f(a, R * 1.10, .10 * op(a)), f(a, R * .93, .11 * op(a)), f(b, R * .93, .11 * op(b)), (.86, .90, .96), SNOW))
    for i, x in enumerate((.95, 1.06)): m.stick((x - .05, .03, .50), (x + .02, .03, -.35), .012, (.24, .17, .11), 5)
    m.box(.94, .05, -.30, 1.08, .11, .34, (.30, .21, .13)); m.box(.95, .11, -.20, 1.07, .19, .18, (.20, .24, .20)); m.save('lavvo')
def cathedral():
    """Ishavskatedralen, 1965: eleven leaning sheets of white concrete, one behind the other, and between them light"""
    m = M(.3); w = (.84, .86, .88); H = [3.1, 2.55, 2.15, 1.85, 1.65, 1.55, 1.60, 1.75, 2.0, 2.3]; W = [1.75, 1.52, 1.34, 1.20, 1.10, 1.06, 1.08, 1.16, 1.28, 1.42]; n = len(H); x = lambda i: 1.9 - i * .42
    for i in range(n):
        x0, x1 = x(i), x(i) - .36; h, b = H[i], W[i]; h1, b1 = h - .10, b - .05; t = .10
        for sg in (1, -1):
            f = lambda X, hh, bb, o=0: [(X, 0, sg * (bb - o)), (X, hh - o * 1.9, 0)]; a, c = f(x0, h, b), f(x1, h1, b1); q = (a[0], a[1], c[1], c[0]); m.quad(*(q if sg < 0 else q[::-1]), w); ai, ci = f(x0, h, b, t), f(x1, h1, b1, t); q = (a[0], a[1], ai[1], ai[0]); m.quad(*(q if sg > 0 else q[::-1]), w); m.q.append((*(lambda g: g if sg < 0 else g[::-1])((c[0], c[1], ci[1], ci[0])), w, WOOD))
        if i:                                                                                                          # the strip of glass between two sheets
            for sg in (1, -1): p0, p1 = (x(i - 1) - .36, .05, sg * (W[i - 1] - .16)), (x(i - 1) - .36, H[i - 1] - .36, 0); r0, r1 = (x0, .05, sg * (b - .12)), (x0, h - .28, 0); q = (p0, p1, r1, r0); m.q.append((*(q if sg < 0 else q[::-1]), (1., .78, .46), WIN))
    b, h = W[0] - .16, H[0] - .32                                                                                       # the great front of glass, with its cross
    for k in range(7):
        y0, y1 = k / 7 * h, (k + 1) / 7 * h - .03; z0, z1 = b * (1 - y0 / h), b * (1 - y1 / h); m.q.append(((1.86, y0, z0), (1.86, y0, -z0), (1.86, y1, -z1), (1.86, y1, z1), (1., .80, .50), WIN))
    m.box(1.86, .0, -.035, 1.93, h - .05, .035, w); m.box(1.86, h * .52, -b * .46, 1.93, h * .56, b * .46, w); m.pillow((1.7, 0, 2.2), (2.9, 0, 2.2), (2.9, 0, -2.2), (1.7, 0, -2.2), .05, 5, 7); m.save('cathedral')
def globe():
    """the globe at the North Cape, on its plinth of steps"""
    m = M(.4); g = (.16, .165, .18); y = .95; R = .62
    for k, (r, h0, h1) in enumerate(((1.0, 0, .12), (.80, .12, .24), (.60, .24, .36))): m.box(-r, h0, -r, r, h1, r, (.34, .34, .35)); m.pillow((-r, h1, r), (r, h1, r), (r, h1, -r), (-r, h1, -r), .05, 5, 5)
    m.stick((0, .3, 0), (0, y + R, 0), .022, g, 6)
    for k in range(6):
        a = k / 6 * math.pi; P_ = [(math.sin(t) * math.cos(a) * R, y + math.cos(t) * R, math.sin(t) * math.sin(a) * R) for t in np.linspace(0, 2 * math.pi, 23)]
        for p, q in zip(P_, P_[1:]): m.stick(p, q, .016, g, 4)
    for f in (-.6, -.3, 0, .3, .6):
        r = R * math.cos(f * 1.25); yy = y + R * math.sin(f * 1.25); P_ = [(math.cos(t) * r, yy, math.sin(t) * r) for t in np.linspace(0, 2 * math.pi, 23)]
        for p, q in zip(P_, P_[1:]): m.stick(p, q, .018 if f == 0 else .014, g, 4)
    m.box(-.05, .36, .55, .05, .42, .65, (1., .86, .6), LAMP); m.save('globe')
ICE = 7
def berg(k):
    """an iceberg: broken along planes, smoothed by the sea, white where snow lies, blue where it is old"""
    from skimage.measure import marching_cubes; from scipy.ndimage import gaussian_filter, zoom; r = np.random.default_rng(70 + k); n = 64; g = np.linspace(-1.25, 1.25, n); X, Y, Z = np.meshgrid(g, g, g, indexing='ij'); d = np.full(X.shape, -9.)
    for b in range((3, 2, 4)[k]):
        c = np.array([r.uniform(-.45, .45), -.35, r.uniform(-.2, .2)]); e = np.full(X.shape, -9.)
        for _ in range(11): u = r.normal(0, 1, 3); u[1] = abs(u[1]) * .55 if r.random() < .8 else -.4; u /= np.linalg.norm(u); w = r.uniform(.34, .72) * (1 if u[1] < .5 else r.uniform(.8, 1.5)); e = np.maximum(e, (X - c[0]) * u[0] * .8 + (Y - c[1]) * u[1] * (.62, .9, .5)[k] + (Z - c[2]) * u[2] - w * .62)
        d = np.maximum(d, -e)
    no = zoom(r.standard_normal((12, 7, 12)), (n / 12, n / 7, n / 12), order=2); d = gaussian_filter(d, .8) + .035 * no + .018 * np.sin(Y * 30 + no * 2); v, f, _, _ = marching_cubes(-d, 0., spacing=(g[1] - g[0],) * 3); v += g[0]
    import bpy; bpy.ops.wm.read_factory_settings(use_empty=True); me = bpy.data.meshes.new('b'); me.from_pydata(v.tolist(), [], f.tolist()); ob = bpy.data.objects.new('b', me); bpy.context.scene.collection.objects.link(ob); mo = ob.modifiers.new('d', 'DECIMATE'); mo.ratio = 620 / len(f); ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); ev.calc_loop_triangles(); v = np.array([q.co[:] for q in ev.vertices]); f = np.array([t.vertices[:] for t in ev.loop_triangles]); m = M(9); c = v.mean(0); fn = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    if (fn * (v[f].mean(1) - c)).sum() < 0: f = f[:, ::-1]
    lo = -.30; m.q = []
    for t in f: p = v[t] - [0, lo, 0]; m.q.append((p[0], p[1], p[2], p[2], (.5, .6, .7), ICE))
    m.save(f'berg{k}', 0., False)
def post():
    """a street lamp"""
    m = M(.5); g = (.30, .31, .32); m.stick((0, -.2, 0), (0, .74, 0), .013, g, 6, .009); m.stick((0, .73, 0), (.15, .78, 0), .008, g, 5); m.box(.10, .765, -.022, .21, .785, .022, (1., .72, .40), LAMP, top=(g, WOOD)); m.pillow((.10, .785, .022), (.21, .785, .022), (.21, .785, -.022), (.10, .785, -.022), .02, 3, 2); m.save('post')
if __name__ == '__main__':
    A = dict(rorbu=rorbu, house=house, naust=naust, rack=rack, church=church, light=light, boat=boat, ship=ship, bridge=bridge, lavvo=lavvo, post=post, cathedral=cathedral, globe=globe, berg0=lambda: berg(0), berg1=lambda: berg(1), berg2=lambda: berg(2))
    for n in sys.argv[1:] or A:
        for LO in (False, True) if n in ('rorbu', 'house', 'naust', 'church', 'light', 'boat') else (False,): A[n]()
