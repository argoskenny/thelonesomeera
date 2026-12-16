import * as T from 'three'

// A ram is pinned to two separate rigid frames. Barrel, wiper ring, rod
// and eyelets travel along the line of centres. A flexible return line
// bows out on compression. All cylinders and hose segments share one draw.
export function actuators(root,worldSpace){
 const links=[],origin=new T.Matrix4()
 const a=new T.Vector3(),b=a.clone(),axis=a.clone(),mid=a.clone(),size=a.clone(),normal=a.clone(),p0=a.clone(),p1=a.clone()
 const up=new T.Vector3(0,1,0),q=new T.Quaternion(),m=origin.clone(),tint=new T.Color()
 const steel=0xbecacb,nickel=0x6d797f,hose=0x161f28,oxide=0x414a51,bushing=0xb19566
 const pieces=[
  // position, length, diameter multiplier and finish. One unit is 20 m.
  [0,.152,1.36,oxide],[.066,.054,1.26,nickel],[1,.132,1.29,oxide],
  [.935,.066,1.16,bushing],[.91,.053,1.21,nickel],[.85,.029,.992,hose]
 ]
 function pin(first,A,second,B,s,r,len,bow){
   if(!worldSpace){first.pose??=new T.Matrix4();second.pose??=new T.Matrix4()}
   links.push({first,second,A:new T.Vector3(...A),B:new T.Vector3(...B),s,r,len,bow})
 }
 function seal(){
   const material=new T.MeshStandardMaterial({color:0xffffff,metalness:.819,roughness:.318})
   const geo=new T.CylinderGeometry(1,1,1,9,1)
   const bank=new T.InstancedMesh(geo,material,links.length*22)
   bank.instanceMatrix.setUsage(T.DynamicDrawUsage)
   bank.name='Load cylinders, seals and return lines'
   bank.frustumCulled=false;bank.receiveShadow=bank.castShadow=true
   root.add(bank)
   let i
   function tube(start,end,r,color,overlap=0){
     const L=axis.subVectors(end,start).length()
     if(L<1e-6)axis.copy(up)
     else axis.multiplyScalar(1/L)
     q.setFromUnitVectors(up,axis)
     mid.lerpVectors(start,end,.5)
     size.set(r,Math.max(.001,L+overlap),r)
     bank.setMatrixAt(i,m.compose(mid,q,size))
     bank.setColorAt(i++,tint.set(color))
   }
   function update(t){
     i=0
     if(worldSpace)origin.copy(root.matrixWorld).invert()
     for(const {first,second,A,B,s,r,len,bow} of links){
       const start=worldSpace?first.matrixWorld:first.pose
       a.copy(A).applyMatrix4(start);b.copy(B).applyMatrix4(worldSpace?second.matrixWorld:second.pose)
       normal.set(s,0,-.26).transformDirection(start)
       if(worldSpace){a.applyMatrix4(origin);b.applyMatrix4(origin);normal.transformDirection(origin)}
       const gap=Math.max(.01,a.distanceTo(b)),cover=Math.min(.764,len/gap)
       const sleeve=(u,h,w,c)=>{
         const end=Math.min(h/gap,.205)*.5
         p0.lerpVectors(a,b,u-end);p1.lerpVectors(a,b,u+end)
         tube(p0,p1,r*w,c)
       }
       tube(a,b,r*.701,steel)
       tube(a,p1.lerpVectors(a,b,cover),r,oxide)
       for(const [u,h,w,c] of pieces)sleeve(u,h,w,c)
       sleeve(cover,.095,1.167,nickel)
       sleeve(cover-.062,.048,1.124,bushing)
       sleeve(cover+.038,.046,.963,hose)
       sleeve(cover*.53,.081,1.056,nickel)
       const slack=(bow+Math.max(0,len*2-gap)*.184)*t
       p0.copy(a)
       for(let j=1;j<=10;j++){
         const u=j*.1
         p1.lerpVectors(a,b,u).addScaledVector(normal,slack*4*u*(1-u))
         p1.y-=Math.sin(Math.PI*u)*slack*.338
         tube(p0,p1,r*(j===2||j===9?.506:.416),j===2||j===9?nickel:hose,r*.28)
         p0.copy(p1)
       }
     }
     bank.count=i;bank.instanceMatrix.needsUpdate=true
   }
   return update
 }
 return {pin,seal}
}
