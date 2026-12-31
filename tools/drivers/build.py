import sys,json,math,numpy as np,bpy,bmesh
from mathutils import Vector,Matrix
sys.path.insert(0,'.')
import types;sys.modules.setdefault('cv2',types.ModuleType('cv2'))
from mh import *;from headuv import *
who=sys.argv[1];CF=json.load(open('cfg.json'))[who];z=np.load(who+'_fit.npz');V=z['V'];L=z['L'];_,UV,F=load();V0=np.load(who+'_V0.npy')
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;GY=-8.42
q=V[:,1]>9.0;V[q,1]+=.05*np.clip(1-(V[q,0]/.78)**2-((V[q,2]-.4)/1.05)**2,0,1)*np.clip((V[q,1]-9.0)/.7,0,1)
sm0=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1));cx=np.abs(V[:,0])<1.3
nk=sm0(6.9,7.35,V[:,1])*sm0(8.05,7.75,V[:,1])*cx;V[:,0]*=1-(1-CF['neck'])*nk # slimmer neck
jw=sm0(7.7,7.95,V[:,1])*sm0(8.55,8.2,V[:,1])*sm0(.3,.6,np.abs(V[:,0]))*cx;V[:,0]*=1+CF['jaw']*jw
toB=lambda P:np.stack([P[...,0]*.1,-P[...,2]*.1,(P[...,1]-GY)*.1],-1) # metres, z up, facing -y
# --- skeleton: 163 bones cut down to the ones a driver needs
sk=json.load(open(D+'rigs/default.mhskel'));J={k:V[v].mean(0) for k,v in sk['joints'].items()};BN=sk['bones']
KEEP={'root':'hips','spine04':'spine','spine02':'chest','neck01':'neck','head':'head'}
for s in'LR':
    KEEP.update({f'clavicle.{s}':f'shoulder.{s}',f'upperarm01.{s}':f'arm.{s}',f'lowerarm01.{s}':f'forearm.{s}',f'wrist.{s}':f'hand.{s}',f'upperleg01.{s}':f'thigh.{s}',f'lowerleg01.{s}':f'shin.{s}',f'foot.{s}':f'foot.{s}',f'finger1-1.{s}':f'thumb1.{s}',f'finger1-2.{s}':f'thumb2.{s}'})
    for n,m in((2,'index'),(3,'mid'),(4,'ring'),(5,'pinky')):
        for j in(1,2):KEEP[f'finger{n}-{j}.{s}']=f'{m}{j}.{s}'
def anc(b):
    while b not in KEEP:b=BN[b]['parent']
    return b
TAIL={'root':'spine04','spine04':'spine02','spine02':'neck01','neck01':'head'}
for s in'LR':TAIL.update({f'clavicle.{s}':f'upperarm01.{s}',f'upperarm01.{s}':f'lowerarm01.{s}',f'lowerarm01.{s}':f'wrist.{s}',f'upperleg01.{s}':f'lowerleg01.{s}',f'lowerleg01.{s}':f'foot.{s}',f'wrist.{s}':f'finger3-1.{s}'})
arm=bpy.data.objects.new('rig',bpy.data.armatures.new('rig'));S.collection.objects.link(arm);bpy.context.view_layer.objects.active=arm;bpy.ops.object.mode_set(mode='EDIT')
hd=lambda b:Vector(toB(J[BN[b]['head']]));EB={}
for b,n in KEEP.items():
    e=arm.data.edit_bones.new(n);e.head=hd(b);t=hd(TAIL[b]) if b in TAIL else Vector(toB(J[BN[b]['tail']]));e.tail=t if (t-e.head).length>.01 else e.head+Vector((0,0,.05));EB[b]=e
for b in KEEP:
    if BN[b]['parent']:EB[b].parent=EB[anc(BN[b]['parent'])]
bpy.ops.object.mode_set(mode='OBJECT')
WT=[{} for _ in V]
for b,l in json.load(open(D+'rigs/default_weights.mhw'))['weights'].items():
    n=KEEP[anc(b)]
    for i,w in l:WT[i][n]=WT[i].get(n,0)+w
names=sorted(set(KEEP.values()))
# --- materials
def mat(n,img=None,col=(1,1,1),rough=.6,spec=.4,sss=0,bump=0,metal=0):
    m=bpy.data.materials.new(n);m.use_nodes=True;nt=m.node_tree;p=nt.nodes['Principled BSDF'];p.inputs['Roughness'].default_value=rough;p.inputs['Specular IOR Level'].default_value=spec;p.inputs['Metallic'].default_value=metal
    p.inputs['Base Color'].default_value=(*col,1)
    if img:
        t=nt.nodes.new('ShaderNodeTexImage');t.image=bpy.data.images.load(sys.path[0] and __import__('os').path.abspath(img));nt.links.new(t.outputs[0],p.inputs['Base Color'])
        if bump:b=nt.nodes.new('ShaderNodeBump');b.inputs['Strength'].default_value=bump;b.inputs['Distance'].default_value=.004;nt.links.new(t.outputs[0],b.inputs['Height']);nt.links.new(b.outputs[0],p.inputs['Normal'])
    if sss:p.inputs['Subsurface Weight'].default_value=sss;p.inputs['Subsurface Radius'].default_value=(.01,.004,.002)
    return m
skinM=mat('skin',who+'_skin.png',rough=.56,spec=.4,sss=.08,bump=.12);hairM=mat('hair',who+'_skin.png',rough=.9,spec=.12,bump=.5);eyeM=mat('eye','eye.png',rough=.06,spec=.6);clothM=mat('cloth',who+'_cloth.png',rough=.82,spec=.2,bump=.18)
def make(name,P,Q,m,uv,sel=None,cuts=(),smooth=0,solid=0,shape=None):
    """P points (mesh units), Q quads into P, uv(corner points, corner ids) -> uvs"""
    ids=np.unique(Q);r=np.full(len(P),-1);r[ids]=np.arange(len(ids));bm=bmesh.new();dl=bm.verts.layers.deform.new();vs=[]
    if shape is not None:ly=bm.verts.layers.shape.new('Basis');lk=bm.verts.layers.shape.new('blink');dl=bm.verts.layers.deform.active
    for i,p in zip(ids,toB(P[ids])):
        v=bm.verts.new(p)
        for n,w in WT[i%len(WT)].items():
            if w>.001:v[dl][names.index(n)]=w
        vs.append(v)
    if shape is not None:
        for v,i in zip(vs,ids):v[ly]=v.co.copy();v[lk]=Vector(toB(P[i]+shape[i]))
    for q in Q:
        c=[vs[k] for k in dict.fromkeys(r[q])]
        if len(c)>2:
            try:bm.faces.new(c).smooth=True
            except ValueError:pass
    for co,no in cuts: # keep the side the normal points away from
        bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=Vector(toB(np.array(co,float))),plane_no=Vector((no[0],-no[2],no[1])),clear_outer=True)
    if smooth:
        for _ in range(smooth):
            bmesh.ops.smooth_vert(bm,verts=[v for v in bm.verts if not v.is_boundary],factor=.5,use_axis_x=True,use_axis_y=True,use_axis_z=True)
    u=bm.loops.layers.uv.new('uv')
    for f in bm.faces:
        pts=np.array([[l.vert.co.x*10,l.vert.co.z*10+GY,-l.vert.co.y*10] for l in f.loops]);nn=f.normal
        for l,t in zip(f.loops,uv(pts,(nn.x,nn.z,-nn.y))):l[u].uv=t
    me=bpy.data.meshes.new(name);bm.normal_update();bm.to_mesh(me);bm.free();o=bpy.data.objects.new(name,me);S.collection.objects.link(o);me.materials.append(m)
    for n in names:o.vertex_groups.new(name=n)
    if solid:s=o.modifiers.new('s','SOLIDIFY');s.thickness=solid;s.offset=-1
    a=o.modifiers.new('a','ARMATURE');a.object=arm;o.parent=arm;return o
def uvH(p,n):
    u=huv(p);
    if np.ptp(u[:,0])>.5:u[:,0]=np.where(u[:,0]<.5,u[:,0]+1,u[:,0])
    return u
AX=np.array([[1.95,6.34,.22],[3.69,4.35,.2],[5.3,2.8,2.5]])
def uvC(p,n): # front, back and two sleeves each get their own part of the cloth picture
    c=p.mean(0)
    if abs(c[0])>2.05 and c[1]>1.9:
        x=np.abs(p[:,0]);a=np.stack([np.interp(x,AX[:,0],AX[:,k]) for k in(1,2)],1);d=np.degrees(np.arctan2(p[:,2]-a[:,1],p[:,1]-a[:,0]))/360+.5
        if np.ptp(d)>.5:d=np.where(d<.5,d+1,d)
        return np.stack([.73+d.clip(0,1.04)*.25,np.clip((x-1.6)/3.9,0,1)*.48+(.51 if c[0]>0 else .01)],1)
    v=(p[:,1]+2.2)/9.8;u=(p[:,0]+2.6)/5.2;return np.stack([u*.42 if c[2]>.05 else .43+u*.29,v],1)
def uvHand(p,n):return np.stack([(np.abs(p[:,0])*.12+p[:,2]*.1)%1*.9+.02,.005+.05*np.clip((p[:,1]-1.)/2.6,0,1)],1)
B=F['body'][:,:,0];cen=V[B].mean(1);N_=normals(V,tris(B))
blink=np.zeros_like(V)
for p in('eye-left-closure','eye-right-closure'):tgt(blink,'expression/units/african/'+p)
V+=CF.get('lid',0)*blink;blink*=1-CF.get('lid',0)
ea=(np.abs(V[:,0])>.80)&(V[:,1]>8.1)&(V[:,1]<9.05);V[:,0]+=np.sign(V[:,0])*np.clip((np.abs(V[:,0])-.80)*CF.get('ear',0)*5,0,CF.get('ear',0))*ea
head=make('head',V,B[(cen[:,1]>6.75)&(np.abs(cen[:,0])<1.25)],skinM,uvH,shape=blink)
hw=np.array([sum(w for n,w in d.items() if n[:4] in('hand','thum','inde','mid1','mid2','ring','pink')) for d in WT])
make('hands',V,B[(hw[B].max(1)>.25)&(np.abs(cen[:,0])>3.2)],skinM,uvHand)
# --- hair: a shell over the scalp that thins to nothing at the hairline
k=np.array(CF['line']);sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
th=np.degrees(np.arctan2(V[:,0],V[:,2]-Z0));ab=V[:,1]-np.interp(np.abs(th),k[:,0],k[:,1]);top=sm(9.2,9.75,V[:,1])
earv=(np.abs(V[:,0])>.78)&(V[:,1]<8.95);tk=CF['thick'][0]*(1-top)+CF['thick'][1]*top;rg=np.random.default_rng(4);tk=tk*(1+CF.get('bump',0)*rg.uniform(-1,1,len(V)));H=V+N_*(sm(-.02,.3,ab)*tk-.012)[:,None];ok=(ab>-.05)&~earv
make('hair',H,B[ok[B].all(1)&(cen[:,1]>7.8)],hairM,uvH)
# --- eyes
for s,(a,b,c,d),g in(('R',(33,133,159,145),'helper-r-eye'),('L',(362,263,386,374),'helper-l-eye')):
    i=np.unique(F[g][:,:,0]);r=np.ptp(V0[i][:,0])/2;c0=V[i].mean(0);k_=60/(60-1.3);mid=np.array([((L[a,0]+L[b,0])/2-450)/250/k_,(450-(L[c,1]*.5+L[d,1]*.5))/250/k_+TOP-1.25])
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=16,radius=r*.1,location=toB(c0));o=bpy.context.object;o.name='eye.'+s;bpy.ops.object.shade_smooth();me=o.data;me.materials.append(eyeM)
    aim=Vector((np.clip(mid[0]-c0[0],-.06,.06)/r,-1,np.clip(mid[1]-c0[1]+.012,-.06,.06)/r)).normalized();rx=Vector((1,0,0));rx=(rx-aim*rx.dot(aim)).normalized();up=rx.cross(aim)*-1
    if up.z<0:up=-up
    print('eye',s,'r',round(r,3),c0.round(2),mid.round(2));ul=me.uv_layers[0].data
    for l in me.loops:
        q=me.vertices[l.vertex_index].co/(r*.1);f=.5+.0;e=math.acos(max(-1,min(1,q.dot(aim))))/1.25;w=Vector((q.dot(rx),q.dot(up)));w=w.normalized() if w.length>1e-6 else w;ul[l.index].uv=(.5+w.x*min(e,1)*.5,.5+w.y*min(e,1)*.5)
    vg=o.vertex_groups.new(name='head');vg.add(range(len(me.vertices)),1,'REPLACE');m=o.modifiers.new('a','ARMATURE');m.object=arm
# --- clothes
import os;exec(open("garment.py").read())
def legs(off=.13,hem=.95): # straight trouser legs that fall onto the shoe
    P=V+TN*off*np.clip((hem-V[:,1:2])/.9,.15,1)
    for e,s_ in((1,'L'),(-1,'R')):
        a,b=J[BN['lowerleg01.'+s_]['head']],J[BN['foot.'+s_]['head']];i=np.where((P[:,0]*e>.2)&(P[:,1]<-1.2))[0];y=P[i,1];t=np.clip((a[1]-y)/(a[1]-b[1]),-.3,1.1)[:,None];ax=a+(b-a)*t;rv=P[i]-ax;rv[:,1]=0;rv[:,2]-=.04;L_=np.linalg.norm(rv,axis=1)
        R=np.interp(y,[-7.8,-5,-2.6],[.70,.70,.78]);w=np.interp(y,[-3.3,min(-1.2,hem-.3)],[1,0]);k=(1-w)+w*R/np.maximum(L_,.05);Q=ax+rv*k[:,None];Q[:,2]+=.04;Q[:,1]=y;P[i]=Q
    return P
tri=lambda x:np.abs((x%2)-1)
def uvT(p,n):return np.stack([.597+.07*tri(p[:,0]*.35+p[:,2]*.2),.45+.4*tri(p[:,1]*.11)],1)
TG=F['helper-tights'][:,:,0];TN=normals(V,tris(TG));tc=V[TG].mean(1);exec(open('wear_'+who+'.py').read())
# --- pose
P=arm.pose.bones
def rot(n,ax,deg): # turn about a world axis
    p=P[n];bpy.context.view_layer.update();M=p.matrix.copy();h=M.translation.copy();p.matrix=Matrix.Translation(h)@Matrix.Rotation(math.radians(deg),4,ax)@Matrix.Translation(-h)@M;bpy.context.view_layer.update()
for s,e in(('L',1),('R',-1)):
    rot('arm.'+s,'Y',28*e);rot('forearm.'+s,'Y',4*e);rot('forearm.'+s,'X',22);rot('thigh.'+s,'Y',5*e)
    for f in('index','mid','ring','pinky'):rot(f+'1.'+s,'Y',14*e);rot(f+'2.'+s,'Y',18*e)
n=lambda o:len(o.data.loop_triangles) if not o.data.calc_loop_triangles() else 0
tot={o.name:(o.data.calc_loop_triangles(),len(o.data.loop_triangles))[1] for o in S.objects if o.type=='MESH'};print('triangles',sum(tot.values()),tot)
bpy.ops.wm.save_as_mainfile(filepath=__import__('os').path.abspath(who+'.blend'))
