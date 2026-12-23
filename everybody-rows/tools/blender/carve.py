"""carved wood: an interlaced Norse braid cut into photographed oak -> mat 'carved'; and gilded 'carvedg'"""
import numpy as np, cv2, json
A='/home/user/hakoc5415/everybody-rows/assets/mat/'; N=1024; u,v=np.meshgrid((np.arange(N)+.5)/N,(np.arange(N)+.5)/N)   # u along, v across: two bands of braid
def band(u,v,turns,strands,amp,w):
    H=np.zeros_like(u); top=np.full(u.shape,-9.)
    for k in range(strands):
        ph=2*np.pi*(turns*u+k/strands); y=.5+amp*np.sin(ph); slope=2*np.pi*turns*amp*np.cos(ph); d=np.abs(v-y)/np.sqrt(1+(slope*.5)**2); z=np.cos(ph*1.+0)*np.cos(ph); z=np.sin(ph*2.)*.5   # over, under, over
        s=np.clip(1-(d/w)**2,0,1); prof=np.sqrt(s)*.62+.30*(s>.01)-.20*np.exp(-((d-w*.52)/(w*.10))**2)*(s>0); hh=prof+.35*z*(s>.01); m=(s>.01)&(hh+z*.6>top); H=np.where(m,np.maximum(prof+.18*z,0),H); top=np.where(m,hh+z*.6,top)
    return H
H=np.zeros((N,N)); 
for i in range(2): vv=(v*2-i); m=(vv>=0)&(vv<1); H=np.where(m,band(u,np.clip(vv,0,1),2,3,.27,.105),H); e=np.minimum(vv,1-vv); H=np.where(m&(e<.10),.75-.5*np.exp(-((e-.062)/.012)**2)-.4*(e<.012),H); H=np.where(m&(e>=.10)&(e<.125),.05,H)
H=cv2.GaussianBlur(np.pad(H,16,'wrap'),(0,0),2.2)[16:-16,16:-16]; w=cv2.resize(cv2.imread(A+'wood_c.webp',-1),(N,N)).astype(float); wn=cv2.resize(cv2.imread(A+'wood_n.webp',-1),(N,N)).astype(float)/255
gx=(np.roll(H,-1,1)-np.roll(H,1,1))*N/2; gy=(np.roll(H,-1,0)-np.roll(H,1,0))*N/2; k=.030; n=np.dstack([-gx*k+(wn[...,2]*2-1)*.5, gy*k+(wn[...,1]*2-1)*.5, np.ones((N,N))]); n/=np.linalg.norm(n,axis=2,keepdims=True); bl=cv2.GaussianBlur(np.pad(H,64,'wrap'),(0,0),16)[64:-64,64:-64]; cav=np.clip(.62+(H-bl)*.95,.18,1)
def out(name,rgb,rough,m):
    c=np.dstack([rgb*255,rough*255]); f=lambda a: cv2.resize(a,(512,512),interpolation=cv2.INTER_AREA); cv2.imwrite(A+name+'_c.webp',f(c).clip(0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,82]); cv2.imwrite(A+name+'_n.webp',f(np.dstack([cav,n[...,1]*.5+.5,n[...,0]*.5+.5])*255).clip(0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,84]); J=json.load(open('/root/work/out/w/mats.json')); J[name]=dict(m=m,avg=[round(float(x),4) for x in ((rgb[...,::-1])**2.2).mean((0,1))],rough=round(float(rough.mean()),3)); json.dump(J,open('/root/work/out/w/mats.json','w'),indent=0)
q=w[...,:3]/255*(.45+.62*cav)[...,None]; out('carved',np.clip(q,0,1),np.full((N,N),.55),1.0); gd=np.dstack([np.full((N,N),.30),np.full((N,N),.62),np.full((N,N),.86)])*(.35+.75*cav)[...,None]; out('gilt',np.clip(gd,0,1),np.clip(.22+.3*(1-cav),0,1),1.0)
cv2.imwrite('/root/work/out/w/carve.png',np.hstack([q*255,gd*255,n[...,::-1]*127+127]))
