import numpy as np,cv2
N=512;yy,xx=np.mgrid[0:N,0:N];r=np.hypot(xx-N/2,yy-N/2)/(N/2);a=np.arctan2(yy-N/2,xx-N/2);rng=np.random.default_rng(1)
im=np.zeros((N,N,3))+[140,150,160.];im-=np.clip(r-.45,0,1)[:,:,None]*np.array([95,95,50.])
R=.46;st=np.interp(a,np.linspace(-np.pi,np.pi,181),np.r_[(q:=rng.random(180)),q[0]]);ir=np.stack([9+st*5,14+st*9,24+st*16],-1)*(1.15-.5*(r/R)**4)[:,:,None]
t=np.clip((R-r)/.03,0,1)[:,:,None];im=im*(1-t)+ir*t;p=np.clip((.2-r)/.02,0,1)[:,:,None];im=im*(1-p)+8*p;cv2.imwrite('eye.png',im.clip(0,255).astype(np.uint8))
