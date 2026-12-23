import numpy as np, cv2, json, sys, os
A='/home/user/hakoc5415/everybody-rows/assets/sea/'; T=dict(fjord=.62, ocean=.62, storm=.30, ice=.60, coast=.52, oslo=.62); f=A+'skies.json'; J=json.load(open(f)) if os.path.exists(f) else {}
for n in sys.argv[1:]:
    a=np.load(f'/root/work/out/w/sky_{n}.npy')[...,:3]; e=np.load(f'/root/work/out/w/env_{n}.npy'); L=np.array([.3,.59,.11]); k=T[n]/np.median((a@L)[:int(a.shape[0]*.9)]); a=a*k; e=e*k; h=e.shape[0]
    # what lies under the horizon is sea, not ground: a dim mirror of the sky
    e[h//2:]=e[:h//2][::-1]*np.array([.22,.30,.34])*.8
    M=float(np.percentile(a,99.97)); m=float(np.percentile(e,99.9)); r=np.random.default_rng(1)
    def enc(x,M): q=np.sqrt(np.clip(x/M,0,1))*255; return np.clip(q+r.random(q.shape[:2]+(1,))-.5,0,255).round().astype(np.uint8)
    cv2.imwrite(A+f'sky_{n}.webp',enc(a,M)[...,::-1],[cv2.IMWRITE_WEBP_QUALITY,96]); cv2.imwrite(A+f'env_{n}.webp',enc(e,m)[...,::-1],[cv2.IMWRITE_WEBP_QUALITY,96]); s=np.load(f'/root/work/out/w/sun_{n}.npy'); J[n]=dict(sun=[round(float(x),4) for x in s[:3]],max=round(M,3),envMax=round(m,3)); print(n,k.round(4),J[n],os.path.getsize(A+f'sky_{n}.webp')//1024,'KB')
json.dump(J,open(f,'w'))
