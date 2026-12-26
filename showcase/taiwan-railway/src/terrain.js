import * as T from 'three'
import { altitude, bridges, crossings, ease, point, stations, tunnels } from './route.js'

const {max, min, abs, sin, floor} = Math
const lerp = (a,b,t) => a+(b-a)*t
function hash(i,j) {
  let v = Math.imul(88371,i)+Math.imul(184391,j)
  v = Math.imul(v ^ v>>>13, 1812433253)
  return ((v ^ v>>>16)>>>0) / 4294967296
}
function noise(x,z) {
  const i=floor(x), j=floor(z), a=ease(i,i+1,x), b=ease(j,j+1,z)
  return lerp(lerp(hash(i,j),hash(i+1,j),a),lerp(hash(i,j+1),hash(i+1,j+1),a),b)
}

export const bridgeAt = s => bridges.some(([a,b]) => s>=a && s<=b)
export const stationAt = s => stations.some(st => s>st.s-150 && s<st.s+40)
export const tunnelZone = s => tunnels.some(([a,b]) => s>a-8 && s<b+8)
export const roadAt = s => crossings.some(p => abs(s-p)<9)
export const village = s => max(...[[-300,375],[3580,4450],[7840,8550]].map(([a,b])=>min(ease(a-90,a,s),ease(b+90,b,s))))
const river = s => min(ease(3035,3110,s),ease(3495,3420,s))
const flyover = s => max(...bridges.map(([a,b]) => min(ease(a,a+26,s),ease(b,b-30,s))))
const cover = s => max(...tunnels.map(([a,b]) => min(ease(a+.6,a+2,s),ease(b-.6,b-2,s))))
export const shore = s => 37 + 42*noise(6,s/160) + village(s)*115 - flyover(s)*78

// Rotate only the inner cuttings. A distant ridge must never fold back
// across a neighbouring tangent on a tight curve.
export function landPoint(s,x,h) {
  const p = point(s,x)
  if (abs(x)>85) {
    const q=point(s)
    p.lerp(q.setX(q.x+x),ease(85,350,abs(x)))
  }
  p.y=h
  // Offset horizontal contours on the escarpment without opening
  // cracks at cell boundaries. Match the shoreline and the railway.
  if (x<-11 && x>-125 && h>6) {
    const side=ease(11,20,-x)*ease(115,36,-x)*(1-village(s))
    p.x+=side*(2.65*(noise(p.y/4,s/3)-.5)+.57*sin(p.y*.89+s*.16)+.9*(noise(p.y/2,s/1.6)-.5))
    p.z+=side*.82*(noise(s/4,p.y/3)-.5)
  }
  return p
}

export function height(s,x) {
  const level=altitude(s)-.52, span=flyover(s), hill=cover(s)
  const v=village(s)
  const dx=abs(x+2)
  if (dx<=7 && hill<=.05) return lerp(level,-6,span)
  const cliff = 1-v
  const dist = dx-7
  const foot = max(0, dist-28*v)
  const n=noise(x/30,s/46), n2=noise(x/9,s/8), spine=noise(x/150,s/197)
  // Spurs taper toward a recessed concrete portal rather than ending
  // in a single planar wall across the entire hillside.
  const fan = max(...tunnels.map(([a,b])=>{
    const spread = 23 + 48*n + max(0,dx-12)*.57
    return min(ease(a-spread*.7,a+spread,s),ease(b+spread*.65,b-spread,s))
  }))
  const ridgeDepth=max(...tunnels.map(([a,b])=>min(ease(a+1,a+39,s),ease(b-1,b-39,s))))
  const crown=10.95*hill*ease(52,8,dx)+(24+42*noise(x/93,s/110)+9*n2)*fan*max(ridgeDepth,ease(7,22+13*n2,dx))
  const exposed = sin(s*.018)+n*1.3
  const wall = ease(0,22+58*v,foot)*(4+23*n+14*cliff + 3*n2)*(.63+exposed*.17)
  const erosion = .52 + .38*spine + .32*n + .13*(n2-.4)
  let h
  if (x<0) {
    const ridge = 1-ease(.0,1,abs(2*noise(x/310+1.2,s/380)-1))
    const elevation = min(1000,foot*(.62+ridge*.56))*(.74+.31*sin(x*.008+s*.004)+.31*noise(x/63,s/108))
    const horizon = ease(95,240,dx)
    const weathering = lerp(erosion,.62+.36*spine+.24*noise(x/112,s/134),horizon)
    const hills = wall + elevation*weathering + 6*ease(0,22,foot)*(n2-.5)
    // Long tilted beds broken by faults and water-cut gullies. Keep a
    // level maintenance path and leave the tunnel clear along its axis.
    const escarpment = ease(7,15,dx)*ease(305,84,dx)*cliff
    const seam = noise((x+.22*s)/11,s/14)
    const valley = noise(82,s/105)
    const fault = noise(81.33,s/30)
    const wallBase = 7+valley*15+fault*12+sin(s*.071)*4+6*noise(9,s/11)
    const run = dx-wallBase+7*(seam-.5)+4*(n2-.5)
    const groove = abs(noise(x/24+s/83,s/13)*2-1)
    const bench = (start,width,depth)=>depth*ease(start,start+width,run)
    const bluff = bench(-5,9+4*seam,8+12*groove)
      +bench(15-7*n,4+9*seam,14+16*seam)
      +bench(36+12*fault,20,32+27*n)
    const notch = 7*(n2-.42)+8*(seam-.5)+5*(groove-.47)+3*(noise(x/4,s/3.7)-.5)
    const strata = bluff*(.32+.74*noise(4.2,s/80))+notch
    const rise = ease(83,370,dx)*ridge*spine*162
    const channel = span*(1-ease(16+12*valley,42+16*valley,dx))
    const regolith = lerp(hills,foot*.5+strata,escarpment)
    h = level + regolith + rise + crown*ease(145,15,dx) - channel*31
    h = lerp(h,-5+3*n,river(s)*ease(475,40,dx))
    // Only broad catchments influence the skyline. Local ledges do not
    // scale up with mountain height.
    const shoulder = ease(155,310,dx)
    if(shoulder>0){
      const profile=noise((x+72)/175,s/215)
      const saddle=noise(x/382,s/465)
      const uplift=dx*(.51+.27*ridge+.21*profile+.12*saddle)
      const strataNoise=noise(x/42,s/53)*17+noise(x/23,s/17)*6
      const crest=24+min(1080,uplift)*(.65+.58*saddle)+strataNoise
      h=lerp(h,crest,shoulder)
    }
  } else {
    const headland = max(...tunnels.map(([a,b])=>min(ease(a-24,a+72,s),ease(b+16,b-72,s))))
    const coast = shore(s)+headland*(100+100*spine)
    h = level + (.36+4*cliff)*(n2-.48)*ease(0,19,foot) + headland*wall*.64
    h -= ease(5+28*v,max(8+30*v,coast),x)*(level+2+3*n2)
    h = lerp(h, -5, span * ease(36,15,x))
    h += crown*ease(coast+13,12,dx)*(1+.26*(n2-.46)+.19*(n-.5))
    h += cliff*ease(12,35,dx)*ease(coast+2,coast-14,dx)*(5*spine+5*n2)*(.32+headland)
    h -= ease(coast,coast+45,x)*13
    h = lerp(h,-8,river(s))
  }
  if (dx<=7) h=level+max(10.95,crown)
  const flat = max(...crossings.map(p=>ease(24,8,abs(s-p)))) * ease(39,31,dx)
  return lerp(h,level,flat)
}

export function loadTexture(file,linear=false) {
  const tex=new T.TextureLoader().load('./land/'+file)
  if (!linear) tex.colorSpace=T.SRGBColorSpace
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.anisotropy=4
  return tex
}

function earth(photo) {
  const m=new T.MeshStandardMaterial({roughness:.91,side:T.DoubleSide})
  const maps={
    stone:loadTexture('cliff.jpg'),moss:loadTexture('mossy-schist.webp'),
    canopy:photo,field:loadTexture('grass.webp'),
    crust:loadTexture('stone.jpg'),grain:loadTexture('stone-n.jpg',true)
  }
  m.onBeforeCompile = shader => {
    for (const [name,value] of Object.entries(maps)) shader.uniforms[name]={value}
    const io='varying vec3 land, face; varying float occlusion;\n'
    shader.vertexShader = io+'attribute float shelter;\n'+shader.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nland=position; face=normal; occlusion=shelter;')
    shader.fragmentShader = io+'uniform sampler2D stone,moss,canopy,field,crust,grain;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      vec3 p=land;
      float d=length(cameraPosition-p);
      vec3 n=abs(normalize(face));
      vec2 uv=p.xz*.027;
      vec3 earthNoise=texture2D(grain,uv).rgb;
      float folds=earthNoise.b-.46;
      float damp=texture2D(field,p.xz*.012+p.y*.004).g;
      float tilt=sin(p.z*.024+p.x*.011)*2.3+sin(p.z*.074)*.68;
      float flake=texture2D(stone,vec2(p.z*.026+p.x*.01,p.y*.042-p.z*.019)).g;
      float runoff=texture2D(moss,vec2(p.z*.027+p.x*.012+p.y*.006,p.y*.015)).g;
      vec3 fault=p+vec3(folds*.63,tilt+folds*.87,folds*.37);
      vec2 bed=vec2(dot(fault.xz,vec2(.24,.98)),fault.y+.23*fault.z);
      vec2 endFace=vec2(fault.x,fault.y-.16*fault.x);
      float endWeight=smoothstep(.32,.86,n.z);
      vec3 strata=mix(texture2D(stone,bed*vec2(.041,.062)).rgb,
                      texture2D(stone,endFace*.057).rgb,endWeight);
      vec2 angled=vec2(p.z+.28*p.x,p.y+.19*p.z);
      vec3 joint=texture2D(stone,angled*vec2(.013,.024)+vec2(.27,.54)).rgb;
      vec3 verdure=texture2D(moss,bed*.073).rgb;
      vec3 macroStone=mix(strata,joint,.29+folds*.28);
      vec2 fissure=vec2(p.z*.78+p.x*.55,p.y-.19*p.z+.23*p.x)*.19;
      vec3 detail=texture2D(crust,fissure).rgb;
      vec3 pores=texture2D(grain,fissure).rgb;
      float streak=texture2D(field,vec2(p.z*.023+p.x*.034,p.y*.007)).g;
      float mossCover=smoothstep(.13,.42,damp*.33+streak*.6+n.y*.21+folds*.42+runoff*.52);
      float top=smoothstep(.43,.90,n.y+damp*.55-.12+folds*.31);
      float dry=smoothstep(.35,3.25,p.y+folds*.93);
      // Inclined quartz bands, damp joints, and streaks of pale exposed rock.
      vec2 plates=vec2(bed.x+fault.y*.35,bed.y+fault.x*.21);
      vec3 veins=texture2D(stone,plates*vec2(.019,.049)+vec2(.42,.11)).rgb;
      float groove=smoothstep(.022,.108,veins.r*.72+joint.g*.28);
      float runnel=texture2D(grain,plates*vec2(.04,.008)).b;
      float lime=smoothstep(.055,.235,veins.r+.25*(runnel-.5));
      vec3 rock=mix(macroStone*vec3(.63,.72,.81),veins*vec3(.95,.91,.83),lime*.32);
      rock*=.74+groove*.40;
      rock*=mix(vec3(1.),vec3(.60)+detail*2.4,1.-smoothstep(9.,56.,d));
      rock*=.78+folds*.37+clamp(joint.g-.1,-.09,.12)+smoothstep(.035,.25,flake)*.39;
      rock=mix(rock,rock*vec3(.46,.57,.43),smoothstep(.096,.24,runoff));
      rock=mix(rock,verdure*vec3(.57,.7,.62),mossCover*.78*dry);
      vec3 grass=texture2D(field,p.xz*.19).rgb;
      grass=mix(grass,texture2D(field,p.xz*.053).rgb,.38);
      float debris=smoothstep(.04,.29,streak+folds*.22);
      vec3 floorColor=mix(detail*vec3(.50,.45,.36),grass*vec3(.47,.54,.41),.38+.61*debris);
      // Keep crowns on a continuous oblique grain beyond the last 3D
      // stand. Broad changes in moisture break up repetition across valleys.
      vec2 slope=vec2(.88*p.x+.48*p.z,.77*p.y+.37*p.x-.69*p.z);
      vec2 drainage=vec2(p.z-.34*p.x,.74*p.y-.38*p.x);
      vec3 fine=texture2D(canopy,slope*.017+.29,.24).rgb;
      vec3 forest=texture2D(canopy,drainage*.010+.037*earthNoise.rg,.21).rgb;
      vec3 clumps=texture2D(canopy,p.xz*.0041+vec2(.25,.7),.44).rgb;
      float basin=smoothstep(.025,.203,clumps.g+.044*streak);
      vec3 shrub=mix(forest,fine,.44+.16*basin)*mix(vec3(.46,.63,.6),vec3(.96,1.04,.91),basin);
      float crownHeight=forest.g*.6+fine.g*.3+clumps.g*.38;
      // The far grid has long transverse edges. Suppress its narrow
      // vertical ridges in the lighting above the cliff forest.
      float upland=smoothstep(112.,281.,p.y);
      float high=smoothstep(.19,.67,n.y+folds*.36+streak*.15+upland*.23);
      vec3 cutting=mix(rock,floorColor,top);
      vec3 ridge=mix(rock*.83,shrub,high);
      vec3 base=mix(cutting,ridge,smoothstep(28.,120.,d));
      base=mix(rock*.35,base,dry);
      diffuseColor.rgb*=base*mix(occlusion,.84,upland*.85)*(.82+.86*damp);
    `).replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      // Tangent frame for the scanned detail plus larger strata relief.
      vec3 tx=vec3(.55,0.,.78), ty=vec3(.23,1.,-.19);
      vec3 micro=mat3(viewMatrix)*(tx*(pores.r-.5)+ty*(pores.g-.5));
      vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
      vec3 a=cross(dy,normal),b=cross(normal,dx);
      float det=dot(dx,a);
      float layer=macroStone.g*.16+verdure.g*.082+groove*.071+lime*.14;
      vec3 stepNormal=(dFdx(layer)*a+dFdy(layer)*b)*sign(det)/max(.0000001,abs(det));
      float response=(1.-smoothstep(45.,180.,d))*(1.-top*.83);
      vec2 leafSlope=vec2(dFdx(crownHeight),dFdy(crownHeight));
      float trees=high*dry*smoothstep(39.,172.,d);
      vec3 canopyBump=vec3(clamp(leafSlope*2.56,vec2(-.29),vec2(.29)),0.);
      vec3 forestUp=mat3(viewMatrix)*vec3(0.,1.,0.);
      normal=normalize(mix(normal,forestUp,upland*.58)+response*(micro*.82-clamp(stepNormal,vec3(-.38),vec3(.38)))-
        trees*canopyBump+.32*trees*forestUp);
    `).replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor=mix(.32,mix(.64+pores.b*.26,.94,top),dry);
    `)
  }
  return m
}

const section = [-2400,-2150,-1920,-1760,-1550,-1320,-1150,-1075,-1000,-925,-875,-812,-740,-680,-630,-580,-540,-490,-450,-416,-390,-362,-345,-322,-298,-275,-255,-237,-220,-204,-188,-171,-158,-145,-135,-124,-113,-102,-93,-84,-76,-61,-51,-47,-44,-41,-38,-35,-33,-31,-29,-27,-25,-23,-21,-19,-17,-15,-14,-13,-12,-11,-10,-9,-7,-5,-2,1,3,5,7,9,11,13,15,17,20,23,26,30,35,40,45,52,60,70,82,96,115,139,160,195,232,275,330,415,560]
// Split long exposed rock edges, with a shared midpoint for both triangles.
// The same displacement function applies at both ends of every sector.
function fracture(positions,shades,indices,columns) {
  const shared=new Map(),out=[]
  function midpoint(i,j) {
    const a=Math.min(i,j),b=Math.max(i,j)
    const x=columns[a%columns.length]
    if(x> -12 || x< -80 || Math.abs(positions[3*a+1]-positions[3*b+1])<3.5)return -1
    const key=a*65536+b
    if(shared.has(key))return shared.get(key)
    const u=(positions[3*a]+positions[3*b])*.5
    const v=(positions[3*a+1]+positions[3*b+1])*.5
    const w=(positions[3*a+2]+positions[3*b+2])*.5
    if(v<3.5 || v>145)return -1
    const shift=noise(w*.225+v*.046,v*.31+u*.054)-.46
    const layer=Math.sin(v*1.32+w*.42+u*.11+1.6*shift)
    const fault=(shift*1.36+.53*layer)*ease(3.5,11,v)
    const vertex=shades.length
    positions.push(u+fault,v+shift*.25,w+.32*fault)
    shades.push(Math.max(.44,Math.min(1,(shades[a]+shades[b])*.5+fault*.24)))
    shared.set(key,vertex)
    return vertex
  }
  function split(a,b,c,x,y) {
    out.push(a,x,c)
    if(y<0)out.push(x,b,c)
    else out.push(x,b,y,x,y,c)
  }
  for(let k=0;k<indices.length;k+=3) {
    const a=indices[k],b=indices[k+1],c=indices[k+2]
    const x=midpoint(a,b),y=midpoint(b,c),z=midpoint(c,a)
    if(x>=0 && y>=0 && z>=0)out.push(a,x,z,x,b,y,z,y,c,x,y,z)
    else if(x>=0 && z<0)split(a,b,c,x,y)
    else if(y>=0 && x<0)split(b,c,a,y,z)
    else if(z>=0)split(c,a,b,z,x)
    else out.push(a,b,c)
  }
  return out
}

export function terrainMaterial(photo=loadTexture('forest.jpg')) {
  return earth(photo)
}
export function terrainChunk(start,end,material) {
  const rows=[]
  for(let i=start;i<end;i+=2) rows.push(i)
  for(const [a,b] of tunnels) {
    for (const value of [a+.7,a+1.22,a+1.84,b-.7,b-1.22,b-1.84]) if(value>start && value<end) rows.push(value)
  }
  rows.push(end)
  rows.sort((a,b)=>a-b)
  const positions=[], idx=[], shades=[], w=section.length
  for (let r=0;r<rows.length;r++) {
    const s=rows[r]
    for(let k=0;k<w;k++) {
      const x=section[k]
      const h=height(s,x)
      const p=landPoint(s,x,h)
      // Canopy height breaks up the otherwise smooth far skyline. Evaluated
      // on route coordinates, including the identical shared sector row.
      if(x< -175 && h>8) {
        const canopy=6.2*noise(x/13,s/12)+2.1*noise(x/7,s/6)+1.5*noise(x/3,s/2.5)
        p.y+=(canopy-5)*ease(175,318,-x)
      }
      const i=r*w+k
      positions.push(p.x,p.y,p.z)
      shades.push(1)
      // Under the mountain leave an unobstructed bore up to the portal lintel.
      if (k && r) {
        const cap=cover(s)>.05, last=cover(rows[r-1])>.05
        if (cap!==last && x>-9 && x<=5) continue
        idx.push(i-w-1,i-w,i,i-w-1,i,i-1)
      }
    }
  }
  // Concavity along the contours gives narrow gullies and the base of
  // cuttings ambient shade even beyond the sun shadow map.
  for(let i=w+1;i<shades.length-w-1;i++){
    if(i%w===0 || i%w===w-1) continue
    const y=positions[i*3+1]
    let basin=0
    for(const step of [1,w]) {
      const up=positions[(i-step)*3+1]-y,down=positions[(i+step)*3+1]-y
      basin+=max(0, Math.atan(up*.48)+Math.atan(down*.48))
    }
    shades[i]=.97-.42*min(1,basin*.71)
  }
  const faces=fracture(positions,shades,idx,section)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('shelter',new T.Float32BufferAttribute(shades,1))
  g.setIndex(faces)
  g.computeVertexNormals()
  const mesh=new T.Mesh(g,material)
  mesh.name='Coastal terrain'
  mesh.userData.land={columns:section,rows,positions:g.attributes.position.array}
  mesh.receiveShadow=true
  mesh.castShadow=true
  return mesh
}
