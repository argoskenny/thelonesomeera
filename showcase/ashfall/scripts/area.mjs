// Measure only the connected component reachable by the player's capsule.
import * as T from 'three'
import {town} from '../src/town.js'
export async function colliders(){
  const original=T.TextureLoader.prototype.loadAsync
  const doc=globalThis.document
  const ctx=new Proxy({}, {get:(target,key)=>key==='createRadialGradient'||key==='createLinearGradient'?()=>({addColorStop(){}}):()=>{}})
  try{
    T.TextureLoader.prototype.loadAsync=async()=>new T.Texture()
    globalThis.document={createElement:()=>({getContext:()=>ctx})}
    const map=await town(new T.Scene())
    return map.solids
  }finally{
    globalThis.document=doc
    T.TextureLoader.prototype.loadAsync=original
  }
}
export function measure(solids,step=.1){
  const n=Math.round(200/step)+1, grid=new Uint8Array(n*n), r=.365
  for(const {x,z,w,d,yaw=0} of solids){
    const c=Math.cos(yaw),s=Math.sin(yaw),b=(Math.hypot(w,d)/2+r)
    for(let j=Math.max(0,Math.floor((100+z-b)/step));j<=Math.min(n-1,(z+100+b)/step);j++){
      for(let i=Math.max(0,Math.floor((100+x-b)/step));i<=Math.min(n-1,(x+100+b)/step);i++){
        const u=i*step-100-x,v=j*step-100-z
        if(Math.max(0,Math.abs(u*c-v*s)-w*.5)**2+Math.max(0,Math.abs(u*s+v*c)-d*.5)**2<r*r)grid[j*n+i]=1
      }
    }
  }
  const q=new Int32Array(grid.length)
  const idx=(x,z)=>Math.round((100+x)/step)+n*Math.round((100+z)/step)
  q[0]=idx(0,24)
  if(grid[q[0]])throw Error('Spawn blocked')
  grid[q[0]]=2
  let count=1
  for(let i=0;i<count;i++){
    const k=q[i]
    if(k<n||k>=grid.length-n||k%n===0||k%n===n-1)throw Error('Boundary leak')
    for(const j of [k+1,k-1,k-n,k+n])if(!grid[j]){q[count++]=j;grid[j]=2}
  }
  return {area:count*step**2,reachable:(x,z)=>grid[idx(x,z)]===2}
}
if(import.meta.url===new URL('file://'+process.argv[1]).href){
 const solids=await colliders()
 for(const step of [.1,.05])console.log({step,area:measure(solids,step).area,solids:solids.length})
}
