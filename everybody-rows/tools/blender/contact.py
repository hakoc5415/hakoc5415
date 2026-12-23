"""contact.py out.png size cols file... : labelled thumbnails"""
import sys,cv2,os,numpy as np; os.environ['OPENCV_IO_ENABLE_OPENEXR']='1'
o,s,c=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); out=[]
for f in sys.argv[4:]:
    im=cv2.imread(f,-1)
    if im is None: continue
    if im.dtype==np.uint16: im=(im/257).astype(np.uint8)
    if im.dtype==np.float32: im=(np.clip(im/(im+.6)*1.3,0,1)**(1/2.2)*255).astype(np.uint8)
    if im.ndim==2: im=cv2.cvtColor(im,cv2.COLOR_GRAY2BGR)
    if im.shape[2]==4: a=im[:,:,3:]/255.; im=(im[:,:,:3]*a+90*(1-a)).astype(np.uint8)
    h,w=im.shape[:2]; k=s/max(h,w); im=cv2.resize(im,(max(1,int(w*k)),max(1,int(h*k))),interpolation=cv2.INTER_AREA); p=np.full((im.shape[0]+4 if c<0 else s,s,3),40,np.uint8); p[:im.shape[0],:im.shape[1]]=im; n='/'.join(f.split('/')[-2:])[-int(s/8):]
    cv2.putText(p,n,(4,s-6),0,.40,(0,0,0),3); cv2.putText(p,n,(4,s-6),0,.40,(255,255,255),1); out.append(p)
if c<0:
    cv2.imwrite(o,np.vstack(out)); sys.exit()
while len(out)%c: out.append(np.zeros((s,s,3),np.uint8))
cv2.imwrite(o,np.vstack([np.hstack(out[i:i+c]) for i in range(0,len(out),c)])); print(len(out))
