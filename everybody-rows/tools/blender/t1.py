import time; t=time.time()
from look import *; import mh
reset()
for i, sp in enumerate([mh.LARS, mh.INGRID, mh.BJORN]):
    V, J, w, fg = mh.body(sp); print(V[:13380].min(0), V[:13380].max(0)); print(dict(zip(mh.BONES, J.round(2).tolist())) if i == 0 else '')
    for g, dx in (('body', 0), ('helper-tights', 3.4), ('helper-hair', 3.4),('helper-skirt',3.4)):
        F = [f[0] for f, n in zip(mh.BASE_F, mh.BASE_G) if n == g]
        P = y2z(V); P[:, 0] += i * 1.1 + dx; ob = mesh(g, P, F)
world(WORLD + 'courtyard.exr', 1); cam((2.9, -7.2, 1.4), (2.9, 0, .95), 38); render('/tmp/t1.png', 1100, 480, 24); print(time.time() - t)
