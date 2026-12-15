import assert from 'node:assert/strict'
import * as T from 'three'
import {createCity} from '../src/city.js'
const pix=(w,h)=>({data:new Uint8ClampedArray(w*h*4)})
const ctx=new Proxy({createImageData:pix,getImageData:(x,y,w,h)=>pix(w,h),createRadialGradient:()=>({addColorStop(){}})}, {get:(o,n)=>o[n]||(()=>{})})
global.document={createElement(){return {getContext(){return ctx}}}}
const scene=new T.Scene()
const city=createCity(scene)
const by=name=>scene.getObjectByName(name)
const pos=()=>by('車站 • 路燈 • 號誌').geometry.attributes.position.array
const old=pos().slice()
const count=()=>pos().reduce((acc,n,i)=>acc+(Math.abs(old[i]-n)>1e-5),0)
const howMany=()=>scene.children[0].children.filter(n=>n.name.startsWith('街廓')&&n.rotation.x>0).length
function maxY(){
 let y=0
 for(const name of ['taxi','silver','bus','navy','scooter']) {
  const a=by(name).instanceMatrix.array
  for(let i=13;i<a.length;i+=16)y=Math.max(y,a[i])
 }
 return y
}
for(const power of [1,2,3]){
 city.reset()
 assert.equal(count(),0);assert.equal(howMany(),0);assert.equal(maxY(),0)
 city.impact(-6,0,power)
 for(let i=0;i<25;i++)city.update(1/60,i/60,[{x:7,z:0},{x:-7,z:0}])
 const m={power,shifted:count(),collapse:howMany(),carsY:maxY(),glass:by('玻璃碎片').count,rock:by('路面碎塊').count,craters:by('路面龜裂').count}
 console.log(m)
 assert.ok(m.shifted>10&&m.carsY>0&&m.rock>0&&m.craters===1)
 if(power===3)assert.ok(m.collapse>1&&m.glass>1)
}
city.reset()
assert.equal(count(),0);assert.equal(howMany(),0);assert.equal(maxY(),0)
assert.equal(by('路面龜裂').count,0)
assert.equal(by('玻璃碎片').count,0)
assert.equal(by('路面碎塊').count,0)
