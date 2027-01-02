# Turns the drawings (art/characters/riki_wear_*.webp) into the textures riki_wear_body/face/hair.webp.
# Run in a work folder holding the drawings as d_fb/d_sides/d_heads.png (argument suit: only d_fb/d_sides, the combat suit; argument shout or smile: only that expression, from d_heads_open.png or d_heads_smile.png) and the guide masks made from rikitest.html?guide.
import sys, numpy as np; from PIL import Image; from scipy import ndimage as N
OUT='/Users/baleboy/Projects/vyber5/opus56-high/game/vyber5-ep14/assets/img/'
load=lambda n:np.array(Image.open(n).convert('RGB')).astype(np.int16)
def fill(a,keep,src=None): # every other pixel takes the colour of the nearest clean one (no ink)
    src=keep if src is None else src&keep
    i=N.distance_transform_edt(~src,return_distances=False,return_indices=True); o=a[i[0],i[1]].astype(np.float32); o[keep]=a[keep]; b=np.stack([N.gaussian_filter(o[...,c],3) for c in range(3)],-1); d=N.distance_transform_edt(~keep); w=np.clip((d-2)/6,0,1)[...,None]; return (o*(1-w)+b*w).clip(0,255).astype(np.uint8)
def fore(a,tol=14): # the figure: what the pale ground does not reach from the border
    bg=np.median(a[20:60,20:200].reshape(-1,3),0); f=np.abs(a-bg).max(2)<tol; f=N.binary_closing(f,iterations=1); L,_=N.label(f); e=np.unique(np.concatenate([L[3],L[-4],L[:,3],L[:,-4]])); return ~np.isin(L,e[e>0])
gm=lambda n,z:np.array(Image.fromarray((np.load('m_'+n+'.npy')*255).astype(np.uint8)).resize(z,Image.BILINEAR))>127

def mouth(o,a,n): # seen from the side, the open mouth runs straight out to the lips: each row carries its inside forward
    if n=='right': o,a=o[:,::-1],a[:,::-1]
    r,g,b=[a[...,i] for i in range(3)]; bx=np.zeros(r.shape,bool); bx[690:775,345:425]=1
    m=bx&~((r>200)&(g>130)&(b<190)&(r-b>45))&fore(a); L,k=N.label(N.binary_opening(m,iterations=2)); m=L==1+int(np.argmax(N.sum(m,L,range(1,k+1)))); m=N.binary_closing(m,iterations=3)
    inside=N.binary_opening(m&(a.max(2)>58),iterations=1); o[m]=a[m]; rows=np.where(inside.sum(1)>6)[0]; print(n,'mouth rows',rows[0],rows[-1])
    for y in range(rows[0],rows[-1]+1):
        xs=np.where(inside[y])[0]
        if len(xs): x=xs[0]+3; o[y,250:x]=np.median(a[y,x:x+5],0)
    for y in (*range(rows[0]-4,rows[0]),*range(rows[-1]+1,rows[-1]+5)): o[y,250:np.where(inside[rows[0] if y<rows[0] else rows[-1]])[0][0]+6]=[30,20,24]

def suit():
    fb,sd=load('d_fb.png'),load('d_sides.png'); H,W=fb.shape[:2]; w=W//2; body=[]
    for k,(src,x,n) in enumerate([(fb,0,'front'),(fb,w,'back'),(sd,0,'left'),(sd,w,'right')]):
        a=src[:,x:x+w].copy(); a[:4]=a[4]; f=fore(a)
        if k<2: f&=N.binary_dilation(gm('g_'+n,(w,H)),iterations=26)
        if k>1: # the arm's stump becomes side panel
            yy,xx=np.mgrid[0:H,0:w]; r,g,b=[a[...,i] for i in range(3)]; near=((xx-(639 if k==2 else 616))/78)**2+((yy-463)/100)**2<1; c=near&(r>90)&(g<70)&(b<80); c=N.binary_dilation(N.binary_opening(c,iterations=3),iterations=9)&near; L,m=N.label(c); z=N.sum(c,L,range(1,m+1)); c=L==1+int(np.argmax(z)); print(n,'stump',int(c.sum())); a[c]=[44,42,56]
        f=N.binary_erosion(N.binary_opening(f,iterations=2),iterations=6); ink=N.binary_dilation(a.max(2)<30,iterations=2); body.append(fill(a,f,~ink))
    A=np.vstack([np.hstack(body[:2]),np.hstack(body[2:])]); Image.fromarray(A).save(OUT+'riki_wear_suit.webp',quality=90,method=6); Image.fromarray(np.hstack(body)).resize((1800,600)).save('body.jpg')
if 'suit' in sys.argv: suit(); sys.exit()
EX=next((e for e in ('shout','smile') if e in sys.argv),None)
fb,sd,hd=load('d_fb.png'),load('d_sides.png'),load({'shout':'d_heads_open.png','smile':'d_heads_smile.png'}.get(EX,'d_heads.png')); H,W=fb.shape[:2]; w=W//2; body=[]
for k,(src,x,n) in enumerate([(fb,0,'front'),(fb,w,'back'),(sd,0,'left'),(sd,w,'right')]):
    a=src[:,x:x+w].copy(); a[:4]=a[4]; f=fore(a); 
    if k<2: f&=N.binary_dilation(gm('g_'+n,(w,H)),iterations=26)
    f=N.binary_opening(f,iterations=2); f=N.binary_erosion(f,iterations=7)
    if k>1: # the sleeve that should not be there
        pu=H/11.8; yy,xx=np.mgrid[0:H,0:w]; y=11.4-yy/pu; z=(w/2-xx)/pu*(1 if k==2 else -1); hole=((z+.06)/.47)**2+((y-7.72)/.80)**2<1; f&=~hole; ring=f&(np.abs(a-np.array([205,45,35])).sum(2)<70); red=np.median(a[ring],0); a[hole]=red; d=np.abs(y-7.63); a[hole&(d<.155)]=np.array([38,22,28]); a[hole&(d<.135)]=np.array([240,234,228]); f|=hole
    ink=N.binary_dilation(a.max(2)<34,iterations=2); body.append(fill(a,f,~ink)); Image.fromarray(body[-1]).save(f'b{k}.png')
A=np.vstack([np.hstack(body[:2]),np.hstack(body[2:])])
if not EX: Image.fromarray(A).save(OUT+'riki_wear_body.webp',quality=90,method=6)
q=1024; face,hair=[],[]
for k,(x,y,n) in enumerate([(0,0,'front'),(q,0,'back'),(0,q,'left'),(q,q,'right')]):
    a=hd[y:y+q,x:x+q].copy(); a[:4]=a[4]; g=load('c_h_'+n+'.png'); r,gg,b=[a[...,i] for i in range(3)]; lum=a.sum(2)/3
    G=lambda c,t:np.abs(g-np.array(c)).sum(2)<t
    gh=(g[...,0]>35)&(g[...,0]<190)&(g[...,1]<125)&(g[...,0]-g[...,2]>35)&(g[...,1]-g[...,2]>8)&(g[...,0]-g[...,1]<82); gh=N.binary_closing(gh,iterations=4); gs=(g[...,0]>225)&(g[...,1]>170)&(g[...,2]<175)&(g[...,0]-g[...,2]>60); gs=N.binary_opening(N.binary_closing(gs,iterations=3),iterations=2)
    skin=(r>200)&(gg>130)&(b>80)&(b<185)&(r-b>45); f=fore(a)
    fk=N.binary_erosion(gs,iterations=5)|N.binary_erosion(N.binary_opening(skin,iterations=3),iterations=5); ys=np.mgrid[0:q,0:q][0]; fk&=f
    if n in('left','right'): fk&=N.distance_transform_edt(f)>19
    
    fa=a.copy()
    if n=='back': fa[:]=np.array([247,190,138]); fk[:]=True
    clean=N.binary_erosion((r>235)&(gg>170)&(b>110)&(r-b>70)&(b<175),iterations=2); face.append(fill(fa,fk,clean if n!='back' else None))
    if EX and n in ('left','right'): mouth(face[-1],a,n)
    if n=='left': face[-1][430:530,425:520]=np.array([118,58,35])
    brown=(r<205)&(r-b>18)&(gg<135)&(r-gg<95)&(gg-b>4); dark=lum<60; hk=N.binary_erosion(gh,iterations=4)&f&~N.binary_dilation(skin,iterations=3)&(brown|dark)
    hk&=(r-gg<82)&(r<215); hair.append(fill(a,hk,N.binary_erosion(brown&(r>92)&(r<165),iterations=2)))
for n,p in (((EX,face),) if EX else (('face',face),('hair',hair))):
    A=np.vstack([np.hstack(p[:2]),np.hstack(p[2:])]); Image.fromarray(A).save(OUT+f'riki_wear_{n}.webp',quality=90,method=6)
    Image.fromarray(A).resize((900,900)).save(n+'.jpg')
Image.fromarray(np.hstack(body)).resize((1800,600)).save('body.jpg')
