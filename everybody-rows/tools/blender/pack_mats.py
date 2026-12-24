"""~/work/mat/<name>_c.webp (colour + roughness) and _n.webp (grain + hollows) -> one picture per surface in assets/mat"""
import cv2, glob, os, numpy as np
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/mat/')
for f in sorted(glob.glob(os.path.expanduser('~/work/mat/*_c.webp'))):
    k = os.path.basename(f)[:-7]; c, q = cv2.imread(f, -1), cv2.imread(f.replace('_c.webp', '_n.webp'), -1); c = c if c.shape[2] == 4 else np.dstack([c, np.full(c.shape[:2], 255, np.uint8)]); q = np.dstack([q[..., :3], np.full(q.shape[:2], 255, np.uint8)]); c, q = (cv2.resize(i, (512, 512), interpolation=cv2.INTER_AREA) if i.shape[0] != 512 else i for i in (c, q)); cv2.imwrite(A + k + '.webp', np.hstack([c, q]), [cv2.IMWRITE_WEBP_QUALITY, 88])
