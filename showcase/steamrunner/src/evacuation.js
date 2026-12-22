// The far wall of the furnace is a working airship berth. Local z=0 is
// the exit. The cabin, running surface and eye move on one trajectory.
import * as T from 'three'
import {Bricklayer as B,paint,ink,brass,bronze,copper,steel,ironClad,girder,tank,lantern,patina,mahogany,red,hot,cloth,residences} from './cityMasonry.js'
import {LIGHT,BOILER,randomStream} from './cityMaterials.js'
import {createShip} from './fleet.js'
import {escape} from './inferno.js'
import {createMeltdown} from './meltdown.js'

const cool=paint(0x6dffdd,LIGHT,.01,5.6),coal=paint(0x243340,BOILER,.65)
const brassRed=paint(0xc44823,BOILER,.34,.11)
const sides=[-1,1],pi=Math.PI,{smoothstep}=T.MathUtils
const disc=(b,x,y,z,r,h,col,n=36)=>b.at(x,y,z,0,()=>b.drum(0,0,0,r,h,col,n),pi*.5)
function enamel(text,w,h){
 const c=document.createElement('canvas');c.width=1024;c.height=176
 const pen=c.getContext('2d')
 pen.fillStyle='#062426';pen.fillRect(0,0,1024,176)
 pen.lineWidth=5;pen.strokeStyle='#8aeaac';pen.strokeRect(9,9,1006,158)
 pen.fillStyle='#d5ffdf';pen.textAlign='center';pen.textBaseline='middle'
 pen.font='bold 105px "Songti TC", "PingFang TC", serif'
 pen.fillText(text,512,98)
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
 return new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,color:new T.Color(1.46,2.3,1.85)}))
}
function bulkhead(b){
 // Clear opening, 13.2 × 10 m. Both sides of the pressure door are finished.
 b.box(0,-25.33,1.6,90,50,5,coal,12,8)
 b.box(0,30,2,31,40,6,ironClad,5,5)
 for(const side of sides){
   b.box(side*25,14,1.5,36.8,69,5,coal,5,10)
   b.box(side*10,13,1.2,6.1,34,7,ironClad,2,6)
   for(const face of sides){
     const z=1.2+face*3.8
     for(let i=0;i<3;i++){
       const x=side*(7.18+i*1.25)
       b.drum(x,8,z,.45,24,i?bronze:steel,12)
       for(let j=0;j<6;j++)b.drum(x,1.3+j*3.27,z,.59,.25,brass)
     }
     b.box(side*6.55,4.7,z,.55,12,.51,ink)
     b.box(side*6.54,4.74,z+face*.29,.19,10.43,.1,cool)
     for(let i=0;i<3;i++){
       const y=1.98+i*1.42
       for(const k of sides)b.tie(side*6.86,y+.52*k,z+face*.39,side*5.9,y,z+face*.39,.174,cool,.12)
     }
     b.box(side*14.15,10,z-.9*face,.8,33,1.3,bronze)
     for(let i=0;i<10;i++)b.box(side*(15.5+i*2.21),8.8,z-.6*face,1.62,.49,.27,i%2?hot:lantern)
     for(let h=0;h<4;h++){
       b.box(side*25,h*6.31+1,z-1.03*face,20,4.47,.44,residences[h%3],6,1)
       b.box(side*25,h*6.31+3.36,z-.62*face,21,.53,.92,copper)
     }
   }
   b.tie(side*6.36,7.37,4.3,side*3.44,10.3,4.3,.76,steel,.9)
   b.tie(side*6.19,7.37,4.82,side*3.35,10.21,4.82,.13,cool)
   // Hanging pennants and steel moorings.
   for(const x of [15.8,29.1]){
     b.box(x*side,11,-4.41,2.72,18,.13,cloth)
     b.box(x*side,20.16,-4.41,3.52,.34,.45,brass)
   }
 }
 b.box(0,10.93,5.31,14.5,3,.8,bronze)
 for(const y of [9.56,12.3])b.box(0,y,5.81,14.78,.154,.22,brass)
 for(let j=-4;j<=4;j++)b.box(j*1.5,13.7,5.13,1,.45,.45,cool)
 for(const side of sides){
   for(let i=0;i<6;i++){
     const z=8.8-i*4.44
     b.tie(0,.076,z-.63,side*1.53,.076,z+.24,.157,cool,.052)
     b.box(4.12*side,.056,z,.094,.096,3.98,cool)
   }
   for(let i=0;i<7;i++){
     const x=4.38*side,z=-1-i*2.64
     b.drum(x,.55,z,.092,1.1,brass)
     b.drum(x,1.17,z,.15,.21,cool)
     if(i)b.tie(x,.84,z,x,.84,z+2.64,.082,brass)
   }
 }
}
function stack(b,x,h,z,r,i){
 b.drum(x,-14,z,r*1.43,49,i%2?ironClad:coal,16,r*1.26,true,5,7)
 b.drum(x,h/2,z,r,h,i%2?mahogany:ironClad,20,.7*r,true,4,9)
 for(let j=0;j<=8;j++){
   const y=h*j/8,w=r*(1.13-j*.034)
   b.drum(x,y,z,w,.72,j%2?ink:bronze,20)
   if(j%3===2)b.drum(x,y+.66,z,w*.98,.31,hot)
 }
 b.drum(x,h+1,z,.83*r,1.7,ink,20)
 b.drum(x,h+1.8,z,.89*r,.22,brass,20)
 b.drum(x,h+2.4,z,.42,.8,red,10)
 for(const j of sides)b.tie(x+j*r,2,z-.4*r,x+j*r*.6,h,z-.53*r,.29,copper)
}
function refinery(b){
 // The central turbine face and steam jacket stand above the escape hatch.
 for(const side of sides){
   const x=side*12.3
   b.box(x,12,-4,3,47,4,ironClad,1,7)
   b.drum(x,16,-5.5,.91,36,copper,12)
   for(let i=0;i<11;i++){
     b.drum(x,i*3.14,-5.5,1.18,.42,brass,12)
     b.box(x-2*side,i*3.14,-6.2,.39,2.06,.31,i%3?hot:lantern)
   }
   b.box(side*36,3,8,33,60,21,ironClad,5,8)
   for(let i=0;i<8;i++){
     const y=i*6.2-14
     b.box(side*36,y,-3.4,33,4.6,1.4,residences[i%5],10,1.3)
     b.box(side*36,y+2.3,-4.07,34,.55,1.36,ink)
   }
   for(let i=0;i<4;i++){
     const x=side*(20.4+i*11.2),r=2.9+i%2*1.23
     b.drum(x,1,-1,4.9,55,tank,16,5.3,true,4,6)
     for(let j=0;j<9;j++){
       b.drum(x,-17+j*5.42,-1,5.64,.83,ink,16)
       b.drum(x,-16+j*5.42,-1,5.42,.27,j%3?brass:hot,16)
     }
     b.drum(x,29,-1,5.8,3,bronze,16,3.8)
     stack(b,x,39+(i*5+(side>0?4:1))%4*7,4+i%2*6,r,i)
   }
   for(let j=0;j<3;j++){
     const x=side*(16+j*9)
     b.tie(x,23+j*4,-4,x+side*12,23+j*4,-4,1.82,bronze)
     b.tie(side*22,62-j*4,9,side*61,27-j*3,-6,.21,ink)
   }
 }
 b.drum(0,49,16,15,15,coal,28,10,true,8,4)
 for(let j=0;j<6;j++)b.drum(0,42.5+j*2.3,16,15.64-j*.8,.63,j===4?hot:brass,28)
 b.drum(0,60,16,9.28,9,bronze,28,3.6)
 b.drum(0,67,16,2.5,11,ink,12,.33)
 b.drum(0,73,16,.58,1,red,12)
 for(const [r,z,col] of [[12,-1.9,bronze],[11.31,-2.8,brass],[10.77,-3.27,ink],[9.54,-4,steel],[8.8,-4.5,hot],[8.26,-4.92,ink],[3,-5.68,brass],[2.56,-6.37,hot],[1.52,-6.95,lantern]]){
   disc(b,0,23,z,r,1.34,col,48)
 }
 for(let i=0;i<36;i++)b.at(0,23,-5.63,0,()=>{
   b.box(0,11.65,3,1.03,1.78,1.63,steel)
   b.box(0,9.98,.9,.39,.67,.52,i%3?brass:lantern)
   if(!(i%2))b.tie(-.72,2.68,0,1.27,8.31,0,.77,copper)
 },0,pi*i/18)
 for(const side of sides){
   // Riveted skylights, exhaust intakes and lanterns define the upper edge.
   for(let i=0;i<5;i++){
     const x=side*(18.5+i*5.1),h=47+(i%3===1?3.1:0)
     b.box(x,40.9,-2,4.7,14.93,2.58,bronze,1,3)
     b.box(x,40.8,-3.37,4.21,13.47,.37,ink,1,3)
     for(let k=0;k<9;k++){
       b.box(x,35.41+k*1.35,-3.55,3.62,1.02,.21,residences[1],2,1)
       b.box(x,35.02+k*1.35,-3.8,3.88,.18,.56,brass)
     }
     b.box(x,48.23,-2,5.13,.51,3.12,steel)
     b.drum(x,h,-1,1.68,3.83,copper,10,1.18)
     b.drum(x,h+2,-1,1.5,.29,brass)
     if(i%2===1){
       const tower=h+9+i*3.4
       b.drum(x,tower-1,1,2.46,2*(tower-h+2),ink,14,1.6)
       for(let k=0;k<6;k++)b.drum(x,h+3.1*k,1,2.68-.1*k,.72,k%2?brass:ironClad)
       b.drum(x,tower*2-h+1.1,1,1.82,.62,hot)
     }
   }
   b.tie(side*16,33.7,-4,side*43,33.7,-4,.8,copper)
   b.tie(side*16,48.5,-4,side*43,48.5,-4,.46,brass)
 }
 for(let i=0;i<5;i++){
   b.tie(-16,36+i*1.9,-2.4,16,36+i*1.9,-2.4,.64,i%2?brass:steel)
 }
}
function pier(b){
 // Bronze railings on the lifeboat platform.
 for(const side of sides){
   for(let i=0;i<6;i++){
     const x=side*5.22,z=3.72-i*1.98
     b.drum(x,.62,z,.104,1.24,brass)
     b.drum(x,1.18,z,.172,.115,bronze)
     if(i)for(const y of [.53,1.13])b.tie(x,y,z,x,y,z+1.98,.079,brass)
   }
   for(let i=0;i<3;i++){
     const x=side*(2.86+i*1.18)
     b.drum(x,.72,3.62,.16,1.44,bronze,10)
     b.drum(x,1.44,3.62,.181,.18,lantern)
     if(i)for(const y of [.42,1.1])b.tie(x,y,3.62,x-1.18*side,y,3.62,.094,brass)
   }
   b.tie(side*5.18,0,3.5,side*10,6.64,-7,.058,ink)
   b.tie(side*5.22,0,-3.6,side*8.56,5.87,-8.2,.092,brass)
   b.box(side*3.53,1,-4.56,.97,2.51,.59,bronze)
   for(let j=0;j<4;j++)b.box(side*3.53,.43+j*.47,-4.17,.64,.32,.12,cool)
 }
 b.box(0,1.21,-4.91,4.9,2.8,1.24,ink)
 b.box(0,1.29,-4.21,4,2.63,.31,patina)
 b.box(0,1.29,-3.91,.14,2.63,.21,brass)
 for(const side of sides)b.box(side*.98,1.62,-3.95,1.34,.6,.09,lantern)
}
function skyline(b){
 const rnd=randomStream(6519)
 for(let n=0;n<129;n++){
   const a=n*2.399,h=206+rnd()*114,x=Math.cos(a)*h,z=Math.sin(a)*h-69
   const r=8+12*rnd(),y=rnd()*48-29
   b.box(x,y-88,z,r*2,176,2*r,n%4?coal:residences[n%5],r*.41,21)
   b.box(x,y-3,z,r*2+.59,2.1,r*2+.59,bronze)
   b.box(x,y-7,z,r*2+.19,3.3,r*2+.19,residences[(n+2)%5],r*.41,1)
   b.box(x,y,z,r*2+.54,1.5,r*2+.54,ink)
   if(n%3===1){
     b.drum(x,y+13,z,r,26,ironClad,8,r*.09)
     b.drum(x,y+27,z,.22,6,brass)
   }else if(n%2)stack(b,x,21+rnd()*49,z,3.2,n)
 }
}
export function createBerth(scene,material){
 const root=new T.Group(),jetty=new T.Group(),b=new B()
 root.position.z=-escape.exit;scene.add(root,jetty)
 bulkhead(b)
 const door=b.build(material,'Exit • pressure boundary')
 // The shutter isolates the tunnel once the ship clears the berth.
 for(let i=-2;i<=2;i++){
   b.box(0,5+i*2.13,0,13.6,2.11,.68,ironClad,4,1)
   b.box(0,4.06+i*2.13,-.46,13.6,.22,.26,bronze)
   for(const j of sides){
    b.tie(j*5.4,4.39+i*2.13,-.5,j*3.96,5.79+i*2.13,-.5,.3,hot)
    b.box(j*3.64,5+i*2.13,-.41,.17,1.8,.22,brass)
   }
 }
 const shutter=b.build(material,'Airlock • fire shutter');root.add(shutter)
 const panel=enamel('↑　逃 生 出 口　↑',12.98,2.23)
 panel.position.set(0,10.95,5.76)
 root.add(door,panel)
 refinery(b)
 const works=b.build(material,'Kiln • east frontage')
 root.add(works)
 skyline(b);root.add(b.build(material,'Cloud city'))
 const ship=createShip()
 ship.group.rotation.y=pi*.5
 ship.group.position.set(0,-1.41,-8.93)
 pier(b)
 jetty.add(ship.group,b.build(material,'Dawn • starboard landing'))
 const blast=createMeltdown(root)
 const signal=enamel('曙 光 號　│　登 船',5.6,.96)
 signal.position.set(0,3.21,-3.73);jetty.add(signal)
 const escort=createShip()
 escort.group.rotation.y=-1.11;escort.group.scale.setScalar(.62);root.add(escort.group)
 function update(g,t,q,menu,cam,reduced){
   const p=g.p,wt=g.winT,boss=g.boss
   root.visible=jetty.visible=g.level===3&&!menu&&p.s>1660
   if(!root.visible)return 0
   const {flyX,flyY,flyS}=boss.ship
   jetty.position.set(flyX,flyY,-escape.board-flyS)
   shutter.position.y=10.78*(1-smoothstep(wt,.12,1.26))
   ship.update(t);escort.update(t)
   escort.group.position.set(94+Math.sin(t*.051)*11,47+Math.sin(t*.46)*2,16)
   works.visible=p.s>escape.exit-12
   const delay=wt-escape.flash
   works.position.y=-Math.pow(Math.max(0,delay-.64),1.65)*2.46
   works.rotation.z=-smoothstep(delay,1.1,5.61)*.134
   return blast(delay,cam,q,reduced)
 }
 return {update}
}
