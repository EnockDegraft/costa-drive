import numpy as np,cv2
from scipy.ndimage import gaussian_filter as gf
N=2048;rng=np.random.default_rng(12);nz=lambda s:(lambda n:n/n.std())(gf(rng.standard_normal((N,N)),s,mode='wrap'))
g=1+.07*nz((.7,.7))+.05*nz(60);im=np.array([33,30,30.])[None,None]*g[:,:,None]
X0,X1,YB,YT=-2.6,2.6,-2.2,7.6;px=lambda x,y,b=0:(int(((x-X0)/(X1-X0)*(.29 if b else .42)+b*.43)*N),int((1-(y-YB)/(YT-YB))*N))
def line(P,b,c,w):cv2.polylines(im,[np.array([px(*p,b) for p in P])],False,c,w,cv2.LINE_AA)
OR=(18,92,226)
for e in(-1,1):
    for b in(0,1):
        line([(e*.55,7.2),(e*.95,6.55),(e*1.45,6.15),(e*2.05,5.95)],b,(12,11,11),16);line([(e*.55,7.2),(e*.95,6.55),(e*1.45,6.15),(e*2.05,5.95)],b,OR,8)
        line([(e*1.72,5.6),(e*1.42,4.2),(e*1.35,2.6),(e*1.4,1.2)],b,OR,7);line([(e*2.0,6.7),(e*1.95,6.0),(e*1.98,5.2)],b,(14,13,13),4)
    line([(e*.75,3.1),(e*1.2,2.35)],0,(10,10,10),7);line([(e*.79,3.1),(e*1.24,2.35)],0,(60,56,56),2)
line([(0,7.6),(0,1)],0,(9,9,9),22);line([(0,7.6),(0,1)],0,(96,94,92),7)
for y in np.arange(1,7.6,.035):cv2.line(im,px(-.03,y),px(.03,y),(28,27,27),2)
u0=int(.73*N);cv2.rectangle(im,(u0,int(.02*N)),(N,int(.02*N)),(0,0,0),-1)
for v0 in(.01,.51): # a stripe down each sleeve
    y0,y1=int((1-v0-.48)*N),int((1-v0)*N);x=int((.73+.25*.5)*N);cv2.line(im,(x,y0),(x,y1),OR,9)
cv2.imwrite('sam_cloth.png',np.clip(im,0,255).astype(np.uint8))
