import sys,json,numpy as np,cv2
from scipy.ndimage import gaussian_filter as gf
from headuv import *
who=sys.argv[1];C=json.load(open('cfg.json'))[who];z=np.load(who+'_bake.npz');C0,C1,P,Nn,m=[z[k].astype(np.float32) for k in('C0','C1','P','N','m')];N=1024
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1));rng=np.random.default_rng(3)
def noise(s,h=N,w=N):
    n=gf(rng.standard_normal((h,w)),s,mode='wrap');return n/n.std()
yy,xx=np.mgrid[0:N,0:N];Y=Y0+(1-(yy+.5)/N)*(Y1-Y0);u=(xx+.5)/N;q=(u-.5)*2;th=np.sign(q)*np.abs(q)**(1/.72)*180 # degrees round the head, 0 in front
# where the photo can be trusted: facing the camera, above the collar, below the hair
nz=np.where(m>0,Nn[:,:,2],0);nz=gf(nz,3);chin=C['chin']
w=ss(*C['trust'],nz)*ss(chin-.12,chin+.10,Y)*ss(C['maxdeg'],C['maxdeg']-14,np.abs(th))*m*(1-ss(8.05,7.95,Y)*ss(30,36,np.abs(th)))
def low(c,s=38):
    a=gf(w,s)+1e-3;return np.stack([gf(c[:,:,k]*w,s)/a for k in range(3)],-1)
ck=(w>.8)&(Y>8.0)&(Y<8.75)&(np.abs(th)>16)&(np.abs(th)<50);skin=np.median(np.maximum(C0,C1)[ck],0).astype(np.float32)*np.array(C['tone'],np.float32);print(who,skin)
L0,L1=low(C0),low(C1);lum=lambda c:c@np.array([.11,.59,.3],np.float32)
l0,l1=lum(L0),lum(L1);tar=np.minimum(l0,l1)*.25+np.maximum(l0,l1)*.75;tar=tar*(1-C['flat'])+lum(skin)*C['flat']
g0=np.clip(tar/l0,.6,C['gain']);g1=np.clip(tar/l1,.6,C['gain']);a=ss(.05,.5,(l1-l0)/np.maximum(l0,1))*C['mirror'] # borrow detail from the lit side
face=(C0*g0[:,:,None])*(1-a[:,:,None])+(C1*g1[:,:,None])*a[:,:,None]
# keep a natural hue: pull the slow colour towards the skin tone a little
fl=np.stack([gf(face[:,:,k]*w,50)/(gf(w,50)+1e-3) for k in range(3)],-1);face*=(1-C['hue'])+C['hue']*skin*(lum(fl)/lum(skin))[:,:,None]/np.maximum(fl,1)
base=skin*(1+.035*noise(14)+.03*noise(3)+.03*noise(1))[:,:,None]*(1-.18*ss(1.2,-.3,Nn[:,:,1]+1))[:,:,None]
face*=np.array(C['tone'],np.float32)*C.get('expo',1)
beard=C.get('beard',0)*ss(8.12,7.98,Y)*ss(7.62,7.76,Y)*ss(38,22,np.abs(th));W=gf(w,5)*np.minimum(1,w*3);out=base*(1-W[:,:,None])+face*W[:,:,None]
out*=(1-beard*np.clip(.55+.45*noise(.9),0,1))[:,:,None]
# hair: a line round the head, higher in front, with sideburns, down to the nape
k=np.array(C['line']);hl=np.interp(np.abs(th),k[:,0],k[:,1])+.012*noise(3)
hair=ss(-C['soft'],C['soft'],Y-hl);grain=np.clip(.5+.5*noise(.8)*.9,0,1)
hc=np.array(C['hair'],np.float32)*np.clip(1+.35*noise(1.1)+.12*noise(6)+C.get('curl',0)*(noise(3.2)+.8*noise(1.8)),.25,3)[:,:,None]
dens=np.clip(hair*1.15+(grain-.5)*1.1*hair*(1-hair)*4,0,1);fade=1-C['fade']*ss(.9,.0,Y-hl)*ss(35,70,np.abs(th));dens*=fade
out=out*(1-dens[:,:,None])+hc*dens[:,:,None];cv2.imwrite(who+'_hair.png',(hair*255).astype(np.uint8))
# spread colour past the edges of the mesh; the bottom strip is plain skin for the hands
out[int(N*.93):]=(skin*(1+.05*noise(9)+.03*noise(1))[:,:,None])[int(N*.93):]
cv2.imwrite(who+'_skin.png',np.clip(out,0,255).astype(np.uint8))
