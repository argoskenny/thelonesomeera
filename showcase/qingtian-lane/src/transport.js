// Self-contained so the offline build can run this calculation in a worker.
// The 3-D field retains the original 1/3 m sampling and both diffuse bounces.
// Only the last plane and its halo need to remain live during a sweep.
export function solve({W,H,D,min,solid,albedo,lights}){
  const Z=W*H,N=Z*D
  const mask=2**Math.ceil(Math.log2(Z+W+2))-1
  const prop=new Float32Array((mask+1)*3)
  const field=new Float32Array(N*4),dir=[]
  for(let dz=-1;dz<=1;dz++)for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
    if(dx||dy||dz)dir.push([dx,dy,dz])
  }
  for(const [x,y,z] of dir){
    if(y!==1) continue
    const stride=x+y*W+z*Z,step=stride>0?-1:1
    const weight=(!x&&!z)?.26:.0925
    for(let i=step<0?N-1:0;i>=0&&i<N;i+=step){
      const t=i+stride
      const v=t>=N||t<0||i%Z>=Z-W||i%W+x<0||i%W+x>=W ? 1 : prop[t&mask]
      prop[i&mask]=v*(1-solid[i]/255)
      field[i*4+3]+=v*weight
    }
  }
  // Inject local emitters and open-sky light at solid surfaces.
  const sources=new Float32Array(N*3)
  const bins=Array.from({length:D},(_,i)=>lights.filter(l=>Math.abs(l.p.z-(min.z+(i+.5)/3))<l.r))
  for(let i=0;i<N;i++){
    if(!solid[i])continue
    const z=(i/Z)|0, y=((i%Z)/W)|0
    const px=min.x+((i%W)+.5)/3,py=min.y+(y+.5)/3,pz=min.z+(z+.5)/3
    const sk=field[i*4+3]
    field[i*4+3]*=1-.55*solid[i]/255
    let r=.19*sk,g=.31*sk,b=.56*sk
    for(const l of bins[z]){
      const dx=l.p.x-px,dy=l.p.y-py,dz=l.p.z-pz
      const d2=dx*dx+dy*dy+dz*dz
      if(d2>=l.r*l.r)continue
      const a=(1-d2/(l.r*l.r))**2/(.32+d2)*.235
      r+=a*l.c.r;g+=a*l.c.g;b+=a*l.c.b
    }
    const k=i*3
    sources[k]=r*albedo[k]/255;sources[k+1]=g*albedo[k+1]/255;sources[k+2]=b*albedo[k+2]/255
  }
  for(let bounce=0;bounce<2;bounce++){
    for(const [x,y,z] of dir){
      const stride=x+W*y+Z*z,sign=stride>0?-1:1
      const dim=Math.exp(-.043*Math.hypot(x,y,z))
      for(let i=sign<0?N-1:0;i>=0&&i<N;i+=sign){
        const t=i+stride,j=(t&mask)*3,k=i*3,l=(i&mask)*3
        const edge=t<0||t>=N||i%W===0||i%W===W-1||i%Z>=Z-W||i%Z<W
        const a=edge?0:prop[j]*dim,b=edge?0:prop[j+1]*dim,c=edge?0:prop[j+2]*dim
        field[4*i]+=a;field[4*i+1]+=b;field[4*i+2]+=c
        const f=solid[i]/255
        prop[l]=a+(sources[k]-a)*f;prop[l+1]=b+(sources[k+1]-b)*f;prop[l+2]=c+(sources[k+2]-c)*f
      }
    }
    if(!bounce)for(let i=0;i<N;i++){
      if(!solid[i])continue
      for(let c=0;c<3;c++)sources[i*3+c]=field[i*4+c]*albedo[i*3+c]/(26*255)
    }
  }
  // Separable tent filter. Reuse the old source allocation as scratch.
  for(const s of [4,W*4,Z*4]){
    const line=sources.subarray(0,s)
    line.set(field.subarray(0,s))
    for(let i=s;i<field.length-s;i++){
      const a=field[i]
      field[i]=(line[i%s]+2*a+field[i+s])*.25
      line[i%s]=a
    }
  }
  // Nonnegative IEEE binary16. The fourth channel is sky visibility.
  const data=new Uint16Array(N*4)
  const bits=new Uint32Array(field.buffer)
  for(let i=0;i<data.length;i++){
    if((i&3)!==3)field[i]*=1/26
    const v=bits[i],e=(v>>>23)-112
    data[i]=e<=0?Math.round(field[i]*16777216):e>=31?31743:(e<<10)|((v>>13)&1023)
  }
  return data
}

export async function transport(input){
  if(typeof Worker==='undefined')return solve(input)
  const src='self.onmessage=function(e){const output=('+solve.toString()+')(e.data);self.postMessage(output,[output.buffer])}'
  const url=URL.createObjectURL(new Blob([src],{type:'text/javascript'}))
  let worker
  try{
    worker=new Worker(url)
    return await new Promise((resolve,reject)=>{
      worker.onmessage=e=>resolve(e.data)
      worker.onerror=e=>{e.preventDefault();reject(new Error(e.message))}
      worker.postMessage(input)
    })
  }catch{
    // Some local-file viewers disallow blob workers.
    return solve(input)
  }finally{
    worker?.terminate()
    URL.revokeObjectURL(url)
  }
}
