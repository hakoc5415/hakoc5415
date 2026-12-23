"""Sculpting with solids that melt into each other; the surface is pulled out of the volume afterwards."""
import numpy as np
from skimage.measure import marching_cubes
import fast_simplification
class Vol:
    def __init__(s, lo, hi, h): s.lo, s.h = np.array(lo, float), h; n = np.ceil((np.array(hi) - s.lo) / h).astype(int) + 1; s.X, s.Y, s.Z = np.meshgrid(*[s.lo[i] + np.arange(n[i]) * h for i in range(3)], indexing='ij'); s.X, s.Y, s.Z = (q.astype(np.float32) for q in (s.X, s.Y, s.Z)); s.D = np.full(s.X.shape, 9., np.float32)
    def P(s, c=(0, 0, 0), R=None): x, y, z = s.X - c[0], s.Y - c[1], s.Z - c[2]; return (x, y, z) if R is None else (R[0, 0] * x + R[1, 0] * y + R[2, 0] * z, R[0, 1] * x + R[1, 1] * y + R[2, 1] * z, R[0, 2] * x + R[1, 2] * y + R[2, 2] * z)
    def add(s, d, k=.03): h = np.clip(.5 + .5 * (s.D - d) / k, 0, 1); s.D = s.D * (1 - h) + d * h - k * h * (1 - h); return s
    def cut(s, d, k=.02): h = np.clip(.5 - .5 * (s.D + d) / k, 0, 1); s.D = s.D * (1 - h) - d * h + k * h * (1 - h); return s
    def meet(s, d, k=.02): h = np.clip(.5 - .5 * (s.D - d) / k, 0, 1); s.D = s.D * (1 - h) + d * h + k * h * (1 - h); return s
    def ell(s, c, r, R=None): x, y, z = s.P(c, R); a = np.sqrt((x / r[0]) ** 2 + (y / r[1]) ** 2 + (z / r[2]) ** 2) + 1e-9; b = np.sqrt((x / r[0] ** 2) ** 2 + (y / r[1] ** 2) ** 2 + (z / r[2] ** 2) ** 2) + 1e-9; return a * (a - 1) / b
    def cone(s, a, b, ra, rb):   # capsule whose ends differ
        a, b = np.array(a, float), np.array(b, float); x, y, z = s.P(a); d = b - a; t = np.clip((x * d[0] + y * d[1] + z * d[2]) / (d @ d), 0, 1); return np.sqrt((x - t * d[0]) ** 2 + (y - t * d[1]) ** 2 + (z - t * d[2]) ** 2) - (ra + (rb - ra) * t)
    def line(s, pts, r):
        out = None; r = np.broadcast_to(r, (len(pts),))
        for i in range(len(pts) - 1): d = s.cone(pts[i], pts[i + 1], r[i], r[i + 1]); out = d if out is None else np.minimum(out, d)
        return out
    def box(s, c, h, r=.01, R=None): x, y, z = s.P(c, R); q = [np.abs(x) - h[0] + r, np.abs(y) - h[1] + r, np.abs(z) - h[2] + r]; return np.sqrt(sum(np.maximum(a, 0) ** 2 for a in q)) + np.minimum(np.maximum(q[0], np.maximum(q[1], q[2])), 0) - r
    def bump(s, f): s.D = s.D - f.astype(np.float32); return s
    def out(s, tris=None, mirror=False):
        V, F, N, _ = marching_cubes(s.D, 0., spacing=(s.h,) * 3); V = V + s.lo; F = F[:, ::-1]
        if tris and len(F) > tris: V, F = fast_simplification.simplify(V.astype(np.float32), F.astype(np.int32), 1 - tris / len(F))
        if mirror: n = len(V); V = np.concatenate([V, V * [-1, 1, 1]]); F = np.concatenate([F, F[:, ::-1] + n])
        n = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); vol = (V[F[:, 0]] * n).sum() / 6; return V.astype(float), (F if vol > 0 else F[:, ::-1])
