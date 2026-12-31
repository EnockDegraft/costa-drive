def loft(name,R_,mt,solid=.003,rep=(1,1),flip=False):
    R_=np.array(R_,float);n,m=R_.shape[:2];co=[tuple(p) for p in toB(R_.reshape(-1,3))];f=[(i*m+j,i*m+j+1,i*m+m+j+1,i*m+m+j) for i in range(n-1) for j in range(m-1)]
    if flip:f=[q[::-1] for q in f]
    me=bpy.data.meshes.new(name);me.from_pydata(co,[],f);o=bpy.data.objects.new(name,me);S.collection.objects.link(o);ul=me.uv_layers.new(name='uv')
    for p in me.polygons:
        p.use_smooth=True
        for li,i in zip(p.loop_indices,p.vertices):ul.data[li].uv=(i%m/(m-1)*rep[0],i//m/(n-1)*rep[1])
    me.materials.append(mt)
    if name.startswith('tie') or name[:4] in('lape','noth','coll'):bind(o,['chest'] if name[:3]=='tie' else None)
    else:bind(o)
    sd=o.modifiers.new('s','SOLIDIFY');sd.thickness=solid;sd.offset=0;a=o.modifiers.new('a','ARMATURE');a.object=arm;o.parent=arm;return o
_ids=[i for i in range(13380,len(WT)) if WT[i]];_kd=_w(_ids,toB(V))
def bind(o,only=None):
    for nme in names:o.vertex_groups.new(name=nme)
    for v in o.data.vertices:
        acc={};tw=0
        for co,n,dist in _kd.find_n(v.co,6):
            w=1/(dist+.01);tw+=w
            for b,x in WT[_ids[n]].items():acc[b]=acc.get(b,0)+w*x
        for b,x in sorted(acc.items(),key=lambda t:-t[1])[:4]:o.vertex_groups[b].add([v.index],x/tw,'REPLACE')
def zf(x,y):
    y=min(y,6.75+.0);h=ST['bvh'].ray_cast(Vector(toB(np.array([x,y,6.]))),Vector((0,1,0)));return -h[0].y*10 if h[0] else .9
def surf(x,y,off):return (x,y,zf(x,y)+off)
lin=lambda a,b,n:np.linspace(a,b,n)
# neck: radii measured on the body
nv=V[(np.abs(V[:,1]-7.62)<.1)&(np.abs(V[:,0])<.95)&(V[:,2]<.95)&(np.arange(len(V))<13380)];nz_=(nv[:,2].max()+nv[:,2].min())/2;nrx=np.abs(nv[:,0]).max()+.05;nrz=np.ptp(nv[:,2])/2+.05;print('neck',nz_,nrx,nrz)
