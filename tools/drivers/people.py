# Builds the pedestrians for Ghana Road from the CC0 MakeHuman base mesh: posed, dressed, simplified to two levels of detail.
# usage: people.py output.js [preview folder]      (Blender's bpy module and numpy)
import sys,types,json,math,base64,numpy as np
sys.modules.setdefault('cv2',types.ModuleType('cv2'));sys.path.insert(0,'.')
from mh import *
import bpy,bmesh
_,UV,F=load();SK=json.load(open(D+'rigs/default.mhskel'));BN=SK['bones'];W=json.load(open(D+'rigs/default_weights.mhw'))['weights']
kids={};[kids.setdefault(b['parent'],[]).append(n) for n,b in BN.items()]
def under(b):return [b]+[x for k in kids.get(b,[]) for x in under(k)]
NEAR=None
def nearest():
    # clothes move with the closest point of the body
    global NEAR
    from mathutils.kdtree import KDTree
    V,_,_=load();b=np.unique(F['body'][:,:,0]);k=KDTree(len(b));[k.insert(V[i],int(i)) for i in b];k.balance();NEAR=np.arange(len(V))
    for g in('helper-tights','helper-skirt'):
        for i in np.unique(F[g][:,:,0]):NEAR[i]=k.find(V[i])[1]
def weight(names,n):
    w=np.zeros(n)
    for b in names:
        for i,v in W.get(b,[]):w[i]+=v
    if NEAR is None:nearest()
    return np.clip(w,0,1)[NEAR]
def rot(ax,a):
    ax=np.array(ax,float);ax/=np.linalg.norm(ax);c,s=math.cos(a),math.sin(a);x,y,z=ax;K=np.array([[0,-z,y],[z,0,-x],[-y,x,0]]);return np.eye(3)*c+s*K+(1-c)*np.outer(ax,ax)
def person(sex,pose,weightT):
    V,_,_=load();
    for t,w in((f'macrodetails/african-{sex}-young',1),(f'macrodetails/universal-{sex}-young-averagemuscle-{weightT}weight',1)):tgt(V,t,w)
    J={k:V[v].mean(0) for k,v in SK['joints'].items()}
    def turn(b,R):
        nonlocal V
        o=J[BN[b]['head']];w=weight(under(b),len(V))[:,None];V=V+w*((V-o)@R.T-(V-o))
        for q in under(b):
            for e in('head','tail'):
                k=BN[q][e]
                if q==b and e=='head':continue
                if k not in done:J[k]=o+R@(J[k]-o);done.add(k)
    for b,ax,deg in pose:
        done=set();turn(b,rot(ax,math.radians(deg)))
    return V,J
def tubeN(V,Q):return normals(V,tris(Q))
body=F['body'][:,:,0];tg=F['helper-tights'][:,:,0];sk=F['helper-skirt'][:,:,0];V0,_,_=load();mid=lambda Q:V0[Q].mean(1)
bc,tc,sc=mid(body),mid(tg),mid(sk)
def srgb(h):
    c=[int(h[i:i+2],16)/255 for i in(1,3,5)];return [x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c]
SKIN,SKIN2=srgb('#5b3a28'),srgb('#6b452f');HAIR=srgb('#0f0c0b')
def build(name,sex,pose,dress,load_,wt='average'):
    V,J=person(sex,pose,wt);hd_=np.where((np.abs(V0[:,0])<1.2)&(V0[:,1]>7.6)&(np.arange(len(V0))<=body.max()))[0];top=V[hd_,1].max();G=V[body].min((0,1))[1];parts=[];N=tubeN(V,body);T=tubeN(V,tg);Sn=tubeN(V,sk)
    head=(bc[:,1]>5.9)&(np.abs(bc[:,0])<1.25);hand=np.abs(bc[:,0])>5.6;fore=np.abs(bc[:,0])>3.0;foot=bc[:,1]<-7.4;shin=bc[:,1]<-3.0
    keep=head|fore|((shin if dress is True else foot));Hd=V[:,1]*0+0
    hy=V0[body].mean(1);hd=V0[body[bc[:,1]>7.4]].reshape(-1,3);t0,z0,z1=hd[:,1].max(),hd[:,2].min(),hd[:,2].max();u=(hy[:,2]-z0)/(z1-z0);h_=(t0-hy[:,1])/(t0-7.4);hairq=head&(h_<np.interp(u,[0,.42,.5,.62,.8,1],[.90,.86,.55,.42,.33,.24]))&(np.abs(hy[:,0])<1.0)
    P=V.copy();hv=np.unique(body[hairq]);P[hv]+=N[hv]*(.30 if sex=='female' else .09)
    ft=bc[:,1]<-7.4;sh=V+N*.10;parts.append((V,body[keep&~hairq&~(ft&(dress is not True))],SKIN if sex=='male' else SKIN2,2))
    if dress is not True:parts.append((sh,body[ft],srgb('#17130f'),0))
    parts.append((P,body[hairq],HAIR,0))
    if dress is not True:
        fem=sex=='female';t=(tc[:,1]>.6)&(np.abs(tc[:,0])<4.1)&(tc[:,1]<7.05);Q=V+T*(.13 if fem else .20);Q[:,0]*=1+(0 if fem else .05)*np.clip((2.5-V0[:,1])/3,0,1);parts.append((Q,tg[t],[1,1,1],1))
        l=(tc[:,1]<1.4)&(np.abs(tc[:,0])<3)&(tc[:,1]>-7.7);parts.append((V+T*np.clip((1.6-V0[:,1:2])*.12,.02,.24),tg[l],srgb(dress or '#2b303a') if isinstance(dress,str) else srgb('#2b303a'),0))
    else:
        t=(tc[:,1]>.4)&(np.abs(tc[:,0])<3.4)&(tc[:,1]<6.9);parts.append((V+T*.14,tg[t],[1,1,1],1));s_=sc[:,1]>-4.6;parts.append((V+Sn*.10,sk[s_],[.86,.8,.7],1))
    f=V0[:,1]<-7.9;P2=V.copy();parts.append((P2-np.array([0,.06,0]),body[bc[:,1]<-8.05],srgb('#2a1c14'),0))
    k=1/(top-G)*(1.76 if sex=='male' else 1.66);out=[]
    for P,Q,c,tint in parts:out.append((np.stack([P[:,0]*k,(P[:,1]-G)*k,P[:,2]*k],1),Q,c,tint))
    if load_:
        a=np.linspace(0,2*np.pi,13)[:-1];y0=1.66+.03;ring=lambda r,y:np.stack([np.cos(a)*r,np.full(12,y),np.sin(a)*r+.0],1);hx=V[hd_[np.argmax(V[hd_,1])]]*k
        R=np.concatenate([ring(.09,y0),ring(.13,y0+.03),ring(.22,y0+.05),ring(.33,y0+.2),ring(.35,y0+.2),ring(.30,y0+.17)])+np.array([hx[0],0,hx[2]]);q=[[i*12+j,(i+1)*12+j,(i+1)*12+(j+1)%12,i*12+(j+1)%12] for i in range(5) for j in range(12)];out.append((R,np.array(q),srgb('#b9bdba'),0))
        rng=np.random.default_rng(3);u=[]
        for b in range(9):
            c=np.array([hx[0]+rng.uniform(-.17,.17),y0+.2+rng.uniform(0,.07),hx[2]+rng.uniform(-.17,.17)]);oc=np.array([[1,0,0],[0,0,1],[-1,0,0],[0,0,-1],[0,1,0],[0,-1,0]])*.085+c;fq=[[0,1,4,4],[1,2,4,4],[2,3,4,4],[3,0,4,4]];out.append((oc,np.array(fq)[:,::-1],srgb(['#d8553c','#e8a020','#4c8a3a'][b%3]),0))
    return out
def simple(parts,target):
    """joins, simplifies and returns points, colours, tint flags and triangles"""
    tot=sum(len(p[1])*2 for p in parts);res=[];base=0
    for P,Q,c,tint in parts:
        bm=bmesh.new();ids=np.unique(Q);m={i:bm.verts.new(P[i]) for i in ids}
        for q in Q:
            v=[m[i] for i in dict.fromkeys(q)]
            if len(v)>2:
                try:bm.faces.new(v)
                except ValueError:pass
        me=bpy.data.meshes.new('p');bmesh.ops.triangulate(bm,faces=bm.faces[:]);bm.to_mesh(me);n=len(me.polygons);bm.free();o=bpy.data.objects.new('p',me);bpy.context.scene.collection.objects.link(o)
        r=min(1,target/tot*(2.2 if len(Q)<200 else 1))
        if n>60 and r<1:d=o.modifiers.new('d','DECIMATE');d.ratio=r
        ev=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh();p=np.array([v.co for v in ev.vertices]);t=np.array([f.vertices[:] for f in ev.polygons if len(f.vertices)==3]);res.append((p,t+base,c,tint));base+=len(p);bpy.data.objects.remove(o)
    P=np.concatenate([r[0] for r in res]);I=np.concatenate([r[1] for r in res]);C=np.concatenate([np.tile(r[2]+[r[3]/4],(len(r[0]),1)) for r in res]);return P,I,C
bpy.ops.wm.read_factory_settings(use_empty=True)
dn=lambda e,a=38:(f"upperarm01.{'L' if e>0 else 'R'}",(0,0,1),-e*a)
X=(1,0,0)
FIG=dict(man=('male',[dn(1),dn(-1),('lowerarm01.L',X,-14),('lowerarm01.R',X,-22),('upperleg01.L',(0,0,1),-3)],'#2b303a',0),
 walk=('male',[dn(1,40),dn(-1,40),('upperarm01.L',X,26),('upperarm01.R',X,-24),('lowerarm01.R',X,-28),('lowerarm01.L',X,-12),('upperleg01.L',X,-22),('upperleg01.R',X,18),('lowerleg01.R',X,16),('lowerleg01.L',X,6)],'#5a4a38',0),
 woman=('female',[dn(1,37),dn(-1,37),('lowerarm01.L',X,-55),('lowerarm01.R',X,-12)],True,0),
 lady=('female',[dn(1,37),dn(-1,37),('lowerarm01.L',X,-20),('lowerarm01.R',X,-70),('upperleg01.L',X,-10),('upperleg01.R',X,8),('lowerleg01.R',X,8)],'#26314a',0),
 load=('female',[('upperarm01.L',(0,0,1),100),('lowerarm01.L',(0,0,1),75),dn(-1,36),('lowerarm01.R',X,-10)],True,1))
out={};SHOW=[]
for n,(sex,pose,dress,ld) in FIG.items():
    parts=build(n,sex,pose,dress,ld);L=[]
    for target in(1900,420):
        P,I,C=simple(parts,target);q=np.round(P*1000).astype('<i2');L.append([base64.b64encode(q.tobytes()).decode(),base64.b64encode(np.round(np.sqrt(np.clip(C,0,1))*255).astype('u1').tobytes()).decode(),base64.b64encode(I.astype('<u2').tobytes()).decode()]);print(n,len(I),'triangles',len(P),'points')
    out[n]=L;SHOW.append((parts,simple(parts,1900)))
open(sys.argv[1],'w').write('// Pedestrians, made by tools/people.py from the CC0 MakeHuman base mesh.\nwindow.CostaPeople='+json.dumps(out,separators=(',',':'))+';\n')

if len(sys.argv)>2: # preview: front and side of every figure
    im=np.full((620,1880,3),190,np.uint8);x0=95
    for parts,(P,I,C) in SHOW:
        for view in(0,1,2):
            a=[0,math.pi/2,math.pi][view];R=np.stack([P[:,0]*math.cos(a)+P[:,2]*math.sin(a),P[:,1],-P[:,0]*math.sin(a)+P[:,2]*math.cos(a)],1);px=np.stack([x0+R[:,0]*290,600-R[:,1]*290],1);ID,B=raster(px,I,1880,620,R[:,2]);N=np.cross(R[I[:,1]]-R[I[:,0]],R[I[:,2]]-R[I[:,0]]);N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9);sh=.35+.65*np.clip(N@np.array([.4,.5,.76]),0,1);c=C[I[:,0]][:,:3]*np.where(C[I[:,0]][:,3:]==.25,np.array([.7,.12,.06]),1);col=np.clip(c*sh[:,None],0,1)**.45*255;im[ID>=0]=col[ID[ID>=0]];x0+=125
    from PIL import Image;Image.fromarray(im).save(sys.argv[2])
