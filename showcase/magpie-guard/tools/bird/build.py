"""Urocissa caerulea. Blender 5 parametrically authored Taiwan blue magpie.
Run blender -b --factory-startup -t 6 --python tools/bird/build.py
The anatomical frame is X right, Y rostral, Z dorsal at rest.
"""
import bpy, math, random, numpy as np
from mathutils import Vector as V
from math import pi,sin,cos,atan2
from pathlib import Path
here = Path(__file__).resolve().parent
out = here.parents[1]/'public'/'birds'
out.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
bpy.context.preferences.filepaths.save_version=0
seed=random.Random(721)
UNIT=.00145  # mesh and joint coordinates in units of 1.45 mm
def sat(x): return min(1.,max(0.,x))
def smooth(a,b,x):
    x=sat((x-a)/(b-a));return x*x*(3-2*x)
def mix(a,b,f): return a+(b-a)*f
def C(h): return V(tuple((int(h[i:i+2],16)/255)**2.2 for i in (0,2,4)))
def v3(t): return t if isinstance(t,V) else V(t)
X=V((1,0,0));Y=V((0,1,0));Z=V((0,0,1))
# Local +Y bone axes mean endpoint locations in Blender are also runtime XYZ local vectors.
arm=bpy.data.armatures.new('Passeriformes')
rig=bpy.data.objects.new('Magpie',arm)
scene.collection.objects.link(rig); bpy.context.view_layer.objects.active=rig
bpy.ops.object.mode_set(mode='EDIT')
def bone(name,loc,parent=None,n=12):
    b=arm.edit_bones.new(name);b.head=V(loc)*UNIT;b.tail=b.head+Y*(n*UNIT)
    if parent:b.parent=arm.edit_bones[parent]
bone('Body',(0,0,84),None,35)
bone('Neck',(0,23,100),'Body')
bone('Head',(0,42,126),'Neck',29)
bone('Jaw',(0,67,133),'Head',25)
bone('Muzzle',(0,106,129.8),'Head',4)
bone('Tail',(0,-54,80),'Body')
bone('Train',(0,-139,64.9),'Tail',28)
bone('Streamer',(0,-228,48.8),'Train',26)
for s,j in [(-1,'L'),(1,'R')]:
    bone('Scapula'+j,(s*23,16,112),'Body')
    bone('Wrist'+j,(s*102,25,121),'Scapula'+j)
    bone('Finger'+j,(s*157,17,121),'Wrist'+j)
    bone('Leg'+j,(s*14,3,65),'Body')
    bone('Foot'+j,(s*14,-8,36),'Leg'+j)
    bone('Toes'+j,(s*14,4,5),'Foot'+j)
    bone('Eye'+j,(s*22.7,54,142),'Head',4)
    bone('Lid'+j,(s*22.7,54,142),'Head',4)
bpy.ops.object.mode_set(mode='OBJECT')
rig.show_in_front=True; arm.display_type='STICK'
def weights(a,b,k):return {a:1-sat(k),b:sat(k)}
def asw(w):return {w:1} if type(w)==str else w
class Skin:
    def __init__(self,name,double=False):
        self.name=name; self.verts=[]; self.colors=[]; self.faces=[]; self.w=[]; self.uv=[]; self.open=[]; self.double=double
    def p(self,p,c,w,uv=(.25,.75),op=None):
        self.verts.append(v3(p)*UNIT); self.colors.append(c); self.w.append(asw(w))
        self.uv.append(uv); self.open.append(v3(op if op is not None else p)*UNIT)
        return len(self.verts)-1
    def bridge(self,r1,r2,reverse=False,loop=True):
        for n in range(len(r1)-(not loop)):
            k=(n+1)%len(r1)
            f=(r1[n],r1[k],r2[k],r2[n])
            self.faces.append(f[::-1] if reverse else f)
    def build(self):
        me=bpy.data.meshes.new(self.name)
        me.from_pydata(self.verts,[],self.faces);me.update()
        ob=bpy.data.objects.new(self.name,me);scene.collection.objects.link(ob)
        for n in arm.bones:
            group=ob.vertex_groups.new(name=n.name)
            for i,w in enumerate(self.w):
                if w.get(n.name,0)>1e-6:group.add([i],w[n.name],'REPLACE')
        ob.modifiers.new('Skin','ARMATURE').object=rig;ob.parent=rig
        uvs=me.uv_layers.new(name='Feather')
        idx=np.array([l.vertex_index for l in me.loops])
        uvs.data.foreach_set('uv',np.float32(self.uv)[idx].ravel())
        for f in me.polygons:f.use_smooth=True
        if self is bare:
            # Curl phalanges and draw the toes together away from the airflow.
            curled=[]
            for v,w in zip(self.verts,self.w):
                if 'ToesL' not in w and 'ToesR' not in w:
                    curled.append(v);continue
                x,y,z=v/UNIT
                center=-14 if 'ToesL' in w else 14
                dx=x-center;dy=y-4
                r=math.hypot(dx,dy)
                a=r/13.4
                flex=smooth(2.5,20,r)
                x=center+dx*(1.-.66*flex)
                y=4+mix(dy,(1 if dy>0 else -1)*13.4*sin(a),flex)
                z=z-9.3*(1-cos(a))
                curled.append(V((x,y,z))*UNIT)
            ob.shape_key_add(name='Rest')
            key=ob.shape_key_add(name='Curl');key.value=0
            key.data.foreach_set('co',np.float32(curled).ravel())
        if self is wings or self is train:
            ob.shape_key_add(name='Rest')
            key=ob.shape_key_add(name='Extend');key.value=0
            key.data.foreach_set('co',np.float32(self.open).ravel())
        if self is wings:
            # Scythe-shaped, swept wing silhouette during a speed dive. Maintaining
            # chord width conserves vane continuity through acceleration changes.
            sweep=[]
            for v in self.open:
                x,y,z=v/UNIT
                u=max(0,abs(x)-23)
                f=u/194.
                k=smooth(0,60,u)
                x2=23+(abs(x)-23)*(.94-.39*f)-.39*(37-y)*k
                y2=y-(.23+.49*f)*u+.34*(35-y)*k
                z2=z+.315*(y2-y)+5*sin(pi*f)
                sweep.append(V((x2 if x>0 else -x2,y2,z2))*UNIT)
            key=ob.shape_key_add(name='Sweep',from_mix=False);key.value=0
            key.data.foreach_set('co',np.float32(sweep).ravel())
        ao=me.color_attributes.new('CyclesAO','FLOAT_COLOR','POINT')
        me.color_attributes.active_color=ao
        self.ob=ob
        self.ob.select_set(True)
        return ob
    def apply(self,base,detail,normal):
        me=self.ob.data
        ao=me.color_attributes['CyclesAO']
        raw=np.empty(len(self.verts)*4,'f');ao.data.foreach_get('color',raw)
        raw=raw.reshape((-1,4))[:,0]
        if self in (train,wings):
            raw=.57*self.spread+.43*raw
        dark=np.clip(raw,0,1)[:,None]
        print(self.name,len(self.verts),len(self.faces),'AO',float(dark.min()),float(dark.mean()),float(dark.max()))
        if self in (cornea,eyes):d=.04
        elif self in (train,wings):d=.38
        else:d=.62
        rgb=np.clip(np.asarray(self.colors)*(1-d+d*dark),0,1)
        rgba=np.hstack([rgb,np.ones((len(rgb),1))])
        attr=me.color_attributes.new('Plumage','FLOAT_COLOR','POINT')
        attr.data.foreach_set('color',np.float32(rgba).ravel())
        me.color_attributes.active_color=attr
        me.color_attributes.render_color_index=1
        me.materials.append(base)
        if detail:
            nt=base.node_tree; nodes=nt.nodes;links=nt.links;ps=nodes.get('Principled BSDF')
            image=nodes.new('ShaderNodeTexImage');image.image=detail;image.location=(-680,20)
            vertex=nodes.new('ShaderNodeVertexColor');vertex.layer_name='Plumage';vertex.location=(-680,310)
            multiply=nodes.new('ShaderNodeMixRGB');multiply.blend_type='MULTIPLY';multiply.inputs[0].default_value=1;multiply.location=(-350,300)
            links.new(image.outputs[0],multiply.inputs[1]);links.new(vertex.outputs[0],multiply.inputs[2])
            links.new(multiply.outputs[0],ps.inputs['Base Color'])
            if normal:
                im=nodes.new('ShaderNodeTexImage');im.image=normal;im.location=(-700,-390)
                n=nodes.new('ShaderNodeNormalMap');n.location=(-380,-350);n.inputs['Strength'].default_value=.55
                links.new(im.outputs[0],n.inputs['Color']);links.new(n.outputs[0],ps.inputs['Normal'])
        else:
            nt=base.node_tree;vertex=nt.nodes.new('ShaderNodeVertexColor')
            vertex.layer_name='Plumage';vertex.location=(-680,310)
            nt.links.new(vertex.outputs[0],nt.nodes.get('Principled BSDF').inputs['Base Color'])
skin=Skin('Contour');wings=Skin('Remiges',True);train=Skin('Rectrices',True)
bare=Skin('Keratin');eyes=Skin('Iris');cornea=Skin('Catchlight')
def tube(m,points,radii,col,w,n=10,axis=None,ratio=1):
    points=list(map(v3,points))
    prev=None
    for i,p in enumerate(points):
        D=(points[min(i+1,len(points)-1)]-points[max(i-1,0)]).normalized()
        A=axis or (X if abs(D.x)<.9 else Y)
        U=(A-D*A.dot(D)).normalized()
        H=D.cross(U)
        row=[]
        for k in range(n):
            theta=k*2*pi/n
            v=p+radii[i]*(U*cos(theta)+H*sin(theta)*ratio)
            c=(col[i] if type(col)==list else col)*(.91+.09*cos(theta))
            row.append(m.p(v,c,w[i] if type(w)==list else w,(k/n,i/len(points))))
        if prev:m.bridge(prev,row)
        prev=row
def blob(m,c,A,B,H,color,w,n=14,K=8):
    c=v3(c);prev=None
    for j in range(K+1):
        lat=(j/K-.5)*(pi-.005)
        row=[]
        for i in range(n):
            t=2*pi*i/n
            p=c+(A*cos(t)+B*sin(t))*cos(lat)+H*sin(lat)
            col=color(t,lat) if callable(color) else color
            row.append(m.p(p,col,w,(i/n,j/K)))
        if prev:m.bridge(prev,row,A.cross(B).dot(H)<0)
        prev=row
def cat(a,b,c,d,t):return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))
def spline(nodes,t):
    t=max(0,min(t,len(nodes)-1.00001));i=int(t)
    return cat(nodes[max(0,i-1)],nodes[i],nodes[i+1],nodes[min(i+2,len(nodes)-1)],t-i)
def ringCurve(nodes,t):return [spline([r[k] for r in nodes],t) for k in range(len(nodes[0]))]
# Cross sections from pygostyle to crown. Dorsal Y,Z / ventral Y,Z / half breadth.
loft=[
 (-91,68, -90,66,.15),(-84,75,-80,58,12),(-73,83,-64,58,19),
 (-59,92,-45,57,23),(-40,103,-25,55,28.3),(-17,115,0,54,31.45),
 (0,119,24,58,31.8),(12,122,44,70,28.7),(17,126,55,90,24.7),
 (20,130,62,108,21.4),(19,137,71,123,23.7),(20,146,75,135,25.1),
 (25,154,74,145,23.35),(33,161,68,155,19.5),(44,164,59,162,10),
 (51,164.2,51.1,164.2,.05)]
def cover(t,q,f=0):
    a,b,c,d,r=ringCurve(loft,t)
    h=(1+cos(q))*.5
    off=V((sin(q),(a-c)*cos(q)/(2*r+.1),(b-d)*cos(q)/(2*r+.1))).normalized()
    return V((sin(q)*r,mix(c,a,h),mix(d,b,h)))+off*f
def neck(t):
    if t<9:return weights('Body','Neck',smooth(6.2,9,t))
    return weights('Neck','Head',smooth(8.9,10.8,t))
def plumage(t,q):
    b=mix(C('2955bd'),C('456fc9'),smooth(.6,-.85,cos(q)))
    b=mix(b,C('94adde'),smooth(-.18,-.76,cos(q))*smooth(4,2.3,t))
    h=mix(C('121521'),C('28324b'),(.41+.52*cos(q))*smooth(10.8,14,t))
    boundary=6.84+1.49*cos(q)-.21*cos(7*q)+.09*cos(13*q)
    return mix(b,h,smooth(-.24,.2,t-boundary))
N=52
last=None
for i in range(61):
    row=[];t=i/4
    for j in range(N+1):
        q=2*pi*j/N
        row.append(skin.p(cover(t,q),plumage(t,q),neck(t),(.51+j/N*.48,t/15)))
    if last:skin.bridge(last,row,False,False)
    last=row
# Feed layers of overlapping lanceolate hackles and mantle feathers on top of loft.
for t0 in [2.95,3.75,4.53,5.3,6.04,6.8,7.57,8.28,8.88,9.47,10,10.47,10.95,11.41,11.88,12.35,12.8,13.25,13.72,14.18]:
    hd=t0>8.2
    k=42 if hd else 30
    for j in range(k):
        t=t0+seed.uniform(-.13,.13); q=2*pi*(j+(t0%1)*1.9+seed.uniform(-.12,.12))/k
        if 10.97<t<13.5 and cos(q)<.71:continue
        if 3<t<7.5 and abs(sin(q))>.74 and cos(q)>.3:continue
        width=pi/k*seed.uniform(.92,1.21)
        h=seed.uniform(.8,1.4) if hd else seed.uniform(1.15,1.86)
        lift=seed.uniform(.48,1.55)*(1.15 if hd else 1.1)
        tilt=seed.uniform(-.06,.06)+sin(q)*.04
        brightness=seed.uniform(.82,1.25)
        last=None
        for a,f in [(0,.45),(.36,1),(.75,.85),(.94,.45),(1,.02)]:
            row=[]
            for l in (-1,0,1):
                tt=t-a*h
                qq=q+a*tilt+l*f*width
                v=cover(tt,qq,lift*(.3+.6*a-.62*abs(l)*f)-.8*(1-a)**4)
                # Raise the crown tips to keep the silhouette alive.
                if t>12.4 and cos(q)>.05:v.z+=lift*1.12*a*a*cos(q)
                c=plumage(tt+.17,qq)*brightness*(1.13-.22*abs(l))
                row.append(skin.p(v,c,neck(tt),((l+1)*.245,a)))
            if last:skin.bridge(last,row,True,False)
            last=row
# The center of the back and nape are close to the tracking camera. Stagger
# the scapular and nuchal tracts along the changing curvature of the spine.
rng=random.Random(5856)
for k in range(20):
    nape=k>10
    start=2.27+k*.549 if not nape else 8.34+(k-11)*.68
    count=10 if not nape else 14
    for j in range(count):
        q0=(j-(count-1)*.5+rng.uniform(-.26,.26)+.36*(k%2))*(.14 if not nape else .156)
        t0=start+rng.uniform(-.19,.19)
        if nape and abs(q0)>.77 and t0>10.75:continue
        length=rng.uniform(1.23,1.86) if not nape else rng.uniform(.74,1.17)
        width=rng.uniform(.081,.139) if not nape else rng.uniform(.072,.117)
        lift=rng.uniform(1.62,2.68)
        arc=sin(q0)*.25+rng.uniform(-.095,.095)
        shade=rng.uniform(.84,1.29)
        last=None
        for u,sw in [(0,.34),(.36,.95),(.62,1),(.83,.72),(.96,.29),(1,.01)]:
            row=[]
            for r in (-1,0,1):
                t=t0-length*u+.08*abs(r)*sw
                q=q0+arc*u+width*r*sw
                h=lift*(smooth(0,.52,u)-.32*abs(r)*sw)-.38*(1-u)
                v=cover(t,q,h)
                if nape and t>12:v.z+=.55*u
                col=plumage(t+.22,q)*shade*(1.21-.29*abs(r)+.12*u)
                row.append(skin.p(v,col,neck(t),(.245+.235*r,u)))
            if last:skin.bridge(last,row,True,False)
            last=row
# Upper tail coverts overlap the roots of the rectrices rather than ending
# at the body loft. The distal weights pick up the tail pitch and steering.
for k in range(3):
    for j in range(-3,4):
        x=(j+(k%2)*.35)*4.28
        y0=-56+k*8+abs(x)*.48; y1=-103+8*k+abs(x)*.52+rng.uniform(-4,4)
        shade=rng.uniform(.88,1.18)
        last=None
        for u,sw in [(0,.27),(.25,.88),(.53,1),(.79,.81),(.96,.39),(1,.01)]:
            row=[]
            for r in (-1,0,1):
                y=mix(y0,y1,u)
                z=82+.288*(y+52)+3.44+1.25*k+4*sin(pi*u)+smooth(-94,-54,y)*7.15
                z-=abs(x)*.32+1.43*abs(r)*sw
                col=mix(C('315fcd'),C('253f9a'),u)*shade*(1.14-.34*abs(r))
                row.append(skin.p((x*(.85+.26*u)+r*sw*4.6,y,z),col,weights('Body','Tail',smooth(-52,-90,y)),(.245+.235*r,u)))
            if last:skin.bridge(last,row,True,False)
            last=row
# Project the short facial feathers onto the curved cranial profile.
def face(s,y,z,d=0):
    t=11.5;q=1.78
    for _ in range(6):
        v=cover(t,q)
        a=(cover(t+.01,q)-v)*100; b=(cover(t,q+.01)-v)*100
        det=a.y*b.z-a.z*b.y
        if abs(det)<1.e-3:break
        t=max(8.25,min(13.95,t+((y-v.y)*b.z-(z-v.z)*b.y)/det))
        q=max(.12,min(3.08,q+((z-v.z)*a.y-(y-v.y)*a.z)/det))
    v=cover(t,q,d);v.x*=s;return v
vermilion=C('f23117');carmine=C('ac231c')
for s,j in [(-1,'L'),(1,'R')]:
    # Black postocular feathers radiate from the eye into the nape.
    for i in range(370):
        y0=rng.uniform(33,69); z0=rng.uniform(130.8,155.5)
        if y0>64 and (z0<140 or z0>153):continue
        if y0<37 and z0>153:continue
        radius=math.hypot(y0-54,z0-142)
        if radius<5.85:continue
        length=rng.uniform(3.55,7.33)
        width=rng.uniform(.41,1.14)
        theta=math.atan2(z0-142,y0-54)
        blend=1.-smooth(5.85,14.,radius)
        dy=mix(-1,cos(theta),blend)
        dz=mix((z0-142)*.033+.09,sin(theta)*.77,blend)
        axis=V((0,dy,dz)).normalized()
        lift=rng.uniform(.33,.91)
        shade=mix(C('0c0e19'),C('2b3448'),rng.uniform(.12,.84))
        last=None
        for u,sw in [(0,.61),(.35,.97),(.71,.71),(1,.02)]:
            row=[]
            for r in (-1,0,1):
                y=y0+length*axis.y*u+axis.z*width*sw*r
                z=z0+length*axis.z*u-axis.y*width*sw*r
                v=face(s,y,z,lift*(u+.57*sin(pi*u))-.13*abs(r))
                row.append(skin.p(v,shade*(1-.31*abs(r)), 'Head',(.245+.235*r,u)))
            if last:skin.bridge(last,row,s<0,False)
            last=row
    # A narrow commissural flange extends the bill from the rictal bristles.
    last=None
    for u in range(9):
        f=u/8.
        row=[]
        for k in (-1,0,1):
            v=face(s,67.7+6.1*f,132.25+.48*f+k*(.16+.95*f),.47-.32*abs(k))
            c=mix(C('31101a'),C('ad2315'),smooth(0,.94,f))
            row.append(bare.p(v,c*(1-.27*abs(k)),'Head'))
        if last:bare.bridge(last,row,s>0,False)
        last=row
    # Short swept bristles soften the transition from the forehead to the bill.
    bristle=random.Random(551+s)
    for i in range(106):
        a=bristle.uniform(11.14,13.92)
        q=bristle.uniform(2.44,3.14)
        length=bristle.uniform(.18,.44);width=bristle.uniform(.018,.035)
        flow=bristle.uniform(.051,.19)
        if a<11.62 and q>2.79:continue
        last=None
        for u,w in [(0,.7),(.53,1),(1,.025)]:
            row=[]
            for r in (-1,0,1):
                qq=(q-u*flow+w*r*width)*s
                tt=a+u*length
                v=cover(tt,qq,.14+.72*u-.08*abs(r))
                c=mix(C('14171d'),C('343946'),bristle.uniform(.18,.74))
                row.append(skin.p(v,c,'Head',(.245+.235*r,u)))
            if last:skin.bridge(last,row,s<0,False)
            last=row
    N=V((s,.23,.19)).normalized();A=Z.cross(N).normalized();B=N.cross(A)
    O=face(s,54,142,.79)
    # Thin dark limbus, radial golden iris and reflective pupil.
    prev=None
    for r,h,color in [(5.23,-.22,C('151823')),(5.04,.89,C('1c202c')),(4.42,1.11,C('121217')),(4.27,1.29,C('27180d')),(3.8,1.63,C('bf910a')),(3.2,1.96,C('ffcc31')),(2.76,2.15,C('ffe179')),(2.18,2.35,C('080708')),(1.85,2.58,C('0d0d0e')),(.01,2.86,C('050609'))]:
        row=[]
        for i in range(40):
            theta=i*2*pi/40
            v=O+.917*r*(cos(theta)*A+sin(theta)*B)+N*h*.904
            row.append(eyes.p(v,color*seed.uniform(.67,1.14),'Eye'+j))
        if prev:eyes.bridge(prev,row)
        prev=row
    for da,db,r in [(s*.95,1.57,.68),(-s*1.6,-1.3,.26)]:
        blob(cornea,O+.917*(A*da+B*db)+N*2.42,A*r,B*r*.89,N*r*.42,C('fcffff'),'Eye'+j,10,6)
    # Hinged upper eyelid, recessed when open
    last=None
    for k in range(7):
        a=k*pi/12
        row=[]
        for u in range(19):
            h=pi*(.02+.96*u/18)
            v=O+4.82*(A*cos(h)+B*sin(h)*cos(a)+N*sin(h)*sin(a))*.99
            row.append(bare.p(v,mix(C('0f1421'),C('293346'),k/6),'Lid'+j))
        if last:bare.bridge(last,row,False,False)
        last=row
# Curved mandibles, dark commissure, tomial edges and nares
for top in (True,False):
    last=None
    for y,w,z,h,g in [(63,10,132.8,7.5,5.8),(69,9.83,132.8,9.6,6.1),(75,8.87,133.1,9.29,6.52),(81,7.28,133.5,8.52,6.15),(88,5.69,133.5,7.55,5.34),(94,4.1,133.2,6.14,4.35),(100,2.79,132.5,4.15,2.69),(104,1.37,131.42,2.29,1.3),(106,.055,129.8,.08,.05)]:
        row=[]
        for i in range(21):
            a=(i/20-.5)*pi
            H=cos(a)**(1.29 if top else .92)
            v=V((w*sin(a)*(1 if top else .912),y,z+(h*H if top else -g*H-.42)))
            c=mix(C('b8161c'),C('fd3c24'),sat(.04+(y-63)/66+.57*H))*(1 if top else .82)
            row.append(bare.p(v,c,'Head' if top else 'Jaw'))
        row.append(bare.p((0,y,z-.18),C('471e0b'),'Head' if top else 'Jaw'))
        if last:bare.bridge(last,row,not top)
        last=row
    for s in (-1,1):
        if top:
            blob(bare,V((7.89*s,77,136.4)),V((-.73*s,2.52,-.35)),V((-.41*s,0,.67)),V((.33*s,.02,.2)),C('47151a'),'Head')
        tube(bare,[(9*s,65,132.8),(9.6*s,69,132.8),(8.6*s,75,133.1),(7.14*s,81,133.4),(5.5*s,88,133.42),(4.15*s,94,133),(2.62*s,100,132.3),(.51*s,105.1,130.5)],[.2,.39,.39,.36,.32,.24,.18,.01],C('48131c'),'Head' if top else 'Jaw',6,X)
# Wings fold through a shaped surface correspondence. Each feather has a curved
# rachis, camber and its own tip. The wrist and fingers then flex under load.
slate=C('213b8f'); charcoal=C('1b2849'); cobalt=C('2246ab'); azure=C('3c77d7')
def dock(y,h,extra):
    # Top, lower edge, lateral frontier. Wrap the shoulder over the scapula.
    rows=[(32,102,83,23),(20,114,77,32),(5,117,74,36),(-12,114,69,37),
          (-32,109,70,36),(-53,101,67,33),(-70,92,65,29),(-91,81,61,22),(-120,68,58,13),(-142,61,54,10)]
    for k in range(len(rows)-1):
        if y>=rows[k+1][0]:break
    u=k+sat((y-rows[k][0])/(rows[k+1][0]-rows[k][0]))
    _,top,bt,side=ringCurve(rows,u)
    theta=.15+1.69*h
    return V(((side+extra)*sin(theta)**.7,y,mix(top,bt,(1-cos(theta))*.82)+extra*cos(theta)))
def airborne(x,y,d):
    # pre-rotate for the horizontal flying attitude
    arch=5.8*sin(pi*sat((y+57)/95))
    return V((x,y,105+arch+.309*y+d+4*sin(x/68)))
def joint(j,x):
    if x<129:return weights('Scapula'+j,'Wrist'+j,smooth(76,125,x))
    return weights('Wrist'+j,'Finger'+j,smooth(133,184,x))
def mirror(s,v):return V((s*v.x,v.y,v.z))
# Each side uses a second thin contiguous contour as an anatomically rounded
# leading edge and as an undercoat to keep gaps between individual feathers small.
for s,j in [(-1,'L'),(1,'R')]:
    last=None
    caps=[(28,17,40,22,-33,80),(25,14,27,41,-46,78),
          (8,0,9,76,-45,71),(-12,-27,-21,102,-44,61),
          (-32,-48,-42,130,-41,48),(-49,-61,-55,152,-33,34),
          (-67,-74,-73,171,-24,20),(-90,-95,-93,185,-17,8),(-102,-103,-102,192,-15,1)]
    for i in range(29):
        q=i/28
        top,mid,bt,x,ey,width=ringCurve(caps,q*8)
        row=[]
        for k in range(25):
            a=k*pi/12
            u=(1.-cos(a))*.5
            h=mix(.025,.97,u);y=mix(top,bt,h)+sin(pi*h)*(mid-(top+bt)*.5)
            p=dock(y,h,(-2.15+3.15*sin(a))*smooth(1.1,.15,q))
            if q<.13:p.x*=.65+.35*smooth(0,.13,q)
            p.z-=2.5+.8*cos(a)
            op=airborne(x,ey+(1-u)*width,(3.8*sin(a)-1.5)*(1-q)+2*cos(a)-4.05*smooth(113,155,x))
            col=mix(mix(cobalt,slate,smooth(.28,.52,q)),C('aabde0'),sat(-sin(a)*3)*smooth(.7,.45,q))
            row.append(wings.p(mirror(s,p),col,joint(j,x),(.5+.48*q,k/24),mirror(s,op)))
        if last:wings.bridge(last,row,s<0,False)
        last=row
    def quill(start,end,sw,ew,shade,level,white=0,primary=False,tip=0.12,narrow=.0):
        y0,h0,x0,Y0=start;y1,h1,x1,Y1=end
        ang=atan2(Y1-Y0,x1-x0)
        prev=None
        br=seed.uniform(.79,1.16)
        twist=rng.uniform(-.14,.1)
        fray=rng.uniform(-.24,.17)
        bar=rng.uniform(.78,.94)
        fall=rng.uniform(-1.2,.8)
        if primary:
            narrow+=rng.uniform(-.079,.05)
            white+=rng.uniform(-.011,.012)
        profile=[(0,.42),(.23,.87),(.41,1.),(.62,.93),(.65,.91),(.676,.87),(.74,.85),(.83,.77),(.91,.67),(.963,.46),(.996,.16),(1,.018)] if primary else [(0,.42),(.24,.78),(.42,1),(.6,.99),(.77,.87),(.895,.76),(.956,.59),(.99,.33),(1,.01)]
        for u,width in profile:
            row=[]
            t=sin(pi*u)
            y=mix(y0,y1,u);h=mix(h0,h1,u)+.046*t
            bx=mix(x0,x1,u)+1.4*t+twist*ew*sin(pi*u)
            by=mix(Y0,Y1,u)+1.8*t+twist*ew*u*u
            # White primary bases are exposed on extension.
            whitef=smooth(.872+white*.018,.923,u) if primary else 0
            c=mix(shade,C('fcfcf8'),whitef)
            for r in ((-1,-.49,-.04,0,.04,.58,1) if primary else (-1,-.44,0,.51,1)):
                a=r*width
                a*=1+smooth(.76,.95,u)*(r*twist+fray)
                if r==1 and abs(u-bar)<.052:a*=.84
                d=ew*a*(1.+r*narrow)
                # positive chord coordinate towards trailing edge
                skew=twist*d*u-.94*abs(r)*smooth(.81,.99,u)
                x=bx+d*sin(ang)+skew*cos(ang);yy=by-d*cos(ang)+skew*sin(ang)
                ridge=(1-r*r)*width
                e0=level+1.44*ridge-.47*r+.68*u+fall*u*u+.19*(r==0)
                op=airborne(x,yy,e0-1.02*u+tip*u**4)
                p=dock(y+a*sw*3.5,max(-.037,h-sw*a),e0+.35+u)
                if primary:p.z-=u*1.5
                c2=c*br*(.98+.19*ridge+.16*u*u-.31*abs(r)+.15*(r==0))
                if primary:
                    calamus=mix(C('204399'),C('0c1022'),smooth(-.44,.17,r))
                    c2=mix(calamus*br*(1.1-.29*abs(r)),C('f4f7ff'),whitef)
                    c2=mix(c2,C('617590'),.19*(r==0))
                row.append(wings.p(mirror(s,p),c2,joint(j,bx),(.009+.236*(r+1),u),mirror(s,op)))
            if prev:wings.bridge(prev,row,s<0,False)
            prev=row
    # P1 through P10, separated outer fingers with a long, slightly slotted tip
    tips=[(149,-50),(164,-46),(177,-44),(192,-42),(205,-36),(217,-28),(222,-12),(216,3),(203,14),(176,25)]
    for i,(x,y) in enumerate(tips):
        k=i/9
        x+=rng.uniform(-1.4,1.2);y+=rng.uniform(-.82,.82)
        quill((-24-9*k,.83-.5*k,101+23*k,-5+37*k),(-88-33*sin(k*2.27),.87-.59*k,x,y),.122,9.7-2.66*k,mix(charcoal,slate,k),-1.2+.15*i,.647-.021*k,True,-1+6*k,-.19)
    # Rounded secondary fan
    for i in range(11):
        k=i/10
        quill((4-22*k,.69-.52*k,25+74*k,18-14*k),(-48-50*k+rng.uniform(-1.9,1.7),.98-.69*k+rng.uniform(-.03,.04),30+112*k+seed.uniform(-1.15,1),-47-15*sin(k*pi*.93)+rng.uniform(-1.8,2.2)),.147,10.6,mix(C('2a51ba'),C('21348b'),k),1.8-.14*i,0,False,.55)
    # Greater, median, lesser covert tracts, interleaved.
    for row,sz in enumerate([14,15,16,14]):
        for i in range(sz):
            f=(i+.4*(row%2)+rng.uniform(-.19,.19))/(sz-.6)
            h=1.08-.59*f
            start=(23-48*f+.85*row,.57-.41*f-.12*row,23+99*f,26+5*f)
            end=(5-78*f+3.2*row+rng.uniform(-2,2),h-.183*row+rng.uniform(-.038,.038),29+116*f+seed.uniform(-1.5,1.5),(-30+26*f**4)-6*sin(f*pi)+row*15+seed.uniform(-2.4,2.65))
            # sweep short upper rows to cover the mantle without crossing the spine
            end=(end[0],max(.045,end[1])+.048*sin(f*pi),end[2],end[3])
            body=mix(cobalt,azure,sat(row*.24))
            shade=mix(body,slate,smooth(.55,.97,f+.08-.035*row))
            quill(start,end,.146,9.25-row*.77,shade,2.21+row*1.26-.047*i,0,False,.09)
    for i in range(3):
        quill((-20,.18,105,32),(-49+i*3,.25+i*.05,159-i*6,18-5*i),.1,5,slate,6.55-.36*i)
# Twelve graduated rectrices. The center pair carry the long blue pennants.
# A three-joint spline propagates the twist of the tail to the white tips.
def train_weights(t):
    if t<99:return weights('Body','Tail',smooth(52,84,t))
    if t<194:return weights('Tail','Train',smooth(101,174,t))
    return weights('Train','Streamer',smooth(195,262,t))
for side in (-1,1):
    for i,length in enumerate((342.,260.,218.,185.,159.,134.)):
        end=length+rng.uniform(-1.65,1.1)
        brightness=rng.uniform(.88,1.08)
        f=i/5.
        last=None
        for t in sorted(set([0.,.09,.16,.23,.31,.40,.47,.53,.58,.62,.67,.73,.78,.82,.845,.872,.889,.91,.929,.95,.971,.986,.996,1.])):
            row=[]
            y=mix(-52.,-end,t)
            w=.94-.15*smooth(.05,.9,t) if i==0 else 1.
            w*=1.-.986*smooth(.955,1.005,t)**2
            w*=1.-.37*smooth(.31,0,t)
            band=smooth(.499,.553,t-.03*f) if i!=0 else 0.
            white=smooth(.873,.893,t) if i==0 else smooth(.76,.817,t-.005*i)
            for r in (-1,-.54,-.053,0,.053,.54,1):
                # Overlap the streamers by a narrow margin at rest.
                x0=side*((2+i*1.91)+(4.78+1.74*i)*smooth(0,.78,t))
                x1=side*((2+i*1.9)+(6.61+12.53*i)*t)
                dx=r*w*(9.61+1.34*f)
                yy=y+1.37*abs(r)*t*t+.41*r*t
                z=80+.18*(yy+54)-.89*i+1.47*(1-abs(r))+1.93*sin(pi*t)+.17*(r==0)
                z-=mix(4.4,1.06,smooth(0,1,i))*smooth(.73,1,t)
                op=V((x1+dx,yy+f*12*t,z+1.8*t+2.*t*f))
                core=mix(C('274698'),C('2c52b7'),smooth(.17,.88,t))
                col=mix(mix(core,C('101527'),band),C('f5f7fe'),white)
                color=col*brightness*(1.08-.29*abs(r))
                color=mix(color,C('7591d4'),.15*(r==0))
                row.append(train.p((x0+dx,yy,z),color,train_weights(-yy),(.006+.238*(r+1),t*(.76+length/157)),op))
            if last:train.bridge(last,row,True,False)
            last=row
# Flexed tarsus, anisodactyl toes and hooked nails
for s,j in [(-1,'L'),(1,'R')]:
    thigh='Leg'+j;heel='Foot'+j;toe='Toes'+j
    x=s*14
    tube(skin,[(x,8,67),(x,4,61),(x,-2,55),(x,-6,46),(x,-8,40),(x,-8,38)],[10,11,10,7.5,4.8,1],C('4972c2'),[weights('Body',thigh,t) for t in [0,.4,.78,.94,1,1]],14,X)
    # Overlapping blue crural feathers bridge the thigh and the red tarsus.
    tuft=random.Random(121+s)
    for k in range(18):
        theta=2*pi*k/18
        radial=X*cos(theta)+Y*sin(theta)
        U=Y*cos(theta)-X*sin(theta)
        n=tuft.uniform(.72,1.1)
        col=mix(C('3159a2'),C('5077cb'),tuft.random())
        last=None
        for u,f in [(0,.4),(.35,1),(.78,.62),(1,.02)]:
            row=[]
            for w in (-1,0,1):
                v=V((x,-.4-7.1*u,57.2-15.*u*n))
                v+=radial*(9.5-4.1*u+1.47*sin(pi*u)-.63*abs(w)*f)+U*w*f*2.31
                row.append(skin.p(v,col*(1-.27*abs(w)),thigh,(.245+.235*w,u)))
            if last:skin.bridge(last,row,True,False)
            last=row
    tube(bare,[(x,-7,49),(x,-8,40),(x,-8,36),(x,-6,31),(x,1,12),(x,4,6),(x,4,4)],[2.3,2.2,2.72,2.16,2,2.82,1.58],[carmine,vermilion,carmine,vermilion,vermilion,carmine,carmine],[thigh,thigh,weights(thigh,heel,.48),heel,heel,heel,toe],12,X)
    for a in range(10):
        p=V((x,-6+a*.976,30-a*2.52))
        tube(bare,[p-Z*.74,p+Y*.19,p+Z*.86],[2.08,2.23,2.11],[carmine,vermilion,C('f64b32')],heel,9,X)
    for i,(dx,dy) in enumerate([(-14.5,18),(-1.7,28),(14.5,19.5),(0,-20)]):
        f=V((s*dx,dy,0));T=f.normalized();base=V((x,4,4))
        across=T.cross(Z)
        end=base+f-Z*1.85
        tube(bare,[base+f*k-Z*h for k,h in [(0,0),(.22,1.6),(.48,.92),(.62,1.92),(.81,1.17),(.96,1.89),(1,1.85)]],[2.35,1.7,1.78,1.44,1.52,1.37,1.18],[vermilion,carmine,vermilion,carmine,vermilion,vermilion,carmine],toe,9,across)
        for k in range(6):
            u=.28+k*.126
            center=base+f*u-Z*(1.34+.31*cos(u*11))
            tube(bare,[center-T*.55,center+Z*.29,center+T*.55],[1.61,1.75,1.57],
                [carmine,vermilion,C('e6442b')],toe,8,across)
        tube(bare,[end-T,end+T*1.84+Z*1.14,end+T*4.22,end+T*6.05-Z*1.96],[1.47,1.26,.84,.08],[C('a13a2a'),C('512a30'),C('251e24'),C('171822')],toe,8,across)
def image(name,arr,color):
    H,W,_=arr.shape
    im=bpy.data.images.new(name,W,H,alpha=False,float_buffer=False)
    im.colorspace_settings.name='sRGB' if color else 'Non-Color'
    im.pixels.foreach_set(np.float32(np.dstack([arr,np.ones((H,W))])).ravel())
    im.update();im.pack();return im
def velvet():
    # Coherent oblique barb strokes, narrow spine and marginal wear.
    rng=np.random.default_rng(110)
    n=736
    y,x=np.mgrid[0:1:1j*n,0:1:1j*n]
    d=np.abs((x-.245)/.236)
    param=y-.215*np.power(d,1.31)-.11*y*d+.016*np.sin(5*y)*d
    noise=rng.normal(0,1,(n,n))
    def stria(p):
        k=(p*1800).astype('int')%32768
        return rng.uniform(-1.,1.,(32768,))[k]
    stroke=stria(param*.29)+.71*stria(param*.71)
    fine=.6*np.sin(param*870)+.52*np.sin(param*1226)
    spine=np.exp(-d*d*5500)
    split=np.maximum(0.,-stroke-.88)*np.power(np.clip(d,.0,1),3)
    # Low-frequency clustered barbs survive mipmapping at chase distance.
    pattern=.056*stria(param*.018)+.025*np.cos(54*param+.78*np.sin(19*y))
    groove=.115*np.exp(-((d-.049)**2)*1312.)
    tone=.864+pattern-groove+.082*stroke+.052*fine+.24*spine-.22*split-.065*d+.017*noise
    body=.89+.064*stria((x-.5)*6.2+.016*np.sin(21*y)+.041*np.sin(y*10))+.02*noise
    tone=np.where(x<.495,tone,body)
    height=np.where(x<.495,stroke*.049+fine*.11+1.22*spine+pattern*1.6-groove-.43*split,body*.7)
    dy,dx=np.gradient(height)
    nm=np.dstack([-dx*2.4,-dy*2.4,np.ones_like(dx)])
    nm/=np.linalg.norm(nm,axis=2)[:,:,None]
    return image('Barbs',np.clip(np.dstack([tone,tone,tone]),.45,1),True),image('Rachis',.5+.5*nm,False)
def material(name,rough,double=False):
    m=bpy.data.materials.new(name);m.use_nodes=True;m.use_backface_culling=not double
    p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Roughness'].default_value=rough
    if 'Specular IOR Level' in p.inputs:p.inputs['Specular IOR Level'].default_value=.22 if rough>.4 else .46
    return m
allParts=[skin,wings,train,bare,eyes,cornea]
for m in allParts:m.build()
scene.render.engine='CYCLES';scene.cycles.device='CPU'
scene.cycles.samples=28;scene.cycles.use_denoising=False
bpy.context.view_layer.objects.active=skin.ob
scene.render.bake.target='VERTEX_COLORS'
# AO is retained as a source channel in the blend and precombined into albedo for GLB.
for m in (train,wings):m.ob.data.shape_keys.key_blocks['Extend'].value=1.
bpy.ops.object.bake(type='AO',target='VERTEX_COLORS')
for m in (train,wings):
    raw=np.empty(len(m.verts)*4,'f')
    m.ob.data.color_attributes['CyclesAO'].data.foreach_get('color',raw)
    m.spread=raw.reshape((-1,4))[:,0]
    m.ob.data.shape_keys.key_blocks['Extend'].value=0.
bpy.ops.object.bake(type='AO',target='VERTEX_COLORS')
barbs,height=velvet()
for m,rough in zip(allParts,[.62,.55,.59,.45,.18,.09]):
    tex=m in (skin,wings,train)
    m.apply(material(m.name,rough,m.double),barbs if tex else None,height if tex else None)
for p in rig.pose.bones:p.rotation_mode='XYZ'
# Provide a rest view with protective lids recessed at the brow.
for j in 'LR':rig.pose.bones['Lid'+j].rotation_euler.y=-1.82 if j=='R' else 1.82
scene.world=bpy.data.worlds.new('Daylight')
scene.world.color=(.43,.49,.61)
bpy.ops.object.select_all(action='DESELECT')
rig.select_set(True);bpy.context.view_layer.objects.active=rig
bpy.ops.wm.save_as_mainfile(filepath=str(here/'Magpie.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(out/'magpie.glb'),export_format='GLB',export_animations=False,export_vertex_color='ACTIVE',export_rest_position_armature=True,export_tangents=False,export_morph=True,export_morph_normal=True,export_skins=True,export_all_vertex_colors=False)
