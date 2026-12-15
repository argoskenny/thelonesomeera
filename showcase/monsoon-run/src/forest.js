/* MONSOON RUN · montane rain forest
   Local tree archetypes are built as branching swept volumes, then instanced in
   overlapping stream-distance bands. Each leaf tip and branch joint carries a
   compliance value used by both the visible and shadow-map vertex programs. */
import * as T from 'three'
const {sin,cos,abs,floor,min,max,PI,sqrt}=Math, TAU=2*PI
const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const radial=(a,r,y=0)=>vec(cos(a)*r,y,sin(a)*r)
const at=(p,a,r,y)=>radial(a,r,y).add(p)
const rand=seed=>()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
const sat=n=>max(0,min(1,n))
export function canopy(s) {
  return sat(.64+.27*cos(s*.042)+.21*sin(s*.115+.8)+.12*cos(s*.24)+.085*sin(s*.47))
}

// Atlas island extents in image coordinates. Keep margins for lower mip levels.
const tile=(x,y,w,h,pivot=.5)=>[x/2048,1-(y+h)/2048,w/2048,h/2048,pivot]
const crown=[tile(7,8,667,1009),tile(690,8,664,1009)]
const twig=[tile(1032,1544,496,496,.46),tile(1544,1544,496,496,.46)]
const fern=[tile(76,1124,177,874,.53),tile(303,1036,175,761,.63),tile(717,1126,159,820,.62),tile(510,1540,145,480,.54)]
const herb=[tile(1118,1232,150,204,.58),tile(1362,1223,146,199,.55),tile(1242,1035,138,199,.65)]
const grasses=[tile(1635,1403,151,80),tile(1830,1405,127,62),tile(1650,1481,125,50),tile(1823,1472,114,60)]
const musa=[tile(1370,5,330,1014),tile(1707,5,330,1014)]
const pick=(a,r)=>a[floor(r()*a.length)]

// A pair of wind-torn banana leaves. Vein phase also displaces the tears,
// so they run out from the central rib instead of following the UV borders.
function banana(map) {
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=2048
  const ctx=canvas.getContext('2d'), r=rand(2314)
  ctx.drawImage(map.image,0,0)
  for(let i=0;i<2;i++) {
    const im=ctx.createImageData(330,1014), a=im.data
    const damage=Array.from({length:32},()=>[r(),r()*.58+.055,r()*.019+.006,r()>.5])
    for(let y=0;y<1014;y++) for(let x=0;x<330;x++){
      const s=(x-165)/165, u=abs(s), t=(1014-y)/1014, j=(y*330+x)*4
      const k=t-u*(.043+.123*t*t)+.0037*sin(t*72)+.0017*sin(u*12+t*104)
      const w=.926*Math.pow(max(0,sin(PI*sat((t-.115)/.88))),.38)*(.85+.3*t)+.012*cos(k*137)+.006*sin(k*501)
      const rib=.027*(1.1-t)+.004
      let on=u<rib||u<w
      if(on && u>rib)for(let h=0;h<(i?26:14);h++){
        const q=damage[h]
        if(q[3]===(s>0)&&u>q[1]&&abs(k-q[0])<(u-q[1])*q[2]) {on=false;break}
      }
      let value=.83+.054*cos(k*215)+.082*sin(k*831)+.134*r()+.127*sin(s*3.03)
      value+=.054*cos(s*16+sin(k*12))+.046*sin(t*27+s*8)+.053*sin(k*531)*cos(k*641)
      const edge=sat((u-w+.097)*13)*(.7+.34*sin(52*k))
      a[j]=u<rib?143:72*value+edge*53
      a[j+1]=u<rib?166:112*value+edge*18
      a[j+2]=u<rib?67:48*value
      a[j+3]=on?255:0
    }
    ctx.putImageData(im,1370+i*337,5)
  }
  map.image=canvas;map.needsUpdate=true
}

class Organ {
  pos=[]; normal=[]; uv=[]; tint=[]; weight=[]; faces=[]
  vert(p,n,u,v,r,g,b,f) {
    this.pos.push(p.x,p.y,p.z); this.normal.push(n.x,n.y,n.z)
    this.uv.push(u,v); this.tint.push(r,g,b); this.weight.push(f)
  }
  connect(k,stride){
    const h=k-stride
    this.faces.push(h-1,h,k-1,k-1,h,k)
  }
  geometry(){
    const g=new T.BufferGeometry()
    for(const [id,data,c] of [['position',this.pos,3],['normal',this.normal,3],['uv',this.uv,2],['color',this.tint,3],['give',this.weight,1]])g.setAttribute(id,new T.Float32BufferAttribute(data,c))
    g.setIndex(this.faces)
    g.computeBoundingSphere()
    return g
  }
  // Branch and root rings use a transported normal to prevent UV flips.
  wood(knots,sides=5,lichen=.5,phase=0) {
    const n=vec(),v=vec(),d=vec(),p=vec()
    let u,dist=phase
    const reps=max(1,Math.round(knots[1][1]*4.3))
    for(let j=0;j<knots.length;j++){
      const [pt,r,f=0,ao=1]=knots[j]
      if(j)dist+=pt.distanceTo(knots[j-1][0])*.645
      d.subVectors(knots[min(j+1,knots.length-1)][0],knots[max(j-1,0)][0]).normalize()
      if(!u)u=vec().crossVectors(d,abs(d.y)>.9?vec(0,0,1):vec(0,1,0)).normalize()
      v.crossVectors(d,u).normalize();u.crossVectors(v,d).normalize()
      for(let i=0;i<=sides;i++){
        const angle=i*TAU/sides
        n.copy(u).multiplyScalar(cos(angle)).addScaledVector(v,sin(angle))
        const flute=.065*sin(angle*3+dist)+.056*cos(angle*5-phase+.27*dist)
        p.copy(pt).addScaledVector(n,r*(1+flute))
        this.vert(p,n,phase+reps*i/sides,dist,ao*(1+flute),lichen+.38*n.y+.2*sin(2*angle+dist),0,f)
        if(j&&i)this.connect(this.weight.length-1,sides+1)
      }
    }
  }
  reed(origin,r,a,L){
    const x=.708+r()*.022,y=.67+r()*.1
    const k=this.weight.length,w=.008+r()*.016
    const root=at(origin,a,r()*.105,0),tip=at(root,a,L*(r()*.92+.29),L*.87)
    const bend=at(root,a,L*.142,L*.633)
    const n=radial(a,-.66,.751),q=.86+r()*.51
    const old=r()<.25
    for(let j=0;j<2;j++){
      this.vert(at(root,a+PI/2,(j-.5)*w,0),n,x,y,.31,.37,.31,0)
    }
    for(let j=0;j<2;j++){
      this.vert(at(bend,a+PI/2,(j-.5)*w*.92,0),n,x,y+.04,old?2.91:q,old?.95:q*1.13,old?.61:q*.83,L*.061)
    }
    this.vert(tip,radial(a,-.2,.98),x,y+.062,old?2.86:q*1.63,old?.72:q*1.39,q*.89,L*.119)
    this.faces.push(k,k+1,k+2,k+2,k+1,k+3,k+2,k+3,k+4)
  }
  // Winged fronds have a midrib, transverse roll and longitudinal curvature.
  blade(base,a,len,up,w,sag,roll,rect,rgb,flex,steps=1,start=0,wing=0) {
    const [u,v,du,dv,pivot]=rect
    const stride=wing?3:2,axis=radial(a,len,up)
    const side=radial(a+PI/2,1).applyAxisAngle(axis.clone().normalize(),roll)
    const n=vec(),tangent=vec(),p=vec(),normal=vec()
    for(let i=0;i<=steps;i++) {
      const t=i/steps,curve=t*(1-t),shade=(steps>1?.24:.49)+.72*sqrt(t)
      tangent.copy(axis);tangent.y+=sag*(1-2*t)
      n.crossVectors(side,tangent).normalize()
      if(n.y<0)n.negate()
      n.y+=.6;n.normalize()
      for(let j=0;j<stride;j++){
        const u1=j/(stride-1),off=u1-pivot
        p.copy(base).addScaledVector(axis,t).addScaledVector(side,off*w)
        p.y+=curve*(sag+off*wing*w*1.5*sin(9*t+roll))-abs(off)*wing*w
        normal.copy(n).addScaledVector(side,off*wing*2).normalize()
        this.vert(p,normal,u+du*u1,v+dv*t,rgb[0]*shade,rgb[1]*shade,rgb[2]*shade,start+(flex-start)*t)
        if(i&&j)this.connect(this.weight.length-1,stride)
      }
    }
  }
}

function tree(b,l,r,kind,variant){
  const adult=kind===0, young=kind===1, far=kind===2
  const H=adult?14+8*r():young?6+r()*6:16+r()*10
  const R=H*(adult?.017+.019*r():young?.012+.01*r():.019)
  const lean=r()*TAU, skew=(adult?.08:.115)*H*r()
  const branch=adult?4.4:young?1.9:5.4, species=variant%2
  function stem(t){
    return radial(lean,skew*t*t,t*H).add(radial(lean+1.3,.018*H*sin(7*t)))
  }
  const rings=[[vec(0,far?-4.1:-2.3,0),1.4*R,0,.25],[vec(),1.55*R,0,.41]]
  for(let j=1;j<=(far?3:7);j++){
    const v=j/(far?3:7)
    rings.push([stem(v),R*(1.08-.99*v*v),.37*v*v,.65+.23*v])
  }
  b.wood(rings,adult?11:far?4:6,.36+r()*.41,r()*21)
  if(adult) {
    // Buttressed roots and creeping secondary roots disappear into the bank.
    for(let i=0;i<7;i++){
      const a=i*TAU/7+r()*.46,D=R*(2.35+r()*1.86)
      const toe=radial(a+.15,D*.69,.067)
      b.wood([[stem(.04+r()*.085),R*.55],[radial(a,1.1*R,.86*R),R*.61],[radial(a+.093,D*.54,.184),R*.38],[toe,R*.25],[radial(a-.023,D*.81,-.26),R*.15],[radial(a-.136,D*.95,-.64),R*.075],[radial(a,D*1.017,-1.08),.031]],6,.58,r())
      b.wood([[toe,R*.19],[radial(a+.29,D*.74,.04),R*.11],[radial(a+.58,D*.91,-.42),.033]],4,.47)
      for(let j=0;j<4;j++){
        const d=a+j*1.46
        l.blade(at(toe,d,.17,.085),d,.41,.19,.126,.63,.4*cos(a),fern[(i+j)%3],[.62,.75,.58],.045,3)
      }
    }
    for(let i=0;i<6;i++){
      const t=.032+r()*.31,a=r()*TAU,p=at(stem(t),a,R*.88,0)
      for(let j=0;j<7;j++){
        const A=a-1.42+r()*2.84, len=.4+r()*.95
        l.blade(p,A,len,len*(r()-.61),len*.31,len*1.42,r()-.5,pick(fern,r),[.55,.78,.53],.07,4,.37*t*t)
      }
    }
  }
  if(adult){
    // A clinging liana follows the trunk's changing cross-section. Pair the
    // dark main rope with short trailing runners and spurs of heart leaves.
    const vines=rand(7911+variant*3713)
    for(let k=0;k<(variant%2?2:1);k++){
      const rope=[],startA=vines()*TAU
      for(let j=0;j<=24;j++){
        const t=.67*j/24, a=startA+t*13+sin(j*.57)*.45
        const p=at(stem(t),a,R*(1.16-.87*t*t+.062*cos(j*1.37)),j>0?0:-.35)
        rope.push([p,.021+.04*R,.37*t*t,.86])
        if(j>2 && vines()>.25){
          const d=a+sin(j*2.43),len=.14+vines()*.32
          l.blade(p,d,len,len*(.71-vines()),len*.91,len*.58,vines()-.5,pick(herb,vines),[.83,.87,.54],.37*t*t+.036,2,.37*t*t)
        }
      }
      b.wood(rope,4,.72,vines()*9)
    }
  }
  const arms=far?5:adult?10:6
  for(let i=0;i<arms;i++){
    const t=.34+.62*i/arms+r()*.045
    const a=i*2.4+lean+r()*.44, D=branch*(.53+.71*r())*(1-.41*t)
    const base=stem(t), end=at(base,a,D,H*(.09+.19*r()))
    const elbow=at(base,a-.29,D*.47,(end.y-base.y)*.29)
    const bend=.37*t*t, endB=bend+.102
    b.wood([[base,R*(.54-.35*t),bend],[elbow,R*(.35-.2*t),bend+.04],[end,.025,endB]],far?3:adult?6:4,.39,r())
    if(adult&&i<5&&r()<.71){
      const len=min(2.8+r()*5,end.y-3.8),q=[]
      for(let h=0;h<=9;h++){
        const u=h/9,v=at(end,a+1.3,.18*sin(10*u),-u*len)
        q.push([v,.036-.022*u,endB+.13*u])
        if(h&&r()<.76)l.blade(v,a+h*2.4,.24,-.37,.34,.17,r()-.5,twig[0],[.55,.76,.4],endB+.18,1,endB+.13*u)
      }
      b.wood(q,4,.7)
    }
    if(adult && i===1 && variant!==2){
      const hanging=rand(239129+variant*331), sag=min(end.y-5,H*.21)
      const drape=[]
      for(let j=0;j<=14;j++){
        const u=j/14,t=.23+.09*u,p=stem(t).lerp(end,u)
        p.y-=sag*4*u*(1-u)
        p.addScaledVector(radial(a+PI/2,1),.09*sin(u*TAU*2.5))
        const f=.37*t*t*(1-u)+endB*u+.145*sin(PI*u)
        drape.push([p,.044,f,.89])
        if((j&1)&&j<13){
          const d=a+PI*.5+j*PI, len=.38+hanging()*.51
          l.blade(p,d,.42*len,-len,len*.68,.28,hanging()-.5,twig[0],[.56,.87,.44],f+.07,2,f)
        }
      }
      b.wood(drape,4,.68)
    }
    const forks=far?1:adult?3:2
    for(let j=0;j<forks;j++){
      const h=a+(j===0?0:(j===1?1:-1)*(.4+r()*.88)),P=j?at(elbow,h,D*.68,(end.y-elbow.y)*(.36+r()*.5)):end
      if(j)b.wood([[elbow,R*.205,bend+.04],[P,.028,endB]],4,.33)
      const color=.43+.39*r(), tint=species?[color*.65,color*.91,color*.88]:[color*.77,color*1.05,color*.84]
      for(let k=0;k<(far?4:adult?6:4);k++){
        const A=h+(r()-.5)*3.67,L=(.48+.54*r())*branch*(far?1.37:.91)
        const f=k%2?-.57+r()*.9:.2+r()*.95
        l.blade(P,A,L,L*f,L*(.89+r()*.38),0,(r()-.5)*2.95,crown[species],tint,endB+.17,1,endB)
      }
    }
  }
}

function grove(b,l,r,kind,id) {
  const palm=kind==='palm',banana=kind==='banana', tuft=kind==='fern'
  const H=palm?2.45+r()*2.7:banana?.42+r()*.93:0
  const p=vec(.11*H,H,0)
  if(H)b.wood([[vec(0,-.91,0),.17],[vec(0,H*.33,0),.127],[p,.096,.072]],7,.61)
  const n=palm?17:banana?10:tuft?13:kind==='bush'?13:kind==='copse'?7:8
  const rnd=.68+.46*r(),start=H?.072:0
  for(let j=0;j<n;j++){
    const a=j*2.4+r()*.46, t=j/n, rim=1-.68*t
    const shade=rnd*(.74+.35*r())
    const green=[shade*.71,shade*1.01,shade*.73]
    if(palm||tuft){
      const len=(palm?2.72:1.05)*(.65+r()*.53)
      l.blade(p,a,len*rim,len*(t*(palm?1.4:.96)-(palm?.58:.072)),len*(palm?.33:.28),len*(1.42+r()*.67),r()-.5,fern[(id+j)%3],green,len*.119,palm?8:5,start)
    }else if(banana){
      const len=(1.58+r()*.84)
      l.blade(p,a,len*rim,len*(t*1.56-.43),len*(.26+r()*.14),len*(1.14+r()*.74),r()*1.6-.8,musa[(id+j)%2],green,len*.12,8,start,.31)
    }else if(kind==='copse'){
      const L=2.4+r()*1.93
      l.blade(p,a,L*rim,L*(t+.42),L*(.84+r()*.43),0,r()*2.6-1.3,crown[id%2],green,.24)
    }else if(kind==='bush'){
      const L=.67+r()*.9
      l.blade(p,a,L*rim,L*(t+.31),L*(.73+r()*.31),L*.65,r()*2.8-1.4,twig[id%2],green,.13,2)
    }else if(kind==='grass'){
      const L=.22+.27*r()
      if(j<5)l.blade(p,a,L*.41,L*.81,L*1.93,0,r()*1.4-.7,pick(grasses,r),[shade*2.52,shade*2.13,shade*1.53],.038)
      l.reed(p,r,a,L*(.57+r()*.92))
    }else{
      const L=.29+r()*.48
      l.blade(p,a,L*rim,L*(t+.24),L*.59,L*.66,r()*1.3-.65,pick(herb,r),green,.057,3)
    }
  }
}
// Cliff ferns and lianas: growth points live at the crest. The initial stem
// reaches over the ledge, then gravity straightens it as the tendrils descend.
function curtain(b,l,r,id){
  const base=vec(0,0,0)
  for(let j=0;j<14;j++){
    const a=(r()-.5)*3.92,L=.65+r()*.81
    if(j<7)l.blade(base,a,L,L*(r()*.94-.12),L*.91,0,r()*2.68-1.34,twig[id%2],[.62,.88,.65],L*.14)
    else l.blade(base,a,L*.83,-L*.67,L*.37,L*2.45,r()-.5,pick(fern,r),[.91,1.13,.69],L*.14,5)
  }
  for(let j=-1;j<=1;j++){
    const lean=(j+r()*.53)*.55,h=(1.66+1.52*r())*(j===0?1.06:.74),q=[]
    for(let k=0;k<=10;k++){
      const u=k*.1,reach=sin(u*PI*.54),w=.25+.83*(1-u)
      const p=vec(reach*h*.71,-u*h*(.43+.62*u),reach*lean+.098*sin(14*u+j*2))
      q.push([p,.024*w,u*.16])
      if(k<2)continue
      const d=(k%2?1:-1)*(.52+r()*.91),L=(.37+.51*r())*w
      l.blade(p,d,L,-L*(.25+r()),L*.94,L*.64,r()*2.3-1.15,k<7?twig[id%2]:herb[2],[.71,.97,.81],u*.16+.058,2,u*.16)
    }
    b.wood(q,3,.74)
  }
}

function fallen(b,l,r) {
  const len=1.6+r()*2.4,R=.16+r()*.23
  const c=vec(0,.1,0),p=vec(0,.27,len)
  b.wood([[vec(0,-.41,-len),R],[c,R],[p,R*.73],[vec(.04,.27,len+.031),.002]],10,.76)
  for(let i=0;i<7;i++){
    const s=p.clone().multiplyScalar(r()*1.62-.72), a=r()*TAU
    b.wood([[s,R*.41],[at(s,a,.42,.31),R*.23],[at(s,a+1,.61,.42),.012]],4,.47)
    for(let j=0;j<5;j++)l.blade(at(s,a,.11,R*.9),a+j*2.4,.68,.089,.136,.84,r()-.5,fern[2],[.56,.81,.55],.06,4)
  }
}

async function botany(phase){
  const loader=new T.TextureLoader()
  const [leaf,fine,bark,barkN,arm,moss]=await Promise.all(['leaf','leaf-surface','camphor-diff','camphor-nor_gl','camphor-arm','moss'].map(async f=>{
    const map=await loader.loadAsync('./forest/'+f+'.webp')
    if(!/surface|nor_gl|arm/.test(f))map.colorSpace=T.SRGBColorSpace
    if(!f.startsWith('leaf'))map.wrapS=map.wrapT=T.RepeatWrapping
    map.anisotropy=f.startsWith('leaf')?2:4
    return map
  }))
  banana(leaf)
  fine.repeat.y=2
  const wood=new T.MeshStandardMaterial({map:bark,normalMap:barkN,normalScale:new T.Vector2(1.37,1.37),roughnessMap:arm,roughness:.61,vertexColors:true})
  const green=new T.MeshLambertMaterial({map:leaf,normalMap:fine,alphaTest:.34,side:T.DoubleSide,vertexColors:true})
  function wind(shader) {
    shader.uniforms.squall=phase
    shader.vertexShader='uniform vec3 squall; attribute float give; attribute vec2 basalSlope;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 root=instanceMatrix[3].xyz;
      vec3 loc=mat3(instanceMatrix)*position;
      // Tilt buttresses into the hillside while keeping the tree vertical.
      float cling=1.-smoothstep(.16,1.75,position.y);
      transformed.y+=cling*clamp(dot(loc.xz,basalSlope),-4.,4.)/max(.28,length(instanceMatrix[1].xyz));
      float ph=dot(root.xz,vec2(-.34,.128))+squall.x*1.71;
      float sway=(.42+.68*sin(ph+loc.y*.092)+.36*sin(ph*1.77+loc.z*.3))*(.39+1.24*squall.y);
      float flutter=.16*sin(ph*3.16+dot(loc,vec3(3.3,1.2,-1.73)))*(.39+squall.y);
      vec3 delta=vec3(sway+flutter,-.076*sway+.74*flutter,sway*(.38+.24*sin(squall.x*.23))-.32*flutter);
      transformed+=give*(delta*mat3(instanceMatrix))/max(.3,length(instanceMatrix[1].xyz));
    `)
  }
  wood.onBeforeCompile=shader=>{
    wind(shader)
    shader.uniforms.lichen={value:moss}
    shader.fragmentShader='uniform sampler2D lichen;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      vec3 cover=texture2D(lichen,vMapUv*1.86).rgb;
      vec3 pores=texture2D(roughnessMap,vRoughnessMapUv).rgb;
      float l=smoothstep(.49,.98,vColor.g+.97*cover.g+.46*pores.r-.47+.23*diffuseColor.r);
      diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.35,.392,.367),cover*vec3(.43,.539,.46),l)*vColor.r*mix(.33,1.,pores.r);
    `).replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.23+.31*pores.g,.85,l);')
  }
  green.onBeforeCompile=shader=>{
    wind(shader)
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <alphatest_fragment>',`
        #include <alphatest_fragment>
        if(length(vViewPosition)<.97){
          float dither=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
          if(smoothstep(.18,.97,length(vViewPosition))<dither)discard;
        }
        float greenLuma=dot(diffuseColor.rgb,vec3(.27,.54,.19));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(greenLuma),.169)*vec3(1.04,.98,1.05);
      `)
      .replace('#include <normal_fragment_begin>',`
        #include <normal_fragment_begin>
        normal*=faceDirection;
        tbn[2]=normal;
      `)
      .replace('#include <normal_fragment_maps>',`
        vec3 pulp=texture2D(normalMap,vNormalMapUv).rgb;
        float nearLeaf=(1.-smoothstep(9.,29.,length(vViewPosition)))*step(vMapUv.y,.4998);
        vec2 grad=(pulp.xy*2.-1.)*nearLeaf*.93;
        normal=normalize(tbn*vec3(grad,sqrt(max(.32,1.-dot(grad,grad)))));
      `)
      .replace('#include <lights_fragment_end>',`
        #include <lights_fragment_end>
        // A thin wet cuticle still reflects patches of overcast sky where
        // there is no direct sun. Use the upward reflected solid angle as
        // a low-frequency estimate, attenuated by the blade's baked occlusion.
        #if NUM_HEMI_LIGHTS > 0
          float cosNV=abs(dot(geometryNormal,geometryViewDir));
          float skyUp=dot(reflect(-geometryViewDir,geometryNormal),hemisphereLights[0].direction);
          float skyMask=saturate(.39+.61*skyUp);
          float film=skyMask*skyMask*(.017+.071*pow(1.-saturate(cosNV),3.));
          vec3 sky=hemisphereLights[0].skyColor;
          reflectedLight.indirectDiffuse+=(diffuseColor.rgb*.092+film*(.32+.93*nearLeaf)*(1.14-.4*pulp.b))*sky*min(1.,vColor.g*1.25);
        #endif
        #if NUM_DIR_LIGHTS > 0
          float wrap=saturate(dot(-geometryViewDir,directLight.direction));
          float transmission=(.11+.64*max(0.,-dot(geometryNormal,directLight.direction)))*(.42+wrap*wrap);
          reflectedLight.directDiffuse+=transmission*RECIPROCAL_PI*directLight.color*diffuseColor.rgb*vec3(.93,1.,.64);
          vec3 wh=normalize(directLight.direction+geometryViewDir);
          float spec=pow(saturate(dot(normal,wh)),48.)*mix(.029,.119,nearLeaf*(1.-pulp.b));
          float rim=pow(1.-saturate(abs(dot(normal,geometryViewDir))),5.)*.025;
          reflectedLight.directDiffuse+=directLight.color*(spec+rim)*(.2+.8*vColor.g);
        #endif
      `)
  }
  const ld=new T.MeshDepthMaterial({map:leaf,alphaTest:.34,depthPacking:T.RGBADepthPacking,side:T.DoubleSide})
  const bd=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking})
  ld.onBeforeCompile=bd.onBeforeCompile=wind
  return {wood,green,ld,bd}
}

// Spatial hash for overlapping hairpins. Do not place a tree from the opposite
// hillside inside another road corridor, even when arc distances differ widely.
function roadGuard(course){
  const grid=new Map()
  for(let s=-64;s<=course.length+98;s+=3) {
    const {x,z,w,y}=course.at(s)
    const key=floor(x*.1)+8192*floor(z*.1)
    if(!grid.has(key))grid.set(key,[])
    grid.get(key).push({x,z,w,y,s})
  }
  return ({x,z,y},s,margin)=>{
    const key=floor(x*.1)+8192*floor(z*.1)
    for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){
      const area=grid.get(key+i+8192*j)
      if(!area)continue
      for(const p of area)if(abs(p.s-s)>9 && (p.x-x)**2+(p.z-z)**2<(p.w+margin)**2&&abs(p.y-y)<22)return false
    }
    return true
  }
}

export async function createForest(scene,course){
  const phase={value:vec()},mat=await botany(phase),pass=roadGuard(course)
  const root=new T.Group();root.name='雨林';scene.add(root)
  // count of variants, density per metre per side, offset from road, size,
  // visibility distance, and shadow casting. Stable seeds keep route edits local.
  const layers=[
    ['grass',3,10.1,-.43,1.34,.38,1.35,41,false],
    ['herb',3,2.9,-.16,1.94,.53,1.51,47,false],
    ['fern',4,1.66,.19,3.35,.49,1.57,58,false],
    ['bush',4,3.02,.77,9.33,.54,1.93,83,false],
    ['banana',3,.3,1.41,5.22,.62,1.52,84,true],
    ['palm',3,.16,1.48,5.94,.65,1.5,99,true],
    ['log',2,.062,.94,3.39,.61,1.14,72,true],
    ['young',3,.51,2.4,11.26,.77,1.37,115,true],
    ['giant',5,.30,1.31,8.72,.81,1.31,134,true],
    ['hill',3,1.18,8.1,26,.69,1.3,142,false],
    ['copse',2,.88,7.2,17.3,.67,1.71,104,false],
    ['drape',3,1.67,1.55,6.74,.62,1.52,102,false]
  ]
  const streams=[]
  const obj=new T.Object3D(), tint=new T.Color()
  for(let group=0;group<layers.length;group++){
    const [kind,variants,density,inner,outer,lo,hi,range,shadow]=layers[group]
    const species=[]
    for(let v=0;v<variants;v++){
      const b=new Organ(),l=new Organ(),r=rand(8357+group*31415+v*4689)
      if(group>=7&&group<=9)tree(b,l,r,group===8?0:group===7?1:2,v)
      else if(kind==='log')fallen(b,l,r)
      else if(kind==='drape')curtain(b,l,r,v)
      else grove(b,l,r,kind,v)
      species.push({b,l,points:[]})
    }
    const r=rand(191810+group*73439)
    const drape=kind==='drape',giant=group>=7&&!drape
    for(let k=-65;k<course.length+103;k+=1/density){
      for(let side=-1;side<=1;side+=2){
        const s=k+r()/density
        const road=course.at(s), exposure=side*road.open
        if(road.bridge)continue
        if(drape?abs(exposure)<.4:exposure>(giant?.24:group>2?.46:.91))continue
        const patch=.5+.24*sin(s*.25+side*3.8+group)+.19*sin(s*.49+side+group*1.35)+.14*cos(s*.09+side+group*.15)
        const cover=canopy(s)*(1-abs(road.open))
        if(r()>(giant?.49+.62*cover:.51+.81*patch))continue
        const skirt=drape&&exposure>0
        if(skirt && sin(s*.73+side)+.65*cos(s*1.8-.87*side)<-.4)continue
        const lateral=skirt?.24+r()*1.21:inner+(outer-inner)*r()
        const insideTurn=giant&&lateral>13?min(1,abs(course.at(s+5).a-course.at(s-5).a)*3):0
        const d=side*min(road.w+lateral,54-35.7*insideTurn)
        if(road.w+lateral>abs(d))continue
        const p=course.at(s,d)
        if((giant||group>=3)&&!pass(p,s,giant?3:1.4))continue
        const wetGully=.46*sin(s*.031)+.43*cos(s*.064+side)+.11*cos(s*.93)
        const ecology=kind==='fern'||kind==='palm'?1+wetGully*.30:kind==='banana'?.93-wetGully*.20:1
        const raw=(lo+(hi-lo)*r())*(group<5?.65+.56*patch:1)*ecology
        const size=min(raw,drape&&!skirt?.39*lateral:kind==='giant'?.48+.284*lateral:kind==='banana'||kind==='palm'?.65+.195*lateral:3)
        const angle=drape?-p.a+(road.open<0?PI:0)+(r()-.5)*.72:kind==='log'?-p.a+(r()-.5)*.69:r()*TAU
        const sink=giant?.23:group>=4?.096:.039
        const yScale=size*(.79+.48*r())
        const shade=(.77+.49*r())*(1-cover*.22)*(giant?.86:1)
        const hue=r()-.50+wetGully*.16
        let gx=0,gz=0
        if(group>=6&&group<10){
          const longitudinal=(course.at(s+.8,d).y-course.at(s-.8,d).y)/1.6
          const cross=(course.at(s,d+.8).y-course.at(s,d-.8).y)/1.6
          gx=sin(p.a)*longitudinal+cos(p.a)*cross
          gz=-cos(p.a)*longitudinal+sin(p.a)*cross
        }
        const item=pick(species,r)
        // On a cut cliff the shallow rooting zone only supports smaller trees.
        if(kind==='giant'&&exposure<-.64&&lateral<3.8)continue
        item.points.push({s,gx,gz,x:p.x,y:p.y-sink*size,z:p.z,angle,size,yScale,red:shade*(.88+hue*.48),green:shade,blue:shade*(1.12-hue*.23)})
      }
    }
    // Group taller plants along each far abutment, including the river-facing
    // side of its rock buttress. Keep the deck and its sight lines clear.
    if(drape||kind==='copse'||kind==='young'){
      for(const [,exit] of course.spans||[]){
        const edge=course.at(exit+1.34)
        const R=rand(81930+floor(exit)*47+group)
        const wall=edge.open<0?1:-1
        for(let i=0;i<(drape?62:kind==='copse'?56:27);i++){
          const lateral=3.87+R()*21.8
          const d=wall*(edge.w+lateral)
          const s=exit+(drape?1.12+R()*.55:1.48+R()*6.73)
          const p=course.at(s,d)
          if(!pass(p,s,2.1)||p.bridge)continue
          const size=drape?.86+R()*1.69:kind==='copse'?.81+R()*1.44:.72+.58*R()
          const angle=drape?-PI/2-p.a+(R()-.5)*.74:R()*TAU
          const yScale=size*(drape?1.62:1)*(.85+R()*.63)
          const c=.71+R()*.38
          const rootOffset=drape?1.93+.94*R():0
          pick(species,R).points.push({s,gx:0,gz:0,
            x:p.x-sin(p.a)*rootOffset,y:p.y+(drape?.12:-.29),z:p.z+cos(p.a)*rootOffset,
            angle,size,yScale,red:c*.78,green:c,blue:c*1.13})
        }
      }
    }
    for(let i=0;i<species.length;i++){
      const {b,l,points}=species[i], meshes=[]
      if(points.length===0)continue
      points.sort((a,b)=>a.s-b.s)
      // Exact storage for the densest possible window. Source records stay on
      // the CPU, only the active band is submitted to the renderer.
      let head=0,capacity=0
      for(let j=0;j<points.length;j++){
        while(points[j].s-points[head].s>range+40)head++
        capacity=max(capacity,j-head+1)
      }
      const slopes=new T.InstancedBufferAttribute(new Float32Array(capacity*2),2)
      slopes.setUsage(T.DynamicDrawUsage)
      for(const organ of [b,l]){
        if(!organ.faces.length)continue
        const leaves=organ===l
        const mesh=new T.InstancedMesh(organ.geometry(),leaves?mat.green:mat.wood,capacity)
        mesh.geometry.setAttribute('basalSlope',slopes)
        mesh.name='植被 / '+kind+' '+i+(leaves?' 葉':' 木')
        mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
        mesh.setColorAt(0,new T.Color())
        mesh.instanceColor.setUsage(T.DynamicDrawUsage)
        mesh.frustumCulled=false
        mesh.customDepthMaterial=leaves?mat.ld:mat.bd
        mesh.receiveShadow=kind!=='hill'
        mesh.castShadow=shadow
        if(shadow){
          mesh.onBeforeShadow=function(){this.count=this.shadowCount}
          mesh.onAfterShadow=function(){this.count=this.mainCount}
        }
        mesh.renderOrder=leaves?group+1:0
        root.add(mesh);meshes.push(mesh)
      }
      streams.push({points,meshes,slopes,range,from:-1,to:-1})
    }
  }
  function lower(a,x){
    let l=0,h=a.length
    while(l<h){
      const i=(l+h)>>1
      if(a[i].s<x)l=i+1
      else h=i
    }
    return l
  }
  let cell=-Infinity
  function update(s,time,wind=1,flash=0){
    phase.value.set(time,wind,flash)
    const slot=floor(s/3)
    if(slot===cell)return
    cell=slot
    const center=slot*3
    for(const band of streams){
      const {points,meshes,slopes,range}=band
      const a=lower(points,center-25), b=lower(points,center+range)
      // The dynamic sun frustum follows the car. Its 36 m extent and diagonal
      // cast direction cannot reach crowns past this part of the sorted band.
      if(meshes[0].castShadow){
        const limit=min(b,lower(points,center+57))-a
        for(const m of meshes)m.shadowCount=limit
      }
      if(a===band.from&&b===band.to)continue
      band.from=a;band.to=b
      const main=meshes[0]
      for(let i=a;i<b;i++){
        const p=points[i]
        obj.position.set(p.x,p.y,p.z)
        obj.rotation.y=p.angle
        obj.scale.set(p.size,p.yScale,p.size)
        obj.updateMatrix()
        main.setMatrixAt(i-a,obj.matrix)
        slopes.setXY(i-a,p.gx,p.gz)
        main.setColorAt(i-a,tint.setRGB(p.red,p.green,p.blue))
      }
      slopes.needsUpdate=true
      for(const m of meshes){
        m.mainCount=m.count=b-a
        m.visible=m.count>0
        if(m!==main){
          m.instanceMatrix.array.set(main.instanceMatrix.array)
          m.instanceColor.array.set(main.instanceColor.array)
        }
        m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true
      }
    }
  }
  update(0,0)
  return {update,canopy,root}
}
