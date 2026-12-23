from terrain import *
C = 2.5; X0, Y0, NX, NY = -950., -250., 760, 1160      # metres per cell, corner, size: 1900 x 2900 m
x = X0 + np.arange(NX) * C; y = Y0 + np.arange(NY) * C; X, Y = np.meshgrid(x, y); S = (NY, NX)
# the way of the water: straight at first, then it bends behind the mountains
way = lambda y: 0. + 250 * smooth(520, 1250, y) - 620 * smooth(1250, 2300, y); half = lambda y: 92 - 14 * smooth(100, 500, y) + 22 * np.sin(y / 210.)
if __name__ == '__main__':
    d = X - way(Y); side = np.sign(d); dist = np.abs(d) - half(Y) + 9 * noise(S, C, 1, 1.7, (20, 260)) + 16 * noise(S, C, 2, 1.8, (90, 500))
    big = ridged(S, C, 30, 900, 6); med = ridged(S, C, 50, 260, 5); hi = 640 + 330 * noise(S, C, 3, 2., (700, 2600)) * .55
    wall = smooth(0, 210, dist) * .52 + smooth(120, 520, dist) * .30 + smooth(380, 900, dist) * .24; H = wall * hi * (.62 + .62 * big) + 60 * med * smooth(20, 200, dist)
    # ice left shelves and walls in steps
    st = 74 + 16 * noise(S, C, 8, 1.8, (200, 900)); f = (H / st) % 1; H = H * .70 + .30 * (np.floor(H / st) + smooth(.22, .80, f)) * st
    # a green tongue of land on the left where the village lies, and one far right
    for cx, cy, r, h in ((-118, 215, 105, 9), (128, 640, 70, 8)): q = np.hypot((X - cx) / 1., (Y - cy) / 1.35); m = smooth(r, r * .35, q); H = H * (1 - m) + (h + 10 * smooth(0, 1, 1 - m) + 1.4 * noise(S, C, 9, 1.8, (20, 160)) + np.maximum(np.abs(X - way(Y)) - half(Y) - 10, 0) * .10) * m
    H = np.where(dist < 0, -3 - 26 * smooth(0, -60, dist), H + 1.2 * smooth(0, 12, dist)); H = H + (3.5 * noise(S, C, 11, 1.5, (8, 60)) + 7 * noise(S, C, 12, 1.6, (30, 160))) * smooth(10, 90, dist)
    # a great snowy massif where the fjord seems to end, and another behind the left shoulder
    for cx, cy, r, h in ((150, 2300, 900, 1180), (-760, 1750, 700, 1050), (640, 1450, 560, 760)): q = np.hypot(X - cx, (Y - cy) * 1.1) / r; m = np.clip(1 - q, 0, 1) ** 1.15; H = np.maximum(H, m * h * (.74 + .42 * ridged(S, C, 90 + int(cy) % 7, 620, 5)) * smooth(0, 200, dist))
    hard = np.clip(.75 + .35 * noise(S, C, 14, 1.7, (30, 300)), .25, 1.3).astype(np.float32); H = H.astype(np.float32); K = H.copy(); rain(H, hard, 420000, 3, C); tan = np.full(S, 3.2, np.float32); tan = (1.0 + 2.4 * smooth(-.1, .9, noise(S, C, 15, 1.7, (40, 400)))); top = smooth(420, 820, H) ; tan = (tan * (1 - top) + top * np.clip(tan * .62, .75, 1.35)).astype(np.float32); slump(H, 60, tan, C); K = cv2.GaussianBlur(H, (0, 0), 3.2); H = (H * (1 - .72 * top) + K * .72 * top).astype(np.float32); rain(H, hard, 90000, 5, C); H = np.where(dist < 34, np.minimum(H, np.maximum(dist, -20) * (.75 + .5 * smooth(-1, 1.5, noise(S, C, 16, 1.7, (20, 200)))) + 1.5), H); H = np.where(dist < -3, np.minimum(H, -2.5), H); np.save('/root/work/out/w/fjord_h.npy', H); s = slope(H, C); print('height', H.min(), H.max(), 'slope med', np.median(s[H > 5]))
    sun = np.array([.5888, .7536, .2924]); gy, gx = np.gradient(H, C); n = np.stack([-gx, -gy, np.ones_like(H)], -1); n /= np.linalg.norm(n, axis=2, keepdims=True); L = np.clip(n @ sun, 0, 1) * .8 + .25 * n[..., 2]; im = np.dstack([L * 200] * 3); im[H < 0] = (120, 70, 30); im[(s < .55) & (H > 0)] *= (.6, 1.1, .7); cv2.imwrite('/tmp/claude-0/s/331607995696/scratchpad/a.png', im[::-1].clip(0, 255).astype(np.uint8))
