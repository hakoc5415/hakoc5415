"""The stand is built of bright new concrete: too bright for the lamps, it burnt out to plain white. This gives every step the grey, the damp and the footmarks of a real one
(only the colours of the corners change; shape and light stay as they were baked).  weather.py in.bin out.bin"""
import sys, struct, json, numpy as np
src, dst = sys.argv[1:3]; d = bytearray(open(src, 'rb').read()); n = struct.unpack('<I', d[:4])[0]; h = json.loads(d[4:4 + n]); o = 4 + n
get = lambda k, t, s: np.frombuffer(bytes(d[o + h[k][0]:o + h[k][0] + h[k][1] * np.dtype(t).itemsize]), t).reshape(-1, s); nor, tint, pos = get('nor', np.int8, 4), get('tint', np.uint8, 4).copy(), get('pos', np.uint16, 3) / 65535. * h['sz'] + h['lo']
mats = [m[0] for m in h['mats']]; conc = nor[:, 3] == mats.index('conc'); print(mats, conc.sum(), 'of', len(conc)); c = (tint[:, :3] / 255.) ** 2 * 2; up = nor[:, 1] > 60; r = np.random.default_rng(4); row = np.round(pos[:, 1] / .2).astype(int); step = r.random(400)[row % 400]
k = np.where(up, .40, .25) * (.82 + .36 * step); aisle = np.abs((pos[:, 0] + 5.25) % 10.5 - 5.25) < .6; k = np.where(aisle & up, k * .84, k); col = c * k[:, None] * np.where(up[:, None], [1.0, .985, .95], [.97, 1., 1.03]); tint[conc, :3] = np.round(np.sqrt(np.clip(col[conc] / 2, 0, 1)) * 255)
d[o + h['tint'][0]:o + h['tint'][0] + tint.size] = tint.tobytes(); open(dst, 'wb').write(d)
