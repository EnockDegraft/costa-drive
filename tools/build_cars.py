# Stage 2: reshape the base into three cars, add their own parts, bake soft shading, pack for the game.
import bpy,numpy as np,pickle,sys,json,zlib,base64,math
from mathutils.bvhtree import BVHTree
from mathutils import Vector
PK,OUT=sys.argv[-2:]
base=pickle.load(open(PK,'rb'))
ss=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(v,float)-a)/(b-a),0,1))
# material: r,g,b (linear), roughness, metalness, kind
HEAD,TAIL,SIG,DASH,TREAD,DISC,MESH,LEDW,PLATE=1,2,3,4,5,6,7,8,9
BLK=(.012,.012,.013,.55,0,0);SAT=(.02,.021,.023,.34,.2,0);CHR=(.75,.76,.78,.1,1,0);STEEL=(.3,.3,.31,.35,1,0);CARB=(.018,.019,.021,.28,.3,0);RUB=(.014,.014,.015,.9,0,0);HOLE=(.006,.006,.007,.7,0,MESH)
CFG={
0:dict(name='Comet',sx=.86,r=.352,rw=.95,accent=(.30,.16,.07),cal=(.75,.42,.02),rim=(.52,.53,.55,.2,1,0)),
1:dict(name='Mako',sx=.89,r=.372,rw=1.05,accent=(.28,.012,.01),cal=(.62,.02,.012),rim=(.05,.052,.056,.28,.9,0)),
2:dict(name='Badger',sx=.92,r=.452,rw=1.12,accent=(.10,.085,.06),cal=(.1,.1,.11),rim=(.16,.115,.07,.38,.9,0))}
AF,AR=1.40,-1.40
def warp(t,P):
    x,y,z=P[...,0]*CFG[t]['sx'],P[...,1],P[...,2]
    if t==0: # front-engined coupe: long bonnet, taller cabin, short upright tail
        cab=ss(1.75,.95,z);tail=ss(-.75,-1.75,z);k=1+.62*cab*(1-.62*tail)
        y=np.where(y>.8,.8+(y-.8)*k,y);y=y+.075*ss(.55,.85,P[...,1])*ss(.9,1.9,z);z=z-.13*cab*ss(.8,1.1,P[...,1])*(1-tail)
        z=np.where(z>AF,AF+(z-AF)*.93,z);x=x*(1-.05*ss(.95,1.33,y))
    elif t==1:
        x=x*(1+.02*ss(-.6,-1.4,z))
    else: # tall off-roader: more ground clearance, upright cabin, long roof
        k=1+.78*ss(1.7,.85,z);y=np.where(y>.8,.8+(y-.8)*k,y);y=y+.13*ss(.93,1.0,P[...,1])*ss(-.45,-1.35,z)+.09*ss(.5,.85,P[...,1])*ss(.8,1.9,z)
        y=y*1.17+.11
        def g(z):
            o=z.copy() if hasattr(z,'copy') else z
            for a in(AF,AR):o=o+.17*np.clip(z-a,-.46,.46)
            return o
        z=g(np.asarray(z));z=np.where(z>AF,AF+(z-AF)*.92,z)
    return np.stack([x,y,z],-1)
def warpN(t,P,N):
    e=1e-3;h=np.where(np.abs(N[...,:1])<.8,np.array([1.,0,0]),np.array([0,1.,0]));a=np.cross(N,h);a/=np.linalg.norm(a,axis=-1,keepdims=True);b=np.cross(N,a)
    n=np.cross(warp(t,P+a*e)-warp(t,P-a*e),warp(t,P+b*e)-warp(t,P-b*e));return n/(np.linalg.norm(n,axis=-1,keepdims=True)+1e-12)
class Part:
    def __init__(s):s.b={}
    def add(s,g,P,N,m):
        P=np.asarray(P,float).reshape(-1,3,3);N=np.asarray(N,float).reshape(-1,3,3);s.b.setdefault(g,[]).append((P,N,np.tile(np.array(m,float),(len(P),1))))
def flatN(P):
    n=np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]);n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-12;return np.repeat(n[:,None],3,1)
def box(w,h,d,c=.015): # bevelled box
    from itertools import product
    A=np.array([w,h,d])/2;c=min(c,min(A)*.9);T=[];F=[]
    def quad(a,b,cc,dd,n):
        q=[a,b,cc,dd]
        if np.dot(np.cross(np.subtract(b,a),np.subtract(cc,a)),n)<0:q=q[::-1]
        T.extend([[q[0],q[1],q[2]],[q[0],q[2],q[3]]])
    for ax in range(3):
        u,v=[i for i in range(3) if i!=ax]
        for s in(-1,1):
            def p(a,b):o=np.zeros(3);o[ax]=s*A[ax];o[u]=a*(A[u]-c);o[v]=b*(A[v]-c);return o
            n=np.zeros(3);n[ax]=s;quad(p(-1,-1),p(1,-1),p(1,1),p(-1,1),n)
        for s1,s2 in product((-1,1),(-1,1)):
            def e(a,k):
                o=np.zeros(3);o[ax]=a*(A[ax]-c);o[u]=s1*(A[u]-(0 if k==0 else c));o[v]=s2*(A[v]-(c if k==0 else 0));return o
            n=np.zeros(3);n[u]=s1;n[v]=s2;quad(e(-1,0),e(1,0),e(1,1),e(-1,1),n)
    for s in product((-1,1),repeat=3):
        s=np.array(s);t=[s*(A-c*(1-np.eye(3)[i])) for i in range(3)]
        if np.dot(np.cross(t[1]-t[0],t[2]-t[0]),s)<0:t=t[::-1]
        T.append(t)
    T=np.array(T);return T,flatN(T)
def rot(P,N,rx=0,ry=0,rz=0,at=(0,0,0)):
    def R(a,i,j):m=np.eye(3);m[i,i]=m[j,j]=math.cos(a);m[i,j]=-math.sin(a);m[j,i]=math.sin(a);return m
    M=R(rz,0,1)@R(ry,2,0)@R(rx,1,2);return P@M.T+np.array(at),N@M.T
def lathe(pr,n,axis='x'): # profile of (radius, along)
    pr=np.array(pr,float);T=[];NN=[];d=np.diff(pr,axis=0);sn=np.stack([d[:,1],-d[:,0]],1);sn/=np.linalg.norm(sn,axis=1,keepdims=True)+1e-12
    vn=np.zeros_like(pr);vn[:-1]+=sn;vn[1:]+=sn
    for i in range(1,len(pr)-1):
        if sn[i-1]@sn[i]<.75:vn[i]=0
    def pt(i,a,nv):
        c,s=math.cos(a),math.sin(a);return(pr[i,1],pr[i,0]*c,pr[i,0]*s),(nv[1],nv[0]*c,nv[0]*s)
    for i in range(len(pr)-1):
        na=vn[i] if np.any(vn[i]) else sn[i];nb=vn[i+1] if np.any(vn[i+1]) else sn[i];na=na/np.linalg.norm(na);nb=nb/np.linalg.norm(nb)
        for j in range(n):
            a,b=j/n*2*math.pi,(j+1)/n*2*math.pi;q=[pt(i,a,na),pt(i+1,a,nb),pt(i+1,b,nb),pt(i,b,na)]
            for t in((0,1,2),(0,2,3)):T.append([q[k][0] for k in t]);NN.append([q[k][1] for k in t])
    P,N=np.array(T),np.array(NN);f=flatN(P)[:,0];bad=(f*N.mean(1)).sum(1)<0;P[bad]=P[bad][:,::-1];N[bad]=N[bad][:,::-1]
    if axis=='z':P,N=P[...,[1,2,0]],N[...,[1,2,0]]
    elif axis=='y':P,N=P[...,[2,0,1]],N[...,[2,0,1]]
    return P,N
def tube(path,r,n=8):
    p=np.array(path,float);d=np.gradient(p,axis=0);d/=np.linalg.norm(d,axis=1,keepdims=True);T=[];NN=[];rings=[]
    for i in range(len(p)):
        h=np.array([0,1.,0]) if abs(d[i][1])<.9 else np.array([1.,0,0]);u=np.cross(d[i],h);u/=np.linalg.norm(u);v=np.cross(d[i],u);rings.append([(p[i]+r*(math.cos(a)*u+math.sin(a)*v),math.cos(a)*u+math.sin(a)*v) for a in np.arange(n+1)/n*2*math.pi])
    for i in range(len(p)-1):
        for j in range(n):
            q=[rings[i][j],rings[i][j+1],rings[i+1][j+1],rings[i+1][j]]
            for t in((0,1,2),(0,2,3)):T.append([q[k][0] for k in t]);NN.append([q[k][1] for k in t])
    P,N=np.array(T),np.array(NN);bad=(flatN(P)[:,0]*N.mean(1)).sum(1)<0;P[bad]=P[bad][:,::-1];N[bad]=N[bad][:,::-1];return P,N
def mir(P,N):P=P*[-1,1,1];N=N*[-1,1,1];return P[:,::-1],N[:,::-1]
def proj(bv,poly,d,off,step=.03,side=False): # drape a flat outline over the body; d=+1 front, -1 rear
    poly=np.array(poly,float);lo,hi=poly.min(0),poly.max(0);nx=max(2,int((hi[0]-lo[0])/step)+1);ys=np.linspace(lo[1],hi[1],max(2,int((hi[1]-lo[1])/step)+1)+1)
    def span(y):
        X=[]
        for i in range(len(poly)):
            a,b=poly[i],poly[(i+1)%len(poly)]
            if (a[1]-y)*(b[1]-y)<=0 and a[1]!=b[1]:X.append(a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]))
        return(min(X),max(X)) if X else(0,0)
    G=[];eps=1e-4*(hi[1]-lo[1])
    for y in ys:
        a,b=span(min(max(y,lo[1]+eps),hi[1]-eps));row=[]
        for x in np.linspace(a,b,nx+1):
            if side:o,v=Vector((d*3,y,x)),Vector((-d,0,0))
            else:o,v=Vector((x,y,d*5)),Vector((0,0,-d))
            h,n,_,_=bv.ray_cast(o,v);row.append(None if h is None else (np.array(h)-np.array(v)*off,np.array(n)*(1 if np.dot(n,v)<0 else -1)))
        G.append(row)
    T=[];NN=[]
    for i in range(len(G)-1):
        for j in range(nx):
            q=[G[i][j],G[i][j+1],G[i+1][j+1],G[i+1][j]]
            if any(k is None for k in q):continue
            pts=[k[0] for k in q];ax=0 if side else 2
            if max(p[ax] for p in pts)-min(p[ax] for p in pts)>.25:continue
            for t in((0,1,2),(0,2,3)):T.append([pts[k] for k in t]);NN.append([q[k][1] for k in t])
    if not T:return np.zeros((0,3,3)),np.zeros((0,3,3))
    P,N=np.array(T),np.array(NN);w=np.array([d,0,0.]) if side else np.array([0,0,float(d)]);bad=(flatN(P)[:,0]@w)<0;P[bad]=P[bad][:,::-1];N[bad]=N[bad][:,::-1];return P,N
def edge(bv,poly,d,r,off=0,side=False,n=6): # raised trim line that follows an outline
    pts=[]
    for i in range(len(poly)):
        a,b=np.array(poly[i],float),np.array(poly[(i+1)%len(poly)],float)
        for s in np.linspace(0,1,max(2,int(np.linalg.norm(b-a)/.05)),endpoint=False):
            q=a+(b-a)*s;o,v=(Vector((d*3,q[1],q[0])),Vector((-d,0,0))) if side else (Vector((q[0],q[1],d*5)),Vector((0,0,-d)))
            h=bv.ray_cast(o,v)[0]
            if h is not None:pts.append(np.array(h)-np.array(v)*off)
    return tube(pts+pts[:1],r,n)
M2=lambda poly:[(-x,y) for x,y in poly]
def matmap(n,t):
    c=CFG[t]
    if n.startswith('Paint 1'):return'paint',(1,1,1,.4,0,0)
    if n.startswith('Paint 2'):return'misc',CARB if t!=2 else(.022,.022,.023,.62,0,0)
    if n=='Glass':return'glass',(.02,.025,.028,.04,0,0)
    if n=='Mirror':return'misc',(.8,.82,.85,.03,1,0)
    if n=='Headlight':return'misc',(.8,.85,.9,.1,0,HEAD)
    if n=='Brakelight':return'misc',(.25,.004,.004,.12,0,TAIL)
    if n=='Signallight':return'misc',(.4,.12,.01,.15,0,SIG)
    if n=='Mechanical':return'misc',(.03,.03,.032,.6,.4,0)
    if n=='Interior 1':return'misc',(.022,.021,.021,.8,0,0)
    if n=='Interior 2':return'misc',(.05,.048,.046,.75,0,0)
    if n.startswith('Interior 3'):return'misc',(*c['accent'],.6,0,0)
    if n=='Dashboard':return'misc',(.02,.02,.02,.3,0,DASH)
    if n=='Hardware':return'misc',CHR
    if n=='Disc':return'misc',(.42,.42,.43,.3,.95,DISC)
    if n=='Brake':return'misc',(*c['cal'],.35,.2,0)
    if n=='Rim1':return'misc',(.35,.36,.38,.22,1,0)
    if n=='Rim2':return'misc',c['rim']
    if n=='Tireside':return'misc',RUB
    if n=='Tiretread':return'misc',(.014,.014,.015,.92,0,TREAD)
    return'misc',BLK
def rim(t,lod): # original wheels for the coupe and the off-roader
    c=CFG[t]['rim'];o=[];n=40 if lod==0 else 18
    o.append((*lathe([(.262,-.125),(.285,-.13),(.303,-.128),(.303,-.118),(.283,-.105),(.272,-.05),(.268,.06),(.283,.112),(.303,.124),(.305,.134),(.298,.14),(.285,.137),(.277,.115),(.262,.06),(.258,-.04),(.262,-.125)],n),c))
    k=10 if t==0 else 6;hw=(.0125,.0105) if t==0 else (.036,.026);seg=5 if lod==0 else 2
    for i in range(k):
        for tw in((-.09,.09) if t==0 else (0,)):
            a0=i/k*2*math.pi;R=[];
            for s in np.linspace(0,1,seg+1):
                r=.045+s*.232;a=a0+tw*(s if t==0 else 0);x=.098+.03*math.sin(s*math.pi*.5)-.0*s if t==0 else .085+.045*s**.6;w=hw[0]+(hw[1]-hw[0])*s if t==0 else hw[0]*(1-.35*math.sin(s*math.pi));dp=.034
                er=np.array([0,math.cos(a),math.sin(a)]);et=np.array([0,-math.sin(a),math.cos(a)]);ex=np.array([1.,0,0]);p=er*r+ex*x;b=min(w*.45,.009)
                R.append([p-et*w-ex*dp,p-et*w-ex*b,p-et*(w-b),p+et*(w-b),p+et*w-ex*b,p+et*w-ex*dp])
            T=[]
            for q in range(seg):
                for j in range(5):A,B,C,D=R[q][j],R[q][j+1],R[q+1][j+1],R[q+1][j];T+=[[A,B,C],[A,C,D]]
            T=np.array(T);N=flatN(T);cen=np.array([.06,math.cos(a0)*.16,math.sin(a0)*.16]);bad=((T.mean(1)-cen)*N[:,0]).sum(1)<0;T[bad]=T[bad][:,::-1];N=flatN(T);o.append((T,N,c))
    o.append((*lathe([(.0,.125),(.03,.124),(.036,.116),(.05,.112),(.072,.1),(.078,.05)],20 if lod==0 else 10),c))
    if lod==0:
        for i in range(5):
            a=i/5*2*math.pi;P,N=lathe([(0,.012),(.007,.011),(.009,0)],6);o.append((P+[.105,.054*math.cos(a),.054*math.sin(a)],N,STEEL))
        if t==2:
            for i in range(18):a=i/18*2*math.pi;P,N=lathe([(0,.009),(.006,.008),(.007,0)],6);o.append((P+[.139,.292*math.cos(a),.292*math.sin(a)],N,CHR))
    return o
def extras(t,B,bv,lod):
    m=lambda g:B.add('misc',*g[0:2],g[2]);A=lambda PN,mt:B.add('misc',PN[0],PN[1],mt);st=.035 if lod==0 else .12
    def pr(poly,d,off,mt,both=False,side=False):
        A(proj(bv,poly,d,off,st,side),mt)
        if both:A(proj(bv,M2(poly) if not side else poly,d if not side else -d,off,st,side),mt)
    def ed(poly,d,r,mt,both=False,off=0,side=False):
        if lod:return
        A(edge(bv,poly,d,r,off,side),mt)
        if both:A(edge(bv,M2(poly) if not side else poly,d if not side else -d,r,off,side),mt)
    def ex(x,y,z,r,l=.16,ov=1):
        for s in(-1,1):
            P,N=lathe([(r*.82,l*.9),(r*.84,0),(r*.9,-.012),(r,-.008),(r*1.02,.012),(r*.98,l)],24 if lod==0 else 10,'z');P=P*[ov,1,1];A((P+[s*x,y,z],N),CHR if t!=1 else(.32,.27,.24,.2,1,0))
            P,N=lathe([(0,.05),(r*.83,.05)],16 if lod==0 else 8,'z');P=P*[ov,1,1];N=np.tile([0,0,-1.],(len(P),3,1));bad=flatN(P)[:,0,2]>0;P[bad]=P[bad][:,::-1];A((P+[s*x,y,z],N),(.003,.003,.003,.9,0,0))
    def plate(y,d):
        q=[(-.235,y-.055),(.235,y-.055),(.235,y+.055),(-.235,y+.055)];z=max((proj(bv,q,d,.012,.1)[0][...,2]*d).max(),0)*d;P,N=box(.48,.115,.014,.004);A((P+[0,y,z],N),(.62,.62,.58,.5,0,PLATE if d<0 else 0))
    if t==0:
        g=[(-.44,.30),(.44,.30),(.54,.40),(.47,.565),(-.47,.565),(-.54,.40)];pr(g,1,.006,HOLE);ed(g,1,.011,CHR,off=.008)
        for y in np.linspace(.335,.535,5 if lod==0 else 0):
            w=np.interp(y,[.30,.40,.565],[.42,.52,.45]);q=[(-w,y-.007),(w,y-.007),(w,y+.007),(-w,y+.007)];pr(q,1,.022,STEEL)
        s=[(.60,.20),(.80,.24),(.80,.40),(.68,.36)];pr(s,1,.006,HOLE,True);ed(s,1,.006,SAT,True,.006)
        h=[(.50,.60),(.74,.60),(.80,.66),(.76,.705),(.54,.69)];pr(h,1,.007,(.01,.011,.013,.05,.3,0),True);ed(h,1,.005,CHR,True,.006)
        for x in(.585,.685):
            c=[(x+.036*math.cos(a),.65+.030*math.sin(a)) for a in np.arange(12)/12*2*math.pi];pr(c,1,.012,(.8,.85,.9,.05,0,HEAD),True);ed(c,1,.004,CHR,True,.012)
        pr([(.52,.603),(.755,.603),(.76,.615),(.525,.615)],1,.013,(.8,.85,.9,.1,0,LEDW),True)
        q=[(-.70,.765),(.70,.765),(.73,.80),(.69,.83),(-.69,.83),(-.73,.80)];pr(q,-1,.006,(.02,.003,.003,.08,0,0));pr([(-.685,.788),(.685,.788),(.70,.80),(.685,.812),(-.685,.812),(-.70,.80)],-1,.013,(.25,.004,.004,.12,0,TAIL));ed(q,-1,.005,SAT,off=.006)
        d=[(-.62,.21),(.62,.21),(.70,.36),(-.70,.36)];pr(d,-1,.006,CARB)
        for x in(-.24,-.08,.08,.24):P,N=box(.016,.13,.2,.004);A((P+[x,.225,-1.93],N),CARB)
        for x in(.44,.57):ex(x,.285,-2.035,.046)
        plate(.60,-1)
        pts=np.linspace(-.64,.64,13);P,N=[],[]
        L=[]
        for x in pts:
            h_=bv.ray_cast(Vector((x,3,-1.80)),Vector((0,-1,0)))[0];L.append((x,(h_[1] if h_ else .98)))
        for (x0,y0),(x1,y1) in zip(L,L[1:]):
            a=[(x0,y0-.01,-1.62),(x0,y0+.052,-1.90),(x0,y0+.02,-1.915),(x0,y0-.04,-1.86)];b=[(x1,y1-.01,-1.62),(x1,y1+.052,-1.90),(x1,y1+.02,-1.915),(x1,y1-.04,-1.86)]
            for i in range(3):P+=[[a[i],b[i],b[i+1]],[a[i],b[i+1],a[i+1]]]
        P=np.array(P,float);f=flatN(P);bad=((P.mean(1)-[0,.93,-1.80])*f[:,0]*[0,1,1]).sum(1)<0;P[bad]=P[bad][:,::-1];B.add('paint',P,flatN(P),(1,1,1,.4,0,0))
        P,N=box(1.36,.022,.20,.008);A((P+[0,.135,2.06],N),CARB)
        pr([(-.75,.40),(-.55,.36),(-.52,.40),(-.72,.45)],1,.01,CARB,False,True);pr([(-.75,.40),(-.55,.36),(-.52,.40),(-.72,.45)],-1,.01,CARB,False,True)
    if t==1:
        g=[(-.40,.19),(.40,.19),(.50,.30),(-.50,.30)];pr(g,1,.006,HOLE);ed(g,1,.006,CARB,off=.006)
        s=[(.56,.22),(.86,.30),(.80,.45),(.60,.36)];pr(s,1,.006,HOLE,True);ed(s,1,.007,CARB,True,.007)
        pr([(.60,.375),(.80,.465),(.80,.478),(.60,.388)],1,.012,(.8,.85,.9,.1,0,LEDW),True)
        P,N=box(1.55,.02,.26,.008);A((P+[0,.105,2.12],N),CARB)
        for s_ in(-1,1):P,N=box(.018,.12,.24,.006);A((P+[s_*.80,.16,2.0],N),CARB)
        q=[(-.84,.735),(-.60,.70),(.60,.70),(.84,.735),(.84,.76),(.60,.728),(-.60,.728),(-.84,.76)]
        for seg in([(-.84,.735),(-.60,.70),(-.60,.728),(-.84,.762)],[(-.605,.70),(.605,.70),(.605,.728),(-.605,.728)],[(.60,.70),(.84,.735),(.84,.762),(.60,.728)]):pr(seg,-1,.008,(.25,.004,.004,.12,0,TAIL))
        v=[(-.60,.44),(.60,.44),(.72,.60),(-.72,.60)];pr(v,-1,.006,HOLE);ed(v,-1,.007,CARB,off=.006)
        for x in(-.45,-.27,-.09,.09,.27,.45):P,N=box(.016,.17,.30,.004);A((P+[x,.19,-1.90],N),CARB)
        P,N=box(1.3,.02,.34,.006);P,N=rot(P,N,rx=.16,at=(0,.125,-1.86));A((P,N),CARB)
        ex(.115,.385,-2.03,.058,.2);plate(.515,-1)
        # rear wing: aerofoil blade on swan-neck struts
        prf=np.array([(0,0),(.03,.022),(.10,.034),(.20,.024),(.31,-.004),(.20,.004),(.10,.006),(.03,-.006)]);xs=np.linspace(-.86,.86,13);Pg=[]
        for x in xs:
            w=1-.18*(abs(x)/.86)**3;Pg.append([(x,1.285+q[1]*1.05-.03*(x/.86)**2+(q[0]*.16),-1.62-q[0]*w) for q in prf])
        T=[]
        for a,b in zip(Pg,Pg[1:]):
            for i in range(8):j=(i+1)%8;T+=[[a[i],b[i],b[j]],[a[i],b[j],a[j]]]
        T=np.array(T,float);f=flatN(T);c=np.stack([T.mean(1)[:,0],np.full(len(T),1.30),np.full(len(T),-1.76)],1);bad=((T.mean(1)-c)*f[:,0]).sum(1)<0;T[bad]=T[bad][:,::-1];A((T,flatN(T)),CARB)
        for s_ in(-1,1):
            P,N=box(.018,.18,.36,.006);A((P+[s_*.865,1.28,-1.78],N),CARB)
            P,N=box(.022,.40,.13,.006);P,N=rot(P,N,rx=.32,at=(s_*.42,1.09,-1.60));A((P,N),CARB)
    if t==2:
        g=[(-.52,.56),(.52,.56),(.58,.66),(.55,.835),(-.55,.835),(-.58,.66)];pr(g,1,.008,HOLE);ed(g,1,.016,SAT,off=.012)
        for x in(np.linspace(-.44,.44,9) if lod==0 else []):q=[(x-.014,.575),(x+.014,.575),(x+.014,.82),(x-.014,.82)];pr(q,1,.028,SAT)
        h=[(.62,.68),(.90,.70),(.92,.84),(.64,.83)];pr(h,1,.009,(.01,.011,.013,.05,.3,0),True);ed(h,1,.009,SAT,True,.01)
        for x in(.695,.82):q=[(x-.045,.725),(x+.045,.728),(x+.045,.80),(x-.045,.797)];pr(q,1,.016,(.8,.85,.9,.05,0,HEAD),True)
        pr([(.63,.688),(.905,.707),(.905,.72),(.63,.70)],1,.016,(.8,.85,.9,.1,0,LEDW),True)
        P,N=box(1.05,.03,.42,.012);P,N=rot(P,N,rx=-.55,at=(0,.33,2.08));A((P,N),STEEL)
        for s_ in(-1,1):
            A(tube([(s_*.40,.36,2.18),(s_*.40,.46,2.34),(s_*.40,.60,2.40),(s_*.36,.72,2.38)],.028,10),SAT)
            P,N=lathe([(0,.03),(.05,.028),(.062,.01),(.062,-.05)],20 if lod==0 else 8,'z');A((P+[s_*.22,.60,2.43],N),(.8,.85,.9,.05,0,HEAD))
            A(tube([(s_*.98,.34,-.86),(s_*1.03,.33,-.6),(s_*1.03,.33,.6),(s_*.98,.34,.86)],.042,10),SAT)
            rf=[bv.ray_cast(Vector((s_*.55,4,z)),Vector((0,-1,0)))[0] for z in(.10,-.35,-.8,-1.15)];A(tube([(s_*.55,h_[1]+(.05 if 0<i<3 else .02),h_[2]) for i,h_ in enumerate(rf) if h_],.02,8),SAT)
            pr([(.70,.98),(.86,.94),(.88,1.12),(.74,1.16)],-1,.01,(.02,.003,.003,.08,0,0),s_>0) if s_>0 else None
        A(tube([(-.40,.60,2.40),(.40,.60,2.40)],.028,10),SAT);A(tube([(-.36,.72,2.38),(.36,.72,2.38)],.028,10),SAT)
        top=bv.ray_cast(Vector((0,4,.12)),Vector((0,-1,0)))[0][1]
        P,N=box(1.04,.075,.075,.012);A((P+[0,top+.075,.12],N),BLK)
        for x in np.linspace(-.44,.44,8):P,N=box(.10,.05,.012,.004);A((P+[x,top+.075,.158],N),(.8,.85,.9,.05,0,HEAD))
        for z in(-.30,-.62,-.94):
            h_=bv.ray_cast(Vector((0,4,z)),Vector((0,-1,0)))[0];P,N=box(1.08,.022,.05,.006);A((P+[0,h_[1]+.055,z],N),SAT)
        q=[(.60,.80),(.86,.80),(.88,.98),(.62,.98)];pr(q,-1,.01,(.02,.003,.003,.08,0,0),True);ed(q,-1,.008,SAT,True,.01)
        pr([(.625,.90),(.855,.90),(.86,.955),(.63,.955)],-1,.018,(.25,.004,.004,.12,0,TAIL),True);pr([(.625,.82),(.75,.82),(.75,.88),(.625,.88)],-1,.018,(.4,.12,.01,.15,0,SIG),True)
        pr([(-.56,.925),(.56,.925),(.56,.945),(-.56,.945)],-1,.014,(.25,.004,.004,.12,0,TAIL))
        q=[(-.70,.42),(.70,.42),(.78,.62),(-.78,.62)];pr(q,-1,.008,(.022,.022,.023,.62,0,0));P,N=box(.95,.03,.32,.012);P,N=rot(P,N,rx=.5,at=(0,.34,-2.02));A((P,N),STEEL)
        ex(.58,.44,-2.12,.05,.2,1.35);plate(.76,-1)
def ao(P,N,occ,n=20,L=.55,fl=0.):
    g=np.random.default_rng(1);out=np.empty(len(P));gold=math.pi*(3-math.sqrt(5));D=[]
    for i in range(n):z=math.sqrt((i+.5)/n);r=math.sqrt(1-z*z);D.append((r*math.cos(i*gold),r*math.sin(i*gold),z))
    D=np.array(D);h=np.where(np.abs(N[:,:1])<.8,[[1.,0,0]],[[0,1.,0]]);a=np.cross(N,h);a/=np.linalg.norm(a,axis=1,keepdims=True);b=np.cross(N,a)
    for i in range(len(P)):
        o=Vector(P[i]+N[i]*.004);s=0;W=D[:,:1]*a[i]+D[:,1:2]*b[i]+D[:,2:]*N[i]
        for d in W:
            if o[1]-fl+d[1]*L<0 and d[1]<0:s+=.35*(1-(-(o[1]-fl)/d[1])/L);continue
            q=occ.ray_cast(o,Vector(d),L)[3]
            if q is not None:s+=1-.6*q/L
        out[i]=1-s/n
    return np.clip(out,0,1)
def weld(L):
    P=np.concatenate([a[0].reshape(-1,3) for a in L]);N=np.concatenate([a[1].reshape(-1,3) for a in L]);M=np.concatenate([np.repeat(a[2],3,0) for a in L]);N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-12
    K=np.concatenate([np.round(P*2e4),np.round(N*50),np.round(M*255)],1).astype('i4');_,f,inv=np.unique(K,axis=0,return_index=True,return_inverse=True);inv=inv.ravel()
    seen=np.full(len(f),-1);order=[];idx=np.empty(len(inv),'i4')
    for i,v in enumerate(inv):
        if seen[v]<0:seen[v]=len(order);order.append(f[v])
        idx[i]=seen[v]
    t=idx.reshape(-1,3);t=t[(t[:,0]!=t[:,1])&(t[:,1]!=t[:,2])&(t[:,0]!=t[:,2])];o=np.array(order);return P[o],N[o],M[o],t.ravel()
def enc(a): # delta + byte planes, so deflate packs it well
    a=np.asarray(a);d=np.diff(a,prepend=a[:1]*0) if a.dtype!=np.uint8 else np.diff(a,prepend=a[:1]*0)
    return d.tobytes() if d.itemsize==1 else d.view('u1').reshape(len(d),d.itemsize).T.tobytes()
def pack(blob,pal,L,A,fl=0.):
    P,N,M,I=weld(L);v=np.ones(len(P)) if A is None else ao(P,N,A,fl=fl)
    q=np.round(P*8000).astype('<i2');n=np.round(N*127).astype('i1').view('u1');mi=[]
    for m in np.round(M,4).tolist():
        m=tuple(m)
        if m not in pal:pal[m]=len(pal)
        mi.append(pal[m])
    off=len(blob)
    for a in q.T:blob.extend(enc(a))
    for a in n.T:blob.extend(enc(a.copy()))
    blob.extend(enc(np.array(mi,'u1')));blob.extend(enc(np.round(v*63).astype('u1')*4))
    d=np.diff(I.astype('<i4'),prepend=0).astype('<i4');z=((d<<1)^(d>>31)).astype('<u4').view('u1').reshape(-1,4)
    for k in(0,1,2):blob.extend(z[:,k].tobytes())
    return[off,len(P),len(I)]
def make(t):
    blob=bytearray();pal={}
    c=CFG[t];car={'name':c['name'],'r':c['r'],'lod':[]}
    for lod in(0,1):
        B=Part();W=Part();CL=Part();ST=Part();bodytri=[]
        for name,g,mats,P,N,mi in base[lod]:
            if g!='wheel':P=np.stack([P[...,0],P[...,2],-P[...,1]-.09],-1).astype(float);N=np.stack([N[...,0],N[...,2],-N[...,1]],-1).astype(float)
            else:P=np.stack([P[...,0],P[...,2],-P[...,1]],-1).astype(float);N=np.stack([N[...,0],N[...,2],-N[...,1]],-1).astype(float)
            if t!=1 and name=='BodyHeadlights':continue
            if t==2 and name.startswith(('BodyTaillights','BodyTurnsignals')) and 'Panels' not in name:continue
            for k,mn in enumerate(mats):
                s=mi==k
                if not s.any():continue
                grp,mt=matmap(mn,t);p,n=P[s],N[s]
                if g=='wheel':
                    if 'Rim' in name and t!=1:continue
                    sc=c['r']/.384;p=p*[c['rw'],sc,sc];(CL if 'Pad' in name else W).add('misc',p,n,mt);continue
                n=warpN(t,p,n);p=warp(t,p)
                if lod and grp=='glass':grp='misc'
                (ST if g=='steer' else B).add(grp,p,n,mt)
                if g=='body' and name.startswith('Body') and grp in('paint','misc'):bodytri.append(p)
        bt=np.concatenate(bodytri);bv=BVHTree.FromPolygons([tuple(v) for v in bt.reshape(-1,3)],[(3*i,3*i+1,3*i+2) for i in range(len(bt))])
        extras(t,B,bv,lod)
        if t!=1:
            for P,N,mt in rim(t,lod):sc=c['r']/.384;W.add('misc',P*[c['rw'],sc,sc],N,mt)
        occL=[x[0] for g in('paint','misc') for x in B.b[g]];ot=np.concatenate(occL);occ=BVHTree.FromPolygons([tuple(v) for v in ot.reshape(-1,3)],[(3*i,3*i+1,3*i+2) for i in range(len(ot))])
        wt=np.concatenate([x[0] for x in W.b['misc']]);wo=BVHTree.FromPolygons([tuple(v) for v in wt.reshape(-1,3)],[(3*i,3*i+1,3*i+2) for i in range(len(wt))])
        L={'paint':pack(blob,pal,B.b['paint'],occ),'misc':pack(blob,pal,B.b['misc'],occ),'wheel':pack(blob,pal,W.b['misc'],wo,-c['r']),'cal':pack(blob,pal,CL.b['misc'],None)}
        if lod==0:
            L['glass']=pack(blob,pal,B.b['glass'],None);sp=np.concatenate([x[0] for x in ST.b['misc']]).reshape(-1,3);car['steer']=[round(float(v),3) for v in sp.mean(0)]
            ST.b['misc']=[(P-np.array(car['steer']),N,m) for P,N,m in ST.b['misc']];L['steer']=pack(blob,pal,ST.b['misc'],None)
            ap=np.concatenate([x[0] for x in B.b['paint']]).reshape(-1,3);car['lo'],car['hi']=[[round(float(v),3) for v in f(0)] for f in(ap.min,ap.max)]
            h=bv.ray_cast(Vector((0,4,-.1)),Vector((0,-1,0)))[0];car['top']=round(h[1],3)
        car['lod'].append(L);print(c['name'],'lod',lod,{k:v[2]//3 for k,v in L.items()},'full',sum(v[2]//3*(4 if k in('wheel','cal') else 1) for k,v in L.items()))
    q=np.array([[0,.38,AF],[0,.38,AR]]);w=warp(t,q);tx=np.array([[.98,.4,AF],[.98,.4,AR]]);ww=warp(t,tx);car['ax']=[round(float(v),3) for v in w[:,2]];car['tx']=[round(float(v),3) for v in ww[:,0]];print(car['lo'],car['hi'],car['top'],car['ax'],car['tx'],car['steer'])
    s0=sp-sp.mean(0);ax=np.linalg.svd(s0,full_matrices=False)[2][2];car['sax']=[round(float(v),3) for v in ax*np.sign(ax[2])];car['pal']=[[round(x,4) for x in m] for m in pal];return car,bytes(blob)
if __name__=='__main__':
    import multiprocessing as mp
    with mp.get_context('fork').Pool(3) as p:R=p.map(make,(0,1,2))
    blob=b'';meta=[]
    for c,b in R:c['at']=len(blob);blob+=b;meta.append(c)
    z=base64.b64encode(zlib.compress(bytes(blob),9)).decode();open(OUT,'w').write("// Generated by tools/build_cars.sh. Do not edit by hand.\n// Based on \"Car Concept\" (c) 2024 Darmstadt Graphics Group GmbH, by Eric Chadwick, from a CC0 model by Unity Fan. CC BY 4.0, changed. See CREDITS.md.\nwindow.CARS3D="+json.dumps({'cars':meta,'data':z})+";\n");print(len(blob)//1024,'KB raw',len(z)//1024,'KB file')
