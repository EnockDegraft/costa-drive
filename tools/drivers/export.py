# Turns a finished driver into a small script file for the game: two levels of detail, bones, skin weights, a blink and the pictures.
import sys,json,os,zlib,base64,io,bpy,numpy as np
from PIL import Image
who,out=sys.argv[1:3];bpy.ops.wm.open_mainfile(filepath=os.path.abspath(who+'.blend'));S=bpy.context.scene;A=bpy.data.objects['rig']
for b in A.pose.bones:b.matrix_basis.identity()
bones=[];BI={}
for b in A.data.bones: # parents always come first
    BI[b.name]=len(bones);h=b.head_local;bones.append([b.name,BI[b.parent.name] if b.parent else -1,round(h.x,4),round(h.z,4),round(-h.y,4)])
KIND={'skin':0,'hair':1,'eye':2,'cloth':3,'tie':4};LOD=[1.0,None]
CAR={'head':.30,'hands':.24,'hair':.7,'shirt':.42,'jacket':.42,'trousers':.6,'shoes':.5,'eye.R':.35,'eye.L':.35,'link.L':.3,'link.R':.3,'button':.5,'shirtcollar':.6,'lapelR':.6,'lapelL':.6,'collar':.6}
MENU={'hands':.62}
blob=bytearray();parts=[]
def put(a):
    while len(blob)%4:blob.append(0)
    o=len(blob);blob.extend(a.tobytes());return o
col=lambda m:m.node_tree.nodes['Principled BSDF'].inputs
for lod in(0,1):
    G={}
    for o in [o for o in S.objects if o.type=='MESH']:
        m=o.data.materials[0];nm=m.name.split('.')[0];k=KIND.get(nm,5)
        o.modifiers.clear() if False else None
        for md in list(o.modifiers):
            if md.type=='ARMATURE':o.modifiers.remove(md)
            elif md.type=='SOLIDIFY':md.use_rim=True;md.use_rim_only=True;(o.modifiers.remove(md) if lod else None)
        r=(CAR if lod else MENU).get(o.name,1);bl=None
        if r<1:
            if o.data.shape_keys: # the blink is carried over by looking up the nearest original point
                kb=o.data.shape_keys.key_blocks;base=np.array([v.co for v in kb[0].data]);dl=np.array([v.co for v in kb[1].data])-base;cp=o.data.copy();o2=o.copy();o2.data=cp;S.collection.objects.link(o2);o2.shape_key_clear();md=o2.modifiers.new('d','DECIMATE')
                g=o2.vertex_groups.new(name='keep');zz=base # more detail around the eyes and the mouth
                for i,p in enumerate(base):g.add([i],1.0 if p[1]<-.08 and p[2]>1.58 and abs(p[0])<.06 else .25,'REPLACE')
                md.vertex_group='keep';md.vertex_group_factor=2;md.ratio=r;bl=(base,dl);src=o2
            else:md=o.modifiers.new('d','DECIMATE');md.ratio=r;src=o
        else:src=o
        dg=bpy.context.evaluated_depsgraph_get();ev=src.evaluated_get(dg);me=bpy.data.meshes.new_from_object(ev);me.transform(o.matrix_world);me.calc_loop_triangles();uv=me.uv_layers[0].data if me.uv_layers else None;vg=[BI.get(g.name,-1) for g in src.vertex_groups];sh=None
        if o.data.shape_keys and r==1:kb=o.data.shape_keys.key_blocks;sh=np.array([v.co for v in kb[1].data])-np.array([v.co for v in kb[0].data])
        elif bl is not None:
            from mathutils.kdtree import KDTree
            kd=KDTree(len(bl[0]));[kd.insert(p,i) for i,p in enumerate(bl[0])];kd.balance();sh=np.array([bl[1][kd.find(v.co)[1]] for v in me.vertices])
        c=col(m);rgb=list(c['Base Color'].default_value)[:3];w=G.setdefault(k,dict(V=[],I=[],key={},f=[c['Roughness'].default_value,c['Metallic'].default_value]))
        W=[]
        for v in me.vertices:
            g=sorted([(e.weight,vg[e.group]) for e in v.groups if vg[e.group]>=0 and e.weight>.004],reverse=True)[:4];s=sum(x for x,_ in g) or 1;q=[int(round(x/s*255)) for x,_ in g]
            if q:q[0]+=255-sum(q)
            else:q=[255];g=[(1,BI['hips'])]
            W.append(([b for _,b in g]+[0]*4)[:4]+(q+[0]*4)[:4])
        N=[l.normal for l in me.corner_normals] if False else [l.vector for l in me.corner_normals]
        for t in me.loop_triangles:
            for li in t.loops:
                vi=me.loops[li].vertex_index;p=me.vertices[vi].co;n=N[li];u=uv[li].uv if uv else (0,0);d=sh[vi] if sh is not None else (0,0,0)
                e=(round(p.x,5),round(p.z,5),round(-p.y,5),round(n.x*127),round(n.z*127),round(-n.y*127),round(u[0]*4096),round(u[1]*4096),*W[vi],round(d[0]*20000),round(d[2]*20000),round(-d[1]*20000),*([round(min(1,x)**(1/2.2)*255) for x in rgb]),round(c['Roughness'].default_value*255),round(c['Metallic'].default_value*255))
                i=w['key'].get(e)
                if i is None:i=w['key'][e]=len(w['V']);w['V'].append(e)
                w['I'].append(i)
    L=[]
    for k,w in sorted(G.items()):
        a=np.array(w['V'],np.float64);d=dict(k=k,n=len(a),t=len(w['I'])//3,p=put(np.round(a[:,:3]/2*32767).astype('<i2')),no=put(a[:,3:6].astype(np.int8)),uv=put(a[:,6:8].clip(-32768,32767).astype('<i2')),j=put(a[:,8:12].astype(np.uint8)),w=put(a[:,12:16].astype(np.uint8)),i=put(np.array(w['I'],'<u2')))
        assert len(a)<65536
        if k==0:d['b']=put(a[:,16:19].astype('<i2'))
        if k==5:d['c']=put(a[:,19:24].astype(np.uint8))
        L.append(d)
    parts.append(L);print(who,'lod',lod,'triangles',sum(d['t'] for d in L),'points',sum(d['n'] for d in L),'draws',len(L))
def pic(f,s,q=84):
    if not os.path.exists(f):return None
    im=Image.open(f).convert('RGB').resize((s,s),Image.LANCZOS);b=io.BytesIO();im.save(b,'WEBP',quality=q);print(f,s,len(b.getvalue())//1024,'KB');return 'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
n=[f for f in(f'{who}_shirt_n.png',f'{who}_jacket_n.png') if os.path.exists(f)]
tex=dict(skin=pic(who+'_skin.png',1024,90),cloth=pic(who+'_cloth.png',1024,82),clothN=pic(n[0],1024,80) if n else None,eye=pic('eye.png',128),tie=pic('tie.png',128) if who=='enock' else None)
z=zlib.compress(bytes(blob),9);js='// Generated by tools/drivers. Do not edit by hand. Body shape: MakeHuman (CC0), see CREDITS.md.\n(window.DRIVERS=window.DRIVERS||{})['+json.dumps(who)+']='+json.dumps(dict(bones=bones,lod=parts,tex=tex,data=base64.b64encode(z).decode()),separators=(',',':'))+';\n'
open(out,'w').write(js);print(out,len(js)//1024,'KB')
