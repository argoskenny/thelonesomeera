// Metres, Y up. A single continuous heightfield is sampled by all systems.
export function rng(seed) {
  let n = seed | 0
  return () => {
    n = (n + 0x6D2B79F5) | 0
    let t = Math.imul(n ^ n >>> 15, 1 | n)
    t ^= t + Math.imul(t ^ t >>> 7, 61 | t)
    return ((t ^ t >>> 14) >>> 0) / 4294967296
  }
}
const random = rng(6105), field = Float32Array.from({length:65536},random)
const {abs,sin,cos,min,max,hypot,floor} = Math
const smooth = t => t*t*(3-2*t)
const mix = (a,b,u) => a+(b-a)*u
export const ramp = (a,b,x) => smooth(min(1,max(0,(x-a)/(b-a))))
export function noise(x,z) {
  const ix=floor(x),iz=floor(z),u=smooth(x-ix),v=smooth(z-iz)
  const l=ix&255,r=(ix+1)&255,a=(iz&255)<<8,b=((iz+1)&255)<<8
  return mix(mix(field[l+a],field[r+a],u),mix(field[l+b],field[r+b],u),v)
}
export function path(z) {
  const s=24-z
  return 1.23*sin(.301*s)+3.52*sin(.114*s)-2.75*sin(.071*s) + .26*sin(s*.72) - 3.86*ramp(20,10,z)*ramp(-10,2,z)
}
export const width = z => .64 + .54*noise(50,z*.22)+.1*sin(z*.42)
export const river = z => 3.8+3.4*sin((z-12)*.114)+1.35*cos(z*.244)+2.35*sin((z-23)*.055)
export const bank = z => 1.38+.78*noise(45,z*.19)+.28*sin(z*.32)+.11*cos(.89*z)
export const level = z => -.028*z-.095*sin(z*.23)
export const ponds=[]
function base(x,z) {
  const d=abs(x-river(z)), b=bank(z), p=abs(x-path(z)), verge=ramp(width(z)*.55,2.6,p)
  const h=level(z), edge=d-b
  const relief= .74*noise(x*.125,z*.125)+.52*noise(x*.195-50,z*.195)+
    .5*noise(x*.056,z*.056)-.35
  const ridge = (d*.139 + max(d-24,0)*.117) *
    (.38+1.55*noise(.044*x+14,z*.035)+.38*noise(z*.09,x*.08))
  const grit=(noise(.73*x,.73*z)-.5)*.18 + .085*(noise(x*2.27,z*2.27)-.5)
  const mountain=relief*(.75+.26*verge)+ridge+grit*(.46+.62*verge)-.09*(1-verge)
    +ramp(5,23,d)*(.94*noise(x*.26,z*.26)+1.28*sin(z*.12+x*.16))
  const channel=.026+edge*.255+(.14*noise(x*1.62,z*1.62)-.067)
  return h+mix(min(.29,channel),max(.28,mountain),ramp(.02,4.9,edge))
}
for (const [z,off,rx,rz] of [[20.8,-.17,.73,1.09],[18.84,.16,.28,.34],[15.3,.19,.37,.64],[4.7,.2,.66,1.06],[-6.4,-.23,.45,.67],[-16,.31,.72,1.14],[-24,-.3,.46,.75],[-39,.04,.84,1.24],[-51,.26,.42,.63],[33,-.24,.58,1.13],[44,.08,.59,.82],[57,-.25,.67,1.35],[-59,.05,.69,1.2]]) {
  const x=path(z)+off
  if(abs(x-river(z))>bank(z)+1.47) ponds.push({x,z,y:base(x,z)-.015,rx,rz})
}
export function baseHeight(x,z) {
  let y=base(x,z)
  if(abs(x)>9) return y
  for(let i=0;i<ponds.length;i++) {
    const p=ponds[i],dz=(z-p.z)/p.rz
    if(abs(dz)>1.95)continue
    const dx=(x-p.x)/p.rx,rr=dx*dx+dz*dz
    if(rr>3.8)continue
    const f=Math.sqrt(rr)+.27*(noise(4*x,4*z)-.45)
    y=mix(p.y+.11*(f-.88),y,ramp(1.07,1.83,f))
  }
  return y
}
export function water(x,z) {
  if(abs(x-river(z))<bank(z)+.17 && height(x,z)<level(z)) return level(z)
  for(const p of ponds)if(abs(z-p.z)<p.rz*1.13 && hypot((x-p.x)/p.rx,(z-p.z)/p.rz)<1.1 && height(x,z)<p.y)return p.y
  return -999
}

// A north-facing spur. The long, forested southern approach climbs
// gradually, the exposed lip drops into the mist below.
export function height(x,z) {
  const h=baseHeight(x,z)
  if(x>-17 || z<-11)return h
  const dx=x+47+.24*(z-17)
  const rim=z+.36*(x+47)+1.84*(noise(.13*x,.13*z)-.45)
  const ridge=ramp(-17,-25,x)*ramp(-11,-3,z)*ramp(-4,17.6,rim)*ramp(34,4,abs(dx))*ramp(78,28,z)
  const crags=1.8*(noise(.15*x,.15*z)-.5)+4*(noise(.051*x,.05*z)-.5)
  return mix(h,33.5+crags+.21*noise(x*1.53,z*1.53),ridge)
}
