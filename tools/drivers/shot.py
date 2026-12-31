import sys,bpy,math
from mathutils import Vector
who,tag=sys.argv[1:3];bpy.ops.wm.open_mainfile(filepath=f'{__import__("os").getcwd()}/{who}.blend');S=bpy.context.scene
S.render.engine='CYCLES';S.cycles.samples=28;S.cycles.use_denoising=True;S.cycles.max_bounces=4;S.render.threads_mode='FIXED';S.render.threads=int(sys.argv[4]) if len(sys.argv)>4 else 4
w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.012,.016,.035,1);w.node_tree.nodes['Background'].inputs[1].default_value=1
def light(p,t,e,s,c):
    l=bpy.data.lights.new('l','AREA');l.energy=e;l.size=s;l.color=c;o=bpy.data.objects.new('l',l);S.collection.objects.link(o);o.location=p;o.rotation_euler=(Vector(t)-Vector(p)).to_track_quat('-Z','Y').to_euler()
light((1.3,-2.0,2.4),(0,0,1.6),75,.9,(1,.95,.9));light((-1.8,-1.6,1.9),(0,0,1.5),26,1.2,(.85,.9,1));light((-1.2,1.6,2.4),(0,0,1.6),60,.8,(.6,.75,1));light((0,-2.5,.6),(0,0,.7),25,1.5,(1,1,1))
c=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',c);S.collection.objects.link(co);S.camera=co;S.view_settings.view_transform='AgX';S.view_settings.look='AgX - Medium High Contrast'
V={'face':((0.0,-1.9,1.70),(0,0,1.695),190,620,760),'three':((1.15,-1.45,1.73),(0,0,1.69),170,620,760),'side':((-1.35,-.05,1.70),(0,.0,1.67),70,620,760),'bust':((.0,-2.4,1.5),(0,0,1.45),88,620,760),'full':((.5,-4.6,1.1),(0,0,.95),62,520,900),'back':((-1.0,2.6,1.6),(0,0,1.45),60,520,760)}
for n in sys.argv[3].split(','):
    p,t,f,W,H=V[n];co.location=p;co.rotation_euler=(Vector(t)-Vector(p)).to_track_quat('-Z','Y').to_euler();c.lens=f;c.sensor_width=36;S.render.resolution_x=W;S.render.resolution_y=H;S.render.filepath=f'{__import__("os").getcwd()}/{tag}_{n}.png';bpy.ops.render.render(write_still=True)
