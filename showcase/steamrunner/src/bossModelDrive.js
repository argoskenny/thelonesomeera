import {Forge,TAU,iron,ebony,black,brass,copper,bronze,gold,steel,amber} from './actorForge.js'
import {part,rack,jade,ember,coal,casing,ivory,jadeite,signs} from './bossModel.js'

function cylinder(f,x,y,z,r,d,m,n=12){
  f.pipe(m,r,[[x,y-d*.5,z],[x,y+d*.5,z]],n)
}
export function furnace(){
  const f=new Forge()
  f.sweep(ebony,[[0,-.93,-21.13,1.43,1.826],[0,.184,-18.263,4.62,3.97],[0,.133,-13.62,4.05,3.74],[0,.391,-8.82,5.293,4.961],[0,.513,-5.342,6.024,5.272],[0,-.771,-2.32,4.174,3.759]],16,.71)
  for(let i=0;i<7;i++){
    const z=-4.54-2.31*i,r=5.414-.234*i
    f.sweep(i%2?jadeite:iron,[[0,0,z+1.51,r+.26,r],[0,.16,z+.59,r+.763,r+.37],[0,.13,z-.94,r+.34,r-.16]],16,.69)
    f.sweep(i%2?brass:casing,[[0,.11,z+.61,r+.832,r+.49],[0,.133,z+.307,r+.844,r+.481]],16,.69)
    f.loft(casing,[[0,r-.619,z,1.27,1.511],[0,r+1.283,z-.853,.857,1.01],[0,r+2.147,z-2.152,.036,.229]],10,.44)
    for(const s of signs){
      f.pipe(gold,.13,[[s*.953,r+.269,z+.964],[s*.576,r+1.091,z+.31],[0,r+2.069,z-1.978]],6)
      f.pipe(i%2?coal:ember,.179,[[s*1.371,r+.263,z+.49],[s*3.326,r-.26,z+.478],[s*(r+.561),.163,z+.421]],7)
    }
  }
  for(const s of signs){
    // Main drive shafts, steam organs and exhaust louvres.
    const x=s*5.194
    f.pipe(brass,.71,[[s*3.56,-2.264,-1],[s*5.362,-2.187,-3.28],[s*5.02,-1.34,-9.574],[s*4.563,-1.379,-16.52],[s*2.851,.13,-19.41]],10)
    for(let i=0;i<6;i++){
      const z=-5.383-i*1.607
      f.pipe(i%2?brass:copper,.233,[[s*3.692,4.061,z],[s*5.124,3.441,z+.216],[s*6.224,.564,z+.439],[s*5.53,-2.326,z+.214],[s*3.92,-3.843,z-.192]],8)
    }
    for(let j=0;j<3;j++){
      const z=-4.34-j*2.14,h=6.57-j*.839,X=x+s*j*.118
      f.loft(ebony,[[X,1,z,.953],[X,h-2.143,z,.84],[X,h-.58,z,.645],[X,h-.52,z,.875],[X,h,z,.937]],14)
      for(let i=0;i<5;i++)cylinder(f,X,h-.879-.341*i,z,.878-.029*i,.183,i%2?brass:ember)
      cylinder(f,X,h-.07,z,.974,.207,brass,16)
      cylinder(f,X,h+.043,z,.823,.036,black,16)
      cylinder(f,X,h+.074,z,.674,.057,amber,16)
    }
    // A branching array of pressure links reaches for the jaw.
    for(let i=0;i<3;i++){
      const y=-2.18+.477*i
      f.pipe(i===1?brass:copper,.204,[[s*3.528,y+.481,1.51],[s*4.33,y+.063,.11],[s*4.901,y-.316,-1.361],[s*4.128,y-.921,-3.631]],9)
    }
    for(let i=0;i<5;i++){
      const delta=i*.514
      f.sweep(i%2?bronze:casing,[[s*3.82,-.085-delta,-2.601,.497,.665],[s*3.139,-1.25-delta,-1.16,.388,.589],[s*2.46,-1.767-delta,-.36,.142,.427]],8,.43)
    }
  }
  // The kiln is seen down the throat when the jaw opens.
  const y=-2.608
  for(const [m,r,z] of [[brass,2.872,-1.641],[ebony,2.61,-1.45],[ember,2.353,-1.29],[bronze,2.21,-1.139],[coal,2.057,-.921],[ember,1.513,-.87],[amber,.952,-.856]]){
    f.band(m,z,r,.306,y,0,1,28)
  }
  return part(f,'Brazen spine • triple smoke stacks and throat')
}
export function motor(){
  const f=new Forge()
  // Moving firebox behind the interlocking teeth. Leave cooling slots
  // between the vanes so that the red heat remains visible at a distance.
  for(const [m,z,r] of [[ebony,-1.08,3.3],[bronze,-.92,2.932],[iron,-.76,2.719],[brass,-.617,2.473],[black,-.46,2.277],[coal,-.32,2.033],[ember,-.277,1.787],[amber,-.16,1.345],[ember,-.063,.8]]){
    f.band(m,z,r,.147,0,0,1,28)
  }
  for(let i=0;i<12;i++){
    const a=TAU*i/12,b=a+.216,c=a+.847
    f.sweep(iron,[[.18*Math.cos(a),.18*Math.sin(a),.27,.13,.088],[1.466*Math.cos(b),1.466*Math.sin(b),.156,.28,.148],[2.159*Math.cos(c),2.159*Math.sin(c),0,.197,.164]],8,.62)
    f.band(gold,.155,.092,.092,2.102*Math.sin(c),2.102*Math.cos(c),1,6)
    f.band(brass,-.582,.111,.161,2.605*Math.sin(a),2.605*Math.cos(a),1,6)
  }
  rack(f,0,0,.178,.624)
  f.band(amber,.529,.165,.046,0,0,1,8)
  return part(f,'Grinding turbine')
}
function shoulder(){
  const f=new Forge()
  f.loft(iron,[[0,1.932,0,1.126,1.12],[0,.617,0,2.216,2.481],[0,-.996,0,2.304,2.636],[0,-3.637,.191,1.846,1.918],[0,-5.284,.14,1.13,1.21],[0,-8.76,0,.858,.93]],14,.67)
  for(let j=0;j<3;j++){
    const y=.937-j*1.181,r=2.493-.173*j
    f.loft(j===1?jadeite:iron,[[0,y-.918,0,r,r+.27],[0,y+.294,0,r-.08,r+.05],[0,y+.931,0,r-.62,r-.53]],12,.63)
    f.loft(j===0?gold:brass,[[0,y-.954,0,r+.054,r+.327],[0,y-.664,0,r+.069,r+.318]],12,.63)
    f.pipe(amber,.082,[[-.85,y-.341,r+.213],[0,y-.568,r+.308],[.85,y-.341,r+.213]],7)
  }
  for(const s of signs){
    cylinder(f,s*1.019,-5.2,.754,.481,3.836,copper)
    cylinder(f,s*1.019,-7.688,.754,.302,2.807,steel)
    for(let i=0;i<5;i++)cylinder(f,s*1.019,-5.991+i*.373,.754,.513,.113,i%2?brass:iron)
    f.pipe(brass,.205,[[s*1.491,-1.118,-1.93],[s*1.747,-3.356,-1.66],[s*1.577,-7,-1.012],[s*.936,-8.764,-.633]])
  }
  f.pin(ebony,0,-8.7,0,1.629,1.642,1.539,12)
  rack(f,0,-8.7,.938,1.4)
  return part(f,'Laminated shoulder shell')
}
function coupler(){
  const f=new Forge()
  f.loft(bronze,[[0,-.146,0,.893],[0,-1.32,0,1.576],[0,-2.49,0,1.52],[0,-3.82,0,1.149]],14,.79)
  for(let i=0;i<6;i++)cylinder(f,0,-1.26-i*.464,0,1.681-i*.061,.21,i%2?iron:brass)
  cylinder(f,0,-3.838,0,1.25,.21,jade)
  cylinder(f,0,-3.974,0,1.262,.156,iron)
  return part(f,'Pressure bellows')
}
function rods(){
  const f=new Forge()
  cylinder(f,0,-.5,0,.809,1,steel)
  for(const s of signs)cylinder(f,s*.697,-.5,.472,.261,1,gold)
  return part(f,'Telescoping wrist links')
}
function wrist(){
  const f=new Forge()
  f.loft(iron,[[0,.303,0,1.341],[0,.767,0,1.735],[0,2.857,0,1.426],[0,3.732,0,1.107]],12,.7)
  for(let i=0;i<4;i++)cylinder(f,0,.922+i*.741,0,1.796-i*.141,.226,i%2?brass:bronze)
  for(const s of signs){
    f.sweep(jadeite,[[s*.73,.693,1.259,.653,.361],[s*.647,2.671,1.385,.728,.329],[s*.512,4.844,.759,.054,.153]],8,.52)
    f.pipe(amber,.092,[[s*.241,.817,1.641],[s*.273,2.324,1.817],[s*.574,4.76,.78]])
  }
  return part(f,'Cuffed wrist')
}
function talons(){
  const f=new Forge()
  f.loft(ebony,[[0,-.994,.052,1.867,1.647],[0,-.681,.293,2.131,1.88],[0,.339,.153,2.216,1.978],[0,1.09,-.18,1.446,1.36],[0,1.67,-.392,1.068,.799]],14,.58)
  for(let k=0;k<4;k++){
    const s=(k-1.5),x=s*1.099,z=2.169-.301*Math.abs(s)
    f.sweep(casing,[[x*.827,.199,1.079,.608,.816],[x,.267,z,.591,.796],[x*1.12,.064,z+.472,.517,.657]],10,.63)
    f.loft(steel,[[x*1.05,.122,z+.189,.506,.519],[x*1.12,-.198,z+.74,.476,.648],[x*1.181,-.688,z+1.306,.382,.517],[x*1.239,-1.27,z+1.678,.224,.31],[x*1.256,-1.442,z+1.774,.049,.128]],9,.64)
    f.pipe(amber,.093,[[x*1.062,.63,z+.447],[x*1.13,.117,z+1.105],[x*1.196,-.552,z+1.746]],7)
    f.band(brass,z+.451,.389,.231,.556,x,1,10)
    f.band(iron,z+.626,.287,.143,.556,x,1,6)
    f.band(jade,z+.714,.167,.059,.556,x,1,8)
    f.pipe(brass,.165,[[x*.412,1.576,-.237],[x*.823,1.054,1.117],[x,.853,z]],8)
  }
  return part(f,'Chisel talons')
}
export function limbParts(){
  return [shoulder(),coupler(),rods(),wrist(),talons()]
}
