import {inferno,buildInferno} from './inferno.js'
import {fortress,buildFortress} from './fortress.js'
// Distances in metres. Route coordinate s increases along world -Z.
export const acts=['皇家鐘樓','蒸汽工業區','空中鐵道','飛行船港口']
export const lines=['帶著帝國密鑰，穿越鐘樓區','甩開獵兵，前往東側車站','登上列車，飛越灰燼峽谷','抓住曙光號垂下的繩索']
export const END=1840, TRAIN=9
export const clamp=(a,min,max)=>Math.max(min,Math.min(a,max))
export const mix=(a,b,f)=>a+(b-a)*f
export const center=d=>(d.a+d.b)/2
export function surface(d,s){
 return d.y+(d.end-d.y)*clamp((s-d.a)/(d.b-d.a),0,1)
}
export const campaigns=[null,{title:'霧都獵影',acts,lines,intercepts:[148,365,634,857,1207,1513,1702],departure:19,train:TRAIN},fortress,inferno]
export function makeCourse(level=1){
 const chapter=campaigns[level]
 const decks=[],blocks=[],anchors=[],checkpoints=[],forks=[]
 function roof(a,b,x=0,w=10,y=0,end=y,type='roof'){
  const p={a,b,x,w,y,end,type,baseX:x,drop:0,crack:null}
  decks.push(p)
  return p
 }
 const steel=(a,b,x=0,w=10,y=0,end=y)=>roof(a,b,x,w,y,end,'steel')
 function cp(s){const d=decks.find(o=>s>=o.a&&s<=o.b);checkpoints.push({s,x:d.x,y:surface(d,s),d})}
 function mark(type,s,x,w,h=1.28,length=1.25,bottom=0){
  const d=decks.find(o=>s>=o.a&&s<=o.b),y=surface(d,s)
  blocks.push({type,s,x,w,a:s-length*.5,b:s+length*.5,y:y+bottom,top:y+bottom+h,deck:d})
 }
 const hurdle=(s,x=0,w=7,h=1.25)=>mark('vault',s,x,w,h)
 const beam=(s,x=0,w=9,len=1.4)=>mark('slide',s,x,w,3.7,len,1.13)
 const vent=(s,x,w=3)=>mark('steam',s,x,w,2.4,.9)
 const gear=(s,x,w=3)=>mark('gear',s,x,w,3.4,1.45)
 const anchor=(s,x,y=8.4,coupling=false)=>anchors.push({s,x,y,coupling})
 function bridge(a,b,x,w,y=0){
  const n=Math.ceil((b-a)/5)
  for(let i=0;i<n;i++)roof(mix(a,b,i/n),mix(a,b,(i+1)/n),x,w,y,y,'break')
 }
 // A continuous narrow catwalk on one side, or a long wall / hook jump through the centre.
 function fork(a,b,x,side,type,y=0) {
  const walk=level===3?null:x+side*5.35
  if(walk!==null)roof(a-.25,b+.25,walk,3.85,y-.1,y-.1,'walk')
  forks.push({a,b,x,side,walk,type,y})
  if(type==='wall'){
    const q=x-side*2.42
    blocks.push({type:'wall',a:a-5,b:b+2,s:center({a,b}),x:q,w:.8,y:y-4,top:y+4})
  }else anchor((a+b)*.5+1,x,8.3+y,level===2)
 }
 const cars=[]
 function rail(beams){
 for(let i=0;i<23;i++){
   const o=roof(0,15.62,0,6.8,-1,-1,'train')
   o.index=i;cars.push(o)
 }
 const tunnel=(s,x=0,w=13,length=2)=>blocks.push({type:'slide',s,x,w,a:s-length/2,b:s+length/2,y:.13,top:5,train:true})
 for(const args of beams)tunnel(...args)
 }
 if(level===3){
   buildInferno({roof,steel,cp,hurdle,beam,vent,gear,anchor,bridge,fork})
 }else if(level===2){
   buildFortress({roof,steel,cp,hurdle,beam,vent,gear,anchor,bridge,fork,rail})
 }else{
 // I • A drop through the broken dial. Wide, forgiving landing roofs.
 roof(-42,5,0,11,4,4,'tower'); cp(0)
 roof(9,44,0,13,0); hurdle(32,0,7,1.1)
 roof(48.5,78,2,10,.3,1.9); roof(78,113,4,11,1.9)
 beam(88,4,8); cp(99)
 roof(118,151,0,12,.3);hurdle(134,-1,6,1.4)
 roof(156,192,-5,11,.75,-.5)
 roof(192,226,-2,14,-.5);cp(202)
 fork(226,241,-2,1,'hook',-.5)
 roof(241,273,-2,14,-.5);beam(261,-3,9)
 roof(278,301,4,9,-1,1)
 roof(305,339,6,10,.45);cp(314);hurdle(330,5,6)
 roof(343,372,1,10,0);beam(360,2,6)
 roof(376,410,-4,11,-.75); roof(410,439,-1,11,-.75,1)
 roof(444,478,0,13,0); cp(460)
 // II • Foundry. Alternating safe edges, two moving lifts, timed vents.
 gear(474,1,3.8);steel(478,512,-2,11);vent(490,-3);beam(505,-2,9)
 roof(516,535,-2,6,0,0,'lift')
 steel(539,573,-1,15);cp(547)
 fork(573,590,-1,-1,'wall')
 steel(590,621,-1,15); gear(609,-1,4.1)
 steel(625,651,4,9,.35); vent(639,4,4)
 bridge(651,685,4,6,.35);steel(685,720,2,13,.35);cp(694);beam(710,2,11,2.5)
 steel(720,751,-3,10,.35,1.6);gear(733,-5)
 roof(755,778,-3,7,1.1,1.1,'lift')
 steel(782,815,0,15,0);cp(790);hurdle(803,2,7,1.65)
 fork(815,834,0,1,'wall');anchor(844,0,10.6)
 steel(834,871,0,15); vent(848,1,4);gear(864,-2)
 bridge(871,906,1,7)
 steel(906,931,0,13);cp(919)
 // III • Express roof. Each carriage translates in world space.
 rail([[976],[1035,0,16,4],[1096,2,7],[1162,0,16,3],[1234]])
 steel(1266,1308,0,11,0);cp(1278);anchor(1321,0,10)
 steel(1332,1360,0,13,-1.5);steel(1360,1398,2,11,-1.5,0);cp(1381)
 // IV • Docks. Deck cranes, chain detonations, one final rope.
 bridge(1398,1438,2,7)
 steel(1438,1472,4,15);vent(1450,2)
 fork(1472,1492,4,-1,'hook')
 steel(1492,1521,4,15);cp(1502)
 gear(1516,5);steel(1525,1553,-2,10,-.2,1.7)
 bridge(1553,1586,-2,6,1.7);steel(1586,1624,-3,13,1.7);cp(1596)
 beam(1612,-2,10,2);steel(1624,1653,1,12,1.7,0);vent(1640,0)
 fork(1653,1672,1,1,'wall');anchor(1681.5,1,9.9)
 steel(1672,1708,1,15);hurdle(1691,0,9,1.45)
 steel(1712,1747,-2,11,-.35,0);cp(1723)
 bridge(1747,1801,-2,7);steel(1801,1833,0,9,0,2.25)
 }
 if(level!==3)anchors.push({x:0,s:1841,y:5,rope:true})

 const fixed=decks.filter(d=>d.type!=='train'&&d.type!=='walk')
 const nav=fixed.flatMap(d=>[{s:d.a,x:d.baseX,y:d.y},{s:d.b,x:d.baseX,y:d.end}])
 if(level!==3)nav.push({s:936,x:0,y:-1},{s:1265,x:0,y:-1},{s:1840,x:0,y:4})
 nav.sort((a,b)=>a.s-b.s)
 function path(s){
   let i=nav.findIndex(n=>n.s>s)
   if(i<1) return nav[i<0?nav.length-1:0]
   const a=nav[i-1],b=nav[i],u=(s-a.s)/(b.s-a.s)
   return {x:mix(a.x,b.x,u),y:mix(a.y,b.y,u)}
 }
 return {decks,blocks,checkpoints,anchors,forks,path,cars,level,...chapter}
}
export function moveDecks(c,t){
 for(const d of c.decks){
  if(d.type==='lift')d.x=d.baseX+Math.sin(t*(c.level===3?1.92:c.level===2?1.7:1.42)+d.a)*2.36
  if(d.type==='train'){
    const front=918+((d.index*16+t*c.train)%368)
    d.a=Math.max(934,front-15.65);d.b=Math.min(1266,front)
    d.front=front
  }
  if(d.destroyed)d.drop=Math.min(99,6*(t-d.crack)+24*(t-d.crack)**2)
  else if(d.crack!==null)d.drop=Math.min(100,9*Math.pow(Math.max(0,t-d.crack-(c.level===3?.51:c.level===2?.59:.76)),2))
 }
}
export function pressure(b,t){return (t+b.s*.3)%4.1}
