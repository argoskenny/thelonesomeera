// Conservative, world-space swept volumes. Include full bank/yaw, fins,
// propellers, lateral oscillation and heave, even where a hull is hidden
// from the camera. Test the generated geometry instead of a list of landmarks.
import {chromium} from 'playwright-core'
import {lane,ease,patrolPose,sortie} from '../src/airspace.js'
import {Box3} from 'three'
import {createShip} from '../src/fleet.js'
import assert from 'node:assert/strict'
const wreck=[1856,1888,-15.25,3.5,-16.5,17.42]
function patrolBounds(level,s){
 const {y,w}=lane(level,s)
 const port=ease(s,1786,1834)
 const r=4+3.75*port+w*(1-port),x=-4.65*port
 return [s-7.6,s+7.6,x-r,x+r,y-.65,y+6.09]
}
function profiles(level){
 const volumes=[wreck]
 for(let s=21;s<1869;s+=.25)volumes.push(patrolBounds(level,s))
 return volumes
}
// Protect the clearance margins if the hull, propellers, roll or final
// turn change. Sample the live articulated model, including the burning fall.
const ship=createShip(true),hull=new Box3()
for(const level of [1,2])for(let i=0;i<=1024;i++){
 const u=i/1024,t=i*8.238
 const station=u<.5?u*3400:1700+(u-.5)*552
 const falling=i>768
 const q=patrolPose(level,falling?1838:station,t,falling?sortie.kill+(4*u-3)*(sortie.breakup+.2-sortie.kill):0)
 ship.update(t)
 ship.group.position.set(q.x,q.y,-q.s)
 ship.group.rotation.set(q.pitch,q.yaw,q.roll)
 hull.setFromObject(ship.group,true)
 const [start,end,left,right,low,high]=falling?wreck:patrolBounds(level,q.s)
 assert(-hull.min.z<=end&&-hull.max.z>=start&&hull.min.x>=left&&hull.max.x<=right&&hull.min.y>=low&&hull.max.y<=high,
   'Patrol outside swept volume at '+q.s)
}
const browser=await chromium.launch({channel:'chrome',headless:true})
let fail=0
try{
 const page=await browser.newPage()
 await page.goto(new URL('../Steamrunner.check.html',import.meta.url).href)
 await page.waitForSelector('#shell')
 await page.evaluate(()=>{sr.command('start');sr.command('pause')})
 for(const level of [1,2]){
   const result=await page.evaluate(({level,profiles})=>{
     const {game:g,view:v}=sr
     g.select(level)
     v.animate(0,14,false)
     const scene=v.cam.parent
     scene.updateMatrixWorld(true)
     const roots=['The Meridian districts','Course '+level]
     if(level===2)roots.push('Tidal citadel')
     const hazards={},seen=new Set(),cells=Array.from({length:1930},()=>[])
     function add(box,id){
       for(let j=Math.max(0,Math.floor(box[0]));j<=Math.min(cells.length-1,box[1]);j++){
         const p=cells[j][id]??=[Infinity,-Infinity,Infinity,-Infinity]
         p[0]=Math.min(p[0],box[2]);p[1]=Math.max(p[1],box[3])
         p[2]=Math.min(p[2],box[4]);p[3]=Math.max(p[3],box[5])
       }
     }
     for(const box of profiles)add(box,0)
     for(let i=0;i<6;i++){
       const s=102+297*i
       add([s-25,s+25,-25,25,i===3?43:32,i===3?70:59],1)
     }
     add([1812,1872,-27.1,26,15.1,56],2)
     let total=0
     for(const root of roots)scene.getObjectByName(root).traverse(m=>{
       if(!m.isMesh||m.isInstancedMesh||m.material.isShaderMaterial)return
       const {position}=m.geometry.attributes,idx=m.geometry.index
       const n=idx?idx.count:position.count
       const v=m.position.clone()
       const name=m.name||root
       seen.add(name)
       for(let i=0;i<n;i+=3){
         let minX=Infinity,minY=Infinity,start=Infinity,end=-Infinity,maxX=-Infinity,maxY=-Infinity
         for(let k=0;k<3;k++){
           v.fromBufferAttribute(position,idx?idx.getX(i+k):i+k).applyMatrix4(m.matrixWorld)
           const sway=m.name==='Rooftop lift'?2.37:0
           minX=Math.min(minX,v.x-sway);maxX=Math.max(maxX,v.x+sway)
           minY=Math.min(minY,v.y);maxY=Math.max(maxY,v.y)
           start=Math.min(start,-v.z);end=Math.max(end,-v.z)
         }
         total++
         if(maxX< -27.1||minX>26||maxY< -16.5||minY>70)continue
         for(let j=Math.max(0,Math.floor(start));j<=Math.min(end,cells.length-1);j++){
           const b=cells[j]
           for(let k=0;k<b.length;k++){
             const box=b[k]
             if(!box||maxX<box[0]||minX>box[1]||maxY<box[2]||minY>box[3])continue
             const key=['patrol','liners','Dawn'][k]+':'+name
             const a=hazards[key]??=[j,j,0,[minX,maxX,minY,maxY,...box].map(x=>x.toFixed(2))]
             a[1]=Math.max(j,a[1]);a[0]=Math.min(j,a[0]);a[2]++
           }
         }
       }
     })
     return {total,types:seen.size,hazards}
   },{profiles:profiles(level),level})
   console.log(level,JSON.stringify(result))
   assert(result.total>100000)
   fail+=Object.keys(result.hazards).length
 }
 assert.equal(fail,0)
}finally{await browser.close()}
