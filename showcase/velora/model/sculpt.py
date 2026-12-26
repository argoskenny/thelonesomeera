"""Blender 5 -b -P sculpt.py -- CarConcept.glb body.glb
Follow with node pack.mjs body.glb Occlusion.ktx2 ../public/aera.glb
Source and license in public/credits.txt. Blender axes: front toward -Y.
"""
import bpy
import sys
import numpy as np
from math import sin, cos, pi, sqrt, exp
from mathutils import Vector

source, output = sys.argv[sys.argv.index('--')+1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=source, import_shading='NORMALS')
scene = bpy.context.scene
omit = ('Wheel', 'Mesh_', 'InteriorSteeringEmblem', 'License Plate', 'BodyWindshieldWipers',
        'BodyHeadlights', 'Engine', 'BodyTaillights', 'BodyTurnsignals', 'BodyHoodUnder')

# Original quarter panel envelope, used to wrap the new lamp and vents.
from mathutils.bvhtree import BVHTree
trees=[]
for ob in scene.objects:
    if ob.name in ('BodyRearPanelsColor1','BodyPanelsColor2','BodyHood'):
        trees.append(BVHTree.FromPolygons([ob.matrix_world@v.co for v in ob.data.vertices],
                     [tuple(f.vertices) for f in ob.data.polygons]))
def rear(x,z):
    return max([1.35]+[pt.y for tree in trees if (pt:=tree.ray_cast((x,3,z),(0,-1,0))[0])])
def ramp(a, b, x):
    t = np.clip((x-a)/(b-a), 0, 1)
    return t*t*(3-2*t)

def shape(p):
    # Narrow waist, swept fenders and low glasshouse. Deform the whole assembly
    # together so the door shutlines, trim, illumination and glazing still mate.
    x,y,z = p.T
    a = abs(x)
    nose = ramp(-1.76,-2.35,y)
    tail = ramp(.45,1.97,y)
    waist = np.exp(-((y+.03)/.76)**4) * ramp(.66,1.06,a)
    side = np.exp(-((z-.45-.18*y)/.225)**2)
    xx = x*(.977 - (.039+.079*side)*waist - .093*ramp(.76,1.14,z)
            + .032*np.exp(-((y-1.24)/.72)**2))
    yy = (y+.085)*1.075 - .13*nose + .31*ramp(1.54,1.965,y)*(1-.87*ramp(.65,1.055,a))
    yy += .142 * ramp(.525,.296,z)*ramp(-1.94,-2.207,y)
    yy += .29 * ramp(.70,1.04,z)*ramp(-1.96,-1.30,y)*ramp(.4,-1,y)
    zz = z - .038*ramp(.81,1.19,z) - .203*tail*ramp(.46,1.04,z)
    zz -= (.133-.108*ramp(.31,.94,a))*ramp(-1.12,-2.25,y)*ramp(.16,.73,z)
    zz -= .036*ramp(-1.94,-2.4,y)*ramp(.1,.5,z)
    zz += .026*np.exp(-((a-.829)/.151)**2)*np.exp(-((y+1.42)/.55)**2)*ramp(.68,.88,z)
    return np.stack((xx,yy,zz),axis=-1)

# Preserve the source artist's split normals, using local inverse transpose of
# the nonlinear body deformation (particularly important at UV seams).
parts = [(o,o.matrix_world.copy()) for o in scene.objects if o.type=='MESH' and not o.name.startswith(omit)]
keep = {o for o,m in parts}
for o,m in parts:
    o.parent = None
    o.matrix_world.identity()
    o.matrix_basis.identity()
    mesh = o.data
    mesh.transform(m)
    normal = np.array([n.vector[:] for n in mesh.corner_normals])
    loop = np.array([l.vertex_index for l in mesh.loops])
    pts = np.array([v.co[:] for v in mesh.vertices])
    deriv = np.stack([(shape(pts+d)-shape(pts-d))/.0002 for d in np.identity(3)*.0001],1)
    normals = np.einsum('ijk,ik->ij',np.linalg.inv(deriv)[loop],normal)
    normals /= np.maximum(1e-7,np.linalg.norm(normals,axis=1)[:,None])
    mesh.vertices.foreach_set('co', shape(pts).astype('f').flatten())
    mesh.update()
    mesh.normals_split_custom_set(normals.tolist())
    if o.name.startswith('BodyHoodTopgrill'):
        mesh.materials[0]=bpy.data.materials['Paint 1 Carmine']
for o in list(scene.objects):
    if o not in keep:
        bpy.data.objects.remove(o,do_unlink=True)

# Keep the AO atlas for the cabin, and name the remaining finishes for Three.
def finish(key):
    mat = bpy.data.materials.get(key)
    if mat is None:
        mat=bpy.data.materials.new(key)
        mat.use_nodes=True
    return mat
for o,m in parts:
    for slot in o.material_slots:
        name=slot.material.name
        if name.startswith('Paint '):
            slot.material=finish('Shell' if name.startswith('Paint 1') else 'Carbon')
        elif name in ('Glass','Mirror','Mechanical','Material_2'):
            slot.material=finish({'Glass':'Crystal','Mirror':'Chrome','Mechanical':'Undertray','Material_2':'Gasket'}[name])
        elif name=='Dashboard':
            slot.material=finish('Instrument')

def loft(name,rows,material,loop=False,smooth=True,warp=True):
    n=len(rows[0])
    pts = np.array([coord for row in rows for coord in row])
    if warp: pts=shape(pts)
    faces=[]
    for i in range(len(rows)-1):
        for j in range(n if loop else n-1):
            a=i*n+j
            b=i*n+(j+1)%n
            faces.append((a,b,b+n,a+n))
    if loop and n==4:
        faces.extend([(3,2,1,0),tuple(range(len(pts)-n,len(pts)))])
    data=bpy.data.meshes.new(name)
    data.from_pydata(pts.tolist(),[],faces)
    data.materials.append(finish(material))
    for p in data.polygons: p.use_smooth=smooth
    uv=data.uv_layers.new()
    for l in data.loops:
        x,y,z=pts[l.vertex_index]
        uv.data[l.index].uv=(x+.6*y,z-.73*y)
    data.update()
    obj=bpy.data.objects.new(name,data)
    scene.collection.objects.link(obj)
    return obj

def contour(anchors,k=.09,steps=7):
    v=np.array(anchors)
    out=[]
    for i,p in enumerate(v):
        a=p+(v[i-1]-p)*k
        b=p+(v[(i+1)%len(v)]-p)*k
        c=v[(i+1)%len(v)]*(1-k)+p*k
        for t in np.arange(steps)/steps:
            out.append(a*(1-t)**2+2*p*t*(1-t)+b*t*t)
        for t in np.arange(steps*2)/(steps*2):
            out.append(b*(1-t)+c*t)
    return np.array(out)

def opening(name,mouth,mapper,lip,depth,mat='Carbon',back='Mesh',k=.09):
    path=contour(mouth,k)
    mid=np.mean(mouth,axis=0)
    def row(w,d): return [mapper(x,z,d) for x,z in mid+(path-mid)*w]
    loft(name+' flange',[row(1.03,-.023),row(1.018,-.002),row(1,.002),row(.993,.003),row(.976,0)],lip,True)
    loft(name+' duct',[row(.976,0),row(.965,-.007),row(.91,-depth*.72),row(.86,-depth)],mat,True)
    loft(name+' core',[row(.86,-depth),row(.001,-depth)],back,True,False)

def fender(x):
    return 2.424-.118*x*x-.255*x**4-.14*x**10
def front(x,z,d):
    return x,-fender(x)-d-.073+.037*(z-.16)/.3,z

opening('Main inlet',[(-.47,.398),(-.30,.158),(.30,.158),(.47,.398),(.23,.373),(-.23,.373)],
        front,'Carbon',.048,k=.13)
for s in [-1,1]:
    opening('Side vent',[(.342,.153),(.828,.149),(.926,.509),(.762,.49),(.524,.398)],
            lambda x,z,d:(s*x,-fender(x)-d-.078+.033*(z-.16)/.3,z),'Shell',.044)
    # Sculpt a swept lens, recessed graphite bezel, segmented DRL and inner blade.
    def lens(t,v,d):
        x=.287+.622*t
        z=.617+.076*t+.034*t**5 + v*(.012+.063*sin(pi*t)**.72)
        y=-(2.304-.105*t-.048*t*t-.145*t**5)+1.13*(z-.617-.076*t-.034*t**5)-d
        return s*x,y,z
    def strip(name,a,b,l,h,d,m,n=76):
        loft(name,[[lens(t,v,dp) for t in np.linspace(a,b,n)] for v,dp in [(l,-.072 if name=='Light housing' else 0),(l,d-.003),(l+.028,d),(h-.028,d),(h,d-.003),(h,-.072 if name=='Light housing' else 0)]],m)
    strip('Light housing',0,1,-.93,.545,.005,'Gasket')
    strip('Optical mask',.01,.985,-.89,.48,.009,'Lens')
    strip('Edge inlay',.032,.965,.28,.39,.012,'Chrome')
    strip('Signature',.038,.961,-.112,.192,.019,'LED')
    for i in range(9):
        t=.34+i*.058
        strip('Projector',t,t+.049,-.52,-.378,.014,'Beam',8)
    for i in range(7):
        x=.695+i*.02
        t=(x-.287)/.622
        loft('Optic',[[(s*(x+dx), -(2.304-.105*t-.048*t*t-.145*t**5)+dy-.009,
            .617+.076*t+.034*t**5+z) for dx,z in [(-.003,-.04),(.003,-.04),(.003,-.01),(-.003,-.01)]] for dy in [0,.018]],'Chrome',True,False)
    # Front corner canards and side sills, made as airfoil cross sections.
    for i in range(2):
        loft('Front turning vane', [[(s*(.438+t*.265+i*.127),-fender(.438+t*.265+i*.127)-d-.028,
            .157+t*(.241+i*.045)) for t in np.linspace(0,1,24)]
            for d in [-.038,.008,.014]],'Carbon')
    def side(y,z,d):
        return (s*(1.122-.009*y+d), y, z)
    opening('Scoop',[(-.28,.264),(.506,.613),(.687,.723),(.72,.294),(.49,.228)],
            side,'Carbon',.016,k=.12)
    loft('Rocker', [[(s*(1.096+d-.031*(1-t)**2+.016*t**2), -1.014+1.891*t,
            .106+z+.03*sin(t*pi)+.081*t**5) for t in np.linspace(0,1,48)]
            for d,z in [(-.19,.04),(-.13,-.02),(.01,-.015),(.022,-.007),(.012,.012),(-.107,.043)]],'Carbon')
    loft('Waist blade', [[(s*(1.12+d-.036*(1-t)),-.962+1.656*t,.137+.099*t+.044*t*t+z*(.54+.4*t))
            for t in np.linspace(0,1,56)] for d,z in [(-.14,.07),(-.02,.049),(.008,.014),(.009,.001),(-.014,-.012),(-.175,-.066)]],'Carbon')
    loft('Scoop fin', [[(s*(1.108+d+.014*t), .7-.145*t**1.3+.033*d,.265+t*.428+z)
            for t in np.linspace(0,1,41)] for d,z in [(-.179,-.084),(-.004,-.035),(.022,-.013),(.023,0),(.008,.012),(-.095,.109)]],'Carbon')
    # Small two-piece V placed on the nose.
    loft('Insignia', [[(s*x,-2.373+v,.527+1.17*v+h) for x,v in [
        (.002,0),(.014,.008),(.065,.092),(.002,.037)]]
        for h in [-.009,.004]],'Chrome',True,False)
    loft('V face', [[(s*x,-2.373+v,.531+1.17*v) for x,v in pair]
        for pair in [[(.002,0),(.014,.008)],[(.002,.037),(.065,.092)]]],'Chrome')
    # Wheel arch liner with a returned inner lip to join the rocker.
    for y0 in [-1.485,1.314]:
        loft('Wheelhouse', [[(s*x,y0+r*cos(t),.391+r*sin(t)) for t in np.linspace(-.67,pi+.67,83)]
            for r,x in [(.414,.702),(.414,.89),(.415,1.067),(.428,1.079),(.45,1.022),(.458,.787)]],'Gasket')
        loft('Liner inner', [[(s*.754,y0+r*cos(t),.4+r*sin(t)) for t in np.linspace(-.72,pi+.72,54)]
            for r in [.009,.428]],'Undertray')
    # Rear active spoiler stanchions
    loft('Stay',[[(s*(.58+d),1.67+.094*t+q,.596+.258*t) for d,q in [(-.012,-.03),(.012,-.03),(.012,.03),(-.012,.03)]] for t in [0,1]],'Wing',True,False)
    for x in [.155,.34,.554,.777,.877]:
        loft('Strake',[[(s*(x+d),y,z) for y,z in [(1.5,.082),(1.932-.112*x*x,.084),(1.96-.11*x*x,.239),(1.5,.31)]] for d in [-.008,.008]],'Carbon',True,False)
loft('Diffuser', [[(x,y-.13*x*x,z-.058*x*x) for x in np.linspace(-.964,.964,60)]
    for y,z in [(1.44,.134),(1.912,.181),(1.96,.231),(1.956,.244),(1.88,.257),(1.7,.412)]],'Carbon')
loft('Splitter', [[(x,-fender(abs(x))-d,.108+dz+.014*x*x+.014*cos(7*x))
    for x in np.linspace(-1.038,1.038,129)] for d,dz in [(-.27,.017),(-.19,-.032),(.093,-.021),(.107,-.015),(.103,-.007),(.078,.003),(-.206,.047)]],'Carbon')
loft('Wing', [[(x,1.73+d+.055*abs(x)**3,.843+dz+.053*x*x+.038*abs(x)**20) for x in np.linspace(-1,1,64)]
    for d,dz in [(-.088,-.03),(-.098,-.019),(-.094,-.009),(-.04,-.003),(.063,.004),(.092,.028),(.1,.028),(.093,.002),(.052,-.016),(-.088,-.03)]],'Wing')
for z,h,d,m in [(.568,.102,.017,'Lens'),(.60,.023,.034,'Tail'),(.648,.008,.036,'Tail')]:
    loft('Arc', [[(x,rear(x,z+v+.046*x*x)+d+q,z+v+.046*x*x) for x in np.linspace(-.966,.966,201)]
            for v,q in [(0,-.066),(0,0),(h,0),(h,-.066)]],m)
bpy.ops.export_scene.gltf(filepath=output,export_format='GLB',export_animations=False,export_yup=True,
                          export_copyright='Adapted from Car Concept, Eric Chadwick, Darmstadt Graphics Group GmbH 2024, CC BY 4.0')
