"""A real wind sea (Tessendorf's spectrum), looping in space and time.
out/w/sea.webp: 8x8 frames of 128x128: rgb = sideways x, height, sideways z   out/w/chop.webp: fine ripples, rg normal, b height"""
import numpy as np, cv2, json
N, F, L, T = 128, 64, 48., 9.6      # grid, frames, metres per tile, seconds per loop
g = 9.81; r = np.random.default_rng(4)
def spectrum(N, L, wind, wdir, small, seed, spread=4):
    r = np.random.default_rng(seed); k1 = np.fft.fftfreq(N) * N * 2 * np.pi / L; kx, ky = np.meshgrid(k1, k1, indexing='ij'); k = np.hypot(kx, ky); k[0, 0] = 1e-6; Lw = wind ** 2 / g
    c = (kx * wdir[0] + ky * wdir[1]) / k; P = np.exp(-1 / (k * Lw) ** 2) / k ** 4 * (np.abs(c) ** spread * .85 + .15) * np.where(c < 0, .12, 1.) * np.exp(-(k * small) ** 2); P[0, 0] = 0
    h0 = (r.normal(size=(N, N)) + 1j * r.normal(size=(N, N))) * np.sqrt(P / 2); return h0, kx, ky, k
h0, kx, ky, k = spectrum(N, L, 7.5, (.35, .94), .16, 4); w0 = 2 * np.pi / T; w = np.maximum(np.round(np.sqrt(g * k) / w0), 0) * w0; flip = lambda a: np.roll(a[::-1, ::-1], 1, (0, 1)); hm = np.conj(flip(h0))
frames = []
for f in range(F):
    t = f / F * T; H = h0 * np.exp(1j * w * t) + hm * np.exp(-1j * w * t); H[N // 2] = 0; H[:, N // 2] = 0; h = np.fft.ifft2(H).real; dx = np.fft.ifft2(-1j * kx / k * H).real; dy = np.fft.ifft2(-1j * ky / k * H).real; frames.append(np.stack([dx, h, dy], -1))
A = np.stack(frames); s = A[..., 1].std(); A /= s * 1.0; print('sigma->1, peak', A[..., 1].max(), A[..., 1].min(), 'side', np.abs(A[..., 0]).max(), 'loop jump', np.abs(A[0] - A[-1]).mean(), 'step', np.abs(A[1] - A[0]).mean())
M = 4.2; q = np.clip(A / M * .5 + .5, 0, 1); img = q.reshape(8, 8, N, N, 3).transpose(0, 2, 1, 3, 4).reshape(8 * N, 8 * N, 3)
cv2.imwrite('/root/work/out/w/sea.png', (img[..., ::-1] * 255 + .5).astype(np.uint8)); 
# slopes and where the water folds over itself (foam), for the same frames
hs = h0 / s; B = []
for f in range(F):
    t = f / F * T; H = hs * np.exp(1j * w * t) + np.conj(flip(hs)) * np.exp(-1j * w * t); H[N // 2] = 0; H[:, N // 2] = 0; I = lambda q: np.fft.ifft2(q).real; sx, sy = I(1j * kx * H), I(1j * ky * H); xx, yy, xy = I(kx * kx / k * H), I(ky * ky / k * H), I(kx * ky / k * H); B.append(np.stack([sx, sy, (1 + -xx * .55) * (1 + -yy * .55) - (xy * .55) ** 2], -1))
B = np.stack(B); print('slope sd', B[..., :2].std(), 'fold', np.percentile(B[..., 2], (.1, 1, 5, 50))); S2 = 1.6; q = np.concatenate([B[..., :2] / S2 * .5 + .5, np.clip(1. - B[..., 2:], 0, 1)], -1); img = np.clip(q, 0, 1).reshape(8, 8, N, N, 3).transpose(0, 2, 1, 3, 4).reshape(8 * N, 8 * N, 3); cv2.imwrite('/root/work/out/w/slope.png', (img[..., ::-1] * 255 + .5).astype(np.uint8))
# fine ripples, still picture used twice, sliding
n = 512; h0, kx, ky, k = spectrum(n, 11., 3.4, (.5, .86), .012, 9, 2); H = h0 + np.conj(flip(h0)); h = np.fft.ifft2(H).real; h /= h.std(); gx = np.fft.ifft2(1j * kx * H).real; gy = np.fft.ifft2(1j * ky * H).real; sg = np.hypot(gx, gy).std(); gx /= sg; gy /= sg; o = np.stack([gx / 7 + .5, gy / 7 + .5, h / 8 + .5], -1); cv2.imwrite('/root/work/out/w/chop.png', (np.clip(o, 0, 1)[..., ::-1] * 255 + .5).astype(np.uint8))
# foam: bubbles in a torn net
def fn(beta, seed, lo, hi, n=512): r = np.random.default_rng(seed); f = np.fft.fftfreq(n) * n; q = np.hypot(*np.meshgrid(f, f)); q[0, 0] = 1; x = np.fft.ifft2(np.fft.fft2(r.normal(size=(n, n))) * q ** -beta * ((q >= lo) & (q <= hi))).real; return (x - x.mean()) / x.std()
from scipy.spatial import cKDTree
def vor(m, seed, n=512):
    p = np.random.default_rng(seed).random((m, 2)); q = np.concatenate([p + [i, j] for i in (-1, 0, 1) for j in (-1, 0, 1)]); t = cKDTree(q); gr = (np.stack(np.meshgrid(np.arange(n), np.arange(n)), -1) + .5) / n; gr = gr + .012 * np.stack([fn(1.6, seed + 1, 2, 60), fn(1.6, seed + 2, 2, 60)], -1); d, _ = t.query(gr.reshape(-1, 2), 2); return (d[:, 1] - d[:, 0]).reshape(n, n) * np.sqrt(m)
net = np.exp(-(vor(70, 3) / .16) ** 2) * .9 + np.exp(-(vor(420, 8) / .20) ** 2) * .65 + np.exp(-(vor(2600, 5) / .3) ** 2) * .4; pat = np.clip(net * (.7 + .35 * fn(1.5, 40, 1, 20)) + .10 * fn(.4, 41, 30, 250), 0, 1.6) / 1.6; cv2.imwrite('/root/work/out/w/foam.png', (pat * 255).astype(np.uint8))
