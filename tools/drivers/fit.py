import sys,numpy as np,cv2,mediapipe as mp
from scipy.interpolate import RBFInterpolator
from mh import *
who=sys.argv[1];muscle=float(sys.argv[2]);weight=float(sys.argv[3]);LP=np.load(who+'.npy')
V,UV,F=load();mix=float(sys.argv[4]) if len(sys.argv)>4 else 1.;tgt(V,'macrodetails/african-male-young',mix);mix<1 and tgt(V,'macrodetails/caucasian-male-young',1-mix)
for m,wm in (('averagemuscle',1-muscle),('maxmuscle',muscle)):
    for w,ww in (('averageweight',1-abs(weight)),('minweight' if weight<0 else 'maxweight',abs(weight))):
        if wm*ww>0:tgt(V,f'macrodetails/universal-male-young-{m}-{w}',wm*ww)
np.save(who+'_V0.npy',V)
top=V[np.unique(F['body'][:,:,0])][:,1].max();print('height',top-V[:,1].min(),'top',top)
FB=F['body'][:,:,0];TB=tris(FB);TB=TB[V[TB].mean(1)[:,1]>top-3.6];TE=np.concatenate([tris(F['helper-l-eye'][:,:,0]),tris(F['helper-r-eye'][:,:,0])])
eyeC=[V[np.unique(F[k][:,:,0])].mean(0) for k in('helper-l-eye','helper-r-eye')]
W=H=900;S=250;cx,cy=0,top-1.25;cam=60.
fm=mp.solutions.face_mesh.FaceMesh(static_image_mode=True,refine_landmarks=True,min_detection_confidence=.2)
def proj(P): k=cam/(cam-P[:,2]);return np.stack([W/2+(P[:,0]-cx)*S*k,H/2-(P[:,1]-cy)*S*k],1)
def shot(V,name):
    T=np.concatenate([TB,TE]);N=normals(V,T);N[np.unique(TE)]*=1;P=proj(V);ID,B=raster(P,T,W,H,V[:,2]);m=ID>=0;t=T[ID[m]];b=B[m][:,:,None]
    n=(N[t]*b).sum(1);p=(V[t]*b).sum(1);lam=np.clip(n@np.array([.3,.45,.84]),0,1)*.75+.3
    col=np.tile(np.array([95,130,185.]),(len(n),1));e=ID[m]>=len(TB);col[e]=[235,235,235]
    for c in eyeC:
        r=np.hypot(p[:,0]-c[0],p[:,1]-c[1]);col[e&(r<.062)]=[40,40,60]
    # lips and brows help the detector
    im=np.full((H,W,3),60.);im[m]=col*lam[:,None];im=np.clip(im,0,255).astype(np.uint8)
    r=fm.process(cv2.cvtColor(im,cv2.COLOR_BGR2RGB));L=np.array([[q.x*W,q.y*H,q.z*W] for q in r.multi_face_landmarks[0].landmark])
    v=im.copy();[cv2.circle(v,(int(x),int(y)),1,(0,255,0),-1) for x,y,_ in L];cv2.imwrite(name,np.hstack([im,v]));return L,ID,B,T
def align(A,Bm): # similarity A->B
    ma,mb=A.mean(0),Bm.mean(0);U,s,Vt=np.linalg.svd((Bm-mb).T@(A-ma));d=np.sign(np.linalg.det(U@Vt));R=U@np.diag([1,1,d])@Vt;k=(s*[1,1,d]).sum()/((A-ma)**2).sum();return k*(A-ma)@R.T+mb,R,k
head=np.unique(TB);allv=np.arange(len(V));V1=V.copy();use=np.array([i for i in range(468)])
for it in range(3):
    L,ID,B,T=shot(V1,f'{who}_fit{it}.png');A,R,k=align(LP[use],L[use]);d=A-L[use]
    print(it,'mean offset px',np.abs(d).mean(0).round(1),'rot',np.degrees(np.arctan2(R[0,2],R[2,2])).round(1))
    P=[];Q=[]
    for j,(x,y,z) in enumerate(L[use]):
        xi,yi=int(round(x)),int(round(y))
        if 0<=xi<W and 0<=yi<H and ID[yi,xi]>=0:
            t=T[ID[yi,xi]];p=(V1[t]*B[yi,xi][:,None]).sum(0);P.append(p);Q.append([d[j,0]/S,-d[j,1]/S,-d[j,2]/S*.6])
    P=np.array(P);Q=np.array(Q);P,ix=np.unique(P.round(4),axis=0,return_index=True);Q=Q[ix]
    # keep the back of the skull and the neck where they are
    hv=V1[head];far=hv[(hv[:,2]<P[:,2].min()-1.0)|(hv[:,1]<P[:,1].min()-.9)];far=far[::max(1,len(far)//150)]
    f=RBFInterpolator(np.vstack([P,far]),np.vstack([Q,np.zeros_like(far)]),kernel='linear',smoothing=.25,neighbors=120)
    c=P.mean(0);near=np.linalg.norm(V1-c,axis=1)<3.2;X=V1[near];mir=X*[-1,1,1];g=(f(X)+f(mir)*[-1,1,1])/2;g=np.where(np.abs(g)>.35,np.sign(g)*.35,g);V1[near]+=g*(.8 if it else 1)
L,ID,B,T=shot(V1,who+'_fit3.png');A,R,k=align(LP[use],L[use]);print('final px',np.abs(A-L[use]).mean(0).round(1))
np.savez(who+'_fit.npz',V=V1,L=L,ID=ID,B=B,T=T)
