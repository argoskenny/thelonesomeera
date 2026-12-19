import numpy as np
s=np.load('tools/scan.npz')
v,n,f=s['v'],s['n'],s['f']
p=np.vstack((v,v[f].mean(1)))
def shadows(count):
 A,T=np.zeros(len(v)),np.zeros(len(v))
 for i in range(count):
  z=(i+.5)*2/count-1
  t=i*2.3999632
  a,b,r=np.cos(t),np.sin(t),np.sqrt(1-z*z)
  mat=np.array([[b,-a,0],[a*z,b*z,-r],[a*r,b*r,z]],'f')
  x,y,d=p.dot(mat.T).T
  u,w=np.int32(380+x*54),np.int32(380+y*54)
  buf=np.full((760,760),-10,'f')
  np.maximum.at(buf,(u,w),d)
  for j in [0,1]:
   h=buf.swapaxes(0,j)
   h[1:-1]=np.maximum(h[1:-1],np.maximum(h[:-2],h[2:]))
  co=np.maximum(0,n.dot(mat[2]))
  diff=buf[u[:len(v)],w[:len(v)]]-d[:len(v)]
  A+=co*np.clip(1-(diff*co-.026)*21,0,1)
  T+=co
 return A/T
ao=shadows(96)
x,y,z=f.T
for i in range(4):
 a=np.zeros_like(ao);t=np.zeros_like(ao)
 for p,q in [(x,y),(y,z),(z,x)]:
  np.add.at(a,p,ao[q])
  np.add.at(t,p,1.)
 ao=.44*ao+.56*a/np.maximum(t,1)
np.save("tools/ao",ao)
print(ao.min(),ao.max(),ao.mean())
