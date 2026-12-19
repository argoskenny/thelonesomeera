// The living cast. The trunk and the principal weights of the crown are laid out
// as a set of splines. Each endpoint sprouts its own asymmetric branching system.
import * as T from 'three'

const {sin,cos,PI,abs,pow,min,max,exp,sqrt}=Math
const tau=2*PI, vec=(...v)=>new T.Vector3(...v)
const saturate=v=>max(0,min(1,v))

// The same displacement field is sampled by the twigs and by the flowers at
// their attachment points so the two scales move together in the wind.
const air=`
uniform vec4 treeSeason;
vec3 livingWood(vec3 p){
 float t=treeSeason.x;
 float h=smoothstep(.85,9.5,p.y+.34*abs(p.x));
 float w=sin(.76*t+.55*p.x+.34*p.z)+.48*sin(1.22*t-.57*p.z+.36*p.y);
 float pulse=treeSeason.z;
 p.x+=h*(.074*w+.21*treeSeason.w);
 p.y+=h*.037*cos(t*.66+p.x*.96+.32*p.y);
 p.z+=h*.05*sin(t*.87+p.z*.71);
 p+=h*normalize(p+vec3(.12,-2.,.31))*pulse*.29;
 return p;
}
`

function bark(u,season){
 const m=new T.MeshStandardMaterial({roughness:.86,envMapIntensity:.38})
 m.onBeforeCompile=s=>{
  s.uniforms.treeSeason=season
  s.uniforms.treeVein=u.vein
  s.vertexShader=air+`
  attribute vec4 grain;
  varying vec4 wood;
  varying float rootHeight;
  `+s.vertexShader.replace('#include <begin_vertex>',`
   wood=grain;
   vec3 transformed=livingWood(position);
   rootHeight=(modelMatrix*vec4(transformed,1.)).y;
  `)
  s.fragmentShader=`
  varying vec4 wood;
  varying float rootHeight;
  uniform sampler2D treeVein;
  uniform vec4 treeSeason;
  `+s.fragmentShader.replace('#include <color_fragment>',`
   if(rootHeight<0.)discard;
   vec2 across=wood.xy;
   float axial=wood.z;
   vec2 fibers=vec2(across.x+.076*sin(5.*across.y+axial*1.2),axial);
   vec3 broad=texture2D(treeVein,fibers*vec2(.66,.27)).rgb;
   vec3 curls=texture2D(treeVein,vec2(across.y,axial)*vec2(1.4,.3)+.04*broad.gb).rgb;
   float channels=sin(28.*across.x+16.*across.y+9.5*(broad.r+curls.g)+1.7*axial);
   float fissure=pow(.5+.5*channels,6.);
   float pores=texture2D(treeVein,vec2(across.x-across.y,axial)*vec2(2.64,.79)+.028*curls.gr).g;
   float barkHeight=.48*broad.g+.31*curls.g+.21*pores-.23*fissure;
   float dry=smoothstep(.04,.26,rootHeight+.12*(curls.g-.5));
   float ao=wood.w;
   vec3 silver=mix(vec3(.22,.148,.093),vec3(.77,.676,.55),smoothstep(.13,.94,barkHeight));
   diffuseColor.rgb=ao*silver*(.28+.76*barkHeight)*mix(.45,1.,dry);
  `).replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   roughnessFactor*=mix(.36,1.,dry);
  `).replace('#include <normal_fragment_maps>',`
   vec3 dp=dFdx(-vViewPosition),dq=dFdy(-vViewPosition);
   vec3 g1=cross(dq,normal),g2=cross(normal,dp);
   float orient=dot(dp,g1);
   normal=normalize(normal-.031*(dFdx(barkHeight)*g1+dFdy(barkHeight)*g2)*sign(orient)/max(abs(orient),1.e-5));
  `)
 }
 return m
}

// Four curved facets per blossom. The petal notch, veins and pollen are
// evaluated in the corolla's tangent plane, on both sides of the material.
function porcelain(season){
 const m=new T.MeshStandardMaterial({roughness:.76,side:T.DoubleSide,envMapIntensity:.49})
 m.onBeforeCompile=s=>{
  s.uniforms.treeSeason=season
  s.vertexShader=air+`
   attribute vec4 sprig;
   attribute vec4 bud;
   varying vec2 flowerUV;
   varying vec3 silk;
   varying float budHeight;
  `+s.vertexShader.replace('#include <beginnormal_vertex>',`
   float az=bud.x+.16*sin(sprig.x+treeSeason.x*2.3+sprig.z)*(.47+treeSeason.z);
   float tilt=bud.y+.20*sin(treeSeason.x*1.92+sprig.z+sprig.y);
   vec3 axle=vec3(cos(az),0.,sin(az));
   vec3 crossbar=vec3(-sin(az)*sin(tilt),cos(tilt),cos(az)*sin(tilt));
   vec3 face=cross(axle,crossbar);
   mat3 basis=mat3(axle,crossbar,face);
   vec3 objectNormal=basis*normal;
  `).replace('#include <begin_vertex>',`
   float size=smoothstep(bud.z,bud.z+.18,treeSeason.y);
   vec3 p=sprig.xyz;
   vec3 tip=basis*position*sprig.w*size*(1.+.62*treeSeason.z);
   vec3 transformed=livingWood(p)+tip;
   budHeight=(modelMatrix*vec4(transformed,1.)).y;
   flowerUV=position.xy;
   silk=vec3(bud.w,abs(cos(bud.x*15.9)),size);
  `)
  s.fragmentShader=`
   varying vec2 flowerUV;
   varying vec3 silk;
   varying float budHeight;
   uniform vec4 treeSeason;
  `+s.fragmentShader.replace('#include <color_fragment>',`
   if(budHeight<0.)discard;
   vec2 st=flowerUV;
   float angle=atan(st.y,st.x)+3.*silk.y;
   float r=length(st);
   float petal=.5+.5*cos(angle*5.);
   float edge=.6+.42*pow(petal,.28)-.101*pow(petal,19.);
   if(r>edge)discard;
   float filament=sin(angle*14.+.11*sin(angle*4.)+.83*r);
   float pollen=smoothstep(.954,1.,filament)*(1.-smoothstep(.22,.285,r));
   float veins=.035*cos(angle*55.+.83*r)*smoothstep(.3,.68,r);
   float glow=smoothstep(.32,.87,r);
   vec3 blush=mix(vec3(.69,.21,.193),vec3(.986,.86,.8),smoothstep(.0,.5,r));
   vec3 wash=mix(blush,vec3(.986,.968,.914),.26+silk.y*.39+glow*.33);
   diffuseColor.rgb=silk.x*mix(wash+veins,vec3(1.,.64,.29),pollen);
  `).replace('#include <opaque_fragment>',`
   outgoingLight+=diffuseColor.rgb*(.13+.14*glow+.57*treeSeason.z);
   outgoingLight+=vec3(1.,.62,.47)*(1.-silk.z)*.28;
   #include <opaque_fragment>
  `)
 }
 return m
}

export function createTree(u){
 let seed=13961
 const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const range=(a,b)=>a+(b-a)*rnd()
 const group=new T.Group(),season={value:new T.Vector4(0,1,0,0)}
 group.name='Prunus'
 const verts=[],grain=[],indices=[],sprig=[],bud=[]
 const shoots=[],cascades=[]
 // Parallel transport keeps grain continuous around bends and root collars.
 function limb(points,radii,sides,aged=0){
  let axis=vec(),prior=vec(),around=vec(),bin=vec()
  const t0=rnd()*tau
  let length=0
  for(let j=0;j<points.length;j++){
   const p=points[j],last=points.length-1,q=j/last
   axis.subVectors(points[min(j+1,last)],points[max(j-1,0)]).normalize()
   if(!j){
    around.crossVectors(axis,abs(axis.z)<.91?vec(0,0,1):vec(1,0,0)).normalize()
   }else{
    length+=p.distanceTo(prior)
    around.addScaledVector(axis,-axis.dot(around)).normalize()
   }
   bin.crossVectors(axis,around).normalize()
   const r=radii[j],start=verts.length/3
   const twist=aged*(length*.69+.14*sin(length*3.1))
   const scale=min(1.1,max(.08,sqrt(radii[0])))
   for(let i=0;i<sides;i++){
    const a=tau*i/sides
    const b=a+twist
    const grooves=aged*(.092*sin(5*a+t0+length*.67)+.071*sin(8*a-.72*length)+.041*sin(13*a+t0+length*1.43)+.032*cos(23*a-.7*t0+length*3.7))
    const k=r*(1+grooves+aged*.039*sin(length*11+t0+2*a))
    const h=k*cos(b),f=k*sin(b)
    verts.push(p.x+h*around.x+f*bin.x,p.y+h*around.y+f*bin.y,p.z+h*around.z+f*bin.z)
    const occl=(.51+.49*saturate(.18+p.y*1.25))*(.69+.31*saturate(around.y*cos(b)+bin.y*sin(b)+.6))
    grain.push(cos(a)*scale,sin(a)*scale,t0+length,occl*(.90+.51*grooves)*(.65+.35*saturate(q*6)))
    if(j){
     const l=start+i,r=start+(i+1)%sides
     indices.push(l-sides,r-sides,r,r,l,l-sides)
    }
   }
   prior.copy(p)
  }
 }
 function bole(path,spurs,sides=16,aged=.68){
  const pts=path.map(([x,y,z])=>vec(x,y,z))
  const curve=new T.CatmullRomCurve3(pts)
  const count=(path.length-1)*(sides>20?9:5)
  const points=curve.getPoints(count),radii=points.map((_,i)=>{
   const h=(i/count)*(pts.length-1),j=min(pts.length-2,h|0)
   return T.MathUtils.lerp(path[j][3],path[j+1][3],h-j)
  })
  limb(points,radii,sides,aged)
  if(!spurs)return
  const a0=tau*rnd()
  for(let i=0;i<spurs;i++){
   const q=i==0?1:max(.06,1-(i+range(-.34,.28))*.83/spurs)
   const p=curve.getPoint(q),axis=curve.getTangent(q)
   const bearing=a0+i*2.39996
   const ext=vec(cos(bearing)*.83,range(.04,1.24),sin(bearing))
   if(rnd()<.23)ext.y=-range(.23,.96)
   const heading=i==0?axis:ext.addScaledVector(axis,.62)
   heading.normalize()
   const r=radii[Math.floor(count*q)]
   const len=(i==0?1.:range(.74,1.31))*(p.y>7.7?.82:1.)
   shoots.push([p,heading,len,min(r*.84,.048)*range(.86,1.12),3,rnd()<.13])
  }
 }
 // Primary leader and counterweight.
 bole([[.03,-.34,0,1.27],[-.12,.22,-.03,1.06],[.11,.94,.08,.75],[.65,1.92,.15,.59],[.48,2.78,.04,.59],[-.14,3.27,-.08,.51],[-.76,4.1,-.21,.46],[-1.46,4.94,-.08,.36],[-1.36,5.69,0,.31],[-.73,6.32,-.14,.26],[-.36,6.87,-.12,.19],[.03,7.29,.06,.165],[-.11,7.73,.24,.118],[-.94,8.09,.25,.086],[-1.12,8.49,-.04,.038],[-1.62,8.63,-.1,.022]],0,40,1.14)
 bole([[-1.13,8.43,0,.047],[-.77,8.59,.19,.049],[-.54,8.73,.31,.036],[-.23,8.74,.38,.021]],6)
 bole([[-.92,8.09,.26,.08],[-1.68,8.01,.49,.063],[-2.27,8.14,.78,.043],[-2.64,8.01,.66,.022]],7)
 bole([[-.14,7.68,.19,.075],[.75,7.83,-.22,.063],[1.42,8.34,-.61,.052],[1.55,8.8,-.7,.021]],6)
 bole([[-.48,6.8,-.1,.114],[-1.12,7.11,-.44,.082],[-2.18,7.25,-.74,.055],[-2.68,7.67,-.75,.024]],6)
 // Overhanging left arm.
 bole([[.14,3.15,.02,.37],[-.97,3.27,.35,.301],[-1.43,3.15,.45,.23],[-2.16,3.16,.49,.21],[-2.88,3.59,.55,.191],[-3.62,3.45,.61,.143],[-4.46,3.59,.67,.122],[-5.06,4.16,.66,.09],[-5.71,4.16,.47,.079],[-6.17,4.41,.45,.061],[-6.61,4.32,.52,.022]],0,24,.95)
 bole([[-4.39,3.58,.66,.094],[-4.99,3.54,.96,.083],[-5.7,3.28,1.43,.058],[-6.41,3.44,1.65,.042],[-6.83,3.18,1.84,.021]],7)
 bole([[-5.91,4.19,.44,.064],[-6.3,4.57,.5,.06],[-6.71,4.64,.2,.028],[-7.13,4.79,.1,.021]],6)
 bole([[-4.36,3.58,.67,.079],[-4.15,4.21,1.14,.063],[-4.31,4.72,1.45,.047],[-4.73,4.93,1.93,.022]],6)
 bole([[-2.68,3.48,.61,.12],[-2.84,4.2,1.21,.095],[-3.29,4.6,1.5,.056],[-3.74,4.66,1.28,.019]],6)
 bole([[-2.25,3.29,.5,.074],[-2.7,3.24,.09,.059],[-3.27,3.17,-.47,.051],[-3.84,2.95,-.97,.024]],5)
 // High shelf on the windward face.
 bole([[-1.4,4.96,-.13,.24],[-2.04,5.32,-.04,.193],[-2.78,5.29,-.04,.157],[-3.41,5.55,.04,.146],[-3.8,6.25,.34,.115],[-4.51,6.72,.36,.089],[-4.83,6.64,.12,.056],[-5.26,6.93,-.04,.025]],4,20,.81)
 bole([[-3.42,5.55,.04,.096],[-4,5.62,-.48,.063],[-5.01,5.71,-1.03,.054],[-5.76,6.12,-1.54,.025]],6)
 bole([[-4.53,6.74,.35,.064],[-4.87,6.82,.84,.054],[-5.43,6.65,1.21,.048],[-6.01,6.37,1.23,.019]],7)
 bole([[-3.78,6.2,.36,.087],[-3.59,6.76,.78,.062],[-3.81,7.17,1.05,.051],[-4.31,7.45,1.21,.023]],5)
 bole([[-2.82,5.33,-.05,.093],[-2.72,5.93,.55,.081],[-2.97,6.29,1.24,.055],[-3.18,6.45,1.82,.021]],5)
 // An arm which crosses the trunk, and its more upright companion.
 bole([[.39,2.42,-.01,.414],[.96,3.01,-.18,.343],[1.33,3.58,-.39,.26],[2.24,3.83,-.24,.239],[2.79,4.37,.18,.195],[3.79,4.78,.45,.163],[4.58,4.82,.29,.142],[5.09,4.63,.21,.101],[5.76,4.92,.07,.093],[6.44,5.05,.22,.058],[6.83,5.27,-.01,.028]],0,24,.95)
 bole([[5.7,4.88,.08,.095],[6.37,5.22,.13,.056],[6.99,5.23,-.42,.043],[7.3,5.72,-.57,.025]],7)
 bole([[5.1,4.66,.2,.076],[5.64,4.58,.82,.059],[6.22,4.36,1.47,.048],[6.61,4.05,1.62,.023]],6)
 bole([[3.81,4.77,.43,.111],[4.37,4.48,1.12,.081],[4.56,4.26,1.67,.068],[5.05,4.18,1.89,.023]],6)
 bole([[2.18,3.81,-.21,.114],[2.94,3.51,-.44,.091],[3.27,3.43,-.97,.072],[3.97,3.02,-1.62,.024]],5)
 bole([[2.83,4.34,.17,.17],[3.17,5.2,.08,.133],[3.66,5.89,.18,.097],[4.28,6.11,.55,.076],[4.61,6.61,.72,.059],[5.35,6.95,.91,.019]],4)
 bole([[4.29,6.14,.57,.062],[4.85,6.23,.23,.047],[5.62,6.03,-.01,.041],[6.21,6.41,-.16,.024]],7)
 bole([[3.19,5.24,.09,.089],[3.23,5.86,-.41,.073],[3.71,6.48,-.84,.055],[4.16,6.87,-1.52,.024]],5)
 bole([[1.33,3.57,-.39,.172],[1.42,4.38,-1,.131],[1.91,5.02,-1.46,.092],[2.46,5.28,-2.3,.062],[2.78,5.71,-2.91,.027]],6)
 bole([[-1.06,6.,-.13,.192],[-.28,5.87,.04,.169],[.4,6.07,.19,.153],[1.32,6.12,.4,.129],[1.72,6.51,.55,.105],[2.11,7.23,.42,.078],[2.81,7.73,.42,.061],[3.42,7.78,.62,.02]],3,20)
 bole([[1.72,6.52,.56,.083],[2.22,6.71,1.02,.067],[2.84,6.61,1.48,.042],[3.33,6.55,2.04,.021]],6)
 bole([[2.12,7.22,.43,.074],[2.09,7.74,.24,.056],[2.47,8.15,.52,.049],[2.88,8.35,.44,.024]],6)
 // Front and rear branches shape the silhouette as we move past.
 bole([[.49,2.86,.08,.295],[.27,3.55,1.13,.179],[-.18,4.35,1.45,.133],[-.18,4.94,1.95,.084],[.23,5.48,2.4,.058],[.97,5.71,3.04,.026]],6)
 bole([[-.13,4.34,1.42,.096],[-.77,4.82,1.75,.08],[-1.51,5.03,2.29,.05],[-2.28,5.13,2.71,.028]],6)
 bole([[-.63,4.09,-.27,.28],[-.26,4.6,-1.12,.159],[-.61,5.26,-1.91,.121],[-.11,5.77,-2.61,.077],[.71,6.32,-3.37,.029]],6)
 bole([[-.61,5.26,-1.91,.101],[-1.45,5.66,-2.52,.072],[-2.35,5.71,-3.02,.064],[-2.98,5.98,-3.16,.021]],5)
 bole([[-.38,6.81,-.12,.132],[.1,7.21,-1.03,.109],[-.27,7.43,-1.95,.082],[-.21,7.88,-2.42,.053],[-.88,8.32,-2.79,.024]],6)
 // Roots reach for the ground, some leaving small air gaps under their arches.
 for(let i=0;i<14;i++){
  const a=i*tau/14+rnd()*.28,reach=range(1.6,3.31),splay=range(-.61,.61)
  const radial=(r,h,w,t)=>[r*cos(a+t),h,r*sin(a+t),w]
  const r=range(.16,.39)
  bole([[.21,.88+rnd()*.83,.1,r*.68],radial(.56,.67,r,.41),radial(.97,.35,r*.88,.12),radial(1.38,.14,r*.74,0),radial(lerp(1.4,reach,.54),range(.01,.29),r*.38,splay*.46),radial(reach,-.006,r*.18,splay*.8),radial(reach+.26,-.19,.013,splay)],0,14,1.11)
 }
 function lerp(a,b,t){return a+(b-a)*t}
 // Distal buds travel along the woody twig. Flower heads open in a wave from
 // low interior axils to the most wind-exposed extremities.
 function scatter(p,axis,n){
  const azimuth=rnd()*tau
  const vigour=range(.69,1.21)
  for(let i=0;i<n;i++){
   const a=azimuth+2.39996*i+range(-.35,.35),h=range(-1,1)
   const r=range(.015,.111),d=r*sqrt(1-h*h)
   const x=p.x+cos(a)*d,y=p.y+h*r,z=p.z+sin(a)*d
   const size=range(.037,.083)*vigour
   const rise=saturate((y-.75+abs(x)*.28+axis.y)/(12.73))
   sprig.push(x,y,z,size)
   bud.push(a,Math.asin(h),min(.81,rise*.58+rnd()*.24),0)
  }
 }
 function grow(p,axis,len,radius,depth,dormant){
  const thickness=[3,4,5,6][depth],steps=[3,4,5,6][depth]
  const points=[p],radii=[radius],delta=axis.clone(),bias=vec(range(-1,1),range(-.71,1.11),range(-.84,.84))
  const phase=rnd()*tau
  for(let i=1;i<=steps;i++){
   const q=i/steps
   delta.addScaledVector(bias,.135)
   delta.addScaledVector(vec(rnd()-.5,rnd()-.5,rnd()-.5),.46).normalize()
   const next=points[i-1].clone().addScaledVector(delta,len/steps)
   points.push(next);radii.push(radius*(1.-.79*q)+.0013)
   if(!dormant&&depth===0)scatter(next,delta,i===steps?7:3)
  }
  limb(points,radii,thickness)
  if(depth===1 && abs(p.x)>1.3 && p.y<8.2 && delta.y<.16 && !dormant)cascades.push(points[steps])
  if(!depth)return
  const count=rnd()<.3?2:3
  for(let i=0;i<count;i++){
   const a=phase+i*2.39996
   const j=steps-i
   const v=vec(cos(a),range(-.48,1.02),sin(a))
   const dir=points[j].clone().sub(points[j-1]).normalize().addScaledVector(v,i==0?.62:1.48)
   dir.y+=depth===1?.18:-.035
   const size=len*range(.48,.73)
   grow(points[j],dir.normalize(),size,max(.004,radius*range(.51,.71)),depth-1,dormant)
  }
 }
 for(const shoot of shoots)grow(...shoot)
 // Weeping flower sprays, contributed by twigs whose tips already lean down.
 for(const p of cascades){
  if(rnd()<.34)continue
  const span=range(.38,1.48)*min(1,p.y-.61)
  const d=vec(range(-.37,.31),-.29,range(-.18,.18))
  const path=[p],width=[.009]
  const n=7
  for(let j=1;j<=n;j++){
   d.x=d.x*.86+range(-.064,.068)
   d.y-=.084;d.z+=range(-.04,.04)
   const tip=path[j-1].clone().addScaledVector(d.clone().normalize(),span/n)
   path.push(tip);width.push(.009-.006*j/n)
   if(rnd()<.8)scatter(tip,d,2+Math.floor(rnd()*4))
  }
  limb(path,width,3)
 }
 // Two gnarled, nearly horizontal roots rise and then return to the lake.
 bole([[.02,.84,.11,.38],[-.73,.58,.22,.26],[-1.43,.24,.27,.21],[-1.78,.13,.42,.167],[-2.23,.21,.61,.131],[-2.54,.14,.74,.084],[-3.12,.07,.96,.048],[-3.66,-.14,1.03,.012]],0,16,.89)
 bole([[.31,1.14,.2,.29],[.59,.73,.43,.32],[.97,.53,.63,.21],[1.32,.43,.91,.171],[1.71,.34,1.19,.144],[2.07,.07,1.16,.107],[2.55,.04,1.12,.074],[2.96,-.15,.86,.022]],0,16,.89)
 bole([[.17,.87,-.07,.33],[.81,.53,-.02,.26],[1.33,.22,-.16,.156],[1.79,.23,-.38,.135],[2.1,.18,-.72,.086],[2.74,.04,-.93,.052],[3.14,.09,-1.25,.029],[3.41,-.1,-1.32,.012]],0,14,.89)
 // Approximate skylight occlusion in a small density lattice in tree space.
 const lattice=new Float32Array(88*64*52)
 const cell=(x,y,z)=>((x*4+44)|0)+((y*4+6)|0)*88+((z*4+26)|0)*5632
 for(let i=0;i<sprig.length;i+=4)lattice[cell(sprig[i],sprig[i+1],sprig[i+2])]+=1
 function shadow(x,y,z){
  const i=cell(x,y,z)
  let v=0
  for(let j=0;j<=10;j++){
   const b=i+88*j
   v+=(lattice[b]*2+lattice[b-1]+lattice[b+1]+lattice[b-5632]+lattice[b+5632])/(1+j*.19)
  }
  return exp(-v*.0041)
 }
 for(let i=0;i<verts.length;i+=3)grain[i/3*4+3]*=.44+.56*shadow(verts[i],verts[i+1],verts[i+2])
 for(let i=0;i<sprig.length;i+=4)bud[i+3]=(.19+.91*shadow(sprig[i],sprig[i+1],sprig[i+2]))*range(.69,1.26)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(verts,3))
 g.setAttribute('grain',new T.Float32BufferAttribute(grain,4))
 g.setIndex(indices)
 g.computeVertexNormals()
 const branch=new T.Mesh(g,bark(u,season))
 branch.name='Cambium'
 group.add(branch)
 const petal=new T.InstancedBufferGeometry()
 petal.setAttribute('position',new T.Float32BufferAttribute([0,0,-.21,-1,-1,.23,1,-1,.31,1,1,.22,-1,1,.38],3))
 petal.setIndex([0,1,2,0,2,3,0,3,4,0,4,1])
 petal.computeVertexNormals()
 petal.setAttribute('sprig',new T.InstancedBufferAttribute(new Float32Array(sprig),4))
 petal.setAttribute('bud',new T.InstancedBufferAttribute(new Float32Array(bud),4))
 petal.instanceCount=sprig.length/4
 const flowers=new T.Mesh(petal,porcelain(season))
 flowers.name='Somei'
 flowers.frustumCulled=false
 branch.scale.set(.91,.94,.91)
 flowers.scale.copy(branch.scale)
 group.add(flowers)
 function update(time,bloom,pulse,windX){
  season.value.set(time,saturate(bloom),saturate(pulse),windX)
  flowers.visible=bloom>.001
 }
 return {group,update}
}
