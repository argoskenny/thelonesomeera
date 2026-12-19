import bpy,bmesh,numpy as np,os
from math import sin,cos
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.wm.stl_import(filepath=os.path.abspath('tools/david.stl'))
ob=bpy.context.object
bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
bm=bmesh.new();bm.from_mesh(ob.data)
bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.co.z<53],context='VERTS')
bm.to_mesh(ob.data);bm.free()
bpy.ops.object.modifier_add(type="DECIMATE")
ob.modifiers[0].ratio=285000/len(ob.data.polygons)
bpy.ops.object.modifier_apply(modifier=ob.modifiers[0].name)
bpy.ops.object.modifier_add(type="SMOOTH")
ob.modifiers[0].iterations=2
ob.modifiers[0].factor=.44
bpy.ops.object.modifier_apply(modifier=ob.modifiers[0].name)
m=ob.data
v=np.empty((len(m.vertices),3),'f');m.vertices.foreach_get("co",v.ravel())
n=np.empty_like(v);m.vertices.foreach_get("normal",n.ravel())
f=np.empty((len(m.polygons),3),'i');m.polygons.foreach_get("vertices",f.ravel())
def orient(a):
 c,s=cos(-.165),sin(-.165)
 x,y,z=a.T
 return np.column_stack([c*x-s*y,z,-s*x-c*y]).astype('f')
v=orient(v-[66.58,69.197,129])*.061
n=orient(n)
print(v.min(0),v.max(0),f.shape,flush=True)
np.savez('tools/scan',v=v,n=n,f=f)
