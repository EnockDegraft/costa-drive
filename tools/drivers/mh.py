import numpy as np,cv2
D='/home/user/makehumancommunity/makehuman/makehuman/data/'
def load():
    V=[];UV=[];F={};g=''
    for l in open(D+'3dobjs/base.obj'):
        s=l.split()
        if not s: continue
        if s[0]=='v':V.append([float(a) for a in s[1:4]])
        elif s[0]=='vt':UV.append([float(a) for a in s[1:3]])
        elif s[0]=='g':g=s[1]
        elif s[0]=='f':F.setdefault(g,[]).append([[int(b)-1 for b in a.split('/')[:2]] for a in s[1:]])
    return np.array(V),np.array(UV),{k:np.array([f if len(f)==4 else f+[f[-1]] for f in v]) for k,v in F.items()}
def tgt(V,p,w=1):
    for l in open(D+'targets/'+p+'.target'):
        s=l.split()
        if len(s)==4 and s[0]!='#':V[int(s[0])]+=w*np.array([float(a) for a in s[1:]])
def tris(F):
    return np.concatenate([F[:,[0,1,2]],F[:,[0,2,3]]])
def raster(P,T,W,H,z):
    """P (n,2) pixels, T tris, z depth (bigger is nearer). Returns tri id and barycentrics."""
    ID=np.full((H,W),-1,int);Z=np.full((H,W),-1e9);B=np.zeros((H,W,3))
    for i,(a,b,c) in enumerate(T):
        A,Bb,Cc=P[a],P[b],P[c];x0,y0=np.floor(np.minimum(np.minimum(A,Bb),Cc)).astype(int);x1,y1=np.ceil(np.maximum(np.maximum(A,Bb),Cc)).astype(int)
        x0,y0=max(x0,0),max(y0,0);x1,y1=min(x1,W-1),min(y1,H-1)
        if x1<x0 or y1<y0: continue
        d=(Bb[1]-Cc[1])*(A[0]-Cc[0])+(Cc[0]-Bb[0])*(A[1]-Cc[1])
        if abs(d)<1e-12: continue
        X,Y=np.meshgrid(np.arange(x0,x1+1),np.arange(y0,y1+1))
        u=((Bb[1]-Cc[1])*(X-Cc[0])+(Cc[0]-Bb[0])*(Y-Cc[1]))/d;v=((Cc[1]-A[1])*(X-Cc[0])+(A[0]-Cc[0])*(Y-Cc[1]))/d;w=1-u-v
        zz=u*z[a]+v*z[b]+w*z[c];m=(u>=-1e-4)&(v>=-1e-4)&(w>=-1e-4)&(zz>Z[y0:y1+1,x0:x1+1])
        if m.any():
            s=np.s_[y0:y1+1,x0:x1+1];Z[s][m]=zz[m];ID[s][m]=i;B[s][m]=np.stack([u,v,w],-1)[m]
    return ID,B
def normals(V,T):
    n=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]);N=np.zeros_like(V)
    for k in range(3):np.add.at(N,T[:,k],n)
    return N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9)
