"""materials that have to be laid: painted boards, roof slates, dressed stone, glass, plain paint"""
import cv2, numpy as np, json
A='/home/user/hakoc5415/everybody-rows/assets/mat/'; N=1024; JF='/root/work/out/w/mats.json'
def get(n): c=cv2.resize(cv2.imread(A+n+'_c.webp',-1),(N,N),interpolation=cv2.INTER_CUBIC).astype(np.float32)/255; q=cv2.resize(cv2.imread(A+n+'_n.webp',-1),(N,N),interpolation=cv2.INTER_CUBIC).astype(np.float32)/255; return c,q
def fn(beta,seed,lo=1,hi=200): r=np.random.default_rng(seed); f=np.fft.fftfreq(N)*N; k=np.hypot(*np.meshgrid(f,f)); k[0,0]=1; x=np.fft.ifft2(np.fft.fft2(r.normal(size=(N,N)))*k**-beta*((k>=lo)&(k<=hi))).real; return ((x-x.mean())/x.std()).astype(np.float32)
def put(name,rgb,rough,H,k,m,base_n=None,bn=.6,cav=None):
    gx=(np.roll(H,-1,1)-np.roll(H,1,1))*.5; gy=(np.roll(H,-1,0)-np.roll(H,1,0))*.5; n=np.dstack([-gx*k,gy*k,np.ones((N,N))]).astype(np.float32)
    if base_n is not None: n[...,0]+=(base_n[...,2]*2-1)*bn; n[...,1]+=(base_n[...,1]*2-1)*bn
    n/=np.linalg.norm(n,axis=2,keepdims=True); bl=cv2.GaussianBlur(np.pad(H.astype(np.float32),48,'wrap'),(0,0),12)[48:-48,48:-48]; cav=np.clip(.9+(H-bl)*1.2,.25,1) if cav is None else cav; f=lambda a: cv2.resize(a.astype(np.float32),(512,512),interpolation=cv2.INTER_AREA)
    rgb=np.clip(rgb,0,1); rough=np.broadcast_to(np.asarray(rough,np.float32),(N,N)); cv2.imwrite(A+name+'_c.webp',(f(np.dstack([rgb[...,::-1],rough]))*255).clip(0,255).round().astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,82]); cv2.imwrite(A+name+'_n.webp',(f(np.dstack([cav,n[...,1]*.5+.5,n[...,0]*.5+.5]))*255).clip(0,255).round().astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,84]); J=json.load(open(JF)); J[name]=dict(m=m,avg=[round(float(x),4) for x in (rgb**2.2).mean((0,1))],rough=round(float(rough.mean()),3)); json.dump(J,open(JF,'w'),indent=0)
u,v=np.meshgrid((np.arange(N)+.5)/N,(np.arange(N)+.5)/N); r=np.random.default_rng(3)
# painted boards standing up, grain showing through the paint; tint it red, white or ochre. 1.12 m: eight boards
c,q=get('driftwood'); g=c[...,:3].transpose(1,0,2).mean(2); g=(g-g.mean())/g.std(); qn=q.transpose(1,0,2)[...,[0,2,1]].copy(); b=(u*8)%1; i=(u*8).astype(int); e=np.minimum(b,1-b); lip=np.clip(e/.035,0,1); H=lip**.6*.9+.12*np.sin(np.pi*b)+.03*g; tone=np.array([1,.94,1.03,.97,1.01,.92,1.04,.98])[i]; wear=np.clip((g*.5+fn(1.4,5,2,60)*.6-1.35)*1.6,0,1); base=np.clip(.80*tone+.030*g+.02*fn(1.7,6,1,20),0,1); rgb=np.dstack([base]*3)*(.35+.65*lip)[...,None]; rgb=rgb*(1-wear[...,None])+np.array([.52,.47,.41])*wear[...,None]; put('boards',rgb,np.clip(.55+.2*wear+.1*(1-lip),0,1),H,16,1.12,qn,.5)
# the same lying down (weatherboarding, each over the next)
b=(v*7)%1; H=1-b*.75; H=np.where(b<.03,b/.03*.25+.0,H); g2=c[...,:3].mean(2); g2=(g2-g2.mean())/g2.std(); sh=np.clip((1-b)/.06,0,1)*.0+np.clip(b/.05,0,1); base=np.clip(.80+.025*g2,0,1)*(.42+.58*sh); put('siding',np.dstack([base]*3),.55,H,14,1.26,q,.5)
# slates, scale shaped, three greys. 1.6 m
rows,cols=8,8; rgb=np.zeros((N,N,3),np.float32); H=np.zeros((N,N),np.float32); cs,_=get('slate'); sg=cs[...,:3].mean(2); sg=(sg-sg.mean())/sg.std()
for k in range(rows+2,-2,-1):
    y=(v*rows-k); 
    for s in (0,): 
        x=u*cols+(k%2)*.5; j=np.floor(x).astype(int)%cols; f=x-np.floor(x); tip=1.42-.42*np.sqrt(np.clip(1-((f-.5)/.5)**2,0,1))*0 - .30*(np.abs(f-.5)*2)**2.4; m=(y>=0)&(y<tip); hh=np.clip(1-(y/1.45),0,1); t=(np.sin((j*37.7+(k%rows)*91.3))*.5+.5); col=np.stack([.20+.09*t,.215+.09*t,.24+.10*t],-1); ed=np.clip(np.minimum(np.minimum(f,1-f)/.03,(tip-y)/.05),0,1); z=.55*y+.45*ed; H=np.where(m,z,H); rgb=np.where(m[...,None],col*(.45+.55*ed)[...,None]*(1+.10*sg)[...,None],rgb)
put('slates',rgb,.45,H,18,1.6,None)
# dressed stone blocks for plinths and old walls. 2.4 m
sc,sn=get('plasterg'); L=sc[...,:3].mean(2); L=(L-L.mean())/L.std(); rw=6; y=v*rw; k=np.floor(y).astype(int); x=u*4+(k%2)*.5; j=np.floor(x).astype(int)%4; fx,fy=x-np.floor(x),y-k; d=np.minimum(np.minimum(fx,1-fx)*(N/4),np.minimum(fy,1-fy)*(N/rw)); jt=np.clip((d-2)/7,0,1); t=np.sin(j*12.9+k*78.2)*.5+.5; H=jt+.12*fn(1.2,9,4,120)+.06*L; base=(.47+.12*t)*(1+.09*L)*(.45+.55*jt); put('ashlar',np.dstack([base*1.03,base,base*.93]),.85,H,9,2.4,sn,.6)
# plain ones, all colour comes from the tint
f=fn(1.8,20,1,40); put('flat',np.dstack([np.clip(.86+.012*f,0,1)]*3),.55,0*u,1,1.,cav=np.ones((N,N))); put('gloss',np.dstack([np.full((N,N),.86)]*3),.12,0*u,1,1.,cav=np.ones((N,N))); put('glass',np.dstack([np.full((N,N),.10),np.full((N,N),.12),np.full((N,N),.14)]),.03,.0*u+.02*fn(2.2,22,1,6),.6,2.,cav=np.ones((N,N)))
# hammered copper gone green, and beaten iron
f1,f2=fn(1.6,30,1,60),fn(1.1,31,6,200); put('verdigris',np.dstack([.30+.05*f1,.50+.05*f1+.02*f2,.44+.05*f1]),.6,.15*f2,3,2.); put('iron',np.dstack([.17+.03*f1+.02*f2]*3)*np.array([1.06,1,.95]),np.clip(.42+.08*f1,0,1),.25*fn(1.3,33,10,60),4,.9)
print('ok')
