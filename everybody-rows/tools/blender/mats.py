"""photo materials -> assets/mat/<name>_c.webp (colour, alpha = roughness) and _n.webp (normal xy, b = cavity); out/w/mats.json: metres per tile, mean colour"""
import cv2, numpy as np, json, os, glob
E='/root/work/ext/'; A='/home/user/hakoc5415/everybody-rows/assets/mat/'; os.makedirs(A,exist_ok=True); N=512
PH,AC,FX,KT,FL=E+'npm/mav/Textures/PolyHaven/',E+'npm/mav/Textures/ambientCG/',E+'fitx/',E+'npm/kat/textures/',E+'filament/third_party/textures/'
M={ # name: (kind, id, metres per tile, roughness if none, tone)
 'darkplank':('fx','floor.walnut',2.0),'oak':('fx','floor.oak',2.0),'oakv':('fx','wall.oak',1.6),'walnut':('fx','wall.walnut',1.6),'greyoak':('fx','timber.grey-oak',1.4),'herring':('fx','floor.oak-herringbone',2.2),'leather':('fx','fabric.leather',.7),'velvet':('fx','fabric.velvet',.6),'linen':('fx','fabric.linen',.5),'carpetw':('fx','floor.carpet-wool',.8),'plasterw':('fx','wall.plaster-white',2.2),'stone':('fx','wall.stone',2.4),'marbletile':('fx','floor.stone',1.2),'terrazzo':('fx','floor.terrazzo',1.6),'tile':('fx','floor.tile',1.8),'concslab':('fx','wall.concrete',3.),'brickred':('fx','wall.brick-red',1.6),'brickw':('fx','wall.brick-white',2.4),'rust':('fx','floor.concrete',2.4),
 'wood':('kt','wood',1.2,.55),'floorwood':('kt','floor',2.4,.42),'lawn':('kt','grass',1.6,.9),'ground':('kt','ground',2.4,.92),'cobble':('kt','paving',1.7,.7),'plaster':('kt','plaster',2.2,.8),'fabric':('kt','fabric',.5,.9),'carpet':('kt','carpet',1.2,.95),
 'moss':('fl','Moss_01',2.),'parquet':('fl','Parquet_flooring_05',2.),'gravel':('fl','Sandy_gravel_01',2.4),'gold':('fl','Dirty_gold_01',1.),
}
for k,m in (('rock_face_03',3.),('mossy_rock',2.6),('snow_02',3.),('leafy_grass',2.4),('forrest_ground_01',2.4),('rocky_trail',2.4),('coast_sand_01',2.4),('plaster_grey_04',2.4),('clean_asphalt',2.4),('concrete_pavement_02',2.4),('floor_tiles_08',2.),('large_floor_tiles_02',2.4),('rectangular_parquet',1.8)): M[dict(rock_face_03='rock',mossy_rock='mossrock',snow_02='snow',leafy_grass='grass',forrest_ground_01='forest',rocky_trail='scree',coast_sand_01='sand',plaster_grey_04='plasterg',clean_asphalt='asphalt',concrete_pavement_02='pavement',floor_tiles_08='claytile',large_floor_tiles_02='slate',rectangular_parquet='parquet2')[k]]=('ph',k,m)
for k,n,m in (('Metal009','brushed',.8),('Metal032','steel',1.4),('Metal041A','metal',1.),('Concrete034','conc',2.4),('Concrete028','concdark',2.4),('Fabric031','suiting',.4),('Fabric019','canvas',.5),('Marble012','marble',1.8),('Rock020','wetrock',2.6),('Rubber004','rubber',1.),('Wood048','grain',1.),('PaintedWood009C','driftwood',1.6),('PavingStones038','flag',1.8),('PaintedPlaster004','ochre',2.4),('Wallpaper002C','paper',1.4),('OfficeCeiling001','ceiling',2.4),('Bricks051','brick',1.4),('DiamondPlate001','diamond',.6),('Carpet011','carpety',.9),('Plastic010','plastic',.6)): M[n]=('ac',k,m)
def rd(f,g=False):
    im=cv2.imread(f,-1); assert im is not None,f
    return im
def one(p): 
    q=[f for f in glob.glob(p) if not f.endswith('.meta')]; assert q,p; return q[0]
def crop(a):   # some of them hang over their edge: keep the square
    h,w=a.shape[:2]; return a
J={}
for n,t in M.items():
    k,i,m=t[:3]; r=cav=None
    if k=='fx':
        c=rd(FX+i+'_c.webp'); nm=rd(FX+i+'_n.webp'); q=rd(FX+i+'_r.webp'); r=q[...,1]/255.
    elif k=='kt': c=rd(KT+i+'-color.jpg'); nm=rd(KT+i+'-normal.jpg'); r=None
    elif k=='fl': d=FL+i+'/'+i; c=rd(d+'_Color.png'); nm=rd(d+'_Normal.png'); r=rd(d+'_Roughness.png'); r=(r if r.ndim==2 else r[...,0])/(65535. if r.dtype==np.uint16 else 255.)
    elif k=='ph': c=rd(one(PH+i+'/*diff*')); nm=rd(one(PH+i+'/*nor*')); s=rd(one(PH+i+'/*'+('mask' if glob.glob(PH+i+'/*mask*') else 'Metallic')+'*')); r=1-s[...,3]/255. if s.ndim==3 and s.shape[2]==4 else None; cav=s[...,1]/255. if glob.glob(PH+i+'/*mask*') else None
    else: c=rd(one(AC+i+'/*Color*')); nm=rd(one(AC+i+'/*Normal*')); f=[x for x in glob.glob(AC+i+'/*Metallic*') if not x.endswith('.meta')]; s=rd(f[0]) if f else None; r=1-s[...,3]/255. if s is not None and s.ndim==3 and s.shape[2]==4 else None
    f=lambda a: cv2.resize(a.astype(np.float32),(N,N),interpolation=cv2.INTER_AREA)
    if c.ndim==2: c=np.dstack([c]*3)
    if nm.ndim==2: nm=np.dstack([nm]*3)
    if c.dtype==np.uint16: c=c/257.
    if nm.dtype==np.uint16: nm=nm/257.
    if k=='ac' and c.shape[0]!=c.shape[1]: s=min(c.shape[:2]); c=c[:s,:s]; nm=nm[:s,:s]; r=r[:s,:s] if r is not None else None
    c=f(c[...,:3]); nm=f(nm[...,:3]); r=f(r) if r is not None else np.full((N,N),t[3] if len(t)>3 else .7,np.float32); cav=f(cav) if cav is not None else np.ones((N,N),np.float32)
    lin=(c[...,::-1]/255)**2.2; avg=lin.mean((0,1)); J[n]=dict(m=m,avg=[round(float(x),4) for x in avg],rough=round(float(r.mean()),3))
    cv2.imwrite(A+n+'_c.webp',np.dstack([c,r*255]).clip(0,255).round().astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,80]); cv2.imwrite(A+n+'_n.webp',np.dstack([cav*255,nm[...,1],nm[...,2]]).clip(0,255).round().astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,82])
json.dump(J,open('/root/work/out/w/mats.json','w'),indent=0); print(len(J)); os.system('du -sh '+A); print({k:(v['avg'],v['rough']) for k,v in list(J.items())[:60]})
