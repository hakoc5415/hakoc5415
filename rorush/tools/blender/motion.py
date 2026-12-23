"""Motion capture -> skin matrices per frame for each fan. Output axes: y up, facing -z (the game runs towards -z)."""
import numpy as np, sys, struct, json
import mh, bvh
FPS = 30
MAPB = dict(hips='Hips', spine='Spine', chest='Spine1', neck='Neck1', head='Head', clavL='LeftShoulder', armL='LeftArm', foreL='LeftForeArm', handL='LeftHand',
  clavR='RightShoulder', armR='RightArm', foreR='RightForeArm', handR='RightHand', thighL='LeftUpLeg', shinL='LeftLeg', footL='LeftFoot', toeL='LeftToeBase', thighR='RightUpLeg', shinR='RightLeg', footR='RightFoot', toeR='RightToeBase')
AIM = dict(armL=('foreL', 'LeftArm', 'LeftForeArm'), foreL=('handL', 'LeftForeArm', 'LeftHand'), armR=('foreR', 'RightArm', 'RightForeArm'), foreR=('handR', 'RightForeArm', 'RightHand'),
  thighL=('shinL', 'LeftUpLeg', 'LeftLeg'), shinL=('footL', 'LeftLeg', 'LeftFoot'), thighR=('shinR', 'RightUpLeg', 'RightLeg'), shinR=('footR', 'RightLeg', 'RightFoot'))
B = mh.BONES; ix = {b: i for i, b in enumerate(B)}
def between(a, b):
    a, b = a / np.linalg.norm(a), b / np.linalg.norm(b); v = np.cross(a, b); c = a @ b; K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + K + K @ K / (1 + c)
def ry(a): c, s = np.cos(a), np.sin(a); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
def rx(a): c, s = np.cos(a), np.sin(a); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
def rz(a): c, s = np.cos(a), np.sin(a); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])
def ortho(M): U, _, Vt = np.linalg.svd(M); D = np.linalg.det(U @ Vt); U[..., :, 2] *= D[..., None]; return U @ Vt
def clip(f, a, b, speed_dir=True):
    """bone world rotations (relative to T-pose) and hips path, heading turned to +z, per 120 fps frame a..b"""
    n, W, X = bvh.load(f); s = 1 / (X['Hips'][0, 1] - X['LeftFoot'][0, 1] + 0.5)
    R = {b: W[m] @ W[m][0].T for b, m in MAPB.items()}
    H = X['Hips'][a:b] * s; d = H[-1] - H[0]; yaw = np.arctan2(d[0], d[2]) if speed_dir else None
    if yaw is None: q = R['hips'][a] @ np.array([0, 0, 1.]); yaw = np.arctan2(q[0], q[2])
    T = ry(-yaw); H = (H - H[0] * [1, 0, 1]) @ T.T
    return np.stack([T @ R[b_][a:b] for b_ in B], 1), H, {k: X[k][0] for k in X}
def loop(R, H, L, blend=12):
    """turn frames into a seamless cycle of L frames, cross-fading the seam; hips drift removed"""
    v = (H[L] - H[0]) / L; t = np.arange(len(H))[:, None]; P = H - v * t * [1, 0, 1]; P[:, 0] -= P[:L, 0].mean(); P[:, 2] -= P[:L, 2].mean(); R2, P2 = R[:L].copy(), P[:L].copy()
    for i in range(blend):
        w = .5 + .5 * (i / blend); w = w * w * (3 - 2 * w) if False else w
        R2[i] = ortho(R[i] * w + R[L + i] * (1 - w)); P2[i] = P[i] * w + P[L + i] * (1 - w)
    for i in range(blend):
        w = .5 * (1 - i / blend); j = L - 1 - i
        if j - L >= 0 or True: pass
    return R2, P2, v
def resample(R, P, n, closed):
    m = len(R); t = np.arange(n) * (m / n if closed else (m - 1) / (n - 1)); i = np.floor(t).astype(int); f = (t - i); j = (i + 1) % m if closed else np.minimum(i + 1, m - 1)
    return ortho(R[i] * (1 - f)[:, None, None, None] + R[j] * f[:, None, None, None]), P[i] * (1 - f)[:, None] + P[j] * f[:, None]
_C = {}
def body_of(spec):
    V, J, w, _, _ = mh.body(*spec); return J
def skin(R, P, J, X0, lift=0., fing=True):
    """R[f,b] world delta rotations, P[f] hips offset in leg-length units -> matrices (f, b, 3, 4) in rest-space metres"""
    A = {}
    for b in B: A[b] = np.eye(3)
    for b, (ch, p, q) in AIM.items(): A[b] = between(J[ix[ch]] - J[ix[b]], X0[q] - X0[p])
    A['handL'], A['handR'] = A['foreL'], A['foreR']
    leg = J[ix['hips']][1] - J[ix['footL']][1] + .06
    F = len(R); M = np.zeros((F, len(B), 3, 4)); pos = np.zeros((F, len(B), 3)); G = np.stack([R[:, i] @ A[b] for i, b in enumerate(B)], 1)
    pos[:, 0] = P * leg; pos[:, 0, 1] += lift
    for i in range(1, len(B)): p = mh.PARENT[i]; pos[:, i] = pos[:, p] + (G[:, p] @ (J[i] - J[p])[:, None])[:, :, 0]
    # plant: lowest sole point near the ground reference
    M[:, :, :, :3] = G; M[:, :, :, 3] = pos - np.einsum('fbij,bj->fbi', G, J); return M, pos, G
if __name__ == '__main__':
    J = body_of((mh.LARS, 1.82))
    for f, a, b in (('143/143_01.bvh', 1, 101), ('127/127_03.bvh', 150, 333), ('009/09_01.bvh', 1, 149), ('016/16_55.bvh', 60, 182)):
        R, H, X0 = clip(f, a, b); feat = np.concatenate([R.reshape(len(R), -1), H[:, 1:2] * 5], 1); best = []
        for s in range(0, len(R) - 60, 2):
            for L in range(56, min(110, len(R) - s - 13)):
                d = np.linalg.norm(feat[s] - feat[s + L]) + np.linalg.norm((feat[s + 3] - feat[s]) - (feat[s + L + 3] - feat[s + L])) * 1.5; best.append((d, s, L))
        best.sort(); print(f, [(round(d, 2), s, L, 'v', round(float(np.linalg.norm((H[s + L] - H[s])[[0, 2]]) / L * 120 * .95), 2)) for d, s, L in best[:4]])
