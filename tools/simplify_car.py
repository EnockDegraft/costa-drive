# Stage 1: read the licensed concept car, simplify it at two detail levels, cache plain arrays.
import bpy,sys,numpy as np,pickle
from mathutils.bvhtree import BVHTree
from mathutils import Vector
SRC,OUT=sys.argv[-2:]
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=SRC)
SKIP=('BodyWindshieldWipers','InteriorPedal','InteriorSteeringDashColumn','InteriorHardware','Engine','License Plate','InteriorSteeringEmblem','InteriorFloormats','Axles','InteriorDoorL06','InteriorDoorR06')
def tris(me):
    me.calc_loop_triangles();n=len(me.loop_triangles);L=np.empty(n*3,'i');me.loop_triangles.foreach_get('loops',L)
    vi=np.empty(len(me.loops),'i');me.loops.foreach_get('vertex_index',vi);co=np.empty(len(me.vertices)*3,'f');me.vertices.foreach_get('co',co);co=co.reshape(-1,3)
    nr=np.empty(len(me.loops)*3,'f');me.corner_normals.foreach_get('vector',nr);nr=nr.reshape(-1,3);mi=np.empty(n,'i');me.loop_triangles.foreach_get('material_index',mi)
    return co[vi[L]].reshape(-1,3,3),nr[L].reshape(-1,3,3),mi
def simp(o,r):
    P,N,M=tris(o.data)
    if r>=1:return P,N,M
    bv=BVHTree.FromPolygons([tuple(map(float,p)) for p in P.reshape(-1,3)],[(3*i,3*i+1,3*i+2) for i in range(len(P))])
    m=o.modifiers.new('d','DECIMATE');m.ratio=r;m.use_collapse_triangulate=True
    # weld first, so panel surfaces simplify as one sheet
    w=o.modifiers.new('w','WELD');w.merge_threshold=1e-5;o.modifiers.move(1,0)
    ev=o.evaluated_get(bpy.context.evaluated_depsgraph_get());me=ev.to_mesh();p,n,mi=tris(me)
    fn=np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0]);fn/=np.linalg.norm(fn,axis=1,keepdims=True)+1e-12;out=n.copy()
    for t in range(len(p)):
        c=p[t].mean(0)
        for k in range(3): # carry the original smooth normals over; sample slightly inside the triangle
            q=p[t,k]*.94+c*.06;loc,_,i,d=bv.find_nearest(Vector(q))
            if i is None:continue
            a,b,cc=P[i];v0,v1,v2=b-a,cc-a,np.array(loc)-a;d00,d01,d11,d20,d21=v0@v0,v0@v1,v1@v1,v2@v0,v2@v1;de=d00*d11-d01*d01
            if abs(de)<1e-14:continue
            v=(d11*d20-d01*d21)/de;w_=(d00*d21-d01*d20)/de;nn=N[i,0]*(1-v-w_)+N[i,1]*v+N[i,2]*w_
            if nn@fn[t]>.25:out[t,k]=nn/np.linalg.norm(nn)
    ev.to_mesh_clear();o.modifiers.clear();return p,out,mi
def ratio(n,lod):
    if n.startswith('BodyPanels'):r=.32
    elif 'Interior' in n and n.startswith('Body'):r=.12
    elif n in('BodyWindshield','BodyRearwindow') or 'Window' in n:r=.3
    elif n.startswith('Body'):r=.5
    elif 'Rim' in n:r=.3
    elif 'BrakePad' in n:r=.13
    elif 'SteeringWheel' in n:r=.4
    elif 'Seats' in n:r=.22
    elif n.startswith('Interior'):r=.18
    else:r=1
    return r if lod==0 else r*.16 if r<1 else .4
res={}
for lod in(0,1):
    L=[]
    for o in list(bpy.data.objects):
        if o.type!='MESH' or o.name.startswith(SKIP):continue
        wheel=o.parent and o.parent.name.startswith('Wheel')
        if wheel and o.parent.name not in('WheelRearL','WheelFrontL'):continue
        if wheel and o.parent.name=='WheelFrontL':continue
        if lod and 'Interior' in o.name:continue
        P,N,M=simp(o,ratio(o.name,lod))
        mw=np.array(o.matrix_local if wheel else o.matrix_world);R=mw[:3,:3];P=P@R.T+mw[:3,3];N=N@np.linalg.inv(R);N/=np.linalg.norm(N,axis=2,keepdims=True)+1e-12
        if np.linalg.det(R)<0:P=P[:,::-1];N=N[:,::-1]
        L.append((o.name,'wheel' if wheel else 'steer' if 'SteeringWheel' in o.name else 'body',[m.name for m in o.data.materials],P.astype('f4'),N.astype('f4'),M))
    res[lod]=L;print('LOD',lod,sum(len(x[3]) for x in L))
    for n,g,m,P,N,M in L:
        if g!='body':print('  ',n,g,m,len(P),P.reshape(-1,3).min(0).round(3),P.reshape(-1,3).max(0).round(3))
pickle.dump(res,open(OUT,'wb'))
