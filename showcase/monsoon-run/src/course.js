// Metres in a road-relative Frenet frame. +d right, +s forward, clockwise heading.
export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), mix=(a,b,t)=>a+(b-a)*t
export const smooth=(x,a=0,b=1)=>{let t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
export const seed=n=>()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296)
const {sin,cos,abs,min,max,floor,exp}=Math
const ramp=(s,a,b,c,d)=>smooth(s,a,b)*smooth(s,d,c)
export const length=2940
// heading changes in degrees with eased transitions
export const bends=[
 [28,93,-26],[105,168,37],[183,238,-23],[340,406,39],
 [438,541,-58],[568,650,24],[701,786,124],[821,921,-143],[986,1076,56],
 [1133,1195,-38],[1227,1312,-63],[1360,1412,21],[1478,1567,48],[1591,1687,-30],
 [1750,1848,137],[1884,1980,-135],[2032,2098,-31],[2135,2214,29],
 [2303,2369,32],[2405,2495,-51],[2530,2601,31],[2642,2728,-32],[2823,2892,24]
]
export const spans=[[256,330]]
export const checks=[416,952,1434,2015,2506]
const gullies=[[54,1.76,2.25,6,.068],[98,-1.25,1.54,4,.085],[148,-.3,4.8,4,.092],[190,-2,1.5,7,.05],[235,1.18,1.66,6.4,.236],[249,-1.8,1.2,3,.042],[387,1.4,2.2,6,.11],
 [498,-1.5,1.87,4,.114],[615,1.6,2.72,6.8,.072],[722,-1.7,1.87,5,.093],[770,1.75,1.42,4,.081],
 [850,-1.83,1.55,6,.089],[974,0,5.4,5.5,.127],[1004,-1.6,2.3,8,.074],[1120,1,2,5,.074],
 [1175,-1,1.63,4,.08],[1240,1.9,2.45,6.5,.096],[1294,-1.83,1.6,5,.116],
 [1380,.4,5.77,7,.139],[1392,-2,3,3,.086],[1475,1,1.6,5.2,.085],[1562,-2,1.8,6.6,.101],
 [1640,1,1.7,6,.058],[1700,-1,1.7,6,.075],[1761,2.1,1.22,4.1,.11],[1864,-2.2,1.34,4.7,.086],
 [1949,1.2,2.34,3.97,.105],[2075,1.53,2.45,6.6,.072],[2200,-1,2,5,.088],
 [2268,-.1,5.42,6.8,.121],[2370,.5,2.2,4,.09],[2443,-.8,2.35,6.2,.119],[2548,1.9,1.73,4,.10],
 [2650,0,3.7,5,.094],[2757,1.6,1.82,5.2,.126],[2866,-2.1,1.83,5.7,.128],[2928,1.3,1.62,7,.064]]
export const jumps=[593,1511,1628,2121,2231,2322,2736]
const hump=(s,x)=>{const d=(s-x)/7;return Math.abs(d)>3?0:.65*exp(-d*d)}
const descent=s=>-23*smooth(s,426,691)+12*smooth(s,766,1167)+15*smooth(s,1220,1520)-14*smooth(s,1600,1790)+18*smooth(s,1810,2090)-21*smooth(s,2475,2780)
const slope=s=>3.7*sin(s*.021)+.67*sin(s*.042)+.26*sin(s*.086)-.045*s+descent(s)+jumps.reduce((y,x)=>y+hump(s,x),0)+ramp(s,2020,2070,2450,2500)*.63*sin(s*.118)
function profile(s){
 let a=0
 for(const [start,end,angle] of bends)a+=angle*smooth(s,start,end)
 a*=Math.PI/180
 let y=slope(s),w=4.08+.41*sin(s*.051)+.19*sin(s*.113)+.14*cos(s*.27)
 let open=ramp(s,163,219,363,428)-.94*ramp(s,479,527,640,692)-ramp(s,685,731,765,802)+ramp(s,808,844,900,954)-.84*ramp(s,1288,1337,1440,1490)-ramp(s,1708,1757,1832,1868)+ramp(s,1873,1915,1987,2020)+.86*ramp(s,2240,2298,2370,2425)-ramp(s,2570,2631,2788,2869),bridge=false,straight=0
 w+=.92*(ramp(s,660,687,940,980)+ramp(s,1710,1741,2000,2044))+.56*smooth(s,2780,2876)
 for(const [start,end] of spans){
  const deck=mix(slope(start),slope(end),clamp((s-start)/(end-start)))-.44*sin(Math.PI*clamp((s-start)/(end-start)))
  straight=ramp(s,start-16,start,end,end+13)
  if(straight>0){
   y=mix(y,deck,straight);w=mix(w,2.64,straight)
   bridge=s>=start&&s<=end;break
  }
 }
 let bank=(.034*sin(s*.044)+.014*sin(s*.123))*(1-straight)
 return {x:0,z:0,y,a,w,open,bank,bridge,rough:1-straight}
}
const track=[]
let x=0,z=0
for(let i=0;i<length+225;i++){
 const m=profile(i-90)
 x+=sin(m.a);z-=cos(m.a)
 track.push(Object.assign(m,{x,z,pools:gullies.filter(h=>abs(h[0]-i+90)<=h[3]+3)}))
}
function base(s){
 const v=clamp(s+90,0,track.length-1.001),i=floor(v),t=v-i,A=track[i],B=track[i+1]
 return {x:mix(A.x,B.x,t),y:mix(A.y,B.y,t),z:mix(A.z,B.z,t),a:mix(A.a,B.a,t),bank:mix(A.bank,B.bank,t),w:mix(A.w,B.w,t),bridge:A.bridge&&(B.bridge||t===0),open:mix(A.open,B.open,t),rough:mix(A.rough,B.rough,t),pools:A.pools}
}
function at(s,d=0){
 const m=base(s),u=abs(d),k=m.rough
 const axis=d-.24*sin(.084*s)-.13*cos(.217*s)
 const rut=max(0,1-abs(abs(axis)-1.04)*1.72)**2
 const h=.012*sin(s*2.74+d*2.7)+.01*cos(s*4.3-d*2.1)+.025*sin(s*.71+d)*sin(s*.23)+.018*cos(d*3.3-s*.31)
 let basin=0
 if(u<m.w+.65){
  for(const [l,r,rx,rz,h] of m.pools){
    let t=(s-l)/rz, a=(d-r+.22*sin(3*t)+.085*sin(12*t))/rx
    basin=max(basin,h*(1-a*a-t*t))
  }
 }
 let shoulder=smooth(u-m.w,-.5,1.4)
 let crown=.053-.007*d*d
 let bed=k*(crown-rut*.084+h*1.14-basin)
 let depth=max(0,basin*.86-h*.79+rut*.062-.027+.011*cos(.5*s+d))*k*(1-shoulder)
 const cut=clamp(m.open*Math.sign(d)), wall=clamp(-m.open*Math.sign(d))
 const rise=max(0,u-m.w+.3)
 let hillside=rise*(.27+.31*sin(s*.047+d*.07)+.16*sin(s*.19)+.87*wall)+.27*sin(s*.74+d*.86)+.39*sin(s*.22+d*1.42)
 hillside=mix(hillside,-rise*1.58,cut)
 hillside=mix(hillside,min(13+4*sin(s*.066)+2.4*sin(.24*d+s*.18),hillside),smooth(u,12,24))
 if(s>330&&s<366||s>=220&&s<256)hillside-=smooth(min(abs(s-330),abs(s-256)),33,0)*smooth(u,4,27)*17*wall
 if(m.open>0&&d<0&&s>318&&s<404){
   const taper=smooth(u,13,36)*smooth(s,396,341)
   hillside=mix(hillside,-18-3*sin(s*.42+d*.29),taper)
 }
 if(u>12){
  hillside-=smooth(u,14,31)*(29+12*sin(s*.19+.063*d)+6*cos(s*.41+d*.15))
 }
 if(m.bridge){hillside=-min(40,12+rise);shoulder=smooth(u,m.w,m.w+.48)}
 const y=m.y+clamp(d,-7,7)*m.bank+mix(bed,hillside,shoulder)
 return {x:m.x+d*cos(m.a),z:m.z+d*sin(m.a),y,a:m.a,w:m.w,open:m.open,bridge:m.bridge,depth,rut,shoulder}
}
export const course={length,base,at,checks,spans,bends}
