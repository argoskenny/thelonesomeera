import * as T from 'three'
import { surface, dataMap, metricUV } from './surfaces.js'

// The shared QingTian mask stores fine grain, water runs and broad stains.
// Work in metres on each wall rather than stretching a stain across a lot.
function exposure(shader, finish) {
  const sheet=finish==='zinc'
  shader.uniforms.drips={value:dataMap('buildings/weather.jpg')}
  shader.vertexShader='varying vec3 patinaUv;\n'+shader.vertexShader.replace('#include <uv_vertex>',`
    #include <uv_vertex>
    #ifdef USE_INSTANCING
      vec3 dimension=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      vec3 local=position*dimension;
      vec2 wallCoord=abs(normal.x)>.7?local.zy:(abs(normal.y)>.7?local.zx:local.xy);
      vec2 offset=fract(instanceMatrix[3].xz*vec2(.247,.613));
      patinaUv=vec3(wallCoord*vec2(.21,.145)+offset,(.5-position.y)*dimension.y);
      ${sheet?'patinaUv.z=wallCoord.x;':''}
    #else
      patinaUv=vec3((position.xz+vec2(position.y*.17,position.y*.4))*.32,0.);
    #endif
  `)
  shader.fragmentShader='varying vec3 patinaUv; uniform sampler2D drips;\n'+shader.fragmentShader
    .replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      vec3 spots=texture2D(drips,patinaUv.xy).rgb;
      float trail=smoothstep(.26,.91,spots.g*.81+spots.b*.35);
      ${sheet?`
        // Resolve the rolled ridges with a footprint cutoff at distance.
        float t=patinaUv.z*8.2;
        float detail=1.-smoothstep(.18,.62,fwidth(t));
        float corrugation=sin(6.283185*t)*detail;
        normal=normalize(normal+tbn[0]*corrugation*.59);
        float rust=smoothstep(.57,.88,spots.r*.34+spots.g*.66);
        diffuseColor.rgb*=mix(vec3(.94+.09*corrugation),vec3(.82,.38,.21),rust);
        roughnessFactor=clamp(.38+rust*.45+spots.r*.17,.39,.87);
      `:`
        float pool=exp(-max(patinaUv.z,0.)*2.3);
        diffuseColor.rgb*=mix(vec3(1.13),vec3(.49,.44,.34),
          min(1.,trail*(.69+pool*.49)+.26*spots.b+pool*.11));
        roughnessFactor=clamp(.42+.38*roughnessFactor+.21*trail,.38,1.);
      `}
    `)
}

export function housingMaterials(cladding,concrete) {
  const tileUV=cladding.onBeforeCompile
  cladding.onBeforeCompile=shader=>{tileUV(shader);exposure(shader,'tiles')}
  const plaster=new T.MeshStandardMaterial({map:concrete,roughness:.88,...surface('concrete',.48)})
  const zinc=new T.MeshStandardMaterial({metalness:.36,roughness:.52,...surface('metal',.21)})
  for(const [mat,name] of [[plaster,'plaster'],[zinc,'zinc']]){
    mat.customProgramCacheKey=()=>'housing-'+name
    mat.onBeforeCompile=shader=>{
      metricUV(shader,.34)
      exposure(shader,name)
    }
  }
  return {plaster,zinc}
}

// A separate highlight lobe for glass inside an aluminium return. Keep
// opaque masonry and projecting grilles out of the window reflection.
export function glazing(material) {
  material.customProgramCacheKey=()=>'apartment-window'
  material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      float lightness=dot(diffuseColor.rgb,vec3(.21,.68,.11));
      float glazing=1.-smoothstep(.025,.16,lightness);
      roughnessFactor=mix(.73,.196,glazing);
      metalnessFactor+=.19*glazing;
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.75,.92,1.03),glazing);
    `)
  }
  return material
}

const disc=new T.CylinderGeometry(.5,.5,1,20).rotateZ(Math.PI/2)
const hoop=new T.TorusGeometry(.5,.019,4,22).rotateY(Math.PI/2)
const fin=new T.BoxGeometry()
const steel=0xb4b6b0, black=0x363d3b
const sides=[-1,1]

export function condenser(m,detail,at,box,h,z) {
  const ledge=(x,y,d,w,a,b,tint,shape=fin,pitch=0)=>box(x,y,d,w,a,b,tint,m.paint,true,0,pitch,shape)
  box(-.357,h,z,.51,.627,1.02,0xc7c6b8)
  ledge(-.618,h,z-.134,.041,.52,.52,black,disc)
  for(let j=0;j<3;j++)ledge(-.646,h,z-.134,.061,.46,.05,0x687370,fin,j*Math.PI/3)
  ledge(-.688,h,z-.134,.066,.128,.128,0x959a91,disc)
  for(const d of [.354,.524])ledge(-.69,h,z-.134,d,d,d,steel,hoop)
  for(let j=-2;j<=2;j++)ledge(-.696,h+j*.082,z-.134,.017,.013,.497-j*j*.029,steel)
  ledge(-.628,h+.172,z+.308,.041,.071,.184,0x627c8d)
  for(const k of sides){
    ledge(-.354,h-.347,z+.36*k,.622,.054,.061,steel)
    detail.beam(at(-.526,h-.357,z+.36*k),at(-.09,h-.647,z+.36*k),.041,.036,steel,m.paint,false,false)
  }
  detail.beam(at(-.327,h,z+.514),at(-.149,h+.392,z+.562),.055,.055,0xada898,m.paint,true,false)
}

// Projecting iron window guards, drip caps and aluminium sliding sashes.
// Leave room for the exposed balcony where the house has one.
export function windowBay(m,detail,at,box,y,width,style,balcony,index) {
  const half=width*.5-.334
  const tint=[0x848e8e,0xc2beb0,0x5b615c,0x998677][style%4]
  const guard=!balcony && (style+index)%3!==1
  const offset=guard?.437:.234
  const horizontal=(x,h,w,d,t)=>box(x,y+h,0,w,d,2*half,t,m.paint,true)
  horizontal(-.169,.745,.353,.108,tint)
  horizontal(-.128,2.688,.227,.117,tint)
  const panes=width>9?3:2
  for(let i=0;i<=panes;i++) {
    const z=half*(2*i/panes-1)
    box(-.111,y+1.722,z,.132,1.93,.091,tint,m.paint,true)
    box(-.181,y+1.722,z,.032,1.934,.034,0xe0dac6,m.paint,true)
    if(i<panes)box(-.084,y+1.722,z+half/panes,.062,1.907,.042,steel,m.paint,true)
  }
  if(guard){
    for(const h of [.799,1.05,2.29,2.644])horizontal(-offset,h,.051,.041,tint)
    for(const k of sides)for(const h of [.803,2.645])
      box(-offset/2,y+h,k*half,offset,.052,.045,tint,m.paint,true)
    const n=Math.floor(half*9)
    for(let i=0;i<=n;i++){
      const z=half*(i/n*2-1)
      box(-offset,y+1.72,z,.024,1.847,.023,tint,m.paint,true)
    }
  }
  if(!balcony && (style%3===0||style===8)) {
    const canopy=[0x477a71,0x687e83,0x40615b,0x824d3b][style%4]
    box(-.463,y+2.736,0,.98,.07,2*half+.19,canopy,m.zinc,false,.188)
    horizontal(-.95,2.598,.071,.107,canopy)
    for(const k of sides)detail.beam(at(-.872,y+2.609,k*half*.91),at(-.103,y+2.11,k*half*.91),.042,.042,steel,m.paint,false,false)
  }
}

export function laundry(m,detail,at,box,y,width,r) {
  const center=-.173*width
  for(const k of sides)detail.beam(at(-.58,y+3.09,center+k*1.268),at(-.58,y+2.314,center+k*1.268),.027,.027,steel,m.paint,false,false)
  box(-.58,y+2.331,center,.042,.045,2.78,steel,m.paint,true)
  for(let i=0;i<3;i++){
    const z=center-.697+i*.702
    const colour=[0xa8b1ad,0xd3d2bf,0x667f96,0x80534a,0x9f8664,0x465665][Math.floor(r()*6)]
    const length=.49+.47*r()
    // Pleats run down from the pole. Separate cloth strips catch the
    // light at different angles even when viewed from the passing cab.
    const point=(n,t)=>at(-.589+.034*Math.sin(n*1.56)-t*.082,y+2.329-length*t+.015*Math.sin(2*n)*t,z+(n-4)*(.058+t*.009))
    for(let k=0;k<8;k++)detail.face(m.linen,point(k,1),point(k+1,1),point(k+1,0),point(k,0),colour,.15,1)
    for(const k of sides)box(-.593,y+2.33,z+k*.171,.069,.101,.031,steel,m.paint,true)
  }
}
