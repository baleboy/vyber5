# Turns the drawings of Nagisa (art/characters/nagisa_wear_*.webp) into the three pictures her figure wears: body, face, hair.
# Each holds four views: front and back above, her left and her right below. What belongs to something else is filled from its
# surroundings, so that no edge of the drawing shows when the figure turns.   python tools/nagisa_wear_atlas.py
import os, numpy as np; from PIL import Image; from scipy import ndimage as N
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'); ART=R+'/../../art/characters/nagisa_wear_'; OUT=R+'/assets/img/nagisa_wear_'
FACE=(9.66,.98); HAIR=(8.95,2.3) # centre and half height, as in js/drawn.js
load=lambda n:np.array(Image.open(ART+n+'.webp').convert('RGB')).astype(int)
def fill(a,keep,clean=None): # every pixel outside takes the colour of the nearest (clean) one inside, softened
    i=N.distance_transform_edt(~(keep if clean is None else keep&clean),return_distances=False,return_indices=True); o=a[i[0],i[1]].astype(float); b=np.stack([N.gaussian_filter(o[...,c],5) for c in range(3)],-1); d=np.clip(N.distance_transform_edt(~keep)/8,0,1)[...,None]; return np.where(keep[...,None],a,o*(1-d)+b*d).astype(np.uint8)
def fore(a): # everything but the pale background
    d=np.abs(a-np.median(a[:30].reshape(-1,3),0)).sum(2)>34; L,k=N.label(~d); e=np.unique(np.concatenate([L[0],L[:,0],L[:,-1]])); return ~np.isin(L,e[e>0])
def big(m): L,k=N.label(m); return L==1+int(np.argmax(N.sum(m,L,range(1,k+1)))) if k else m
def atlas(v,n,size): A=np.vstack([np.hstack(v[:2]),np.hstack(v[2:])]); im=Image.fromarray(A); im=im.resize(size,Image.LANCZOS) if im.size!=size else im; im.save(OUT+n+'.webp',quality=90,method=6); print(n,im.size)
fb,sd,hd=load('fb'),load('sides'),load('heads'); H,W=fb.shape[:2]; w=W//2; body=[]
for k,(src,x) in enumerate([(fb,0),(fb,w),(sd,0),(sd,w)]):
    a=src[:,x:x+w]; r,g,b=[a[...,i] for i in range(3)]; yy=np.mgrid[0:H,0:w][0]; f=fore(a); legs=yy>H*.45
    if k<2: # the slit between the trouser legs belongs to the trousers
        f&=~(legs&(np.abs(a-np.median(a[:30].reshape(-1,3),0)).sum(2)<14)&(yy<H*.95)&False)
    body.append(fill(a,N.binary_erosion(N.binary_opening(f,iterations=2),iterations=6)))
atlas(body,'body',(2496,3328))
# the head: the flat guide the drawings were made over tells skin from hair
gd=np.array(Image.open(ART+'guide.png').convert('RGB').resize(hd.shape[1::-1],Image.NEAREST)).astype(int); near=lambda a,c,t:np.abs(a-np.array(c)).sum(2)<t
q=hd.shape[0]//2; face,hair=[],[]; px=q/(2*HAIR[1]); row=lambda y:(HAIR[0]+HAIR[1]-y)*px; t=int(round(row(FACE[0]+FACE[1]))); s=int(round(2*FACE[1]*px)); l=(q-s)//2
for k,n in enumerate(['front','back','left','right']):
    at=(slice((k//2)*q,(k//2)*q+q),slice((k%2)*q,(k%2)*q+q)); a,d=hd[at],gd[at]; r,g,b=[a[...,i] for i in range(3)]; yy,xx=np.mgrid[0:q,0:q]; u=(xx-q/2)/px*{2:-1,3:1}.get(k,1); lum=r+g+b
    navy=(r<118)&(b>=r-4)&(lum<430)&~((b>150)&(g>112)); gh=N.binary_closing(near(d,(38,54,92),60),iterations=6); m=N.binary_opening(navy,iterations=4); L,c=N.label(m); z=np.arange(1,c+1); ok=[i for i,a0,a1 in zip(z,N.sum(m,L,z),N.sum(m&gh,L,z)) if a0>1500 and a1>.45*a0]
    hk=N.binary_dilation(np.isin(L,ok),iterations=6)&navy # eyes and brows stay out of it
    pale=N.binary_opening((lum>470)&(yy<q*.53),iterations=3)&(k!=0) | N.binary_opening((lum>560)&(yy<q*.33),iterations=3); off=N.binary_dilation(pale,iterations=17) # headband and ears, with their outlines
    hair.append(fill(a,N.binary_erosion(gh,iterations=8)&hk&~off,near(a,(40,56,83),34)))
    if n=='back': o=np.zeros((1024,1024,3),np.uint8); o[:]=(251,200,156); face.append(o); continue
    gs=N.binary_closing(near(d,(251,200,156),90),iterations=6); jaw=row(8.905+.5*np.clip(np.abs(u)-.1,0,1) if k==0 else 8.90+.36*np.clip((.34-u)/.40,0,1)); ft=N.binary_erosion(gs,iterations=12)&(yy<jaw)&~N.binary_dilation(hk,iterations=8)
    c=slice(t,t+s),slice(l,l+s); z=fill(a[c],ft[c],N.binary_erosion(near(a,(252,202,158),60),iterations=6)[c]); face.append(np.array(Image.fromarray(z).resize((1024,1024),Image.LANCZOS)))
atlas(face,'face',(2048,2048)); atlas(hair,'hair',(2048,2048))
