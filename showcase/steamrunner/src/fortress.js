// The sluice gates have been sealed. Secret dynamo couplings above three
// channels can feed the mooring winch and buy time on the final dash.
export const fortress={
 title:'潮汐要塞',acts:['月潮水道','渦輪機殿','風暴專列','雷鳴船塢'],
 lines:['水閘已封鎖，穿越暴雨中的引水道','沿渦輪上層前往貨運站','乘上快車，越過洩洪口','趕在繫纜斷電前登上曙光號'],
 intercepts:[79,281,442,585,715,968,1125,1451,1623,1801],
 departure:13.5,train:11.5
}
// Keep splash contact at the same height as the channel vertex shader.
// The railway and harbour are below the normal fall limit.
export function inChannel(s,y){
 if(s>=860)return false
 const t=Math.max(0,(s-564)/296)
 return y< -4.65-7*t*t*(3-2*t)
}
export function buildFortress({roof,steel,cp,hurdle,beam,vent,gear,anchor,bridge,fork,rail}){
 // I. Drop to the tailrace. Each first enemy encounter has a clean approach.
 steel(-42,8,0,8.6,4);cp(0)
 steel(14,60,-1,9.2,.4)
 steel(66,96,3,8,.7,2.45);beam(81,3,8,2.4)
 steel(102,145,2,9,1);cp(105)
 steel(145,178,-1,14,1);hurdle(154,1,6,1.6)
 fork(178,200,-1,-1,'hook',1)
 steel(200,247,-1,14,1);cp(205)
 bridge(247,269,2,6.1,1)
 steel(269,293,4,8,1,2)
 steel(304,326,1,8,1.7,-.6)
 steel(326,373,-3,9,-.6);cp(327)
 steel(373,392,-2,14,-.6)
 fork(392,413,-2,1,'wall',-.6)
 steel(413,451,-2,14,-.6);beam(443,-2,11)
 steel(451,465,0,9,-.6,.5);cp(460)
 // II. Timed sluice platforms, vertical flywheels and paired broken spans.
 steel(465,507,2,9,.5)
 roof(512,528,1,6,.2,.2,'lift')
 steel(532,568,-1,10,.35)
 steel(568,604,-2,14,.35);cp(569);beam(584,-2,11,2.8)
 fork(604,628,-2,1,'hook',.35)
 steel(628,647,-2,14,.35);gear(642,-4,3.55)
 steel(647,692,2,10,.35);cp(650)
 roof(697,718,1,6,.5,.5,'lift')
 steel(723,744,0,14,.75);vent(730,3,4)
 fork(744,766,0,-1,'wall',.75)
 steel(766,786,0,14,.75,1.6)
 steel(797,838,1,10,.95);cp(799)
 steel(838,861,1,10,.95,0);gear(850,2,3.7)
 steel(866,910,-2,10);cp(868)
 steel(910,931,0,9);cp(918)
 // III. Two live overhead sentries, a faster engine and a wider spillway.
 rail([[975,0,15,4],[1078,0,13,3.5],[1126,-2,8,3],[1231,0,14,5]])
 steel(1266,1298,0,10,0,1.5);cp(1278)
 anchor(1313,1,10.6)
 steel(1327,1371,1,9,-1)
 steel(1371,1394,2,10,-1,.4);cp(1382)
 // IV. A last wall ride, a barrage at the docks, then a collapsing causeway.
 steel(1394,1435,2,11,.4)
 steel(1435,1475,1,14,.4);beam(1451,1,12,3.7)
 fork(1475,1498,1,1,'wall',.4)
 steel(1498,1552,1,14,.4);cp(1507)
 bridge(1552,1571,-2,5.9,.4)
 steel(1571,1606,-3,10,.4)
 steel(1606,1644,-2,14,.4);cp(1607);beam(1622,-2,12)
 fork(1644,1669,-2,-1,'hook',.4)
 steel(1669,1718,-2,14,.4)
 steel(1718,1740,0,8.4,.4,0);cp(1723)
 bridge(1740,1793,0,6)
 steel(1793,1812,-1,8,0,1.2);vent(1805,-3)
 steel(1817,1833,0,7,1.1,2.25)
}
