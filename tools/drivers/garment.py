# One seamless garment: join the pieces, let the cloth settle on the body, then keep a light mesh and a map of the folds.
import time
from mathutils.kdtree import KDTree
kd=KDTree(len(V))
def _w(ids,Pw):
    k=KDTree(len(ids))
    for n,i in enumerate(ids):k.insert(Vector(Pw[i]),n)
    k.balance();return k
def body_collider():
    BB=F['body'][:,:,0];ids=np.unique(BB);r=np.full(len(V),-1);r[ids]=np.arange(len(ids));me=bpy.data.meshes.new('col');me.from_pydata([tuple(p) for p in toB(V[ids])],[],[tuple(r[q]) for q in BB]);o=bpy.data.objects.new('col',me);S.collection.objects.link(o);c=o.modifiers.new('c','COLLISION');o.collision.thickness_outer=.004;o.collision.cloth_friction=8;return o
def drape(name,pieces,voxel,openings,frames,tris,mt,uv,pin,post=None,hi=1024,stiff=8,round_neck=None):
    t0=time.time();vs=[];fs=[]
    for P_,Q_ in pieces:
        ids=np.unique(Q_);r=np.full(len(P_),-1);r[ids]=np.arange(len(ids))+len(vs);vs+= [tuple(p) for p in toB(P_[ids])];fs+=[tuple(dict.fromkeys(int(a) for a in r[q])) for q in Q_]
    me=bpy.data.meshes.new(name);me.from_pydata(vs,[],fs);o=bpy.data.objects.new(name,me);S.collection.objects.link(o)
    bm=bmesh.new();bm.from_mesh(me);bmesh.ops.holes_fill(bm,edges=[e for e in bm.edges if e.is_boundary],sides=0);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(me);bm.free()
    m=o.modifiers.new('r','REMESH');m.mode='VOXEL';m.voxel_size=voxel;m2=o.modifiers.new('s','SMOOTH');m2.factor=.5;m2.iterations=8
    def bake_mod():
        dg=bpy.context.evaluated_depsgraph_get();n=bpy.data.meshes.new_from_object(o.evaluated_get(dg));o.modifiers.clear();o.data=n
    bake_mod();bm=bmesh.new();bm.from_mesh(o.data)
    W=lambda v:np.array([v.x*10,v.z*10+GY,-v.y*10])
    for co,no,cond in openings: # straight cuts, so that the edges are clean
        co=np.array(co,float);no=np.array(no,float);g=[f for f in bm.faces if cond(W(f.calc_center_median()))];g=list({v for f in g for v in f.verts})+list({e for f in g for e in f.edges})+g
        bmesh.ops.bisect_plane(bm,geom=g,plane_co=Vector(toB(co)),plane_no=Vector((no[0],-no[2],no[1])))
        bmesh.ops.delete(bm,geom=[f for f in bm.faces if cond(c:=W(f.calc_center_median())) and (c-co)@no>0],context='FACES')
    # keep the biggest piece only
    seen=set();best=[]
    for v in bm.verts:
        if v in seen or not v.link_edges:continue
        st=[v];seen.add(v);c=[v]
        while st:
            a=st.pop()
            for e in a.link_edges:
                b=e.other_vert(a)
                if b not in seen:seen.add(b);st.append(b);c.append(b)
        if len(c)>len(best):best=c
    keep=set(best);bmesh.ops.delete(bm,geom=[v for v in bm.verts if v not in keep],context='VERTS')
    if round_neck: # a clean round neckline
        cz,rx,rz=round_neck;bmesh.ops.delete(bm,geom=[f for f in bm.faces if (lambda p:p[1]>6.3 and (p[0]/rx)**2+((p[2]-cz)/rz)**2<1)(W(f.calc_center_median()))],context='FACES')
        lp=[v for v in bm.verts if v.is_boundary and v.co.z*10+GY>6.3 and abs(v.co.x)<.14];P_=np.array([W(v.co) for v in lp]);a=np.arctan2(P_[:,0]/rx,(P_[:,2]-cz)/rz);A=np.stack([np.ones_like(a)]+[g(k*a) for k in(1,2,3) for g in(np.cos,np.sin)],1);y=A@np.linalg.lstsq(A,P_[:,1],rcond=None)[0]
        for v,t,h in zip(lp,a,y):v.co=Vector(toB(np.array([np.sin(t)*rx,h,cz+np.cos(t)*rz])))
        ring={v for v in lp};nb={w for v in lp for e in v.link_edges for w in e.verts}-ring;nb|={w for v in nb for e in v.link_edges for w in e.verts}-ring
        for _ in range(6):bmesh.ops.smooth_vert(bm,verts=list(nb),factor=.5,use_axis_x=True,use_axis_y=True,use_axis_z=True)
    bm.to_mesh(o.data);bm.free()
    if frames:
        g=o.vertex_groups.new(name='pin')
        for v in o.data.vertices:
            w=pin(W(v.co))
            if w>0:g.add([v.index],w,'REPLACE')
        c=o.modifiers.new('cl','CLOTH');q=c.settings;q.quality=6;q.mass=.25;q.tension_stiffness=stiff;q.compression_stiffness=stiff;q.shear_stiffness=5;q.bending_stiffness=.06;q.vertex_group_mass='pin';q.pin_stiffness=1;q.shrink_min=-.055;c.collision_settings.distance_min=.004;c.collision_settings.use_self_collision=False;c.point_cache.frame_end=frames
        col=body_collider();S.frame_end=frames
        for f in range(1,frames+1):S.frame_set(f);bpy.context.view_layer.update()
        bake_mod();bpy.data.objects.remove(col);S.frame_set(1)
    print(name,'draped',len(o.data.vertices),round(time.time()-t0,1),'s')
    if post:post(o)
    # folds go into a normal map, the mesh itself is made light
    HI=o;HI.name=name+'_hi';lo=HI.copy();lo.data=HI.data.copy();lo.name=name;S.collection.objects.link(lo);lo.vertex_groups.clear()
    d=lo.modifiers.new('d','DECIMATE');d.ratio=min(1,tris/ sum(len(p.vertices)-2 for p in lo.data.polygons));dg=bpy.context.evaluated_depsgraph_get();n=bpy.data.meshes.new_from_object(lo.evaluated_get(dg));lo.modifiers.clear();lo.data=n
    for ob in(HI,lo):
        for p in ob.data.polygons:p.use_smooth=True
    ul=lo.data.uv_layers.new(name='uv') if not lo.data.uv_layers else lo.data.uv_layers[0]
    for p in lo.data.polygons:
        pts=np.array([W(lo.data.vertices[i].co) for i in p.vertices]);nn=p.normal
        for li,t in zip(p.loop_indices,uv(pts,(nn.x,nn.z,-nn.y))):ul.data[li].uv=t
    ids=[i for i in range(13380,len(WT)) if WT[i]];k=_w(ids,toB(V))
    for nme in names:lo.vertex_groups.new(name=nme)
    for v in lo.data.vertices:
        acc={};near=k.find_n(v.co,5);tw=0
        for co,n,dist in near:
            w=1/(dist+.002);tw+=w
            for b,x in WT[ids[n]].items():acc[b]=acc.get(b,0)+w*x
        for b,x in sorted(acc.items(),key=lambda t:-t[1])[:4]:lo.vertex_groups[b].add([v.index],x/tw,'REPLACE')
    lo.data.materials.clear();lo.data.materials.append(mt)
    if hi:
        S.render.engine='CYCLES';S.cycles.samples=1;img=bpy.data.images.new(name+'_n',hi,hi);img.colorspace_settings.name='Non-Color';img.pixels.foreach_set(np.tile(np.array([.5,.5,1,1],np.float32),hi*hi));nt=mt.node_tree;t=nt.nodes.new('ShaderNodeTexImage');t.image=img;nt.nodes.active=t
        for ob in S.objects:ob.select_set(False)
        HI.select_set(True);lo.select_set(True);bpy.context.view_layer.objects.active=lo;HI.data.materials.clear();HI.data.materials.append(bpy.data.materials.new('x'))
        bpy.ops.object.bake(type='NORMAL',use_selected_to_active=True,cage_extrusion=.012,use_clear=False,max_ray_distance=.03,margin=6);img.filepath_raw=os.path.abspath(f'{who}_{name}_n.png');img.file_format='PNG';img.save()
        nm=nt.nodes.new('ShaderNodeNormalMap');nm.inputs['Strength'].default_value=1.0;nt.links.new(t.outputs[0],nm.inputs['Color']);p=nt.nodes['Principled BSDF'];b=next((x for x in nt.nodes if x.type=='BUMP'),None);nt.links.new(nm.outputs[0],(b or p).inputs['Normal'])
    bpy.data.objects.remove(HI);sd=lo.modifiers.new('s','SOLIDIFY');sd.thickness=.003;sd.offset=-1;a=lo.modifiers.new('a','ARMATURE');a.object=arm;lo.parent=arm;print(name,'done',round(time.time()-t0,1),'s');return lo
