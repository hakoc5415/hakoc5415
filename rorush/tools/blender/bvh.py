"""Reads CMU motion capture (BVH, free for any use) and retargets it to the game skeleton as skin matrices."""
import numpy as np, sys
R0 = '/home/user/una-dinosauria/cmu-mocap/data/'
def rot(ax, d):
    c, s = np.cos(np.radians(d)), np.sin(np.radians(d)); o, i = np.zeros_like(c), np.ones_like(c)
    M = {'X': [[i, o, o], [o, c, -s], [o, s, c]], 'Y': [[c, o, s], [o, i, o], [-s, o, c]], 'Z': [[c, -s, o], [s, c, o], [o, o, i]]}[ax]
    return np.array(M).transpose(2, 0, 1)
def load(f):
    L = open(R0 + f).read().split('\n'); names, par, off, ch = [], [], [], []; st = []; i = 0; end = False
    for i, l in enumerate(L):
        t = l.split()
        if not t: continue
        if t[0] in ('ROOT', 'JOINT'): names.append(t[1]); par.append(st[-1] if st else -1); st.append(len(names) - 1); end = False
        elif t[0] == 'End': end = True; st.append(-9)
        elif t[0] == 'OFFSET' and not end: off.append([float(x) for x in t[1:]])
        elif t[0] == 'CHANNELS': ch.append(t[2:])
        elif t[0] == '}': 
            if st and st.pop() == -9: end = False
        elif t[0] == 'MOTION': break
    A = np.array([[float(x) for x in l.split()] for l in L[i + 3:] if l.strip()]); k = 0; W, X = {}, {}
    for j, n in enumerate(names):
        c = A[:, k:k + len(ch[j])]; k += len(ch[j]); T = np.tile(np.array(off[j]), (len(A), 1)); R = np.tile(np.eye(3), (len(A), 1, 1))
        for q, nm in enumerate(ch[j]):
            if nm.endswith('position'): T[:, 'XYZ'.index(nm[0])] = c[:, q] + (0 if par[j] < 0 else T[:, 'XYZ'.index(nm[0])])
            else: R = R @ rot(nm[0], c[:, q])
        if par[j] < 0: W[n], X[n] = R, T
        else: p = names[par[j]]; W[n] = W[p] @ R; X[n] = X[p] + (W[p] @ T[:, :, None])[:, :, 0]
    return names, W, X
if __name__ == '__main__':
    n, W, X = load(sys.argv[1]); print(n); print(len(X['Hips']));
    print({k: X[k][0].round(2).tolist() for k in n if 'Hand' not in k or k in ('LeftHand',)})
    s = 1.0 / X['Hips'][1, 1]
    print('hips path', X['Hips'][::40].round(1).tolist()[:12])
