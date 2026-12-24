import cv2, numpy as np
O='/root/work/out/w/'; A='/home/user/hakoc5415/everybody-rows/assets/ui/'; Q=lambda n,im,q=88: (cv2.imwrite(A+n+'.webp',im,[cv2.IMWRITE_WEBP_QUALITY,q]), print(n,im.shape))
def trim(im,p=4): y,x=np.where(im[...,3]>8); return im[max(0,y.min()-p):y.max()+p, max(0,x.min()-p):x.max()+p]
l=trim(cv2.imread(O+'logo.png',-1)); 
l=cv2.copyMakeBorder(l,16,30,24,24,cv2.BORDER_CONSTANT,value=(0,0,0,0)).astype(np.float32); a=l[...,3:]/255; rgb=np.clip(l[...,:3]/255,0,1); rgb=np.clip(rgb*1.13,0,None); rgb=np.where(rgb>.9,.9+.1*(1-np.exp(-(rgb-.9)/.1)),rgb)   # a little more light, without burning out
sh=cv2.GaussianBlur(l[...,3]/255,(0,0),11); sh=np.roll(sh,9,0)[...,None]*.62; A2=a+sh*(1-a); C=(rgb*a+np.array([.10,.05,.02])*sh*(1-a))/np.maximum(A2,1e-4); l=np.concatenate([C*255,A2*255],2); l=np.clip(l,0,255).astype(np.uint8); Q('logo',l,90)
for n in ('drum','helm','horn','coin','scroll','ship'):
    im=trim(cv2.imread(O+f'ui_{n}.png',-1),2); h,w=im.shape[:2]; s=max(h,w); c=np.zeros((s,s,4),np.uint8); c[(s-h)//2:(s-h)//2+h,(s-w)//2:(s-w)//2+w]=im; k=96 if n=='coin' else 192; c=c.astype(np.float32); c[...,:3]*=c[...,3:]/255; c=cv2.resize(c,(k,k),interpolation=cv2.INTER_AREA); c[...,:3]/=np.maximum(c[...,3:]/255,1e-3); Q(n,np.clip(c,0,255).astype(np.uint8))
for n in ('red','navy'): Q('b_'+n,trim(cv2.imread(O+f'ui_{n}.png',-1),0),92)
im=trim(cv2.imread(O+'ui_rim.png',-1),0).astype(np.float32); h,w=im.shape[:2]; y,x=np.mgrid[0:h,0:w]+.5; r=.34*96; dx=np.maximum(np.abs(x-w/2)-(w/2-r),0); dy=np.maximum(np.abs(y-h/2)-(h/2-r),0); d=np.where((dx>0)&(dy>0),r-np.hypot(dx,dy),np.minimum(np.minimum(x,w-x),np.minimum(y,h-y)))   # px inwards from the edge
k=np.clip((d-12.6)/1.4,0,1); sh=.62*np.exp(-np.maximum(d-13,0)/11); im[...,:3]=im[...,:3]*(1-k)[...,None]+np.array([22,9,4])*k[...,None]; im[...,3]=im[...,3]*(1-k)+255*sh*k; Q('b_rim',np.clip(im,0,255).astype(np.uint8),92)
w=cv2.imread('/home/user/hakoc5415/everybody-rows/assets/mat/darkplank.webp'); w=w[:, :512].astype(np.float32).mean(2); w=w/w.mean(); w=np.clip(1+(w-1)*2.2,.35,1.8); im=np.array([50,25,12],np.float32)[None,None]*w[...,None]; Q('plank',np.clip(im,0,255).astype(np.uint8),84)
import os
for n,(cx,cy,r) in dict(lars=(247,268,158),ingrid=(782-512,262,140),bjorn=(1268-1024,262,172)).items():
    im=cv2.imread(O+f'ava_{n}.png',-1); y,x=np.where(im[...,3]>30); b=im[max(0,y.min()-8):,:]; b=b[:, :]; Q('bust_'+n,cv2.resize(im[52:512,26:486],(384,384),interpolation=cv2.INTER_AREA),88); Q('ava_'+n,cv2.resize(im[cy-r:cy+r,cx-r:cx+r],(224,224),interpolation=cv2.INTER_AREA),88)
bg=lambda im,c=(70,48,30): (im[...,:3]*(im[...,3:]/255.)+np.array(c)*(1-im[...,3:]/255.)).astype(np.uint8)
def on(cv,im,x,y): b=im[...,3:]/255.; h,w=im.shape[:2]; cv[y:y+h,x:x+w]=(im[...,:3]*b+cv[y:y+h,x:x+w]*(1-b)).astype(np.uint8)
l=cv2.imread(A+'logo.webp',-1); C=np.full((1050,1500,3),(110,84,56),np.uint8); on(C,cv2.resize(l,(1430,int(1430*l.shape[0]/l.shape[1])),interpolation=cv2.INTER_AREA),10,10); x=10
for n in ('drum','helm','horn','coin','scroll','ship'): im=cv2.imread(A+n+'.webp',-1); on(C,im,x,600); x+=im.shape[1]+20
x=10
for n in ('red','navy','rim'): im=cv2.imread(A+'b_'+n+'.webp',-1); im=im[:240]; on(C,im,x,805); x+=im.shape[1]+20
p=cv2.imread(A+'plank.webp'); C[600:1050,1160:1500]=p[:450,:340]; cv2.imwrite('/tmp/claude-0/s/331607995696/scratchpad/ui.png',C)
