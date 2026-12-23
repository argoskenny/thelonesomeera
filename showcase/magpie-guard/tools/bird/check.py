"""Preview the authored model. Run after opening Magpie.blend in Blender background mode."""
import bpy,sys
from mathutils import Vector as V
from pathlib import Path
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
scene=bpy.context.scene
# Render the rest mesh or a supplied animation sample without also evaluating the
# demonstration timeline. This changes the background preview process only.
if 'Preview studio' in bpy.data.collections:
    bpy.data.collections['Preview studio'].hide_render=True
    scene.frame_set(1)
    rig=bpy.data.objects['Magpie']
    rig.animation_data_clear()
    for k in ('Remiges','Rectrices','Keratin'):
        keys=bpy.data.objects[k].data.shape_keys
        keys.animation_data_clear()
        for key in list(keys.key_blocks)[1:]:key.value=0.
out=Path(__file__).resolve().parents[3]/'magpie-v2'/'preview'
out.mkdir(parents=True, exist_ok=True)
def look(ob,aim):
    ob.rotation_euler=(V(aim)-ob.location).to_track_quat('-Z','Y').to_euler()
def light(name,at,color,E,size):
    l=bpy.data.lights.new(name,'AREA');l.energy=E;l.color=color;l.shape='DISK';l.size=size
    ob=bpy.data.objects.new(name,l);scene.collection.objects.link(ob);ob.location=at;look(ob,(0,0,.1))
light('Sun',(.42,.18,.48),(1,.85,.63),5,.27)
light('Rim',(-.36,-.33,.48),(.78,.89,1.),6,.21)
light('Bounce',(.21,.46,.11),(.87,.93,1.),1,.26)
bpy.ops.mesh.primitive_plane_add(size=20)
ground=bpy.context.object
mat=bpy.data.materials.new('Earth');mat.diffuse_color=(.20,.25,.11,1);ground.data.materials.append(mat)
cam=bpy.data.cameras.new('Profile');cam.type='ORTHO';cam.ortho_scale=.307;cam.clip_start=.005
ob=bpy.data.objects.new('View',cam);scene.collection.objects.link(ob);scene.camera=ob
scene.render.engine='CYCLES';scene.cycles.samples=6;scene.cycles.use_denoising=True
scene.render.resolution_x=1024;scene.render.resolution_y=768;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG'
poses={}
if args and args[0].endswith('.json'):
    import json
    poses=json.loads(Path(args.pop(0)).read_text())
    ground.location.z=-.14
    scene.render.resolution_percentage=75
views=[('side',(.52,.16,.20),(0,-.17,.119),.74),('face',(.6,.43,.21),(0,.07,.192),.19),('back',(.35,-.65,.4),(0,-.15,.12),.63),('flight',(.08,-.27,.69),(0,-.144,.117),.94)]
if poses:views=[(n,(.36,-.68,.48),(0,-.13,.139),.974) if n in ('glide','flap','down','steer','launch','strike','landing','skim') else (n,(.54,.17,.26),(0,-.17,.122),.75) for n in poses]
for name,loc,aim,s in views:
    if args and name not in args:continue
    if poses:
        snap=poses[name];rig=bpy.data.objects['Magpie']
        for p in rig.pose.bones:
            x,y,z,order=snap[p.name]
            p.rotation_mode=order[::-1]
            p.rotation_euler=(x,y,z)
        rig.pose.bones['Body'].location.z=snap['height']
        for k in ('Remiges','Rectrices','Keratin'):
            for i,u in enumerate(snap[k]):bpy.data.objects[k].data.shape_keys.key_blocks[i+1].value=u
    elif name=='flight':
        for k in ('Remiges','Rectrices'):bpy.data.objects[k].data.shape_keys.key_blocks['Extend'].value=1
        rig=bpy.data.objects['Magpie']
        rig.pose.bones['Body'].rotation_euler.x=-.32
        rig.pose.bones['Neck'].rotation_euler.x=-.35
        rig.pose.bones['Head'].rotation_euler.x=.71
        ground.location.z=-.2
    if name=='dive':loc,aim,s=(.09,-.35,.7),(0,-.16,.115),.87
    if name=='perch':loc,aim,s=(.58,.08,.18),(0,-.125,.061),.773
    if name=='strike':loc,aim,s=(.54,.18,.18),(0,-.105,.097),.81
    ob.location=loc;look(ob,aim);cam.ortho_scale=s
    scene.render.filepath=str(out/(name+'.png'));bpy.ops.render.render(write_still=True)
