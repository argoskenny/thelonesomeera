"""Offline procedural source for the materials of After Rain.

Python 3.12, numpy, opencv-python-headless, Pillow.
Run this file once to rebuild assets. No source photos or web services.
All fields are periodic, including displaced cracks and material boundaries.
"""
from pathlib import Path
import sys
import numpy as np
import cv2
from PIL import Image

ASSETS = Path(__file__).resolve().parent.parent / "assets"
ASSETS.mkdir(exist_ok=True)
N = 2048
Y, X = np.mgrid[:N, :N].astype("f")
rng = np.random.default_rng(91)

def unit(a):
    return np.clip(a, 0, 1)

def std(a):
    return (a-a.mean()) / max(0.0001, float(a.std()))

def byte(a):
    return np.uint8(np.clip(a+0.5, 0, 255))

def sample(a,u,v):
    return cv2.remap(a, np.float32(u), np.float32(v), cv2.INTER_CUBIC, borderMode=cv2.BORDER_WRAP)

def noise(cells, rows=None, u=X, v=Y):
    ny = rows or cells
    return std(sample(rng.standard_normal((ny,cells), dtype="f"), u*(cells/N),v*(ny/N)))

def raw():
    return rng.standard_normal((N,N),dtype="f")

def scales(*params):
    return std(sum(noise(*p[1:])*p[0] for p in params))

def blur(a,s):
    k = int(np.ceil(3*s))
    return cv2.GaussianBlur(np.pad(a,k,mode="wrap"),(0,0),s)[k:-k,k:-k]

def strokes(roots,seed):
    """Multisampled random fracture propagation with bifurcation and arrest."""
    r = np.random.default_rng(seed)
    ss = 2
    mask = np.zeros((N*ss,N*ss),np.uint8)
    def draw(a,b,w,dark):
        for dy in range(-N,N+1,N):
            for dx in range(-N,N+1,N):
                if max(a[0],b[0])+dx < -6 or min(a[0],b[0])+dx > N+6: continue
                if max(a[1],b[1])+dy < -6 or min(a[1],b[1])+dy > N+6: continue
                p = (round((a[0]+dx)*ss),round((a[1]+dy)*ss))
                q = (round((b[0]+dx)*ss),round((b[1]+dy)*ss))
                cv2.line(mask,p,q,round(255*min(1,dark)),max(1,round(w*ss)-1),cv2.LINE_AA)
    def split(p,a,length,width,steps):
        orig = a
        t = 0.
        while t < length:
            dist = min(length-t,r.uniform(5,29))
            a = 0.91*a+0.09*orig+r.normal(0,.32)
            b = a + r.normal(0,.34)
            q = p + dist*np.array([np.cos(b),np.sin(b)])
            m = (q+p)*.5 + r.normal(0,dist*.115,2)
            w = width*r.uniform(.6,1.5)*(1-.69*t/length)
            dark = r.uniform(.85,1.2)*min(1,w/.82)
            draw(p,m,w,dark)
            draw(m,q,w,dark)
            if steps>0 and r.random()<.13:
                delta = r.choice([-1.,1.])*r.uniform(.58,1.55)
                split(q,a+delta,r.uniform(.12,.48)*length,.63*w,steps-1)
            p=q
            t+=dist
    for x,y,angle,length,width in roots:
        split(np.array([x,y]),angle,length,width,2)
    return cv2.resize(mask,(N,N),interpolation=cv2.INTER_AREA).astype("f")/255

def chippings():
    """Warped periodic Voronoi cells, with independent quartz, basalt and binder."""
    k = 587
    scale = k/N
    u = X*scale+.13*noise(780)+.044*raw()
    v = Y*scale+.13*noise(780)+.044*raw()
    i = np.int32(np.floor(u))
    j = np.int32(np.floor(v))
    u -= i; v -= j
    jitter = rng.uniform(.038,.962,(4,k,k)).astype("f")
    low = np.full_like(X,8)
    second = low.copy()
    albedo = np.zeros_like(X)
    height = np.zeros_like(X)
    for a in (-1,0,1):
        for b in (-1,0,1):
            ii,jj=(i+a)%k,(j+b)%k
            dx,dy = u-(a+jitter[0,jj,ii]),v-(b+jitter[1,jj,ii])
            dist = dx*dx+dy*dy
            pick = dist<low
            second = np.where(pick,low,np.minimum(second,dist))
            low = np.minimum(low,dist)
            albedo[pick] = jitter[2,jj[pick],ii[pick]]
            height[pick] = jitter[3,jj[pick],ii[pick]]
    chamfer = unit(np.sqrt(second)*4.8-np.sqrt(low)*4.8-.13)
    stone = chamfer*unit(height*2-.02)
    return stone,albedo,low

def asphalt():
    global rng
    rng = np.random.default_rng(3129)
    grain,stone,edge = chippings()
    hair = [(r[0]*N, r[1]*N, r[2]*6.28, 85+r[3]**1.5*680, 0.7+r[4]*1.5) for r in rng.random((18,5))]
    hair = strokes(hair,301)
    ink = unit((1.15+.2*noise(390)+.22*raw())*hair)
    crag = unit(blur(ink,2)*2.4)
    cavities = unit((noise(430)+.2*noise(120)-1.85)*1.8)
    wear = scales((1,5,3),(.7,12,9),(.7,31,26),(.77,88,70),(.45,206),(.39,373))
    wear = unit(wear*.5+.55)
    grit = raw()
    salt = unit((noise(700)+.55*grit-2.05)*2.5)
    polish = unit(.5+.15*noise(89,11)+.22*noise(8)+.14*noise(314,127))
    big = scales((1,6),(.66,16),(.45,47),(.22,111))
    dist = (grain*(stone**2*48+13)-14) * (1.09-wear*.35)
    gray = (85+dist+wear*13+big*7+polish*7+grit*9+salt*29
            -cavities*26-ink*47-crag*14)
    warm = scales((.8,13),(.44,70),(.32,200),(.5,450)) * 2.8
    img = np.dstack((gray+warm+1,gray+.4*warm,gray-warm*.58-.5))
    Image.fromarray(byte(img)).save(ASSETS/"asphalt.jpg",quality=92,optimize=True,subsampling=2)
    # In units of one texel. Grooves affect the shoulder normal as well as roughness.
    h = ((.54*grain-.23*edge+.16*grit-.36*cavities)*(.92-.25*wear)
            -ink*.85-crag*.5+.15*noise(130)+.52*noise(29)+.89*noise(8))
    dx = (np.roll(h,1,1)-np.roll(h,-1,1))*.52
    dy = (np.roll(h,-1,0)-np.roll(h,1,0))*.52
    nz = 1/np.sqrt(1+dx*dx+dy*dy)
    rough = .88-.093*wear-.095*polish+.06*big-.12*stone*grain+.18*crag+.08*cavities
    # A spherical codebook: 81 unit normals and three roughness classes.
    # PNG palette prevents JPEG chroma bleeding between the two tangent axes.
    levels = np.array([-.51,-.31,-.175,-.076,0,.076,.175,.31,.51])
    sel = lambda v: np.searchsorted((levels[1:]+levels[:-1])*.5,v)
    ix = sel(dx*nz)+9*sel(dy*nz)+81*np.searchsorted([.71,.834],rough)
    pixels = Image.frombytes('P',(N,N),np.uint8(ix).tobytes())
    pal = []
    alpha = []
    for a in [.638,.768,.909]:
        for y in levels:
            for x in levels:
                pal.extend(byte(np.array([x,y,np.sqrt(1-x*x-y*y)])*127.5+127.5))
                alpha.append(round(a*255))
    pixels.putpalette(pal)
    pixels.save(ASSETS/'relief.png',transparency=bytes(alpha))
    print("Asphalt mean/std, tangent RMS",gray.mean(),gray.std(),dx.std())

def wetness():
    global rng
    rng = np.random.default_rng(1112)
    # Radial/depression field. Large-scale warps disturb both the rim and the floor.
    u = X+scales((1,9),(.6,19),(.23,45),(.075,135),(.032,510))*27
    v = Y+scales((1,7),(.7,24),(.22,51),(.08,160),(.029,480))*24
    depth = std(noise(6,5,u,v)+.72*noise(13,9,u,v)+.53*noise(21,15,u,v)
                +.24*noise(39,32,u,v)+.18*noise(86,67)+.12*noise(210)+.07*noise(530)+.045*raw())
    # Offset asphalt repairs are sawn, then edged by a cracked ribbon of sealant.
    a = X+3.5*noise(16)+1.33*noise(119)+.69*noise(494)+.39*raw()
    b = Y+4.1*noise(15)+1.21*noise(121)+.66*noise(484)+.39*raw()
    patches = np.zeros_like(a)
    seams = patches.copy()
    for x,y,w,h,slope,tint in [(233,970,362,279,-.042,.58),
            (771,170,104,967,.025,.28),(1191,1270,601,194,.062,.44),
            (914,1324,63,85,.04,.61),(1338,1934,151,312,-.03,.38),
            (1725,476,270,541,-.02,.53),(113,1810,120,173,-.03,.28)]:
        dx = (a+N/2-x)%N-N/2
        dy = (b+N/2-y)%N-N/2
        d = np.maximum(abs(dx+dy*slope)-w*.5,abs(dy-dx*slope)-h*.5)
        patches = np.maximum(patches,tint*unit(.5-d*.27))
        seams = np.maximum(seams,unit(1.23-abs(d)*.43))
    cracks = [(x*N,y*N,a*6.28,190+b*960,1.55+c*2.6) for x,y,a,b,c in rng.random((13,5))]
    fractures = strokes(cracks,2001)
    fractures = unit((fractures+.22*blur(fractures,2.8))*(1.+.24*raw()+.17*noise(205)))
    shoulder = unit(blur(fractures,4)*3.9)
    patch = unit(patches*(.99+.09*noise(71)+.11*noise(240)+.095*raw())
                 +.61*seams+.22*shoulder)
    pool = unit(.503+.193*depth+.043*shoulder-.076*patch)
    data = np.dstack((pool,patch,fractures))
    Image.fromarray(byte(data*255)).save(ASSETS/"wet.png",compress_level=5)
    print("Pooled fractions",[(t,round(float((pool>t).mean()),3)) for t in [.47,.52,.57,.59,.62,.67]])

def weather():
    global rng
    rng = np.random.default_rng(30114)
    # Packed scalar fields for wall and paving shaders. Draw the block casts and
    # runoff at a different scale from the aggregate so repeats rarely coincide.
    porous = scales((.75,21),(.85,47),(.85,96),(.87,180),(.89,377),(.94,740),(.81,1270))
    cavities = unit((noise(383)*.73+noise(870)*.87+raw()*.26-1.97)*1.42)
    pocks = unit((noise(68)*.65+noise(167)*.65+noise(387)*.57+raw()*.27-2.21)*1.2)
    lime = std(.94*porous+.62*raw())
    grit = unit(.535+.139*lime-.43*cavities-.3*pocks)
    # Thin crazing and exposed old render.
    hair = [(x*N,y*N,a*6.28,45+b**1.45*790,.65+c*1.9) for x,y,a,b,c in rng.random((24,5))]
    fissure = strokes(hair,1007)
    fissure = unit(fissure*(.99+.24*raw()))
    warp = X+noise(25,8)*.98+noise(61,31)*.78+noise(261,154)*.37
    # Wind-blown drips and rust under coping, frames, rainspouts.
    ooze = std(.63*noise(17,4)+.71*noise(53,6,warp)+.51*noise(107,12,warp)
               +.31*noise(305,18,warp)+.18*noise(651,29,warp))
    drips = np.zeros_like(X)
    for x,y,w,h in rng.random((82,4)):
        x*=N; y*=N; w=2+w**2*20; h=25+h**2*470
        u = np.arange(-int(w*2),int(w*2)+1,dtype='f')
        v = np.arange(int(h)+1,dtype='f')
        shape = unit(1.-v/h)**.6
        d = np.abs((u[None,:]-.055*w*np.sin(v[:,None]*.081))/w)
        val = unit((1-d/(.24+shape[:,None]))*1.3)*shape[:,None]*rng.uniform(.11,.59)
        drips[np.ix_((np.int32(v+y)%N),(np.int32(u+x)%N))] += val
    drips = sample(drips,warp,Y+2.1*noise(43)+1.1*noise(211)+.49*raw())
    leaks = unit(.29+.153*ooze+.037*lime+.29*unit(ooze-1.02)+.73*drips)
    cloud = scales((1,5),(.72,11),(.77,26),(.57,62),(.48,166),(.39,337),(.32,690))
    spall = unit((cloud+.38*lime+leaks-.5-1.35)*2)
    # Red stores micro-relief, green rain streaks and fractures, blue capillary moisture.
    micro = unit(grit-.57*fissure-.087*spall)
    runoff = unit(leaks*.72+.66*fissure+.16*blur(fissure,2)+.17*spall)
    damp = unit(.53+.174*cloud+.06*leaks+.058*lime)
    data = byte(np.dstack((micro,runoff,damp))*255)
    data = cv2.resize(data,(1536,1536),interpolation=cv2.INTER_AREA)
    Image.fromarray(data).save(ASSETS/"weather.jpg",quality=88,subsampling=0,optimize=True)
    print("Mortar, runoff and humidity mean/std",data.mean((0,1)),data.std((0,1)))

if __name__ == "__main__":
    tasks = sys.argv[1:] or ["asphalt","wetness","weather"]
    for task in tasks:
        globals()[task]()
