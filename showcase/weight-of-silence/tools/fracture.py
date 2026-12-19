import numpy as np,struct
rng=np.random.default_rng(44)
s=np.load('tools/scan.npz');v,n,f=s['v'],s['n'],s['f']
ao=np.load('tools/ao.npy')
def grain(x,y):
 return .10*np.sin(x*4-y*3)+.057*np.sin(x*9.34+y*5.87)+.034*np.sin(x*19+y*14)+.016*np.sin(51*x-30*y)
# Irregular cleft from hairline past the outside corner of the eye
x,y,z=v[f].mean(1).T
floor=-3.35+.20*x+grain(x,z)*1.37+.17*np.cos(x*3+z)
f=f[y>floor]
x,y,z=v[f].mean(1).T
warp=grain(z*.65,y*1.35)
seam=np.interp(y,[-5,-3,-2.6,-1.9,-1.3,-.75,-.34,0,.5,1.1,1.31,1.8,2.4,3,3.8,5],[.85,.4,.6,-.39,-.15,-.54,-.51,-.07,-.12,.45,.39,.84,.52,1.23,1.13,1.65])+warp
R=x>seam
C=np.c_[x+grain(y,z),y+grain(x,y),z+grain(x,z)]
# Give the largest stones a longer, quieter arc
centers=np.array([[-2,0,3.6],[-1.5,3,3],[-2.2,-2.9,2],[-3,1,-1],[-2,-2,-1],[0,3.2,-2.5],[1,1,2.8],[.8,-.8,2.9],[1.5,-2.7,2],[2.9,-.6,1.8],[3.5,1.3,.8],[2.4,3,1],[2,2,-1.5],[3,-1,-1.5],[1.4,-3,-.6],[1,-1,-3],[.9,.1,-1.7],[2.1,1.4,2.7],[.5,2.5,3]])
cost=np.ones(len(f))*1e9
g=np.zeros(len(f),'i')
for i,c in enumerate(centers):
 d=((C-c)**2).sum(1)
 best=(d<cost)&(R==(i>=6))
 cost[best]=d[best];g[best]=i
off=[]
for i,(cx,cy,cz) in enumerate(centers):
 right=i>=6
 off.append((1 if right else -1, (cx-1.5)*.26 if right else (cx+2)*.2, cy*.18, cz*.10, rng.random()*.23))
off=np.array(off)
# Remap shared vertices per fragment. Find unpaired half-edges to grow the rough cut surfaces.
keys,ix=np.unique((f+g[:,None]*len(v)).ravel(),return_inverse=True)
ix=ix.reshape((-1,3))
P=keys%len(v);G=keys//len(v)
E=np.vstack([ix[:,[0,1]],ix[:,[1,2]],ix[:,[2,0]]])
_,j,k=np.unique(E.min(1)*len(P)+E.max(1),return_index=True,return_counts=True)
E=E[j[k==1]]
p=v[P];N=n[P]
a=np.ones(len(p));a[E]=.52
# Depth into stone
D=np.c_[(p[:,0]-.05)*-.12,(p[:,1]-.2)*-.09,-np.sign(p[:,2])*.76]
D[:,2]=np.where(abs(p[:,2])<1.25,-p[:,2]*.60,D[:,2])
D*=rng.uniform(.83,1.17,(len(P),1))
vert=[np.c_[p,N,ao[P]*a,off[G],np.zeros(len(p))]]
inds=[ix.ravel()]
i0=len(p)
for first,last in [(0,.065),(.065,.33),(.33,1)]:
 def wall(t):
  return p+D*t
 A,B=E.T
 layer=np.stack([wall(first)[A],wall(first)[B],wall(last)[B],wall(last)[A]],axis=1)
 normal=np.cross(layer[:,3]-layer[:,0],layer[:,1]-layer[:,0])
 normal/=np.maximum(np.linalg.norm(normal,axis=1)[:,None],1e-7)
 for j,h in enumerate([first,first,last,last]):
  vert.append(np.c_[layer[:,j],normal,np.full(len(E),.48-h*.3),off[G[A]],np.full(len(E),.08+h*.92)])
 inds.append((i0+np.arange(len(E))[:,None]+np.array([0,3,1,3,2,1])*len(E)).ravel())
 i0+=4*len(E)
merged=np.vstack(vert)
# Pack 13 channels of vertex data into signed 16 bit scalars for portable loading
merged[:,:3]/=6
merged=np.int16(np.clip(merged,-1,1)*32767)
indices=np.concatenate(inds).astype('uint32')
with open("assets/david.bin","wb") as out:
 out.write(struct.pack('<II',len(merged),len(indices)))
 out.write(merged.tobytes())
 if len(merged)%2:out.write(bytes(2))
 out.write(indices.tobytes())
print('vertices, faces, halfedges',len(merged),len(indices)//3,len(E))
