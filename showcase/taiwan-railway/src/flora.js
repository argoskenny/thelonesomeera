import * as T from 'three'
import { dataMap, microFinish } from './surfaces.js'
import { Nursery, treeLibrary, ridgeLibrary } from './woodland.js'
import { flexible, leafMaterial } from './plant-motion.js'
import { canopyMaterial, slopeForest, slopeLibrary } from './slope.js'
import { groundLibrary, tropicalLibrary } from './botany.js'
import { random, yaw } from './route.js'
import { height, bridgeAt, tunnelZone, roadAt, village, landPoint, loadTexture, stationAt } from './terrain.js'

const { sin, cos, PI, abs } = Math
const tau = 2 * PI
const at = (p, a, d, h) => [p[0]+d*cos(a), p[1]+h, p[2]+d*sin(a)]
// Mid-distance shoots and distant forest silhouettes share the same
// gust field as the detailed leaf geometry along the running line.
function foliage(map,wind) {
  const material = new T.MeshStandardMaterial({map,roughness:.96,...microFinish(.28),vertexColors:true,side:T.DoubleSide,alphaTest:.32})
  material.normalMap=dataMap('land/leaf-surface.webp')
  material.onBeforeCompile = shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`
        vec3 leaf=texture2D(normalMap,vMapUv).rgb;
        vec2 relief=(leaf.xy-.5)*.96;
        normal=normalize(normal+tbn*vec3(relief,0.));
        roughnessFactor=mix(.62+leaf.b*.33,.43+.1*leaf.b,plantClimate.z);
    `)
    shader.uniforms.plantClimate=wind.climate
    shader.fragmentShader='uniform vec4 plantClimate;\n'+shader.fragmentShader
      .replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        diffuseColor.rgb*=mix(vec3(1.),vec3(.71,.78,.72),plantClimate.z);
      `)
    shader.fragmentShader=shader.fragmentShader.replace('#include <alphatest_fragment>',`
      float facing = abs(dot(normalize(vNormal),normalize(vViewPosition)));
      diffuseColor.a *= smoothstep(.015,.17,facing);
      #include <alphatest_fragment>
    `).replace('#include <normal_fragment_begin>',`
      #include <normal_fragment_begin>
      vec3 skyward = vec3(viewMatrix*vec4(0.,1.,0.,0.));
      normal = normalize(normal*.41+skyward*.64);
      float yLeaf = dot(diffuseColor.rgb,vec3(.24,.62,.14));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(yLeaf),.16);
    `).replace('#include <lights_fragment_end>',`
      #include <lights_fragment_end>
      // A spray represents many differently oriented leaves. Attenuate
      // their unresolved grazing highlights rather than lighting the
      // whole frond as a single continuous sheet of wax.
      reflectedLight.indirectSpecular*=.31;
      reflectedLight.directSpecular*=.36;
      // Thin leaves transmit a warmer shade on the face away from the sun.
      #if NUM_DIR_LIGHTS > 0
        float through=max(dot(-normalize(vViewPosition),directionalLights[0].direction),0.);
        reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(1.,1.06,.59)
          *directionalLights[0].color*(.008+.093*through*through);
      #endif
    `)
  }
  material.customProgramCacheKey=()=>'branch-shoot'
  return flexible(material,wind)
}

export function plantMaterials(wind) {
  const scan=loadTexture('leaf.webp'), forestPhoto=loadTexture('forest.jpg')
  // Build only the tree and palm templates needed for the active device.
  // Both desktop tiers share their templates across every landscape section.
  const variants=new Map()
  return {
    forQuality(quality){
      const low=quality===0
      if(!variants.has(low))
        variants.set(low,{...this,low,trees:treeLibrary(low),palms:tropicalLibrary(low)})
      return variants.get(low)
    },
    ridge:ridgeLibrary(),
    slope:slopeLibrary(),forestPhoto,canopy:canopyMaterial(forestPhoto,wind),
    ground:groundLibrary(),
    leaf:leafMaterial(wind,scan),
    blade:leafMaterial(wind),
    shoots:foliage(scan,wind),
    stems:flexible(bark(),wind),
    shade:new T.MeshBasicMaterial({transparent:true,depthWrite:false,vertexColors:true,side:T.DoubleSide,
      polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
  }
}

function bark() {
  const mat=new T.MeshStandardMaterial({
    map:loadTexture('camphor-diff.webp'),vertexColors:true,side:T.DoubleSide,
    normalMap:dataMap('land/camphor-nor_gl.webp'),normalScale:new T.Vector2(.75,.75),
    roughnessMap:dataMap('land/camphor-arm.webp'),roughness:.98
  })
  mat.onBeforeCompile=shader=>{
    // A second UV repeat marks the slender palms for tight horizontal leaf scars.
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      if(vMapUv.x>1.5){
        float ring=fract(vMapUv.y*7.3+.062*sin(6.283*vMapUv.x));
        float diffuse=dot(diffuseColor.rgb,vec3(.3,.55,.15));
        float bands=smoothstep(.09,.21,ring)*(1.-smoothstep(.86,.98,ring));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(diffuse),.5)*(.66+.39*bands);
      }
    `)
  }
  return mat
}

class Contact {
  pos=[]; col=[]; idx=[]
  mesh(group,mat) {
    if(!this.pos.length)return
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3))
    g.setAttribute('color',new T.Float32BufferAttribute(this.col,4))
    g.setIndex(this.idx)
    group.add(new T.Mesh(g,mat))
  }
}

// Soft local contact shadows retain grounding beyond the moving shadow camera.
// Only used on horizontal ballast shoulders and the flat village plots.
function groundShade(batch,p,radius,strength) {
  const i=batch.pos.length/3
  batch.pos.push(p[0],p[1]+.028,p[2])
  batch.col.push(.008,.011,.008,strength)
  for(let j=0;j<10;j++) {
    const a=j*tau/10
    batch.pos.push(p[0]+radius*cos(a),p[1]+.018,p[2]+radius*.81*sin(a))
    batch.col.push(.008,.011,.008,0)
    batch.idx.push(i,i+1+j,i+1+(j+1)%10)
  }
}

function palm(nursery,p,h,r,banana) {
  const a=r()*tau, f=r()
  const {leaf,wood}=nursery.mats.palms[(banana?2:0)+(f<.5?1:0)]
  const size=h/(banana?2.23:7.7)
  const tint=new T.Color().setRGB(.88+.27*f,.89+.23*f,.8+.21*f)
  const width=.74+.21*size+.08*sin(a)
  if(wood)nursery.place(wood,nursery.mats.stems,p,a,width,size,tint,true,224)
  nursery.place(leaf,nursery.mats.blade,p,a,width,size,tint,true,224)
  // Keep the surveyed placement sequence independent of the mesh LOD.
  for(let i=0;i<(banana?11:19)*6;i++)r()
}

// Cliffs are colonised in moist pockets. Let the slope determine the
// vertical drop of vines and stop strands that would detach from the wall.
function ledges(start,end,nursery) {
  const r=random(23617+Math.imul(start,7231))
  for(let j=0;j<82;j++){
    const s=start+(j+r())*(end-start)/82
    if(village(s)>.43 || roadAt(s) || tunnelZone(s))continue
    const x=bridgeAt(s)?-21-r()*12:-10.8-r()**1.4*21
    const y=height(s,x)
    const slope=(height(s,x-1.25)-height(s,x+1.25))/2.5
    if(y<4||slope<.57)continue
    const p=landPoint(s,x,y-.11).toArray()
    const size=.67+r()*1.32
    nursery.low(j%3?'scrub':'fern',p,-yaw(s)+r()*2,size*1.16,size,.68+.33*r())
    if(slope<1.13||r()<.39)continue
    const depth=.89+r()*2.38
    for(let k=0;k<4;k++){
      const ds=s+(r()-.5)*size
      const root=landPoint(ds,x,height(ds,x)).toArray()
      const h=depth*(.48+.52*r())
      nursery.low('ivy',root,yaw(ds)+.23*(r()-.5),h/Math.min(4,slope),h,.67+.39*r())
    }
  }
}

function forest(start,end,mats,group,r,land,quality) {
  const trees=new Nursery(mats,group)
  if(land)slopeForest(land,trees,quality)
  // Interlocking groups and gaps follow the terrain rather than a linear row.
  for(let i=0;i<(quality===0?222:536);i++) {
    const s=start+r()*(end-start)
    const x=(r()<.76?-1:1)*(34+r()**1.76*119)
    if(abs(x)<38)continue
    const h=height(s,x)
    if(h<1.5 || (bridgeAt(s) && abs(x)<20))continue
    const steep=abs(height(s,x-2.5)-height(s,x+2.5))>7
    if(steep && (r()>.1 || abs(x)<44))continue
    const p=landPoint(s,x,h).toArray()
    const mix=sin(s*.061+x*.087)+.64*cos(x*.29-s*.096)+.5*sin(x*.11+s*.156)
    const size=(4.9+r()*7.71)*(1+mix*.146)*(steep?.46:1)*(abs(x)<47?.69:1)
    const light=.54+r()*.53+.093*mix
    const c=new T.Color().setRGB(1.18+r()*.34,1.03+r()*.25,.94+r()*.32).multiplyScalar(light)
    const a=r()*tau
    const {stems,crown}=mats.ridge[Math.floor(r()*mats.ridge.length)]
    const w=size*(.89+.38*r())/8
    trees.place(stems,mats.stems,p,a,w,size/8,c,false,319)
    trees.place(crown,mats.shoots,p,a,w,size/8,c,false,319)
  }
  trees.finish()
}

export function vegetation(start,end,mats,near,land,quality=2) {
  const r=random(543129+Math.imul(start,751)+Number(near))
  const group=new T.Group()
  if(!near) {
    forest(start,end,mats,group,r,land,quality)
    return group
  }
  const shade=new Contact()
  const trees=new Nursery(mats,group)
  ledges(start,end,trees)
  for(let i=0;i<174;i++) {
    const s=start+r()*(end-start)
    const homes=village(s)>.4
    if(tunnelZone(s)||roadAt(s)||bridgeAt(s))continue
    const x=r()<.5?-9-r()*18:6+r()*15
    if(homes && (x<-12 || x>11 || (stationAt(s)&&x>0)))continue
    const y=height(s,x)
    if(abs(height(s+2,x)-y)>3 ||abs(height(s-2,x)-y)>3 || y<3)continue
    const steep=abs(height(s,x-2.5)-height(s,x+2.5))>7
    if(steep)continue
    const p=landPoint(s,x,y).toArray()
    if(i%13===0 || (homes && i%4===0)) {
      const banana=r()<.49
      palm(trees,p,banana?1.29+r()*1.85:5+r()*5.7,r,banana)
      if(homes)groundShade(shade,p,1.65,.59)
      continue
    }
    if(r()<(homes?.37:.25)) {
      const h=3.38+4.17*r()
      trees.plant(p,h,r)
      if(homes)groundShade(shade,p,h*.58,.65)
      continue
    }
    const h=.59+1.73*r()
    const tint=.73+r()*.47, a=r()*tau
    trees.low('scrub',p,a,h*1.35,h,tint)
    for(let j=0;j<5;j++) {
      const d=a+j*2.4
      const base=at(p,d,r()*h*.28,-h*.17)
      const k=r(), w=.6+.44*r(), l=.59+.44*r(), b=tint*(.74+r()*.26)
      const angle=d+2*r()
      if(quality!==0||j<2)trees.low(k>.62?'herb':'scrub',base,angle,h*w,h*l,b)
    }
    if(homes)groundShade(shade,p,h*1.32,.69)
  }

  // Plant the gaps along the mountain road and the descending coastal
  // shoulder in connected stands, leaving open stretches over the sea.
  const stand=random(67229+Math.imul(start,493))
  for(let j=0;j<44;j++) {
    const s=start+(j+stand())*(end-start)/44
    if(tunnelZone(s)||bridgeAt(s))continue
    const villageEdge=village(s)>.33 || roadAt(s)
    const coast=!villageEdge&&stand()<.41
    const x=villageEdge?-37-7*stand():coast?10+stand()*12:-10-stand()*12
    const y=height(s,x)
    if(y<2||abs(height(s,x-1)-height(s,x+1))>5.2)continue
    const density=.66+.24*sin(s*.071)+.17*sin(s*.211+x)
    if(coast && density<.58)continue
    const p=landPoint(s,x,y-.14).toArray()
    trees.plant(p,(coast?3.1:4.6)+density*stand()*6.1,stand)
  }
  // Additional shade under the coastal trees and on the seaward side of
  // the village. The second stand closes the gap behind the flooded plots.
  const outskirts=random(1471+Math.imul(start,8783))
  for(let i=0;i<47;i++) {
    const s=start+outskirts()*(end-start)
    if(tunnelZone(s)||bridgeAt(s))continue
    const homes=village(s)>.25
    const x=homes?35.7+outskirts()*3.92:9.8+outskirts()*17
    const y=height(s,x)
    if(y<2.87||abs(height(s,x-1)-height(s,x+1))>2.49)continue
    const p=landPoint(s,x,y-.17).toArray()
    const h=2.13+outskirts()*(homes?3.36:1.83)
    if(homes&&i%4===1)trees.plant(p,h+1.4,outskirts)
    else trees.low('scrub',p,outskirts()*tau,h*1.51,h,.61+outskirts()*.33)
  }

  // Narrow garden strips in town. Outside the station precincts keep
  // this land open for flooded rice plots and grade crossings.
  const verge=random(99767+Math.imul(start,6151))
  for(let j=0;j<108;j++) {
    const s=start+(j+verge())*(end-start)/108
    if(village(s)<.96 || roadAt(s))continue
    const side=verge()<.5?1:-1, town=stationAt(s)
    const x=side*(town?11.96+verge()*3.32:10.71+verge())
    const p=landPoint(s,x,height(s,x)).toArray()
    if(town && j%12===3) {
      if(side<0 && s>16 && s<39)continue
      const size=3.8+4.43*verge()
      if(j%24===3)trees.plant(p,size,verge)
      else palm(trees,p,size+2.26,verge,false)
      groundShade(shade,p,2.2,.69)
    } else {
      const h=.44+1.04*verge()**2
      const a=tau*verge()
      groundShade(shade,p,h,.46)
      trees.low('herb',p,a,h*1.16,h,.78+verge()*.37)
    }
  }
  // A second layer of smaller trees on the descending bank. Keep
  // sight lines across the viaduct and the open coastal stretches.
  const copse=random(6393+Math.imul(start,421))
  for(let j=0;j<58;j++) {
    const s=start+copse()*(end-start)
    if(tunnelZone(s)||bridgeAt(s)||roadAt(s)||village(s)>.12)continue
    const x=(copse()<.61?-1:1)*(19+copse()*21)
    const y=height(s,x)
    if(y<2.6 || abs(height(s,x-2)-height(s,x+2))>6.1)continue
    const p=landPoint(s,x,y-.21).toArray()
    const h=(x<0?6.54:3.67)+copse()*4.22
    trees.plant(p,h,copse)
    trees.low('scrub',p,copse()*tau,h*.7,h*.5,.52)
  }

  // Ferns and woody saplings between the widely spaced trees. Root the
  // understory at local grade so it follows both shoulders of a cutting.
  for(let j=0;j<(quality===0?147:286);j++) {
    const s=start+stand()*(end-start), inland=stand()<.59
    if(bridgeAt(s)||tunnelZone(s)||roadAt(s))continue
    const homes=village(s)>.33
    if(stationAt(s)&&!inland)continue
    const x=inland?-8.4-stand()*(homes?3.8:6):5.6+stand()*(homes?4:8)
    const y=height(s,x)
    if(y<2 || abs(height(s,x-1)-y)>1.83)continue
    const root=landPoint(s,x,y-.059).toArray(), a=stand()*tau
    const size=(.43+stand()*.73)*(.78+.28*sin(s*.27-x*.73)+.21*cos(s*.56))
    if((inland && x>=-9) || homes)groundShade(shade,at(root,0,0,.059),.92*size,.37)
    trees.low(j%3===0?'fern':'herb',root,a,size*1.13,size,.78+.28*stand())
  }

  // Low herbs and tall grasses share a patch-scale density field. The dark
  // foot of each clump sits below grade to keep the ballast edge continuous.
  for(let i=0;i<(quality===0?1120:1870);i++) {
    const s=start+r()*(end-start)
    if(bridgeAt(s)||tunnelZone(s)||roadAt(s))continue
    const x=r()<.5?-7.24-r()*4.58:2.98+r()*5.33
    const station=stationAt(s)
    if(station && x>0)continue
    const y=height(s,x)
    if(y<2 || abs(height(s-1,x)-y)>1.47 || abs(height(s+1,x)-y)>1.47)continue
    const p=landPoint(s,x,y-.046).toArray()
    const a=tau*r()
    const wet=.55+.25*sin(s*.31+x*.86)+.17*sin(s*.94-x*.68)
    const h=(station?.31:.52)*(.64+1.62*r()**2)*(.67+wet)
    if(x< -9.15 && height(s,x-.78)-y>.42)continue
    const kind=i%11===0?'fern':i%9===0?'herb':wet>.65&&!station&&i%6===0?'reed':i%2?'grass':'sedge'
    const scale=kind==='reed'?Math.min(1.36,.47+h*.61):h
    const width=(.63+r()*.72)*(kind==='fern'?.71:1)
    trees.low(kind,p,a,width,scale,.69+.47*r())
    if(i%3===0 && (village(s)>.97||x>=-9&&x<=5))groundShade(shade,at(p,0,0,.046),.58*width,.43)
  }
  // Short blades root in the gaps between taller tussocks, in clumps of
  // different ages. Leave the access path and station platform clear.
  const grass=random(33193+Math.imul(start,5221))
  for(let j=0;j<(quality===0?480:2060);j++) {
    const s=start+grass()*(end-start)
    if(bridgeAt(s)||tunnelZone(s)||roadAt(s))continue
    const x=grass()<.5?-7.21-grass()*3.88:2.97+grass()*5.38
    if(x>0&&stationAt(s))continue
    const y=height(s,x)
    if(y<2||abs(height(s,x-.44)-y)>.37)continue
    const h=(.22+.28*grass())*(.81+.26*sin(s*.78+x)+.18*cos(s*1.79))
    const p=landPoint(s,x,y-.038).toArray()
    trees.low(j%2?'grass':'sedge',p,tau*grass(),.69+.52*grass(),h,.48+.54*grass())
  }
  trees.finish()
  shade.mesh(group,mats.shade)
  return group
}
