"""Embed editable in-place animation in the Blender source. No game assets change.
From game root, after build.py and pose-check.mjs with both output paths, run
blender -b tools/bird/Magpie.blend --python tools/bird/timeline.py -- ../motion.json
"""
import bpy,sys,json
from mathutils import Vector as V
from pathlib import Path
scene=bpy.context.scene
seq=json.loads(Path(sys.argv[sys.argv.index('--')+1]).read_text())
rig=bpy.data.objects['Magpie']
keys={k:bpy.data.objects[k].data.shape_keys for k in ('Remiges','Rectrices','Keratin')}
rig.animation_data_clear()
for k in keys.values():k.animation_data_clear()
scene.render.fps=60
scene.frame_start=1;scene.frame_end=len(seq['frames'])
scene.timeline_markers.clear()
for i,title in seq['markers'].items():
    scene.timeline_markers.new(name=title,frame=int(i))
for frame,snap in enumerate(seq['frames'],1):
    rig.rotation_mode='ZXY'
    rig.rotation_euler=snap['attitude']
    pivot=V((0,0,.135))
    rig.location=pivot-rig.rotation_euler.to_matrix()@pivot
    rig.keyframe_insert(data_path='rotation_euler',frame=frame,group='Attitude')
    rig.keyframe_insert(data_path='location',frame=frame,group='Attitude')
    for p in rig.pose.bones:
        x,y,z,order=snap[p.name]
        p.rotation_mode=order[::-1]
        p.rotation_euler=(x,y,z)
        if p.name!='Muzzle':
            p.keyframe_insert(data_path='rotation_euler',frame=frame,group=p.name)
    body=rig.pose.bones['Body']
    body.location.z=snap['height']
    body.keyframe_insert(data_path='location',frame=frame,index=2,group='Body')
    for name,m in keys.items():
        for i,u in enumerate(snap[name]):
            key=m.key_blocks[i+1]
            key.value=u
            key.keyframe_insert(data_path='value',frame=frame,group=name)
rig.animation_data.action.name='Magpie • in-place motion'
for name,m in keys.items():m.animation_data.action.name=name+' • additive deformation'
scene.frame_set(1)
bpy.ops.object.select_all(action='DESELECT')
bpy.context.view_layer.objects.active=rig
rig.show_in_front=False
scene.render.resolution_x=1440;scene.render.resolution_y=1080
scene.render.resolution_percentage=100
scene.cycles.samples=24;scene.cycles.use_denoising=True
scene.unit_settings.system='METRIC'
scene.unit_settings.length_unit='CENTIMETERS'
# A renderable studio and a clean vertex-colored viewport are separate from
# the real-time scene. They are deliberately added only to the .blend file.
lights=bpy.data.collections.get('Preview studio')
if not lights:
    lights=bpy.data.collections.new('Preview studio')
    scene.collection.children.link(lights)
    for name,at,tint,E,size in [
        ('Daylight',(.42,.18,.48),(1,.85,.63),5,.27),
        ('Rim',(-.36,-.33,.48),(.78,.89,1.),6,.21),
        ('Bounce',(.21,.46,.11),(.87,.93,1.),1,.26)]:
        l=bpy.data.lights.new(name,'AREA')
        l.energy=E;l.color=tint;l.shape='DISK';l.size=size
        o=bpy.data.objects.new(name,l)
        lights.objects.link(o)
        o.location=at
        o.rotation_euler=(V((0,0,.1))-o.location).to_track_quat('-Z','Y').to_euler()
    cam=bpy.data.cameras.new('Portrait')
    cam.type='ORTHO';cam.ortho_scale=.743;cam.clip_start=.004
    ob=bpy.data.objects.new('Studio camera',cam)
    lights.objects.link(ob)
    scene.camera=ob
    ob.location=(.61,.41,.46)
    ob.rotation_euler=(V((0,-.15,.126))-ob.location).to_track_quat('-Z','Y').to_euler()
    lights.hide_viewport=True
cam=scene.camera.data
cam.animation_data_clear()
# Track the centre of the silhouette during the dive. The streamers lift
# farther than the bill drops when rotating about the shoulders.
for frame,size,shift in [
    (1,.72,-.071),(382,.72,-.071),(425,.964,.014),
    (611,.964,.014),(653,1.02,.116),(667,1.02,.116),
    (703,1.02,.003),(753,1.02,.003),(789,.964,.014),
    (938,.964,.014),(977,.72,-.071),
]:
    cam.ortho_scale=size
    cam.shift_y=shift
    cam.keyframe_insert(data_path='ortho_scale',frame=frame)
    cam.keyframe_insert(data_path='shift_y',frame=frame)
scene.frame_set(1)
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            space=area.spaces.active
            space.clip_start=.001;space.clip_end=100
            space.overlay.show_overlays=False
            space.shading.type='SOLID'
            space.shading.color_type='VERTEX'
            space.shading.show_cavity=True
            space.shading.cavity_type='WORLD'
            space.region_3d.view_distance=1.12
            space.region_3d.view_location=(0,-.135,.124)
            space.region_3d.view_rotation=V((.48,.27,.157)).to_track_quat('Z','Y')
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=bpy.data.filepath,compress=True)
