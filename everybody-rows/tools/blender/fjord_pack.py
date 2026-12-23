from matte_mesh import *; from fjord_h import C, X0, Y0, noise, slope
H = np.load('/root/work/out/w/fjord_h.npy'); sl = slope(cv2.GaussianBlur(H, (0, 0), 1.2), C); cl = noise(H.shape, C, 70, 1.7, (18, 300)); f = ((H > 4.5) & (H < 640 + 90 * cl) & (sl < 1.6 + .28 * cl) & (cl > -.55 + H / 900)).astype(np.float32); f = cv2.dilate(f, np.ones((3, 3))); G = H + cv2.GaussianBlur(f, (0, 0), 1.) * 14
m = [picture(f'/root/work/out/w/{n}.npy', 'sea/' + n) for n in ('fj_a', 'fj_b')]; polar(G.astype(np.float32), C, X0, Y0, 'sea/fjord', cams=(0, 180), extra=dict(max=m, pics=['sea/fj_a', 'sea/fj_b']))
