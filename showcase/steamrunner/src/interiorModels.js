// Industrial architecture drawn into a small library of indexed mesh batches.
// Each wall module faces +Z in local space. The main aisle runs along -Z.
import {
 paint,ink,girder,steel,copper,bronze,brass,gold,ironClad,mahogany,tank,
 patina,lantern,hot,red,cloth,belfry,residences
} from './cityMasonry.js'
import { LIGHT,BOILER } from './cityMaterials.js'
import { ironwork } from './cityLandmarks.js'

const PI=Math.PI,H=PI/2,sides=[-1,1]
const azur=paint(0x3cd4ff,LIGHT,.09,4.6),jade=paint(0x50ffb9,LIGHT,.08,3.72)
const amber=paint(0xff7d26,LIGHT,.06,5),snow=paint(0xc3ecff,LIGHT,.1,4.3)
const mercury=paint(0xb6c7cc,BOILER,.83),black=paint(0x303944,BOILER,.58)
const ironBlue=paint(0x435f73,BOILER,.65),scarlet=paint(0xc3331e,BOILER,.46)
const lamp=[amber,jade,azur,red],skin=[mahogany,patina,ironBlue,scarlet],trim=[jade,lantern,snow,snow]
function face(g,x,y,z,r,depth,col,n=16){
 g.at(x,y,z,0,()=>g.drum(0,0,0,r,depth,col,n),H)
}
function polar(g,n,fn){
 for(let i=0;i<n;i++)g.at(0,0,0,0,()=>fn(i),0,i*2*PI/n)
}
function ring(g,x,y,z,r,w,d,col,n=32){
 const len=r*Math.tan(PI/n)*2.03
 g.at(x,y,z,0,()=>polar(g,n,()=>g.box(0,r,0,len,w,d,col)))
}
function band(g,x,y,z,r,finish){
 g.drum(x,y,z,r,.61,finish,16)
 g.drum(x,y+.32,z,r+.055,.104,brass,16)
}
function cage(g,x,y,z,r,color){
 g.drum(x,y,z,r*.89,r*2.49,color,10)
 g.drum(x,y+r*1.29,z,r*1.28,r*.44,bronze,10,r*.84)
 g.drum(x,y-r*1.29,z,r*.95,r*.47,brass,10,r*1.16)
 for(let i=0;i<4;i++)g.at(x,y,z,i*H,()=>g.box(0,0,r,.063,2.48*r,.063,bronze))
}
function conduit(g,x,y,z,r,h,material){
 g.drum(x,y,z,r,h,material,10,r,false,1,h*.17)
 for(let u=-h*.5+.19;u<h*.5;u+=6.18){
   g.drum(x,y+u,z,r*1.17,.32,bronze,10)
   g.drum(x,y+u+.18,z,r*1.15,.093,brass,10)
 }
}
function balcony(g,y,z,width,lamps){
 g.box(0,y,z,width,.36,2.85,girder,4,1)
 g.box(0,y,z+1.46,width,.21,.35,copper)
 g.box(0,y+1.51,z+1.41,width,.083,.117,brass)
 g.box(0,y+.93,z+1.41,width,.049,.056,bronze)
 for(let i=-5;i<=5;i++){
   const u=i*width/10
   g.box(u,y+.87,z+1.41,.099,1.37,.116,steel)
   if(i%2===0){
     g.tie(u,y-2.04,z-1.37,u,y-.21,z+1.32,.185,copper)
     g.box(u,y+1.63,z+1.41,.225,.35,.22,lamps)
   }
 }
}
// Main pressure boundary. This remains closed even where details are culled.
export function shell(g){
 const h=86,span=1885
 g.box(0,52,-874.5,73,1,span,black,6,1,163)
 g.box(0,-33,-874.5,73,1,span,ink,6,1,163)
 for(const j of sides){
   g.box(j*36,10,-874.5,1,h,span,ironClad,1,11,143)
   if(j===1)g.box(0,10,-874.5+j*span*.5,73,h,1,ironClad,8,11,1)
 }
}
export function wall(g,a,pattern){
 const plate=pattern?residences[4]:residences[5]
 g.box(0,9,-.11,22.95,84,1,black,3,10)
 for(const height of [4,24]){
   g.box(0,height,.47,21,14,.22,plate,2,1)
   for(let i=-3;i<=3;i++)g.box(i*3.38,height,.71,.43,14.8,.43,girder)
   balcony(g,height-7,2,23,trim[a])
   g.box(0,height+7.32,1,22.61,.53,1.3,bronze)
   g.box(0,height+7.61,1,22.61,.13,1.56,brass)
 }
 // Upper conveyor gallery, hung on angled braces.
 g.box(0,38,1.42,22.9,10,2.7,skin[a],3,2)
 for(const k of sides){
   g.box(k*8.1,9,1.21,1.11,81,2.8,girder,1,11)
   conduit(g,k*10.11,6,2.18,.68,61,copper)
   g.tie(k*10.82,28,3.29,k*1.1,44,3.29,.73,bronze,1.41)
   g.tie(k*10.17,28,4,k*.71,44,4,.19,brass)
 }
 for(let k=0;k<4;k++){
   const y=12.1+k*1.18
   g.at(0,y,2.57,0,()=>g.drum(0,0,0,.55,23,k%2?patina:copper,9,.55,false,1,4),0,H)
 }
 for(let k=-1;k<=1;k++){
   g.box(k*5.69,-14,1.16,4.3,13,1.4,skin[a],1,2)
   g.box(k*5.69,-13,1.91,2.9,8,.21,belfry)
   for(let i=-2;i<=2;i++)g.box(k*5.69,-13+1.42*i,2.03,3,.19,.28,bronze)
 }
 if(pattern){
   g.plate(0,5.46,4.28,5.46,14.2,cloth)
   g.box(0,12.49,4.32,6.36,.43,.43,gold)
   g.box(0,-1.58,4.32,5.73,.27,.35,bronze)
 }
}
export function ceiling(g,a){
 for(const j of sides){
   const x=j*18
   g.box(x,46,0,35,2,23,skin[a],5,1,3)
   for(let i=-2;i<3;i++)g.box(x+i*6.91,44.6,0,.7,1.6,23,copper)
   g.box(j*7.68,44.95,0,1.36,.21,20.72,trim[a])
   g.box(j*8.84,44.72,0,.71,.41,23,girder)
   g.box(j*30.4,39.7,0,.62,.56,22.98,gold)
 }
 ironwork(g,0,41,10.4,67,5.2,1.81,18)
 for(let i=-8;i<=8;i++){
   g.box(0,43.81,1.17*i,69,.27,.23,girder)
   if(!(i%3))g.box(3.86*i,38.06,10.61,1.37,.37,.72,lamp[a])
 }
}
// Locked pressure doors are pulled apart in the centre, leaving a copper
// annulus and service galleries above and below the bridge.
export function portal(g,a){
 const accent=lamp[a],tint=skin[a]
 const r=a===3?27:17
 const top=a===3?32:22
 g.box(0,(top+52)*.5,0,71,52-top,3,black,7,3)
 g.box(0,-24,0,71,17,3,black,7,3)
 for(const j of sides){
   g.box(j*(r+36)*.5,4,0,36-r,40,3,black,2,5)
   g.box(j*(r+1.74),4,0,3.45,49,6.14,tint,1,5)
   g.drum(j*(r+.98),4,3.27,.54,47,bronze)
   g.drum(j*(r+.98),4,3.77,.22,41,accent)
   for(let k=-2;k<=3;k++){
     g.box(j*(r+2.91),k*7.61,0,6.57,.66,7.33,copper)
     g.box(j*(r+2.91),k*7.61+.39,0,6.86,.13,7.94,gold)
   }
   for(let k=-1;k<=1;k++){
     const xx=j*((36+r)*.5+3.1+k*1.54)
     conduit(g,xx,4,2.44,.68,42,k?bronze:steel)
   }
   g.box(j*12,-15,0,23,1.14,5.14,copper)
   g.box(j*12,-14.41,0,23,.24,5.36,trim[a])
 }
 if(a!==3){
   ring(g,0,3,0,18.71,4.93,5,girder,48)
   for(const [radius,color] of [[16.45,brass],[17.29,accent],[20.53,copper]]){
     ring(g,0,3,2.7,radius,.36,.33,color,48)
   }
   g.at(0,3,2.87,0,()=>polar(g,48,i=>{
     g.box(0,18.91,0,.29,2.44,.5,i%3?bronze:brass)
     if(!(i%3))face(g,0,18.95,.39,.36,.53,lantern,8)
   }))
 }
 const y=top+.9
 ironwork(g,0,y+1,3.78,r*2+3,4.64,2.6,15,copper)
 g.box(0,y-1.51,2,2*r+2,.31,5,brass)
 g.box(0,y-.88,3.15,2*r,.17,2,accent)
 g.box(0,y+7,2.14,22,5,1.46,belfry,4,1)
 // Pressure seal, stars, brass fan and wing marks.
 g.at(0,y,5.79,0,()=>{
   face(g,0,0,0,4.56,1.37,ink,32)
   face(g,0,0,.77,4.21,.37,copper,32)
   face(g,0,0,1.01,3.82,.24,brass,32)
   face(g,0,0,1.23,3.44,.22,ink,32)
   face(g,0,0,1.41,2.98,.29,accent,32)
   face(g,0,0,1.62,2.39,.19,tint)
   polar(g,8,()=>g.box(0,2.92,1.77,.27,1.03,.32,brass))
   const count=a+1
   for(let i=0;i<count;i++)g.box((i-(count-1)*.5)*.89,0,1.81,.32,2.36,.25,lantern)
   for(const j of sides)for(let k=0;k<3;k++){
     g.tie(j*3.7,-k*1.01,0,j*(12-1.45*k),2.61-k*1.54,0,.71,k===1?accent:brass)
   }
 })
}
export function truss(g,a){
 const h=[27,36,40,34][a],x=[18,17,28,23][a]
 for(const j of sides){
   g.box(j*x,6,0,1.3,61,1.81,girder,1,9)
   g.box(j*x,5,1,.57,60,.53,copper,1,8)
   g.box(j*x,3,1.41,.21,37,.32,lamp[a])
   for(let i=-2;i<4;i++){
     g.box(j*x,i*7.63,0,2.16,.57,3,bronze)
     g.box(j*x,i*7.63+.31,0,2.29,.14,3.15,brass)
   }
   g.tie(j*x,h-12,0,j*(x-10),h,0,1.53,ironClad,2.63)
   g.tie(j*x,h-12,1.41,j*(x-10),h,1.41,.31,gold)
   g.box(j*x,h+1.58,0,2.9,4.2,3,girder)
   g.box(j*x,h+1.58,1.71,2.45,3.66,.46,skin[a])
   g.tie(j*x,15,0,33*j,8,0,.62,bronze,1.72)
   g.tie(j*x,-14,0,j*(x-6),-20,0,.91,bronze)
   for(let k=0;k<3;k++){
     const z=-3.72+k*1.87
     g.at(j*(x+1.13),5,z,0,()=>g.drum(0,0,0,.67,61,k===1?copper:steel,8,.67,false,2,7))
   }
   for(const y of [-16,3,h-3])g.box(j*(x+.91),y,-1.67,2.44,.53,5.79,bronze)
 }
 ironwork(g,0,h+1.55,0,x*2,3.11,2.71,14)
 for(let k=-3;k<=3;k++){
   const u=k*(x/4)
   g.box(u,h-.78,0,1.82,1.39,1.36,girder)
   g.box(u,h-1.61,0,1.31,.29,1.07,trim[a])
   g.box(u,h-.78,.81,.37,.97,.13,lamp[a])
 }
 g.box(0,-18,0,2*x,.72,2.4,black)
}
// A coal-fired furnace. Front faces the walkway, with the spout above
// the steel stream falling into the trough twenty-four metres below.
export function furnace(g){
 g.drum(0,-12,0,7.82,24,black,24,6.43,true,6,4)
 g.drum(0,4,0,6.43,8,mahogany,24,7.1,true,6,3)
 g.drum(0,11,0,7.1,6,tank,24,5.33,true,4,2)
 g.drum(0,18,0,5.33,8,ironClad,24,4.23,true,4,2)
 g.drum(0,33,0,3.39,24,bronze,20,3.39,true,4,6)
 for(const y of [-9,-4,.22,6.1,7.93,12.16,15.2,20.82,23,27,36]){
   const r=y<0?7.54:y<8?7.29:y<13?6.44:y<17?5.51:4.39
   band(g,0,y,0,r,copper)
   if(y===7.93||y===23)g.drum(0,y+.61,0,r-.13,.38,hot,24)
 }
 for(let i=-4;i<5;i++){
   g.at(0,0,0,i*.414,()=>{
     g.box(0,4,6.69,.47,8.26,.81,bronze)
     g.box(0,4,7.15,.23,7.31,.48,brass)
     g.tie(0,8.06,7.07,0,14,5.21,.42,copper)
     g.box(0,17,4.98,.33,5.1,.61,ink)
     g.box(0,17,5.29,.16,4.17,.36,amber)
     if(i%2)g.box(0,3.8,6.43,1.26,3.89,.63,hot)
   })
 }
 for(const j of sides){
   conduit(g,j*6,6,3.23,.86,32,patina)
   conduit(g,j*3.15,30,1.73,.61,28,ironClad)
   g.tie(j*6,22,3.23,j*3.15,25,1.73,1.29,copper)
   cage(g,j*6,22,3.23,.79,jade)
 }
 g.at(0,5.12,6.88,0,()=>{
   face(g,0,0,0,3.38,1.71,ink,24)
   face(g,0,0,.86,3.01,.61,bronze,24)
   face(g,0,0,1.27,2.59,.42,brass,24)
   face(g,0,0,1.58,2.38,.37,black,24)
   face(g,0,0,1.82,2.11,.24,amber,24)
   polar(g,12,()=>face(g,0,2.76,1.61,.174,.31,steel,8))
   for(let k=-3;k<=3;k++)g.box(k*.57,0,2, .129,3.94,.26,copper)
   g.box(0,-1.8,2.72,3.97,.53,3.68,bronze)
   for(const j of sides)g.box(j*1.76,-1.26,2.76,.46,1.14,3.7,brass)
   g.box(0,-1.42,2.91,3.16,.39,3.8,hot)
 })
}
export function crucible(g){
 g.drum(0,0,0,2.7,6.2,mahogany,24,4.52,true,4,2)
 for(const y of [-3,-2.42,1.74,2.83])band(g,0,y,0,3.89+y*.274,bronze)
 g.disc(0,3.19,0,4.39,amber,24)
 for(let k=0;k<12;k++)g.at(0,0,0,k*PI/6,()=>{
   g.tie(0,-2.73,2.89,0,2.86,4.61,.29,copper)
   face(g,0,1.55,4.41,.23,.36,brass,8)
 })
 for(const j of sides){
   g.at(4.5*j,1.09,0,0,()=>{
     g.drum(0,0,0,1.13,2.11,girder,12)
     g.drum(0,j*1.12,0,.75,.38,brass,12)
   },0,-H)
   g.tie(5.24*j,1.41,0,2.9*j,12.3,0,.49,girder)
   g.tie(5.24*j,1.41,.33,2.9*j,12.3,.33,.17,brass)
   g.drum(2.88*j,27.36,0,.19,31,bronze,8)
   for(let y=13;y<26;y++)g.drum(2.88*j,y,0,.247,.43,steel,8)
 }
 g.box(0,12.31,0,7.42,1.64,1.77,black)
 g.box(0,12.39,.92,5.84,.51,.12,amber)
}
// The hydraulic press shaft. The ram moves as one body, while its
// stationary bronze collar and two guide pistons keep it aligned.
export function hydraulic(g){
 g.taper(0,-17,0,11,21,12,9,9,black,2,5,3)
 g.drum(0,-7.61,0,5.61,2,ironClad,24,5.61,true,4,1)
 band(g,0,-6.56,0,5.48,brass)
 g.drum(0,-6.03,0,4.89,.46,jade,24)
 g.drum(0,-5.67,0,4.58,.48,mercury,24)
 g.drum(0,33,0,5.65,23,ironClad,20,5.7,true,4,6)
 for(let k=0;k<7;k++){
   band(g,0,22+k*3.31,0,5.97,k%2?patina:bronze)
   g.drum(0,22.43+k*3.31,0,5.86,.19,k%2?jade:brass,20)
 }
 for(const j of sides){
   conduit(g,j*5.64,10,0,.61,36,copper)
   g.box(j*5.64,-4.81,0,2.17,3.24,2.11,patina)
   g.box(j*5.64,-3,0,2.39,.42,2.34,brass)
   conduit(g,j*3.62,10,-4.74,1.06,42,patina)
   g.tie(j*3.62,31.1,-4.74,0,33.2,0,1.82,bronze)
   g.box(j*4.12,7,-5.01,2.27,24,3.12,black)
   g.box(j*4.12,7,-3.31,.49,22,.4,jade)
 }
 g.box(0,21.6,0,13.48,2.74,6.62,black)
 g.box(0,22.91,0,13.87,.37,6.92,brass)
 g.box(0,20.16,0,13.36,.41,6.81,copper)
 for(let k=-3;k<=3;k++){
   g.box(k*1.8,21.51,3.39,1.46,1.67,.51,patina)
   g.box(k*1.8,21.48,3.68,.57,.69,.11,k%2?lantern:jade)
 }
 g.at(0,-11,5.1,0,()=>{
   face(g,0,0,0,3.06,.71,patina)
   face(g,0,0,.48,2.67,.27,brass)
   face(g,0,0,.71,2.39,.31,jade)
   face(g,0,0,.96,2.18,.24,ink)
   polar(g,8,()=>g.box(0,1.08,1.21,.33,2.26,.46,copper))
   face(g,0,0,1.52,.66,.36,lantern)
 })
}
export function head(g){
 g.drum(0,17.7,0,2.73,31,mercury,24,2.73,true,2,5)
 g.drum(0,7.28,0,3.31,7.81,ironClad,20,3.31,true,3,2)
 for(let i=0;i<12;i++)g.at(0,0,0,i*PI/6,()=>{
   g.box(0,7.56,3.3,.72,5.61,.46,bronze)
   g.box(0,7.51,3.56,.31,4.83,.17,jade)
 })
 g.drum(0,1.69,0,4.48,3.32,black,24,4.69,true,3,1)
 for(const y of [.31,1.27,3.09,4.44,10.68]){
   const r=y<3.6?4.77:3.91
   g.drum(0,y,0,r,.38,bronze,20)
   g.drum(0,y+.36,0,r-.14,.23,y===1.27?jade:brass,20)
 }
 for(let i=0;i<18;i++)g.at(0,0,0,i*PI/9,()=>{
   g.tie(-.58,1.84,4.64,.58,2.76,4.64,.47,brass,.26)
 })
 for(const j of sides){
   g.box(j*4.61,3.31,0,2.62,1.68,1.81,bronze)
   g.drum(j*5.68,3.62,0,1.09,3.33,tank)
   g.drum(j*5.68,4.48,0,1.18,.39,lantern)
   g.drum(j*5.68,5.16,0,1.26,.41,black)
 }
}
export function condenser(g){
 g.drum(0,-11,0,4.53,22,patina,18,4.52,true,3,4)
 g.drum(0,6,0,4.52,12,black,20,4.52,true,3,3)
 g.drum(0,14,0,4.55,4,steel,18,1.64)
 g.drum(0,26.91,0,1.62,22,ironClad,16,1.62,true,3,6)
 for(let i=0;i<10;i++)g.at(0,0,0,i*PI/5,()=>{
   g.box(0,6,4.37,1.41,10.52,.62,jade)
   g.box(0,6,4.84,.19,10.91,.26,brass)
   for(let y=1;y<11;y+=1.84)g.box(0,y,4.67,1.5,.15,.41,girder)
 })
 for(const y of [-9,-5,-1,0,12,16,24]){
   const r=y<16?4.97:2.03
   band(g,0,y,0,r,bronze)
 }
 for(const j of sides){
   conduit(g,j*4.72,2,-1,.69,24,copper)
   g.tie(j*4.72,14,-1,0,17,-1,1.28,copper)
 }
}
// The reactor hall. Gyroscopes revolve in independent planes around
// suspended plasma cores. The rings never descend below the high catwalk.
export function coreFrame(g){
 for(const j of sides){
   const x=j*25
   g.box(x,8,0,5.61,61,8.61,ironBlue,1,8,2)
   g.box(x,8,4.46,3.76,60,.82,bronze,1,9)
   g.box(x,8,4.94,1.04,54,.27,azur)
   g.tie(x,10,0,j*12,27,0,2.91,black,5.62)
   g.tie(x,10,3.04,j*12,27,3.04,.42,azur)
   g.tie(x,41,0,j*12,27,0,2.39,steel,5.62)
   g.tie(x,41,3.04,j*12,27,3.04,.42,brass)
   for(let k=0;k<9;k++){
      g.box(x,7*k-21,0,6.54,.56,11,copper)
      g.box(x,7*k-20.64,0,6.68,.18,11.12,gold)
   }
   // Armature trunnions.
   g.at(j*17.61,27,0,0,()=>{
     g.drum(0,0,0,2.62,12,bronze,20,2.62,true,3,3)
     for(let i=-5;i<=5;i+=2)g.drum(0,i,0,3.47,.56,i===-1?azur:brass,18)
   },0,H)
 }
 g.at(0,27,0,0,()=>{
   ring(g,0,0,0,12.46,1.64,2.27,black,56)
   ring(g,0,0,1.21,12.8,.26,.27,brass,56)
   ring(g,0,0,1.26,12.06,.22,.31,azur,56)
   polar(g,24,i=>{
     g.box(0,12.91,0,.84,2.19,3.16,copper)
     g.box(0,12.21,1.69,.41,1.24,.31,i%3?steel:snow)
   })
 })
 g.drum(0,43.8,0,3.23,8.82,steel,20)
 band(g,0,40.81,0,3.61,brass)
}
export function ringDrive(g){
 ring(g,0,0,0,10.25,1.21,1.22,bronze,48)
 ring(g,0,0,.67,10.21,.33,.26,azur,48)
 polar(g,12,i=>{
    g.box(0,10.14,0,1.61,2.31,1.89,ironBlue)
    g.box(0,10.32,0,.47,2.3,2,brass)
    face(g,0,10.31,1.17,.48,.37,i%2?snow:azur)
 })
}
export function plasmaTower(g){
 g.drum(0,-14.91,0,5.1,21,ironBlue,18,4.56,true,4,6)
 g.drum(0,30.84,0,4.62,28.29,ironBlue,18,5.1,true,4,7)
 for(const j of sides){
   const y=6.11+10.4*j
   g.drum(0,y,0,5.04,1.16,bronze,18)
   g.drum(0,y-j*.82,0,4.71,.38,azur,18)
   for(let i=0;i<6;i++){
     const r=4.72-i*.23,k=y+1.34*j*(i+1)
     g.drum(0,k,0,r+.67,.47,brass,18)
     g.drum(0,k+.31,0,r+.53,.16,azur,18)
   }
 }
 for(let i=0;i<6;i++)g.at(0,0,0,i*PI/3,()=>{
   g.box(0,6.1,3.96,.77,21.22,.69,ink)
   g.box(0,6.1,4.32,.25,20.43,.31,brass)
   g.box(0,6.1,3.89,1.47,1.92,1.34,ironBlue)
   face(g,0,6.1,4.74,.42,.57,azur)
 })
}
export function duct(g,act){
 const c=act===3?red:azur
 face(g,0,0,0,9.18,1.81,ink,40)
 face(g,0,0,1.01,8.21,.31,bronze,40)
 face(g,0,0,1.23,7.72,.34,c,40)
 face(g,0,0,1.53,7.35,.37,black,40)
 g.at(0,0,1.68,0,()=>polar(g,16,()=>{
   g.box(0,8.54,0,.69,1.41,.46,copper)
   face(g,0,8.45,.31,.22,.33,brass,8)
   g.box(0,5.78,.12,.49,2.12,.28,c)
 }))
}
export function fan(g){
 polar(g,10,()=>{
   g.at(0,4.28,0,0,()=>{
     g.taper(0,0,0,.61,5.76,.69,3.89,.43,steel,1,2)
     g.box(0,2.74,0,3.79,.17,.61,brass)
   },.056,0)
 })
 face(g,0,0,.42,1.69,.87,bronze,18)
 face(g,0,0,1.02,1.33,.29,brass,18)
 face(g,0,0,1.29,.96,.63,ironBlue,18)
 face(g,0,0,1.71,.38,.37,lantern,12)
}
export function tunnel(g,pattern){
 // The boss chamber has a 43 m clear span at deck height. Its upper
 // diagonal supports start above the shoulders of the siege engine.
 for(const j of sides){
   const x=j*24.51
   g.box(x,2,0,3.51,53,2.78,black,1,9)
   g.box(x,3,1.49,2.7,44,.61,girder,1,8)
   g.box(x,4,1.92,1.88,38,.33,scarlet,1,7)
   for(const k of sides){
     g.box(x+.86*k,3,2.11,.14,34,.11,brass)
     g.box(x+.82*k,4,2.18,.11,16,.13,red)
   }
   g.tie(x,22.44,0,j*18.91,32,0,3.59,black,2.84)
   g.tie(x,22.44,1.68,j*18.91,32,1.68,1.17,scarlet,.41)
   g.tie(x,22.44,1.96,j*18.91,32,1.96,.26,red,.19)
   g.tie(x,-10,0,j*12.7,-22,0,3.22,ironClad,3.12)
   g.tie(x,-10,1.67,j*12.7,-22,1.67,.79,red,.42)
   for(let i=-2;i<=3;i++){
     const y=i*6.24
     g.box(x,y,0,4.31,.61,3.98,bronze)
     g.box(x,y+.41,0,4.37,.21,4.12,brass)
   }
   g.box(x,4.12,2.34,2.68,4.41,.46,ink)
   for(let i=-1;i<=1;i++)g.box(x,4.12+i*1.18,2.69,1.72,.69,.42,i===0?red:lantern)
   for(let i=-2;i<=2;i++){
     const y=i*8.56
     g.at(x+j*3,y,0,0,()=>g.drum(0,0,0,1.03,23,pattern?copper:ironClad,10,1.03,false,1,5),H)
   }
   g.box(j*22.91,13.51,0,.46,.36,23,bronze)
   g.box(j*22.74,13.48,0,.23,.19,19,snow)
   g.box(j*22.77,-5.51,0,.28,.19,23,red)
   g.box(j*16.64,32.66,0,1.28,1.53,23,ironClad)
   g.box(j*16.64,31.86,0,.46,.16,19,snow)
 }
 g.box(0,32,0,39,3.9,2.84,black,6,1)
 g.box(0,32,1.58,38,1.28,.38,scarlet,6,1)
 g.box(0,32,1.94,38,.27,.27,red)
 g.box(0,-21.64,0,26.74,1.92,3.11,steel,4,1)
 for(let i=-7;i<=7;i++){
   const x=i*1.81
   g.tie(x-.61,33,1.93,x+.61,31,1.93,.44,brass)
   g.box(x,30.01,0,.91,.42,1.82,i%3?red:lantern)
 }
}
