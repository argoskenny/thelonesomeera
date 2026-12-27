// Xinyi blocks. Facade atlas and tree crown from the site's Hell Rider Taipei
// (original generated art and type from Hell Rider 3, see its README).
import * as T from 'three'
import { reflectionGLSL,reflectionUniforms } from './reflections.js'
import { createCamphor } from './city-trees.js'
import { roads, stops, point } from './route.js'
import {createStreetCamera} from './perimeter.js'
import {perimeter,belt,sideStreetEnd,links,runs,nearStreet} from './road-grid.js'
import { coverageBuffer } from './traffic-visibility.js'
import { parkedBicycle, parkedScooter } from './traffic-actors.js'

const PI = Math.PI
const both = [-1, 1]
const white = 0xffffff, steel = 0x777f82, dark = 0x283439
const cladding = [0xa69f90, 0xaca392, 0xa1aba7, 0x859496, 0xac907a, 0x847973, 0x918f88]
const canopies = [0x284b43, 0x5e8c82, 0x84392e, 0x496679, 0x99745b, 0x3e4044]
const curtain = [0x62808a, 0x869da6, 0x75837e, 0x82959b, 0x617d88, 0x738280]
const colors = new Map()
function rgb(c) {
  if (!colors.has(c)) colors.set(c, new T.Color(c))
  return colors.get(c)
}

function art(x, y, w, h, inset = 2) {
  return [(x + inset) / 3072, 1 - (y + h - inset) / 3072, (x + w - inset) / 3072, 1 - (y + inset) / 3072]
}
const plain = [-1, -1, -1, -1]
const tile = art(2432, 2688, 128, 384)
const outdoorAC = art(1458, 592, 60, 52)
const strip = art(0, 2688, 768, 128)
const atrium = art(768, 2688, 1536, 128)
const coin = art(2304, 2688, 128, 128)
const logo101 = art(2560, 2944, 256, 128)
const sign = i => art(i % 12 * 256, 2048 + (i / 12 | 0) * 64, 256, 64)
const blade = i => i < 96
  ? art(1536 + (i % 24) * 64, 1024 + (i / 24 | 0) * 256, 64, 256)
  : art((i-96)*64,2816,64,256)
const houses = Array.from({length: 12}, (_, i) => {
  const x = (i % 4) * 384 + (i >= 4 && i < 8 ? 1536 : 0)
  const y = i >= 8 ? 1024 : 0
  const [top, base] = i < 4 ? [690, 787] : i < 8 ? [767, 847] : [714, 832]
  return {
    wall: art(x, y, 384, top),
    sign: art(x, y + top, 384, base - top),
    shop: art(x, y + base, 384, 1024 - base),
    counter: art(x, y + 946, 384, 76),
  }
})

// Atlas selector is encoded in the integer part of U so new district
// materials can share the same indexed mesh without a per-face material call.
function cut(sheet, x, y, w, h) {
  return [sheet+x+.002,1-y-h+.002,sheet+x+w-.002,1-y-.002]
}
const verandas = Array.from({length:8},(_,i)=>cut(2,i%4/4,Math.floor(i/4)/2,.25,.5))
const food = Array.from({length:12},(_,i)=>{
  const sheet=i<6?4:6, x=i%2*.5, y=Math.floor(i%6/2)/3
  return {
    shop:cut(sheet,x,y+.08,.5,.252),
    counter:cut(sheet,x,y+.239,.5,.092),
    sign:cut(sheet,x,y,.5,.079),
  }
})
const detailNoise = (g,x=0,n=0) => {
  const v=Math.sin(g.x*7.223+g.z*11.291+x*31.553+n*47.173)*43758.54
  return v-Math.floor(v)
}

// A single building material allows shop lighting, rough concrete, metal, and
// the HDR sky reflected in the glazing to share a draw call in each sector.
function masonry(map, layers, landmark = false) {
  const mat = new T.MeshStandardMaterial({ map, vertexColors: true, roughness: .84 })
  mat.userData.masonry=true
  mat.customProgramCacheKey = () => 'xinyi-' + landmark
  mat.onBeforeCompile = shader => {
    for (const [name,tex] of Object.entries(layers)) shader.uniforms[name]={value:tex}
    Object.assign(shader.uniforms,reflectionUniforms)
    const varyings = 'varying vec2 paint; varying vec3 lotPos, lotNormal;\n'
    shader.vertexShader = varyings+'attribute vec2 finish;\n' + shader.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\npaint = finish; lotPos = position; lotNormal = normal;')
    shader.fragmentShader = reflectionGLSL + varyings + `
      uniform sampler2D tenement, stalls, shops, concrete, weather;
    ` + shader.fragmentShader
      .replace('#include <map_fragment>', `
        float nearView = 1. - smoothstep(22.,88.,length(vViewPosition));
        vec2 wall = abs(lotNormal.y)>.48 ? lotPos.xz : vec2(lotPos.x+lotPos.z, lotPos.y);
        vec3 age = nearView>0. ? texture2D(weather,wall*.132).rgb : vec3(.5);
        float streak = .72 + age.r*.29 + age.b*.3 - age.g*.19;
        float mortar = vMapUv.x < 0.0 ? 1. : 0.;
        if (vMapUv.x > 5.) {
          diffuseColor *= texture2D(shops,vMapUv-vec2(6.,0.));
        } else if (vMapUv.x > 3.) {
          diffuseColor *= texture2D(stalls,vMapUv-vec2(4.,0.));
        } else if (vMapUv.x > 1.) {
          diffuseColor *= texture2D(tenement,vMapUv-vec2(2.,0.));
        } else if (vMapUv.x > 0.0) {
          diffuseColor *= texture2D(map, vMapUv);
        } else {
          vec3 stone=nearView>0. ? texture2D(concrete,wall*vec2(.322,.29)).rgb:vec3(.34);
          diffuseColor.rgb *= mix(vec3(1.),stone*vec3(2.7,2.92,3.36),
            nearView * (1.-paint.y) * .77);
        }
        float foot = smoothstep(.13,1.21,lotPos.y);
        diffuseColor.rgb *= mix(.47,1.,foot) *
          mix(1.,streak,nearView * (1.-paint.y*.8) * (.87+mortar*.32));
      `)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(mix(.84,.16,paint.y)+(age.b-.5)*.18,.09,.96);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = paint.y * 0.59;')
      .replace('#include <emissivemap_fragment>', `
        float lit=smoothstep(.35,.97,paint.x);
        totalEmissiveRadiance += diffuseColor.rgb * paint.x * mix(vec3(.89,.92,1.),vec3(1.97,1.61,1.28),lit);
        // Light visible through selected bays follows the masonry mullions.
        if(paint.y>.48 && lotPos.y>4.1 && abs(lotNormal.y)<.25 && mortar<.5) {
          vec2 bay=vec2((lotPos.x+lotPos.z)*.326,(lotPos.y-4.)*.298);
          vec2 divs=floor(bay);
          float room=fract(52.982*fract(dot(divs,vec2(.06711,.00583))));
          vec2 uv=abs(fract(bay)-.5);
          float pane=(1.-smoothstep(.41,.48,uv.x))*(1.-smoothstep(.27,.37,uv.y));
          vec3 tint=mix(vec3(.74,.97,1.09),vec3(1.81,.987,.45),smoothstep(.79,.92,room));
          totalEmissiveRadiance+=tint*pane*max(vec3(0.),diffuseColor.rgb-.013)*smoothstep(.74,.86,room)*2.8;
        }
        if (paint.y>.42 && mortar<.5 && nearView>.01) {
          // Parallax on storefront and tower glass. Project onto the
          // opposite frontage across this avenue instead of screen-space UVs.
          vec3 ray=normalize(lotPos-cameraPosition);
          vec3 plane=reflect(ray,lotNormal);
          float incidence=abs(dot(lotNormal,ray));
          vec3 hit=lotPos+plane*(31./max(.17,incidence));
          float u=fract((hit.x+hit.z)*.021);
          vec2 storefront=vec2(.005+.989*u,.668+clamp(hit.y*.013,-.025,.31));
          vec3 opposite=texture2D(map,storefront).rgb;
          float mask=(1.-smoothstep(13.,31.,hit.y))*smoothstep(-4.,1.,hit.y);
          float fresnel=.05+pow(1.-clamp(incidence,0.,1.),3.)*.46;
          vec3 glassBounce=opposite*vec3(.73,.85,.94);
          if(streetEnabled>.5) glassBounce=mix(glassBounce,min(localRadiance(lotPos,plane,.19),vec3(5.)),.83);
          totalEmissiveRadiance+=glassBounce*((fresnel+.064)*mask*nearView);
        }
      `)
    if (landmark) {
      shader.vertexShader = shader.vertexShader.replace('#include <fog_vertex>',
        '#include <fog_vertex>\n#ifdef USE_FOG\nvFogDepth *= .76;\n#endif')
    }
  }
  return mat
}

// All mesh coordinates are accumulated in world units. In a lot's local
// frame, the street is +Z, and +X goes to the right as seen from the street.
class Sector {
  constructor(camera) {
    this.camera=camera
  }
  p = []
  uv = []
  c = []
  f = []
  i = []
  pose(x, z, yaw) {
    this.x = x
    this.z = z
    this.cs = Math.cos(yaw)
    this.sn = Math.sin(yaw)
    return this
  }
  quad(a, b, c, d, tint, uv = plain, glow = 0, shine = 0, ao = 1) {
    const k = this.p.length / 3, col = rgb(tint)
    this.i.push(k, k + 1, k + 2, k, k + 2, k + 3)
    this.uv.push(uv[0], uv[1], uv[2], uv[1], uv[2], uv[3], uv[0], uv[3])
    for (const pt of [a, b, c, d]) {
      const v = (pt === a || pt === b) ? ao : 1
      this.p.push(this.x + this.cs * pt[0] + this.sn * pt[2], pt[1] + .15,
        this.z - this.sn * pt[0] + this.cs * pt[2])
      this.c.push(col.r * v, col.g * v, col.b * v)
      this.f.push(glow, shine)
    }
  }
  panel(x, y, z, w, h, tint, uv, glow, shine, ao) {
    const l = x - w / 2, r = x + w / 2, b = y - h / 2, t = y + h / 2
    this.quad([l,b,z],[r,b,z],[r,t,z],[l,t,z], tint, uv, glow, shine, ao)
  }
  box(x, y, z, w, h, d, tint, uv = plain, glow = 0, shine = 0, sideUV = plain) {
    const l = x - w / 2, r = x + w / 2, b = y - h / 2, t = y + h / 2
    const n = z + d / 2, f = z - d / 2
    const a = [l,b,n], q = [r,b,n], c = [r,t,n], e = [l,t,n]
    const A = [l,b,f], B = [r,b,f], C = [r,t,f], D = [l,t,f]
    // A null front is supplied by individually modelled window bays.
    if(uv!==null)this.quad(a,q,c,e, tint, uv, glow, shine, .73)
    this.quad(B,A,D,C, tint, uv??sideUV, glow, shine, .73)
    this.quad(q,B,C,c, tint, sideUV, glow, shine, .73)
    this.quad(A,a,e,D, tint, sideUV, glow, shine, .73)
    this.quad(e,c,C,D, tint, plain, 0, shine)
    this.quad(A,B,q,a, tint, plain, 0, 0, .5)
  }
  drum(x, y, z, r, h, tint, shine = 0, topRadius = r) {
    let a = [x,y,z+r], b = [x,y+h,z+topRadius]
    for (let i = 1; i <= 12; i++) {
      const u = Math.sin(i * PI / 6), v = Math.cos(i * PI / 6)
      const c = [x+r*u,y,z+r*v], d = [x+topRadius*u,y+h,z+topRadius*v]
      this.quad(a,c,d,b,tint,plain,0,shine,.64)
      if (i > 1 && i < 12) this.quad(b,d,[x,y+h,z+topRadius],[x,y+h,z+topRadius],tint,plain,0,shine)
      a = c
      b = d
    }
  }
  mesh(mat, name, cast) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(this.p, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    geo.setAttribute('color', new T.Float32BufferAttribute(this.c, 3))
    geo.setAttribute('finish', new T.Float32BufferAttribute(this.f, 2))
    geo.setIndex(this.i)
    geo.computeVertexNormals()
    geo.computeBoundingSphere()
    const mesh = new T.Mesh(geo, mat)
    mesh.name = name
    mesh.castShadow = cast
    mesh.receiveShadow = true
    mesh.matrixAutoUpdate = false
    return mesh
  }
}

function projectingSign(g, x, base, id, h) {
  const w = Math.min(h * .31, 1.32), y = base + h / 2
  g.camera.add(g,.24,base+h,0,1.1+w,x,base)
  g.box(x,y,1.05+w/2,.24,h+.12,w+.08,0x42403b)
  for (const side of both) {
    const u = x + side * .126, z = 1.05+w/2, f = z + w*side*.5, b = z - w*side*.5
    g.quad([u,base,f],[u,base,b],[u,base+h,b],[u,base+h,f],white,blade(id),.78,.15)
    g.box(x,y+side*h*.36,.52,.08,.1,1.08,steel)
  }
}

function arcade(g,x,w) {
  const l=x-w/2,r=x+w/2
  g.quad([l,.019,1.05],[r,.019,1.05],[r,.019,-2.22],[l,.019,-2.22],
    0x726e66,art(2432,2688,128,128),.04,.24,2.64)
}

// Kerb-height detail, built into the same short-range sector as each arcade.
// These helpers consume no draws or random numbers from the block layout.
function pavementLife(d,x,w,stall,open,variant) {
  const left=x-w*.5+.32,right=x+w*.5-.32
  for(const sign of both) {
    const u=sign>0?right:left
    // Roll-up door guide, tracks, drain pipe and porcelain conduit clips.
    d.box(u,1.45,-1.98,.081,2.87,.135,0x596165,plain,0,.38)
    d.box(u,1.45,-1.894,.042,2.87,.042,0x282b28)
    d.box(u,1.45,-1.865,.014,2.87,.018,steel)
    d.box(u,.07,-1.21,.073,.117,1.47,0x383d3e)
    if(sign<0 || variant<.42) {
      d.drum(u,0,.066,.054,3.02,0x847f72,.26)
      for(const y of [.274,1.12,2.32,2.83]) d.drum(u,y,.066,.067,.042,0x484f4d,.45)
      d.box(u,.993,.118,.125,.189,.072,0x474644)
      d.box(u,.993,.157,.1,.136,.012,0xa89c85)
      d.box(u,1.021,.168,.057,.034,.012,0x262e2a)
    }
  }
  d.box(x,.053,-2.02,w-.59,.087,.201,0x565856,plain,0,.51)
  for(let j=0;j<4;j++) d.box(x,2.878-j*.046,-1.92,w-.57,.037,.097,0x746f66,plain,0,.31)
  d.box(x,2.98,-1.84,w-.42,.101,.365,0x433e38)
  d.box(x,2.911,-1.712,w-.71,.027,.052,0xe9efd5,plain,1.36)
  if(stall===2) {
    // Tyre service: tread stacks, air line, rubber mat, wheeled tool chest.
    const a=left+.428,b=right-.53
    for(let j=0;j<4;j++) {
      const y=.033+.143*j,u=a+.015*Math.cos(j*5)
      d.drum(u,y,-.41,.222,.133,0x171919,.04)
      for(let k=0;k<3;k++) d.drum(u,y+.017+.035*k,-.41,.233,.028,0x242626,.07)
      d.drum(u,y+.129,-.41,.126,.01,0x090d0e)
      if(j===1) d.box(u,.245,-.171,.124,.081,.008,0xedda92)
    }
    d.drum(a,.038,-1.15,.173,.904,0x325872,.45)
    d.drum(a,.934,-1.15,.173,.092,0x517f8e,.39,.086)
    d.drum(a,1.024,-1.15,.045,.128,steel,.68)
    d.box(a,1.161,-1.15,.205,.034,.03,0xb42e23)
    for(const s of both) {
      d.drum(b+s*.32,.03,-.3,.059,.122,dark)
      d.box(b+s*.32,.498,-.21,.032,.651,.463,0x771b14)
    }
    d.box(b,.501,-.26,.697,.698,.455,0x9e251b,plain,0,.36)
    for(let j=0;j<6;j++) {
      d.box(b,.231+j*.098,-.027,.623,.087,.035,j%2?0x8b1e15:0xae2b1f,plain,0,.38)
      d.box(b,.249+j*.098,-.004,.561,.013,.021,0xb9bcbc,plain,0,.67)
    }
    d.box(b,.872,-.26,.767,.046,.52,0x444749,plain,0,.48)
    for(let j=0;j<5;j++) {
      const u=b-.228+j*.105,h=.14+.106*detailNoise(d,j,45)
      d.drum(u,.894,-.269,.04,h,[0xb63026,0x384754,0x9e978e,0x1d5278,0xe7b03e][j],.32)
      d.drum(u,.894+h,-.269,.036,.04,dark)
    }
    d.box(x,.027,-.914,1.533,.012,2.11,0x242929)
    for(const s of both) d.box(x+s*.748,.037,-.914,.022,.004,2.07,0xab7b37)
    d.drum(b-.406,.033,.15,.134,.277,0x2b3031,.21,.159)
    d.drum(b-.406,.304,.15,.161,.024,0x9e9c91)
  } else if(open) {
    // Stool legs, stacked returnable crates and countertop service items.
    const a=right-.511
    for(let i=0;i<2;i++) {
      const z=-1.122+i*.46,u=a-i*.066
      const tint=variant>.55?0x22655b:0xa23529
      d.box(u,.34,z,.285,.065,.291,tint)
      for(const s of both) for(const side of both)
        d.box(u+s*.108,.17,z+side*.117,.032,.294,.032,tint)
      d.box(u,.144,z,.257,.022,.031,tint)
    }
    if(stall!==null && stall!==1) {
      for(const s of both) {
        d.drum(x+s*.417,1.04,-.911,.047,.143,0xd2b790,.25)
        for(let i=0;i<5;i++) d.drum(x+s*.417-.02+i*.01,1.179,-.911,.004,.118+Math.sin(i*5)*.022,0x754023)
      }
    }
  } else if(variant>.42) {
    const u=right-.482
    for(let j=0;j<2;j++) {
      const y=.184+j*.314,c=j?0x1d6b63:0x933626
      d.box(u,y,-.793,.579,.284,.402,c)
      for(let i=0;i<8;i++) d.box(u-.243+i*.069,y,-.58,.047,.137,.029,0x1f3434)
      for(const s of both) d.box(u,y+s*.136,-.793,.608,.028,.444,c)
    }
  }
}

function shop(g, detail, x, w, type, name, awning,park) {
  arcade(g,x,w)
  const variant = detailNoise(g,x,2)
  const stall = [6,10,2,3,7,1,8,4,5,11,0,9][type]
  const alternate = variant<.46
  const pic = alternate ? food[stall] : houses[type]
  const open = alternate ? [0,2,3,5,6,9,11].includes(stall) : type < 4 || type >= 8
  const lit = type >= 8 ? .94 : .52
  // Store interior behind an actual arcade with the fascia, counter, soffit
  // and shutter guides at different depths.
  g.box(x,1.95,-4,w,3.9,3.7,0x292b2b)
  g.panel(x,1.51,-2.135,w-.12,3.02,white,pic.shop,lit,open ? .08 : .46,.75)
  g.box(x,3.47,.04,w-.03,1.06,.36,0x413e3b)
  g.panel(x,3.47,.228,w-.12,.96,white,!alternate && name != null ? sign(name) : pic.sign,.87,.12)
  g.box(x,3.76,-1,w,.48,2.62,0x746e60)
  for (const d of both) {
    g.box(x+d*(w/2-.15),1.53,-.22,.3,3.06,.55,0xc1b7ab,tile,0,.12,tile)
    detail.box(x+d*(w/2-.15),.26,-.21,.32,.52,.58,0x564e45)
    detail.box(x+d*(w/2-.08),1.5,-1.17,.16,3,1.95,0x706f66,tile,0,.17,tile)
    if (!alternate && (d < 0 || type>=8)) {
      const edge = x+d*(w/2-.17), a=-1.23-d*.43, b=-1.23+d*.43
      detail.quad([edge,.8,a],[edge,.8,b],[edge,2.56,b],[edge,2.56,a],
        0xd8d1b9,blade(fronts[type][0]),.3)
    }
    detail.box(x+d*w*.24,2.91,-.72,w*.31,.05,.083,0xffe7b6,plain,2.6)
  }
  pavementLife(detail,x,w,alternate?stall:null,open,variant)
  if (alternate && stall===2 && park) park(x)
  if (open && type !== 2) {
    detail.box(x-.09*w,.5,-1.19,w*.57,.98,.75,0x817a6b)
    detail.panel(x-.09*w,.5,-.8,w*.57,.98,white,pic.counter,lit*.54,.18)
    detail.box(x-.09*w,1,-1.19,w*.6,.08,.79,0xc5b8a5,plain,0,.6)
    if (type >= 8) {
      for (const d of both) {
        detail.box(x+d*.29*w,1.91,-.92,.045,1.8,.044,steel)
        detail.drum(x+d*.38*w,2.15,-.35,.2,.54,0xbc3524,.1)
        detail.drum(x+d*.38*w,2.68,-.35,.1,.21,dark)
      }
    }
  } else {
    for (const d of [-.35,-.12,.12,.35]) detail.box(x+d*w,1.46,-2.09,.06,2.9,.08,steel)
  }
  // Handrails, illuminated menu boxes and striped canvas valances sit
  // forward of recessed shops, catching light from glancing viewing angles.
  if (variant>.25 && variant<.68) {
    const edge=x+(.36*w*(type%2===0?-1:1))
    detail.box(edge,.76,.31,.51,1.49,.27,0x4d4c43)
    detail.box(edge,.082,.31,.65,.15,.41,0x302d29)
    detail.panel(edge,.83,.453,.46,1.19,white,blade(fronts[type][0]),.84,.12)
    detail.box(edge,1.57,.31,.55,.085,.34,0x757668)
    detail.box(edge,1.513,.48,.49,.054,.042,0xffc784,plain,1.9)
  }
  if (open && variant>.45) {
    for (const sign of both) {
      const u=x+w*sign*.26
      detail.drum(u,.02,.53,.15,.48,0x9f3822,.09,.206)
      detail.drum(u,.49,.53,.22,.049,0xdd8860,.22)
      detail.box(u,1.86,.21,.038,2.05,.05,0x887157)
      detail.drum(u,2.11,.21,.19,.36,0xd65331,.21)
      detail.drum(u,2.23,.21,.198,.116,0xffb165,.13)
    }
  }
  if (awning) {
    const l = x-w*.49, r = x+w*.49
    g.quad([l,2.67,1.24],[r,2.67,1.24],[r,3.01,.17],[l,3.01,.17],awning)
    g.box(x,2.56,1.21,w*.98,.22,.08,awning)
    detail.box(x,2.48,1.26,w*.98,.028,.03,0xddceaa)
    detail.box(x,2.637,1.19,w*.99,.052,.085,steel,plain,0,.57)
    if (variant<.45) {
      for(let k=0;k<16;k++) {
        const a=l+w*(k+.19)*.0612, b=a+.015*w
        detail.quad([a,2.68,1.26],[b,2.68,1.26],[b,3.02,.18],[a,3.02,.18],0xc6b99f)
        detail.panel((a+b)*.5,2.56,1.264,b-a,.19,0xcabda5)
      }
    }
  }
}

// Group local storefront names by the business depicted behind the counter.
const fronts = [[2,109],[36,70],[34,72],[3,113],[47,50],[55,44],[94,63],[39,77],[108,46],[37,45],[105,49],[107,46]]
function apartment(g, d, rng, width, floors, shade, pots,park) {
  g.camera.add(g,width,4+floors*3.05,12.65)
  const select = a => a[rng() * a.length | 0]
  const n = Math.max(1, Math.round(width/6.25)), w = width/n
  const h = 3.05 * floors
  const color = select(cladding)
  returnWalls(g,d,width,false,false)
  g.box(0,4+h/2,-6.33,width,h,12.3,color,tile,0,.07,tile)
  g.box(0,4+h,-6.12,width+.19,.35,12.95,color)
  for (let i=0; i<n; i++) {
    const x = (i+.5)*w-width/2, kind = select(shade ? [0,1,2,3,8,9,10,11] : [0,1,2,3,5,6])
    const type = select([0,1,2,3,4,5,6,7,8,9,10,11])
    shop(g,d,x,w,type,rng()<.3 ? select(fronts[type]) : null, rng()<.51 ? select(canopies) : null,park)
    if (rng()<.66) {
      const base=3.56+rng()*1.6, source=select(fronts[type])
      const label=detailNoise(g,x,2)<.46 ? [45,36,72,46,41,55,94,51,74,56,105,69][type] : source
      projectingSign(g,x-w*.36,base,label,3.1+rng()*2)
    }
    if (rng()<.45) pots(x+w*.36,.6+rng()*.46)
    const depth = .04 + rng()*.23
    const pic = houses[kind], lit = kind >= 8 ? .34 : .025
    for (let j=0; j<floors; j+=3) {
      const alt=detailNoise(g,x,j+9)
      const elevation=alt<.38 ? verandas[Math.floor(alt*20)] : pic.wall
      const rows = Math.min(3,floors-j), u = elevation.slice()
      u[3] = u[1]+(u[3]-u[1])*rows/3
      g.panel(x,4+3.05*(j+rows/2),depth,w-.12,3.05*rows,
        alt>.66 ? 0xddd3c1:0xeee9df,u,alt<.38?.17:lit,.11,.86)
    }
    g.box(x+w*.5-.05,4+h/2,.03,.12,h,.56,color)
    d.box(x+w*.5-.15,4+h/2,.29,.07,h,.08,0x756f5f)
    const cage = rng() < .55
    for (let j=0; j<floors; j++) {
      const y = 4 + j*3.05
      if (rng()<.5) {
        const px = x+(rng()-.5)*w*.74
        d.box(px,y+.73,.41,.85,.63,.55,0xe0e0d2)
        d.panel(px,y+.73,.694,.84,.62,white,outdoorAC,0,.14)
        d.box(px,y+.36,.4,.97,.07,.62,steel)
      }
      if (cage && j<4) {
        d.box(x,y+.47,.42,w-.3,.12,.57,0x7e807d)
        d.box(x,y+1.41,.67,w-.3,.057,.052,steel,plain,0,.45)
        for (let k=1; k<14; k++) d.box(x-w*.46+w*.92*k/14,y+.94,.66,.028,.92,.033,steel)
      }
      if (rng()<.39) {
        d.box(x,y+2.65,.51,w-.11,.116,.92,select(canopies))
        d.box(x,y+2.61,.96,w-.13,.049,.037,steel)
      }
      if (j<3 && detailNoise(g,x,j+18)<.36) {
        const u=x+w*.29
        d.drum(u,y+.54,.57,.145,.27,0xa96847,.12,.195)
        d.drum(u+.39,y+.54,.57,.12,.21,0xb9ae9e,.05,.152)
        d.box(u+.17,y+.51,.53,.94,.093,.41,steel)
        d.box(u+.18,y+.88,.57,.49,.29,.31,0x54724c,tile)
      }
    }
  }
  // At the alley ends the return elevation also has windows.
  for (const side of both) {
    const x = (width/2+.01)*side
    for (let z=0; z<2; z++) for (let j=0; j<floors; j+=3) {
      const near = -z*6.1-.2, far = near-6.1
      const a = side>0 ? near : far, b = side>0 ? far : near, y = 4+j*3.05
      const top = Math.min(y+9.15,4+h)
      g.quad([x,y,a],[x,y,b],[x,top,b],[x,top,a],0xbdb6a7, houses[6].wall,0,.09,.71)
    }
  }
  if (rng() < .7) {
    g.box(-width*.15,h+5.39,-5,width*.52,2.9,6,0x918d7e,tile)
    g.box(-width*.15,h+6.84,-5,width*.52+.36,.2,6.54,select(canopies))
  }
  const tankX = width*.28
  g.drum(tankX,h+4,-2.2,.78,1.91,0x9b9a92,.83)
  for (let i=0; i<3; i++) g.drum(tankX,h+4.2+i*.68,-2.2,.82,.075,steel,.81)
}

// The return elevations are most visible at the wide cross streets.
// Close the block down to the pavement instead of leaving hollow podiums.
function returnWalls(g,d,width,mall,modern) {
  const depth=modern ? 17.4:12.3
  g.box(0,1.97,-(depth+5.55)/2,width-.035,4.01,depth-5.55,0x7b7971,tile,0,.14,tile)
  for (const side of both) {
    const x=(width/2+.014)*side
    const glazing=modern ? houses[7].wall : verandas[3]
    for (let i=0;i<2;i++) {
      const span=(depth-2)/2, a=-2.09-i*span, b=a-span+.24
      const n=side===1?a:b, f=side===1?b:a
      const shopId=(Math.floor(detailNoise(g,side,i)*11)+i)%12
      const store=modern?houses[4+(shopId%4)] : food[shopId]
      g.quad([x,0,n],[x,0,f],[x,2.94,f],[x,2.94,n],0xd6d8d7,store.shop,.41,.45,.63)
      g.quad([x,2.99,n],[x,2.99,f],[x,3.93,f],[x,3.93,n],white,store.sign,.67,.19)
      d.box(x,1.93,n,.21,3.92,.27,0x858783,tile,0,.22,tile)
      d.box(x,1.47,(n+f)/2,.18,2.94,.082,0x413f3b)
      if (mall) {
        g.quad([x,4.61,n],[x,4.61,f],[x,11.34,f],[x,11.34,n],0xc2bdb6,glazing,.11,.73)
        g.box(x,7.99,n,.41,6.93,.22,0x898784,tile)
        g.box(x,4.43,(n+f)/2,.49,.16,span,0x4c5050)
        g.box(x+side*.22,4.31,(n+f)/2,.061,.054,span,0xffdfac,plain,1.36)
      }
    }
  }
}

// Curtain walls wrap around the ends of each tower. Mullions and floor
// spandrels have their own profiles and catch the low sky independently.
function office(g, d, rng, width, floors, mall, name, openSquare) {
  const n = Math.max(2, Math.round(width/6.65)), w = width/n
  const color = cladding[rng()*cladding.length|0], grey = rng() < .5 ? 0x747b7b : 0x424c51
  const marble = rng()<.36
  returnWalls(g,d,width,mall,true)
  for (let i=0; i<n; i++) {
    const x = w*(i+.5)-width/2
    if (!mall || i===0 || i===n-1) {
      shop(g,d,x,w,4+(rng()*4|0), null, null)
    } else {
      g.box(x,2,-3.8,w,4,4,dark)
      g.panel(x,1.96,-1.77,w,3.92,white,art(768+(i*227)%1270,2688,232,128),.49,.41)
      for (let k=-1;k<=1;k++) d.box(x+k*w*.29,1.94,-1.72,.068,3.88,.12,0x323c40)
      d.box(x,3.24,-1.7,w,.1,.21,0x4e5658)
      d.box(x,2.83,.06,w,.41,.59,0x564e44)
      d.box(x,2.62,.17,w,.052,.29,0xffdd96,plain,1.5)
      d.box(x,2.14,-1.78,w,.024,.2,0xe7c69a,plain,.21)
      arcade(g,x,w)
    }
    g.box(x-w*.5+.22,2.09,.02,.48,4.18,.68,color,tile,0,.14,tile)
    d.box(x-w*.5+.22,.31,.02,.57,.62,.77,0x393c3a)
  }
  const podium = mall ? 11.8 : 4.8
  g.box(0,4.37,-6,width,.82,12.64,color)
  if (mall) {
    g.box(0,8.09,-7.3,width,6.96,14.48,grey,tile,0,.19,tile)
    for (let i=0; i<n; i++) {
      const x = w*(i+.5)-width/2
      g.panel(x,8.18,.14,w-.2,6.79,0xc0b3a2,houses[i%2?7:5].wall,.12,.83)
      g.box(x-w*.5+.1,8.05,.58,.29,6.74,1.36,color)
      g.box(x-w*.5+.1,8.05,1.269,.07,6.51,.024,0xffe8c2,plain,1.62)
      if (i===0 || i===n-1 || (name===26 && n>3 && i===2)) {
        g.box(x,8.27,.42,w-.48,6.6,.5,0x3d3d3a,tile,0,.32)
        for (const k of both) {
          d.box(x,8.27+k*1.8,.69,w*.61,.053,.047,0xc4a370,plain,.92)
          d.box(x+k*w*.43,8.27,.69,.057,5.83,.047,0xaca191,plain,.55)
        }
        const houseName = i===0 ? name : (name===26 ? 8 : name===54 ? 9 : 30)
        g.panel(x,8.2,.7,w-.74,houseName===26 ? 3.13 : 1.78,white,houseName===26 ? logo101 : sign(houseName),.66,.18)
      }
    }
    g.box(0,11.55,-5,width+.3,.62,13,color)
    g.box(0,11.78,1.56,width,.08,.075,0xf4d2a1,plain,1.38)
    g.box(0,4.24,.59,width,.5,2.55,grey)
    g.box(0,4.12,1.87,width,.066,.052,0xffe8cd,plain,1.46)
  } else {
    if (rng()<.6) projectingSign(g,-width*.34,4.6,name,4.35)
    g.box(0,4.63,.33,width,.21,.94,grey)
  }
  g.camera.add(g,width,podium,14.5,mall?1.84:.86)
  if (openSquare) return
  g.camera.add(g,width,podium+3.48*floors,20,mall?-.81:.36)
  const tw = width*(mall ? .82:.96), td = 15+rng()*5
  const z = -td/2 - (mall ? 2.53 : .48), front = z + td/2
  const h = floors*3.48
  const glassTint = [0xd0d2d4, 0xcebbaf, 0xa1adb4, 0x8daaaa, 0xcecbc2][rng()*5|0]
  const texture = marble ? houses[rng()<.5 ? 4:6].wall : houses[rng()<.35 ? 5:7].wall
  const sections = Math.max(2,Math.round(tw/6.4))
  for (let j=0; j<floors; j+=3) {
    const rows = Math.min(3,floors-j), y = podium + 3.48*j, top = y+3.48*rows
    const uv = texture.slice()
    uv[3] = uv[1]+rows/3*(uv[3]-uv[1])
    for (let k=0; k<sections; k++) {
      const l = tw*(k/sections-.5), r = l+tw/sections
      const near = front-td*k/sections, far = near-td/sections
      const tint = !marble && rng()<.17 ? 0xcbbda9 : glassTint
      g.quad([l,y,front],[r,y,front],[r,top,front],[l,top,front],tint,uv,.05,marble?.31:.84,.92)
      g.quad([r,y,front-td],[l,y,front-td],[l,top,front-td],[r,top,front-td],glassTint,uv,.04,.67)
      for (const side of both) {
        const x = tw*side*.5, a = side>0 ? near:far, b = side>0 ? far:near
        g.quad([x,y,a],[x,y,b],[x,top,b],[x,top,a],glassTint,uv,.05,marble?.27:.81,.94)
      }
      if (j<9 && rng()<.34) {
        const floor = (rng()*rows|0)*3.48
        d.panel((l+r)/2, y+floor+2.2, front+.026,(r-l)*.81,.088,0xf2e4c8,plain,1.19)
      }
    }
  }
  for (let i=0; i<=sections; i++) {
    const x = tw*(i/sections-.5)
    g.box(x,podium+h*.5,front+.12,marble?.29:.17,h,.4,marble?color:grey,plain,0,.51)
  }
  const pitch = rng()<.4 ? 2:1
  for (let j=0; j<=floors; j+=pitch) {
    g.box(0,podium+j*3.48,z,tw+.12,marble?.34:.19,td+.21,marble ? color:grey,plain,0,.32)
  }
  g.box(0,podium+h+.06,z,tw+.42,.65,td+.6,grey)
  const rhythm=detailNoise(g,0,11)
  if (rhythm<.52) {
    const offset=rhythm>.27 ? 1:-1
    for (let j=0;j<3;j++) {
      g.box(tw*.44*offset,podium+h*.51,front+.41+j*.17,.62-j*.095,h*1.02,1.31-j*.2,
        j%2===0?0x616361:0x939b9b,plain,0,.41)
    }
    const y=podium+h+3.21
    const glass=houses[7].wall
    g.box(tw*.077*offset,y,z,tw*.81,6.18,td*.82,glassTint,glass,.12,.55,glass)
    g.box(tw*.077*offset,y+3.18,z,tw*.83,.26,td*.85,grey)
    g.box(tw*.19*offset,y+4.03,z,tw*.45,1.65,td*.57,color,tile)
    g.box(tw*.077*offset,y+3.33,z+td*.4,tw*.82,.089,.088,0xffc987,plain,1.65)
  } else if (rhythm<.69) {
    for(const side of both) {
      g.box(0,podium+h*.62,z+td*side*.51,tw+.44,.71,.94,color)
      g.box(0,podium+h*.63,z+td*side*.54,tw,.086,.29,0xb9dcdc,plain,1.3)
    }
  }
  g.box(-tw*.14,podium+h+1.72,z,tw*.44,3.5,td*.5,steel,tile)
  if (rng()<.41) {
    g.box(0,podium+h+.51,front,tw,.1,.07,0xfde2b2,plain,1.63)
    g.box(tw/2-.34,podium+.5*h,front+.26,.1,h,.08,0xffcf91,plain,1.07)
  }
}

// Tapered foundation, eight splayed eight-storey sections, two-tiered crown
// and needle. Heights compressed for a street-level view on Songren Road.
// https://www.taipei-101.com.tw/tw/concept/structure
function taipei101(g) {
  const steelBlue = 0x688f91, rim = 0x485f64, turquoise = 0x9eb2ab
  const ring = (y, radius, h, tint, lit = 0) => g.box(0,y,0,radius*2,h,radius*2,tint,plain,lit,.38)
  const section = (y, height, r0, r1, floors) => {
    for (let k=0; k<4; k++) {
      g.pose(465,-425,.23+k*PI/2)
      for (let j=0; j<floors; j++) {
        const r = r0+(r1-r0)*j/floors, s = r0+(r1-r0)*(j+1)/floors
        const a = y+height*j/floors, b = y+height*(j+1)/floors
        g.quad([-r,a,r],[r,a,r],[s,b,s],[-s,b,s],j%3 ? 0x86b3aa:0x779c98,strip,.045,.74,.86)
        g.quad([-r,a,r+.055],[r,a,r+.055],[r,a+.146,r+.055],[-r,a+.146,r+.055],rim,plain,0,.62)
        if ((j+k)%3===0) {
          const x = (.68*Math.cos(j*17+y+k*4))*r
          g.quad([x,a+.7,r+.13],[x+1.4,a+.7,r+.13],[x+1.4,a+.8,r+.13],[x,a+.8,r+.13],0xffdb98,plain,1.32)
        }
      }
      for (let m=-6; m<=6; m++) {
        const l = m/6, w = m%3===0 ? .18:.054, a = l*(r0-.19), b = l*(r1-.19)
        g.quad([a-w,y,r0+.12],[a+w,y,r0+.12],[b+w,y+height,r1+.12],[b-w,y+height,r1+.12],
          m%3===0 ? steelBlue : rim,plain,0,.47)
      }
      if (floors===8) {
        for (const d of both) {
          g.box(d*(r1-.24),y+height-.15,r1-.2,.77,1.61,.78,turquoise)
          g.box(d*(r1-.24),y+height+.69,r1-.2,.52,.21,.53,0xffcf8a,plain,2.1)
          g.box(d*.86,y+height-.8,r1+.23,1.3,.6,.52,steelBlue)
        }
        g.box(0,y+height-.37,r1+.21,1.43,1.17,.79,turquoise)
      }
      if (y===0) g.panel(0,height-3.4,r1+1.08,5.54,5.54,white,coin,.24,.73)
    }
  }
  section(0,44,17.6,10.1,24)
  ring(44,11,.74,rim)
  for (let i=0; i<8; i++) {
    const y = 44+i*13.4
    section(y+.44,12.94,9.14,11.12,8)
    ring(y+.4,9.72,.91,rim)
    ring(y+13.3,11.37,.47,steelBlue)
    ring(y+13.56,11.32,.13,0xffcb83,1.58)
  }
  section(151.3,7.7,6,5.92,5)
  ring(159,6.42,.8,steelBlue)
  section(159.3,4.7,3.59,3.54,3)
  ring(164.1,3.81,.42,turquoise)
  g.drum(0,164.2,0,1.79,5.3,steelBlue,.55,1.34)
  g.drum(0,169.5,0,.58,9.54,turquoise,.52,.15)
  g.box(0,179.1,0,.53,.48,.53,0xff4826,plain,4)
}

function metro(g, d, terminal) {
  const width = terminal ? 14.8 : 8
  g.camera.add(g,width,4,3,1.95)
  const color = terminal ? 0x434b52 : 0xb3b6b1
  g.box(0,.14,-.54,width,.28,4,0x585957)
  g.box(0,1.94,-2.38,width,3.62,.29,0x282f32)
  for (let i=0; i<=4; i++) {
    const x = width*(i/4-.5)
    g.box(x,1.83,-.1,.25,3.48,.34,color,plain,0,.39)
    g.box(x,2.8,-.1,.26,.12,.36,0x018f97,plain,.39)
    g.box(x,2.97,-.1,.26,.12,.36,0x1b58a3,plain,.29)
    g.box(x,3.14,-.1,.26,.12,.36,0x02915e,plain,.28)
    g.box(x,.51,-.1,.33,.87,.41,0x545957)
    d.box(x,3.04,.5,1.04,.04,.12,0xffe7b2,plain,2.3)
    if (i<4) g.panel(x+width/8,1.81,-2.16,width/4,3.26,0x7b8a85,houses[7].shop,.19,.41)
  }
  g.box(0,3.54,-.41,width+.58,.43,4.44,color,plain,0,.54)
  g.box(0,3.31,1.77,width+.65,.87,.21,0x202b38)
  for (const side of both) {
    g.box(side*(width/2+.12),3.31,-.19,.33,.84,4.11,0x202b38)
    g.box(side*(width/2+.12),2.89,-.19,.36,.063,4.14,0x1288c2,plain,1.41)
    const x=side*(width/2+.3)
    g.quad([x,3,1.08*side],[x,3,-1.08*side],[x,3.61,-1.08*side],[x,3.61,1.08*side],white,sign(98),.89)
  }
  g.panel(0,3.31,1.884,terminal ? 3.8:3.1,.74,white,sign(terminal ? 30:98),.89)
  g.box(0,2.89,1.88,width+.59,.089,.043,terminal?0xecd689:0x149fc9,plain,1.61)
  projectingSign(g,width*.45,2.69,98,2.62)
  if (terminal) {
    g.box(0,6.43,-2.16,width,5.42,6.12,0x77888c,houses[5].wall,.05,.79,houses[7].wall)
    for (let i=0; i<=8; i++) g.box(width*(i/8-.5),6.47,1,.2,5.54,.61,steel)
  }
}

// Layer bent fronds around a forked trunk. Up-facing interpolated crown
// normals keep the sunlit and shadowed parts coherent when viewing from below.
function crownGeometry(shrub) {
  const pos = [], normal = [], uv = [], index = []
  const patches = shrub ? 3:10
  for (let i=0;i<patches;i++) {
    const a=i*2.4, cs=Math.cos(a), sn=Math.sin(a)
    const large = shrub || i<3
    const spread = large ? .32:.23+.045*Math.sin(i*1.72)
    const reach = large ? .048:.181+.045*Math.sin(i*8)
    const rise = large ? .021:.127+.139*Math.cos(i*1.3)
    const size = large ? .97:.63+.14*Math.sin(i*.91)
    for (let row=0;row<=3;row++) {
      const t=row/3
      for (let k=-1;k<=1;k++) {
        const u=k*spread, v=reach*(.38+t)+(k===0?.082:.019)*Math.sin(t*PI)
        const x=cs*u-sn*v, z=cs*v+sn*u
        pos.push(x,rise+t*size,z)
        normal.push(x*.84,.61+t*.32,z*.84)
        uv.push(k*.49+.5,(shrub?.44:.313)+(shrub?.56:.687)*t)
        if (row && k>=0) {
          const n=pos.length/3-1
          index.push(n-4,n-3,n,n-4,n,n-1)
        }
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(index)
  return geo
}

function streetscape(scene, leaves, branchMap, leafMap) {
  const bins = new Map()
  const pose = new T.Object3D()
  function put(name,x,y,z,w,h,d,yaw,color,near,far,tilt=0) {
    pose.position.set(x,y,z)
    pose.rotation.set(0,yaw,tilt,'YXZ')
    pose.scale.set(w,h,d)
    pose.updateMatrix()
    if (!bins.has(name)) bins.set(name, [])
    bins.get(name).push({ x,z,matrix: pose.matrix.clone(), color: rgb(color), near: near**2, far: far**2 })
  }
  function shadow(x,z,w,d,yaw) {
    put('shadow',x,.163,z,w,1,d,yaw,white,0,105)
  }
  function tree(x,z,h,seed) {
    const radius = .04*h, base = (.29+.077*Math.sin(seed))*h, width = h*(.87+.133*Math.sin(seed*3))
    const tint = [0xfbe8cd,0xc3e0dd,0xffe5b0,0xddf4eb][Math.abs(seed|0)%4]
    const shape=seed%1>.5 ? 0:1
    const reach=width*(.86+.088*Math.sin(seed*6))
    put('branch'+shape,x,.15,z,width,h,reach,seed,0xc0b6ae,0,54)
    put('fronds'+shape,x,.15,z,width,h,reach,seed,tint,0,54)
    // Keep an inner crown in the near tier to prevent a bright hole at its core.
    put('leaves',x,base+.22*h,z,width*.55,h*.41,reach*.56,seed,0x9c9e9b,0,54)
    put('trunk',x,.15,z,radius,base+.41,radius,seed,0xdacdc0,54,245)
    put('leaves',x,base,z,width,h-base,reach,seed,tint,54,245)
    shadow(x,z,4,4,seed)
  }
  function pot(x,z,w) {
    put('pot',x,.15,z,w,.68*w,w,x,Math.sin(x+z)<0 ? 0x8d5239:0x725945,0,107)
    put('shrub',x,.15+.53*w,z,w*1.53,w*1.3,w*1.41,z,0xc6ceac,0,115)
    shadow(x,z,w*2,w*2,0)
  }
  function park(x,z,yaw,variant,bike) {
    const name = bike ? 'bicycle': 'scooter'+variant
    put(name,x,.158,z,1,1,1,yaw,white,0,135)
    shadow(x,z,1.25,2.45,yaw)
  }
  const active = []
  function finish() {
    const canopy = new T.MeshStandardMaterial({
      map: leaves, alphaTest: .57, side: T.DoubleSide, alphaToCoverage: true,
    })
    canopy.onBeforeCompile = shader => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>',
        '#include <normal_fragment_begin>\nnormal *= faceDirection;')
        .replace('#include <opaque_fragment>', `
          vec3 transmission = vec3(1.1, .96, .87) * diffuseColor.rgb;
          outgoingLight += transmission * (.22+.47*pow(1.-abs(dot(normal,normalize(vViewPosition))),2.));
          #include <opaque_fragment>
        `)
    }
    const trunk = new T.CylinderGeometry(.36,.58,1,10,1,true).translate(0,.5,0)
    const barkUv = trunk.attributes.uv
    for (let i=0; i<barkUv.count; i++) {
      barkUv.setXY(i, .476 + Math.abs((barkUv.getX(i)*6)%2-1)*.027, .02+barkUv.getY(i)*.258)
    }
    const pot = new T.LatheGeometry([[.28,0],[.39,.78],[.44,.81],[.44,1],[.35,1],[.35,.91],[0,.91]]
      .map(([x,y])=> new T.Vector2(x,y)),12)
    const shadowData = new Uint8Array(32*32*4)
    for(let i=0; i<1024; i++) {
      const r = Math.hypot((i%32)-15.5,(i>>5)-15.5)/15.5
      shadowData[i*4+3] = Math.pow(Math.max(0,1-r*r),3)*155
    }
    const contact = new T.DataTexture(shadowData,32,32)
    contact.magFilter = T.LinearFilter
    contact.needsUpdate = true
    const parts = {
      trunk: {geometry: trunk,material: new T.MeshStandardMaterial({map:leaves})},
      leaves: {geometry: crownGeometry(false),material: canopy},
      pot: {geometry: pot,material:new T.MeshStandardMaterial({roughness:.62})},
      shrub: {geometry: crownGeometry(true),material: canopy},
      shadow: {geometry: new T.PlaneGeometry().rotateX(-PI/2),material: new T.MeshBasicMaterial({
        map: contact,transparent:true,depthWrite:false,
      })},
    }
    const sprays=canopy.clone()
    sprays.map=leafMap
    sprays.vertexColors=true
    sprays.alphaTest=.38
    sprays.onBeforeCompile=canopy.onBeforeCompile
    const skin=new T.MeshStandardMaterial({map:branchMap,vertexColors:true})
    for(let i=0;i<2;i++) {
      const tree=createCamphor(736+i*97)
      parts['branch'+i]={geometry:tree.branch,material:skin}
      parts['fronds'+i]={geometry:tree.fronds,material:sprays}
    }
    for (const [name,items] of bins) {
      const part = parts[name] || (name==='bicycle' ? parkedBicycle() : parkedScooter(Number(name.slice(-1))))
      const coverage=(!parts[name] || name==='shadow') ? coverageBuffer(part.geometry,items.length) : null
      const mesh = new T.InstancedMesh(part.geometry,part.material,items.length)
      mesh.name = 'Xinyi / '+name
      mesh.castShadow = name!=='shadow'
      mesh.receiveShadow = name!=='shadow'
      mesh.boundingSphere = new T.Sphere()
      mesh.frustumCulled = true
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      scene.add(mesh)
      let simple
      if(!parts[name]) {
        simple=(name==='bicycle'?parkedBicycle(true):parkedScooter(Number(name.slice(-1)),true)).geometry
        simple.setAttribute('trafficCoverage',coverage)
      }
      active.push({mesh,items,coverage,full:part.geometry,simple})
    }
  }
  const center=new T.Vector3()
  function update(p,low) {
    for (const {mesh,items,coverage,full,simple} of active) {
      mesh.geometry=low && simple?simple:full
      mesh.boundingSphere.makeEmpty()
      let n=0
      for (const item of items) {
        const r2 = (p.x-item.x)**2+(p.z-item.z)**2
        const far=low && coverage?Math.min(item.far,52**2):item.far
        if (r2<item.near || r2>=far) continue
        mesh.boundingSphere.expandByPoint(center.setFromMatrixPosition(item.matrix))
        mesh.setMatrixAt(n,item.matrix)
        coverage?.setX(n,1-T.MathUtils.smoothstep(r2,far*.56,far))
        mesh.setColorAt(n++,item.color)
      }
      mesh.count=n
      mesh.visible=n>0
      if (!n) continue
      mesh.boundingSphere.radius+=mesh.name.includes('fronds')||mesh.name.includes('branch') ? 12:8
      for (const attr of [mesh.instanceMatrix,mesh.instanceColor,coverage]) {
        if(!attr)continue
        attr.clearUpdateRanges()
        attr.addUpdateRange(0,n*attr.itemSize)
        attr.needsUpdate=true
      }
    }
  }
  return { tree, pot, park, finish, update }
}

function skyline(g, rng) {
  // Offset silhouettes close the street canyons beyond the driveable area.
  const rects = []
  for (let i=0; i<420; i++) {
    const x = -236 + rng()*1072, z = -736 + rng()*1120
    const width = 15+rng()*27
    if (Math.abs(x)<61 || Math.abs(x-600)<61 || Math.abs(z+480)<61 ||
      Math.hypot(x-465,z+425)<85 || rects.some(q => Math.hypot(q.x-x,q.z-z)<(q.width+width)*.74)) continue
    // Protect the cross streets from occupied lots.
    if (roads.some(road=>{
      const dx=x-road.x,dz=z-road.z
      const s = -dx*Math.sin(road.yaw)-dz*Math.cos(road.yaw)
      const offset = dx*Math.cos(road.yaw)-dz*Math.sin(road.yaw)
      return Math.abs(offset)<163 && road.cross.some(c=>Math.abs(c-s)<45)
    })) continue
    rects.push({x,z,width})
    const depth = width*(.66+rng()*.54), h = 21 + (rng()**2)*84
    const col = curtain[rng()*curtain.length|0]
    g.pose(x,z,rng()<.9?0:.16)
    // Preserve the original random sequence used by every route building.
    if(nearStreet(x,z,Math.hypot(width,depth)/2+13))continue
    const n = Math.ceil(h/13)
    for (let j=0; j<n; j++) {
      const tint = j%3===2 ? 0x8e9da2:0xa1abad
      g.box(0,(j+.5)*h/n,0,width,h/n,depth,tint,houses[(i%4)+4].wall,.014,.43,houses[(i%4)+4].wall)
    }
    g.box(0,h,0,width+.55,1.9,depth+.45,col)
    g.box(width*.11,h+2.2,0,width*.52,5.2,depth*.64,col)
  }
}

// Lower level of detail for the streets branching off the main route.
function crossStreet(g, index, s, rng) {
  const road = roads[index]
  for (const offsetSign of both) for (const side of both) {
    for (let i=0; i<5; i++) {
      const w = 18.8
      const offset = sideStreetEnd-w/2-(4-i)*19
      const p = point(index,s-16.62*side,offset*offsetSign)
      const h = 10 + Math.floor(rng()*5)*6
      // +Z points into the intersection from the far kerb.
      g.pose(p.x,p.z,road.yaw+(side>0 ? PI:0))
      g.camera.add(g,w,4+h,12.2)
      const pic = houses[rng()*8|0]
      g.box(0,2,-5.99,w,4,12,0x918575,tile,0,.18,tile)
      g.box(0,4.11,-5.8,w,.41,12.69,0x645e51)
      for(let k=-1; k<=1; k++) {
        const storefront=food[Math.floor(detailNoise(g,k)*12)]
        g.panel(w*k/3,1.51,.02,w/3,3,white,storefront.shop,.49,.15)
        g.box(w*(k-.5)/3,2,.036,.31,4,.26,0x878171,tile,0,.14,tile)
        g.panel(w*k/3,3.48,.02,w/3,.91,white,sign(34+(rng()*53|0)),.62,.12)
      }
      for(let k=0;k<h;k+=11) {
        const delta = Math.min(11,h-k)
        g.box(0,4+k+delta/2,-6,w,delta,12.22,0xc8c2b7,pic.wall,.04,.25,pic.wall)
      }
      g.box(0,4+h,-6,w+.25,.39,12.4,steel)
      g.box(0,h+5.57,-6,w*.48,3.07,7,0x857a6c,tile)
      if(i===0) projectingSign(g,offsetSign*4.2,3.87,35+Math.floor(detailNoise(g,i)*38),4.4)
    }
  }
}

// A common mid-distance building for upper floors, service lanes and
// the perimeter. Each window bay spans multiple storeys at its atlas scale.
// Below the roof parapet the walls overlap the kerb, down to road level.
function cityBlock(g,rng,x,z,w,depth,h,base,glass,shops=false) {
  const col=glass ? curtain[rng()*curtain.length|0] : cladding[rng()*cladding.length|0]
  const pic=glass ? houses[4+(rng()*4|0)].wall : verandas[rng()*8|0]
  const shine=glass?.68:.18
  const bays=Math.max(2,Math.round(w/(glass?7.4:6.1)))
  const step=w/bays
  const top=h+base
  const setback=shops ? 4.18:0
  if(shops) {
    g.box(x,1.91,z-depth/2-.93,w,4.42,depth-1.86,0x464548,tile,0,.09,pic)
    for(let i=0;i<bays;i++) {
      const u=x-w/2+step*(i+.5)
      const id=rng()*12|0,store=rng()<.6 ? food[id]:houses[id]
      g.panel(u,1.53,z-1.83,step,3.06,white,store.shop,.52,.17,.61)
      g.box(u-step/2+.18,1.56,z-.18,.36,3.18,.47,col,tile,0,.16)
      g.box(u,3.53,z-.64,step,1.09,2.39,dark)
      g.panel(u,3.55,z+.57,step-.095,.96,white,store.sign,.86,.12)
      if(rng()<.35)g.box(u,2.86,z+.31,step,.15,1.99,canopies[id%canopies.length])
    }
    g.box(x,4.12,z-.24,w+.15,.28,2.32,col)
  }
  const y0=base+setback,bands=Math.max(1,Math.round((h-setback)/10.14))
  const dy=(top-y0)/bands
  for(let j=0;j<bands;j++) {
    const y=y0+dy*(j+.5)
    g.box(x,y,z-depth/2,w,dy,depth,col,null,.033,shine,pic)
    for(let i=0;i<bays;i++){
      const u=x-w/2+step*(i+.5)
      const light=detailNoise(g,u,j)
      const front=glass ? (light<.38?0x99aab0:0xb0bdc0) : (light<.31?0xbcb5a8:0xd5cbba)
      const face=!glass && light<.31 ? verandas[Math.floor(light*25)] : pic
      g.panel(u,y,z,step,dy,front,face,.023+light*.035,shine,.85)
      if(shops && !glass && j<2 && rng()<.54){
        g.box(u,y-1.44,z+.38,step-.31,.17,.85,col)
        g.box(u+step*.29,y-.94,z+.37,1.04,.78,.6,0xd2d4c8)
        g.panel(u+step*.29,y-.94,z+.69,1,.75,white,outdoorAC,.045,.15)
      }
    }
    if(shops)g.box(x,y+dy*.5,z+.13,w+.07,.18,.47,col)
  }
  if(glass && shops)for(let i=0;i<=bays;i++){
    g.box(x-w*.5+i*step,(y0+top)*.5,z+.16,.25,top-y0,.45,col,plain,0,.42)
  }
  g.box(x,top+.25,z-depth/2,w+.42,.51,depth+.51,col)
  g.box(x+w*(rng()-.5)*.37,top+1.73,z-depth*.57,w*.51,3.17,depth*.52,glass?steel:col,tile,0,.13,tile)
  if(shops && !glass){
    g.drum(x-w*.29,top+.45,z-depth*.19,1.01,2.48,0xb5b1a3,.75)
    g.drum(x-w*.29,top+2.85,z-depth*.19,1.04,.16,steel,.72)
  }
}

// Continue the detailed avenue buildings up to the new cross street.
function approachBlock(g,d,street,end,rng) {
  const {yaw,at,run}=end
  for(const side of both) {
    const a=run*(.29+.07*rng()),b=run*(.63+.08*rng())
    const edges=[0,a,b,run]
    for(let i=0;i<3;i++){
      const distance=(edges[i]+edges[i+1])*.5
      const p=at(distance,side*16.59),w=edges[i+1]-edges[i]-.13
      const face=yaw-side*PI/2
      g.pose(p.x,p.z,face)
      d.pose(p.x,p.z,face)
      if(rng()<.29 && w>14)office(g,d,rng,w,6+(rng()*7|0),false,29,false)
      else apartment(g,d,rng,w,3+(rng()*5|0),true,(u,r)=>{
        const q=at(distance-side*u,side*15.38)
        street.pot(q.x,q.z,r*.67)
      })
      const q=at(distance,13.53*side)
      street.tree(q.x,q.z,6.1+rng()*3.42,rng()*21)
      for(let j=0;j<3;j++){
        const v=at(distance+2.5+.94*j,side*14.36)
        street.park(v.x,v.z,face+PI+.24+rng()*.4,rng()*5|0,false)
      }
    }
  }
}

// Place shop fronts only on unbroken sidewalk spans. A T opens just the
// side where the incoming road meets it. Lanes have a smaller setback.
function streetFront(g,street,track,side,from,to,rng) {
  const lane=track.kind==='lane'
  const yaw=track.yaw-side*PI/2
  let start=from
  while(start<to-.01) {
    const width=to-start<(lane?23:32) ? to-start:(lane?10:14)+rng()*(lane?9:13)
    const d=start+width*.5
    const p=track.at(d,side*track.front)
    g.pose(p.x,p.z,yaw)
    const glass=!lane && rng()<.32
    const height=glass?28+rng()*35:13+rng()*(lane?9:16)
    const depth=lane?10:15
    const setback=-rng()*.52
    g.camera.add(g,width,height,depth+.7,.91)
    cityBlock(g,rng,0,setback,width+.09,depth,height,0,glass,true)
    if(width>10 && rng()<.54)projectingSign(g,width*.32,4.05,34+(rng()*53|0),2.8+rng()*1.5)
    if(width>7) {
      // Keep both walking directions clear on narrow pavements. Put the
      // bikes parallel to the kerb, next to the tree pits and lamp posts.
      const q=track.at(d,side*(track.half+(lane?.69:3.19)))
      if(!lane || rng()<.42)street.tree(q.x,q.z,(lane?4.6:6.5)+rng()*2.5,18*rng())
      else street.pot(q.x,q.z,.65)
      const pot=track.at(d-width*.37,side*(track.front-(lane?.29:1.14)))
      street.pot(pot.x,pot.z,.44+rng()*.32)
      if(width>11 && rng()<.68){
        for(let j=0;j<(lane?2:3);j++){
          const v=track.at(d+2.16+(lane?2.16:1.06)*j,side*(lane?track.half+.68:track.front-2.11))
          street.park(v.x,v.z,lane?track.yaw+rng()*.12:yaw+PI+rng()*.42,rng()*5|0,rng()<.12)
        }
      }
    }
    start+=width
  }
}

// The outermost blocks never switch off with street detail. Adjacent lots
// overlap in depth and their returns overlap at all four map corners.
function encloseCity(g,rng) {
  for(const wall of belt) {
    g.pose(wall.x,wall.z,wall.yaw)
    let left=-wall.width/2-25
    const right=wall.width/2+25
    while(left<right) {
      const w=right-left<44 ? right-left:18+rng()*20
      const h=35+Math.pow(rng(),2)*54
      const z=-rng()*10
      cityBlock(g,rng,left+w/2,z,w+.28,17+rng()*9,h,-.42,rng()<.64)
      left+=w
    }
  }
  // Short service blocks close the space behind low roofs on the inside
  // of the route. Keep the branch streets and the 101 forecourt open.
  for(const [i,r] of roads.entries()) for(const side of both) {
    const limits=[r.min,...r.cross,r.max]
    for(let k=1;k<limits.length;k++) {
      const left=limits[k-1]+39,right=limits[k]-39
      const n=Math.floor((right-left)/18)
      for(let j=0;j<n;j++){
        const w=(right-left)/n, s=left+(j+.5)*w
        const p=point(i,s,side*(40+rng()*3))
        if(Math.hypot(p.x-465,p.z+425)<90 || (i===1 && side>0 && s<520))continue
        g.pose(p.x,p.z,r.yaw-side*PI/2)
        cityBlock(g,rng,0,0,w+.08,15,16+rng()*22,-.28,rng()<.39)
      }
    }
  }
}


// Public forecourt on Songren. Recessed wings and the lower colonnade leave
// a clear sight line to the crown of 101 as the driver rounds the first turn.
function forecourt(g, d, street) {
  const marble = 0xbcb5aa, teak = 0x74503a
  g.box(0,-.05,-20,76,.14,40,0x999993)
  for (let i=-18;i<=18;i++) {
    d.box(i*2,.024,-20,.022,.01,40,0x383633)
    for (let j=0;j<5;j++) {
      d.box(i*2,.026,-1-j*8,1.98,.013,.023,0x383633)
    }
  }
  for (const side of both) {
    for (let j=0; j<4; j++) {
      const x=side*(9+j*7.8)
      const z=-2.7-(j%2)*3.5
      g.box(x,.29,z,6.1,.54,2.46,0x958e85)
      g.box(x,.59,z,6.26,.17,2.62,marble)
      g.box(x,.68,z,5.94,.07,2.33,0x43392e)
      street.tree(103+x,-463.41-z,7.25+Math.cos(x)*1.61,x)
      for (const dir of both) {
        d.box(x+dir*1.9,.39,z+1.62,1.94,.15,.63,teak)
        for (const k of both) d.box(x+dir*1.9+k*.67,.21,z+1.62,.15,.39,.57,dark)
        for (let m=-1; m<=1; m++) street.pot(103+x+dir*1.6+m*.68,-463.41-z+1.79,.68)
      }
      g.box(x,.32,z+1.26,.47,.22,.05,0xffd996,plain,1.67)
    }
    for (let j=0; j<8; j++) {
      const x=side*(7+j*4.22)
      g.box(x,3.04,-13,.66,6.04,1.79,marble,tile)
      g.box(x,1.1,-12.04,.13,1.64,.08,0xffdbad,plain,1.29)
      if (j%2===0) street.tree(103+x,-446,10.26+Math.cos(x),x)
    }
    g.box(side*21.1,6.07,-13,31.6,.58,3.3,0x868178,tile,0,.1,tile)
    g.box(side*21.1,6.38,-13,32.1,.15,3.68,teak)
    g.box(side*21.1,5.74,-11.66,31.4,.11,.09,0xffe5bd,plain,1.79)
    g.box(side*21.6,3.39,-19,31.3,6.8,3.1,0x897d6a)
    for (let j=0;j<12;j++) {
      const x=side*(6.29+j*2.7)
      g.box(x,3.07,-17.38,.14,6.12,.14,0x39403c)
      g.box(x,4.29,-17.41,2.7,.09,.076,0x989a96)
    }
    g.panel(side*21.6,3.21,-17.44,30.6,5.88,white,atrium,.32,.37)
  }
  // Angled pavilion ribs, inset glazing, and warm-lit edges.
  g.box(0,2.61,-31,75,5.21,16,dark)
  for (let i=-4;i<=4;i++) {
    g.panel(i*8.27,2.44,-22.87,8.24,4.71,white,houses[7].shop,.36,.52)
    g.box(i*8.27,4.88,-22.72,8.26,.07,.21,0xfacb85,plain,1.83)
  }
  for (let level=0; level<3; level++) {
    const w=74-level*6, y=5.18+level*8.41
    g.box(0,y+4.16,-32.4,w,8.34,16.14,0x83746a)
    for (let i=0; i<9; i++) {
      const x=(i-4)*w/9
      g.panel(x,y+4,-24.26,w/9-.18,7.91,0xc4c6c4,houses[4].wall,.08,.42)
      g.box(x-w/18,y+4,-24.2,.29,8.21,.92,marble)
    }
    g.box(0,y+8.14,-31.71,w+.55,.61,16.22,marble)
  }
  g.box(0,4.78,-7,11.4,.56,2.04,0x6b6960)
  g.box(0,4.52,-5.97,11.32,.074,.041,0xffd698,plain,1.61)
  for (const side of both) g.box(side*4.95,2.31,-7,.43,4.65,1.47,marble)
  g.box(0,4.94,-6.05,5.07,1.27,.29,0x423c32)
  g.panel(0,4.93,-5.89,4.83,1.18,white,sign(13),.57)
}

function footbridge(g) {
  const p = point(1,564)
  g.pose(p.x,p.z,roads[1].yaw)
  g.box(0,6.27,0,34,.66,3.92,0x88857c)
  g.box(0,6.01,0,34,.41,2.93,0x5f6662)
  g.box(0,9.51,0,34,.22,4.12,0x737c75)
  g.box(0,6.77,0,34,.39,3.62,0x415454)
  for (const s of both) {
    g.box(0,6.98,s*1.82,34,.064,.085,0xffd294,plain,1.31)
    g.box(0,7.76,s*1.78,34,.1,.09,steel)
    g.box(0,9.34,s*1.95,34,.065,.094,0xffedcf,plain,1.54)
    g.box(s*14.71,3.13,0,.83,6.26,2.71,0xb3aea5,tile,0,.1,tile)
    g.box(s*14.71,.49,0,.96,.98,2.88,0x5b5c55)
    g.box(s*14.71,5.71,0,1.21,.61,3.16,0x73776e)
    g.box(s*14.26,3.13,0,.1,3.76,.21,0xfdd291,plain,1.42)
    for (let i=-8; i<=8; i++) {
      g.box(i*2,8.12,s*1.8,.115,2.62,.12,steel)
      if (s===1) g.box(i*2,9.39,0,.12,.19,4.14,steel)
    }
  }
}

// Each detail index group covers sixteen metres of arcade. Keeping the
// order contiguous lets the active span move without uploading new vertices
// or splitting one block into dozens of separate draw calls.
function arcadeSpans(geometry, road) {
  const axis=Math.abs(Math.sin(road.yaw))>.5 ? 'x':'z'
  const pos=geometry.attributes.position
  const src=geometry.index.array
  const chunks=new Map()
  for(let i=0;i<src.length;i+=6) {
    const j=src[i]
    const cell=Math.floor((axis==='x' ? pos.getX(j):pos.getZ(j))/16)
    if(!chunks.has(cell)) chunks.set(cell,[])
    const chunk=chunks.get(cell)
    for(let k=0;k<6;k++) chunk.push(src[i+k])
  }
  const spans=[]
  let cursor=0
  for(const n of [...chunks.keys()].sort((a,b)=>a-b)) {
    const part=chunks.get(n)
    src.set(part,cursor)
    spans.push({start:cursor,end:cursor+part.length,mid:n*16+8})
    cursor+=part.length
  }
  return p=>{
    let start=cursor,end=0
    for(const span of spans) {
      if(Math.abs(span.mid-p[axis])>68) continue
      start=Math.min(start,span.start)
      end=span.end
    }
    geometry.setDrawRange(start,Math.max(0,end-start))
  }
}

export function createCity(scene) {
  const loader = new T.TextureLoader()
  function texture(file, ext='webp', repeat=false, color=true) {
    const map = loader.load('./city/'+file+'.'+ext)
    if (color) map.colorSpace=T.SRGBColorSpace
    if (repeat) map.wrapS=map.wrapT=T.RepeatWrapping
    map.anisotropy=repeat ? 2:8
    return map
  }
  const layers = {
    tenement:texture('apartments'), stalls:texture('shops'), shops:texture('shops2'),
    concrete:texture('concrete-color','jpg',true), weather:texture('weather','jpg',true,false),
  }
  const mat = masonry(texture('facades'),layers)
  const glass101 = masonry(mat.map,layers,true)
  const street = streetscape(scene,texture('camphor'),texture('camphor-diff','webp',true),texture('leaf'))
  const sectors = []
  const camera=createStreetCamera()
  function publish(g, label, radius, shadows=true, material=mat, detailRoad=null) {
    if (!g.i.length) return
    const mesh = g.mesh(material,label,shadows)
    scene.add(mesh)
    if (radius!==Infinity) {
      const box = new T.Box3().setFromBufferAttribute(mesh.geometry.attributes.position)
      sectors.push({mesh,box,radius,shadows,span:detailRoad && arcadeSpans(mesh.geometry,detailRoad)})
    }
  }
  let seed=2507
  const rng = ()=> (seed = Math.imul(1664525,seed) + 1013904223 >>> 0) / 4294967296
  const tower = new Sector()
  taipei101(tower)
  for (let i=1;i<tower.p.length;i+=3) tower.p[i]*=.926
  publish(tower,'台北 101',Infinity,true,glass101)
  const distant = new Sector()
  skyline(distant,rng)
  publish(distant,'遠景',Infinity,false)
  const bridge = new Sector()
  footbridge(bridge)
  publish(bridge,'信義商圈空橋',390)
  for (const [idx,road] of roads.entries()) {
    const stations = stops.filter(stop => stop.road===idx)
    for (const s of road.cross) {
      if (s===0 || (idx<2 && s===road.end)) continue
      const lanes = new Sector(camera)
      crossStreet(lanes,idx,s,rng)
      publish(lanes,'街口 '+idx+'/'+s,280,false)
    }
    const edges = [road.min,...road.cross,road.max]
    for (let block=1; block<edges.length; block++) {
      const start = edges[block-1]+(block===1?0:16.86)
      const end = edges[block]-(block===edges.length-1?0:16.86)
      // At elbows one avenue provides the corner buildings for both.
      const lo = start + (idx===1 && edges[block-1]===0 ? 20:0)
      const hi = end - (idx===1 && edges[block]===600 ? 20:0)
      const g = new Sector(camera), d = new Sector()
      for (const side of both) {
        const yaw = road.yaw-side*PI/2
        const place = (s, dist=16.59) => {
          const p = point(idx,s,side*dist)
          g.pose(p.x,p.z,yaw)
          d.pose(p.x,p.z,yaw)
        }
        const isSquare = s => idx===1 && side>0 && s>90 && s<515
        const isMall = s => (idx===1 && s>143 && s<560) ||
          (idx===2 && side>0 && s>75 && s<330) || (idx===0 && side>0 && s>232 && s<355)
        const isMetro = s => side>0 && ((idx===0 && (Math.abs(s-27)<8 || Math.abs(s-320)<8))
          || (idx===2 && Math.abs(s-484)<8))
        let from=lo
        if (idx===1 && side===1 && block===2) {
          place((lo+65)/2)
          office(g,d,rng,65-lo-.12,6,true,54,true)
          place(103)
          forecourt(g,d,street)
          from=141
        }
        while (from < hi-3) {
          const mall = isMall(from+10)
          const tall = mall || rng() < (idx===1 ? .66 : .28)
          const slot = tall ? (mall ? 34:21)+rng()*11 : 11+rng()*8
          const size = hi-from < slot+9 ? hi-from : slot
          const s=from+size*.5, w=size-.16
          place(s)
          if (tall) {
            const name = idx===1 && side>0 && s>417 && s<516 ? 26 :
              idx===1 ? (s<317 ? 54:53) : (idx===0 ? 30:29)
            const height = isSquare(s) ? 4 : 6 + Math.floor(rng()*(mall?14:10))
            office(g,d,rng,w,height,mall,name,isSquare(s) && mall)
          } else {
            const floors = rng()<.58 ? 3: 4+(rng()*3|0)
            apartment(g,d,rng,w,floors,side===-1 || rng()<.58,(x,r)=>{
              const pt = point(idx,s-side*x,side*15.69)
              if(!isMetro(s-side*x)) street.pot(pt.x,pt.z,r*.74)
            },x=>{
              const pt=point(idx,s-side*x,side*16.96)
              street.park(pt.x,pt.z,yaw+PI+.58,Math.floor(detailNoise(g,x,8)*7),false)
            })
          }
          from+=size
        }
        let docked = false
        for(let s=lo+4.6; s<hi-2; s+=10.8+rng()*4.8) {
          if (isMetro(s) || (idx===1 && Math.abs(s-564)<6) ||
            (side>0 && stations.some(st=>Math.abs(s-st.s)<14))) continue
          const p = point(idx,s,side*13.65)
          const isBikes = !docked && ((idx===0 && s>32 && s<98) || rng()<.13)
          if (!isBikes) {
            const height = (idx===1 ? 7.4:5.45)+rng()*3.15
            street.tree(p.x,p.z,height,rng()*24)
            place(s,13.65)
            d.box(0,.04,0,1.4,.082,1.2,0x645f51)
            d.box(0,.092,0,1.21,.042,1.06,0x393c2d)
          }
          if (s+7>hi || (!isBikes && rng()<.51) || isMetro(s+5) ||
            (side>0 && stations.some(st=>Math.abs(s+5-st.s)<14))) continue
          if (isBikes) {
            docked=true
            place(s,14.6)
            d.box(0,1.18,0,.55,2.36,.44,0xe6a126)
            d.box(0,1.45,.23,.4,.5,.044,0x313c42)
            d.panel(0,2.12,.264,.48,.2,white,sign(102),.78)
          }
          const n = isBikes ? 6:3+Math.floor(rng()*4)
          for(let i=0; i<n; i++) {
            const along = s+1.45+i*.906
            if (isBikes) {
              place(along,14.91)
              d.box(0,.43,0,.24,.86,.32,0xe7e1cc)
              d.box(0,.79,0,.26,.17,.36,0xffa824)
              if(rng()<.29) continue
            }
            const v = point(idx,along,side*(isBikes ? 14.19:14.36+rng()*.29))
            street.park(v.x,v.z,yaw+(isBikes ? 0: PI+.14+rng()*.29),rng()*5|0,isBikes)
          }
        }
        if (side>0 && idx!==1) {
          for (const st of stations) {
            const s = st.s+(idx===0 && st.s===10?17:19)
            if (s<lo || s>hi) continue
            place(s,15.59)
            metro(g,d,idx===0 && st.s===301)
          }
        }
      }
      publish(g,road.zh+' '+block,408)
      publish(d,'騎樓 '+idx+'/'+block,76,false,mat,road)
    }
  }
  // Generate only after the route, from an independent seed.
  seed=81021
  const beltMesh=new Sector()
  encloseCity(beltMesh,rng)
  publish(beltMesh,'外圍街廓',Infinity,false)
  for(const [index,end] of perimeter.entries()) {
    if(end.run<1)continue
    const g=new Sector(camera),d=new Sector()
    approachBlock(g,d,street,end,rng)
    publish(g,'街尾 '+index,540)
    publish(d,'街尾騎樓 '+index,88,false,mat,end)
  }
  for(const [index,track] of links.entries())for(const side of both) {
    for(const [a,b] of runs(track,side,'front')) {
      const count=Math.ceil((b-a)/210)
      for(let k=0;k<count;k++){
        const g=new Sector(camera)
        streetFront(g,street,track,side,a+k*(b-a)/count,a+(k+1)*(b-a)/count,rng)
        publish(g,'街廓 '+index+'/'+side+'/'+a+'/'+k,630)
      }
    }
  }
  street.finish()
  let x=Infinity,z=Infinity,lastLow
  function update(p,low=false) {
    if (lastLow===low && (p.x-x)**2+(p.z-z)**2<6.25) return
    lastLow=low
    x=p.x
    z=p.z
    for (const {mesh,box,radius,shadows,span} of sectors) {
      const distance = box.distanceToPoint(p)
      mesh.visible = distance<(low?Math.min(radius,290):radius)
      mesh.castShadow = shadows && distance<110
      if (mesh.visible && span) span(p)
    }
    street.update(p,low)
  }
  update(new T.Vector3(8,2,95))
  return { update, facadeMap: mat.map, retract:camera.retract }
}
