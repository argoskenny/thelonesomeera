// No secondary walkways. The route follows the transfer line through four
// sealed halls. The break between 1116 and 1164 requires a mid-air handoff.
// All distances are in metres along the maintenance bridge. Missile
// coordinates are the near edge of a destructible bay, not the midpoint.
export const escape={jaw:1789,exit:1817,jetty:1836,board:1840,flash:2.45,duration:8.25}
const salvo=(kind,s,width=0)=>({kind,s,width})
const artillery=[
 salvo('missile',1361,6),salvo('gun',1399),salvo('laser',1434),
 salvo('missile',1470,6.4),salvo('laser',1507),salvo('gun',1542),
 salvo('missile',1577,6.7),salvo('laser',1615),salvo('gun',1650),
 salvo('laser',1684),salvo('missile',1718,7),salvo('gun',1752)
]
export const inferno={
 title:'熔爐禁區',acts:['熔鐵大廳','活塞深井','反應爐心','封鎖隧道'],
 lines:['冷卻管破裂，沿輸送線撤離','越過壓床，抓緊上方金環','爐心失控，衝入封鎖隧道','突破饕餮的火網，穿過出口登船'],
 intercepts:[438,728,1013,1270],train:0,
 sentinels:{wasp:[46,382,692,895,1223],sentry:[249,508,970],ram:[166,536,837,1063]},
 // Each bank of caps ruptures on approach, with an amber warning while armed.
 fuses:[{s:73,x:2,w:4},{s:312,x:0,w:5},{s:578,x:-3,w:4.6},
   {s:807,x:-2.1,w:4.5},{s:1091,x:2,w:5}],
 boosts:[{a:269,b:281},{a:743,b:756},{a:989,b:1002},{a:1240,b:1252}],
 artillery
}
export function buildInferno({roof,steel,cp,hurdle,beam,vent,gear,bridge,fork,anchor}){
 const wall=(a,b,x,side,y)=>fork(a,b,x,side,'wall',y)
 const swing=(a,b,x,y)=>fork(a,b,x,0,'hook',y)
 // I. Hook, wall ride, boost. Introduce each move over the ladle pits.
 steel(-42,10,0,9,3);cp(0)
 steel(17,58,-1,9,.25);steel(58,98,1,9,.25,1.2);cp(77)
 swing(98,127,1,1.2)
 steel(127,188,1,10,1.2);cp(137)
 wall(188,210,1,1,1.2)
 steel(210,260,1,9,1.2);cp(225)
 steel(260,269,1,9,1.2,1.6)
 steel(281,333,0,9,.3);cp(286)
 swing(333,362,0,.3)
 steel(362,401,0,8,.3)
 steel(406,454,-3,9,.15,-1);cp(411);beam(438,-3,9,2)
 steel(454,470,-1,9,-1);cp(459)
 // II. Opposed hydraulic presses and two pendulum lifts.
 wall(470,492,-1,-1,-1)
 steel(492,553,-1,10,-1);cp(519)
 steel(553,598,-2,10,-1,1.22);cp(559)
 swing(598,629,-2,1.22)
 steel(629,642,-2,9,1.22)
 roof(647,663,-1,6,.45,.45,'lift')
 steel(668,707,1,8,.45);cp(673)
 steel(707,743,2,9,.45,1.65);cp(710);beam(728,2,9,2.4)
 steel(756,771,1,8,.35)
 roof(776,792,0,5.8,.35,.35,'lift')
 steel(796,851,0,10,.35);cp(811)
 wall(851,875,0,1,.35)
 steel(875,920,0,9,.35);cp(901)
 // III. A long winch swing and a wall-to-hook launch over the core.
 swing(920,952,0,.35)
 steel(952,989,0,8,.35);cp(977)
 steel(1002,1036,2,9,.1,-.65);beam(1015,2,9,2.65)
 steel(1036,1080,1,10,-.65);cp(1038)
 steel(1080,1116,0,10,-.65,1.1);cp(1095)
 wall(1116,1138,0,-1,1.1)
 anchor(1149,0,10.95)
 steel(1164,1198,0,9,.6);cp(1172);hurdle(1185,0,8,1.5)
 steel(1198,1240,-2,9,.6);cp(1227)
 steel(1252,1294,-1,10,0);beam(1271,-1,10)
 // IV. The four marked bays start intact. Only missile impact removes
 // them. Each later checkpoint leaves a runway before the next shot.
 let start=1294
 for(const {kind,s,width} of artillery){
   if(kind!=='missile')continue
   const mid=(start+s)*.5
   steel(start,mid,0,10);steel(mid,s,0,10)
   roof(s,s+width,0,10,0,0,'target')
   start=s+width
 }
 steel(start,1762,0,10)
 steel(1762,1801,0,10)
 steel(1801,escape.exit,0,10)
 steel(escape.exit,escape.jetty,0,9)
 roof(escape.jetty,1847,0,11,0,0,'airship')
 for(const s of [1298,1375,1442,1514,1590,1657,1731])cp(s)
}
