// Hand-painted architectural tiles. Texture-array layers keep the masonry,
// roof and window repeats seamless all the way down their mip chains.
import {softenBoundary} from './shadows.js'
import * as T from 'three'

export function randomStream(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

export const IRON = 0, BAYS = 1, MILL = 2, ABBEY = 3, MASONRY = 4,
  BOILER = 5, SLATE = 6, DIAL = 7, BELFRY = 8, LIGHT = 9, BANNER = 10

function paintDistrict() {
  const r = randomStream(1729), size = 768, depth = 12
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const c = canvas.getContext('2d', { willReadFrequently: true })
  const data = new Uint8Array(size * size * 4 * depth)
  function rect(x,y,w,h,fill) { c.fillStyle = fill; c.fillRect(x,y,w,h) }
  function grad(x,y,u,v,...stops) {
    const g = c.createLinearGradient(x,y,u,v)
    stops.forEach((color,i) => g.addColorStop(i/(stops.length-1),color))
    return g
  }
  const tone = (v,a=1) => 'rgba('+v+','+v+','+v+','+a+')'
  function circle(x,y,r,fill,outline,line=1) {
    c.beginPath(); c.arc(x,y,r,0,2*Math.PI)
    if (fill) { c.fillStyle=fill; c.fill() }
    if (outline) { c.lineWidth=line; c.strokeStyle=outline; c.stroke() }
  }
  function rivet(x,y,s=3) {
    circle(x,y+s*.45,s*1.35,'#15171999')
    circle(x,y,s,'#696966')
    circle(x-s*.16,y-s*.45,s*.58,'#dfd5ae')
  }
  function brick(tower) {
    rect(0,0,size,size,tower ? '#5e5753' : '#665248')
    const w = tower ? 64 : 32, h = tower ? 32 : 12
    for(let i=0; i<size/h; i++) for(let j=-1;j<size/w;j++){
      let x=(j+(i%2)*.5)*w, y=i*h
      const v = r()*38|0
      rect(x+1,y+1,w-1,h-1,tower ? 'rgb('+(135+v)+','+(120+v)+','+(98+v)+')' : 'rgb('+(108+v)+','+(58+v)+','+(42+v)+')')
      rect(x+1,y+1,w-1,1.3,'#ffe8c039')
      rect(x+1,y+h-2,w-1,2,'#0c080834')
      if(r()>.65) rect(x+1,y+1,w*r(),h*.8,'#29191417')
    }
  }
  function ledge(x,y,w,h) {
    rect(x-2,y+1,w+4,h*2.4,grad(x,y+h*.6,x,y+h*2.4,'#170e095e','#0d070500'))
    rect(x,y,w,h,grad(x,y,x,y+h,'#e4d1aa','#a19380','#635443','#9b8e74','#2d2020'))
    for(let i=0;i<w;i+=45) rect(x+i,y,1,h,'#301d1866')
  }
  function arch(x,y,w,h,r) {
    c.beginPath()
    c.moveTo(x,y+h); c.lineTo(x,y+r)
    if(r) c.ellipse(x+w/2,y+r,w*.5,r,0,Math.PI,Math.PI*2)
    else c.lineTo(x+w,y)
    c.lineTo(x+w,y+h); c.closePath()
  }
  function glazing(x,y,w,h,type,lit) {
    const factory = type===MILL, belfry=type===BELFRY
    const a = type===BAYS || belfry ? w*.5 : factory ? 18 : 0
    arch(x,y,w,h,a)
    c.strokeStyle='#21171391'; c.lineWidth=26; c.stroke()
    c.strokeStyle=factory ? '#6b4831' : '#ac9677'; c.lineWidth=20; c.stroke()
    if (a>20) {
      c.save()
      c.translate(x+w/2,y+a)
      for(let i=0;i<=12;i++) {
        rect(-1,-a-11,2,12,'#3c2927')
        if(i===6) rect(-7,-a-19,14,24,'#c8b391')
        c.rotate(Math.PI/12)
      }
      c.restore()
    }
    c.strokeStyle='#201d1c'; c.lineWidth=9; c.stroke()
    c.save(); c.clip()
    const bright = lit>.82 || belfry
    const light = lit>.52 || belfry
    const glazing = bright ? ['#f57928','#fffcc2','#ea6517'] :
      light ? ['#b84a1d','#fda951','#d66226'] :
      lit<.3 ? ['#617882','#2a3c48','#0d171c'] : ['#36383b','#142027','#0d1218']
    rect(x,y,w,h,grad(x,y,x+w*.15,y+h,...glazing))
    const nx=factory ? 9 : belfry ? 3 : 4
    const ny=factory ? 8 : belfry ? 7 : 5
    for(let j=0;j<ny;j++) for(let i=0;i<nx;i++) {
      const u=x+i*w/nx, v=y+j*h/ny
      if(r()<.12) rect(u,v,w/nx,h/ny,r()>.65 ? '#101116bc' : '#ffbe6d47')
      else rect(u,v,w/nx,h/ny,tone(10,.07*r()))
      rect(u,v,w/nx,h/ny*.1,'#130d0d44')
    }
    if(light) {
      for(let k=0;k<4;k++) {
        const sy = h*(.05+r()*.29)
        rect(x+r()*w, y+h-sy, 4+r()*12,sy,'#240d0590')
      }
    }
    rect(x,y,w,h,grad(x,y,x+w,y,'#0a080aa1','#0e060800','#0e060800','#0e060800','#0a080a79'))
    for(let i=1;i<nx;i++) rect(x+i*w/nx-1,y,i*2===nx?5:2,h,'#120f11')
    for(let j=1;j<ny;j++) rect(x,y+j*h/ny,w,j===2||j*2===ny ? 4 : 2,'#120f11')
    if(a) rect(x,y+a,w,4,'#21191a')
    c.restore()
    if(light){
      const g=c.createRadialGradient(x+w*.5,y+h*.5,0,x+w*.5,y+h*.5,w*.95)
      g.addColorStop(0,'#ffb62d26');g.addColorStop(1,'#ed591600')
      rect(x-w*.5,y+h*.5-w,w*2,w*2,g)
    }
    ledge(x-15,y+h+4,w+30,12)
  }

  function frontage(type) {
    const mill=type===MILL, bell=type===BELFRY, abbey=type===ABBEY
    brick(abbey||bell)
    const cols=mill ? 3 : bell ? 5 : 4, rows=mill ? 2 : bell ? 1 : 3
    const u=size/cols, v=size/rows
    for(let i=0;i<cols;i++) {
      for(let j=0;j<rows;j++) {
        const pad = mill ? 27 : bell ? 46 : abbey ? 44 : 35
        const x=i*u+pad, y=j*v+v*.17, w=u-pad*2, h=v*.69
        glazing(x,y,w,h,type,r())
        if(abbey) ledge(x-13,y-19,w+26,13)
        rect(x-12,y+h+20,w+24,v*.19,grad(0,y+h+13,0,y+h+60,'#1609037e','#26090900'))
      }
      const x=i*u
      rect(x,0,43,size,grad(x,0,x+43,0,'#0e1012ce','#0f111200'))
      if(mill) {
        rect(x,0,12,size,grad(x,0,x+12,0,'#d0a16d','#493026','#6f3927','#210e0c'))
        for(let y=12;y<size;y+=32) rivet(x+6,y,2.4)
      }
      if(abbey||bell) {
        const ww=bell?28:16
        rect(x,0,ww,size,grad(x,0,x+ww,0,'#3d3329','#926e55','#cab494','#835c46','#25160f'))
        for(let y=0;y<size;y+=48) rect(x,y,ww,2,'#29151177')
      }
    }
    for(let j=0;j<rows;j++) {
      if(mill||abbey||bell) ledge(0,j*v,size,mill?14:21)
      else rect(0,j*v,size,8,'#492e25')
    }
  }
  function iron(tank) {
    rect(0,0,size,size,tank?'#b09f8c':'#dddddb')
    for(let j=0;j<4;j++) for(let i=0;i<3;i++) {
      const x=i*256,y=j*192
      rect(x,y,256,192,tone(28,r()*.12))
      if(!tank) continue
      rect(x,y,3,192,'#3c2a24')
      rect(x+3,y,2,192,'#e7ce9d')
      rect(x,y+7,256,12,'#39201871')
      rect(x,y,256,9,'#967e68')
      rect(x,y+1,256,2,'#dbc19e')
      for(let k=0;k<8;k++) rivet(x+k*32+10,y+5)
      for(let k=1;k<6;k++) rivet(x+8,y+k*32)
    }
    for(let i=0;i<180;i++) {
      let x=r()*size,y=r()*size,w=r()*96
      rect(x,y,w,1,r()<.5?'#ffffff34':'#3f180c24')
    }
  }
  function slate() {
    rect(0,0,size,size,'#0e1f29')
    for(let j=0;j<24;j++) for(let i=-1;i<16;i++) {
      const x=i*48+24*(j%2),y=j*32
      rect(x+1,y,46,30,grad(x,y,x,y+30,'#253642','#60757e','#506470'))
      rect(x+1,y,46,30,tone(8,r()*.27))
      rect(x+1,y+28,46,2,'#f4ceae3c')
    }
    for(let i=0;i<6;i++) {
      let x=i*128
      rect(x,0,19,size,'#1f180f49')
      rect(x,0,10,size,grad(x,0,x+10,0,'#8f5937','#cea270','#6d442b','#2e221c'))
    }
  }
  function dial() {
    c.save(); c.translate(384,384)
    const g=c.createRadialGradient(0,0,0,0,0,386)
    g.addColorStop(0,'#ffeea9'); g.addColorStop(.75,'#ffcf77'); g.addColorStop(1,'#ee7926')
    rect(-384,-384,768,768,'#221619')
    circle(0,0,381,g)
    const ink='#26191a'
    for(const R of [371,348,338,256,245,216,183,52,26]) circle(0,0,R,null,ink,R===256?10:5)
    for(let i=0;i<60;i++) {
      rect(-3,-371,6,i%5===0?34:22,ink)
      rect(-1.1,-242,2.2,26,ink)
      c.rotate(Math.PI/30)
    }
    c.font='bold 68px Georgia, serif'; c.textAlign='center'
    for(const symbol of ['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI']) {
      c.fillStyle=ink
      c.fillText(symbol,0,-275)
      rect(-2,-256,4,228,ink)
      c.rotate(Math.PI/12)
      circle(0,-130,52,null,ink,7)
      circle(0,-199,12,ink)
      rect(-3,-105,6,77,ink)
      c.rotate(Math.PI/12)
    }
    circle(0,0,47,ink);circle(0,0,26,'#916139');circle(0,0,16,ink)
    c.restore()
  }
  function standard() {
    rect(0,0,768,768,grad(0,0,768,0,'#610c13','#97221e','#681920','#a52d1a','#5b1319'))
    c.save();c.translate(384,320)
    const gilt='#e8b962'
    for(let d of [-365,-332,324,357]) rect(d,-320,8,768,gilt)
    for(let i=0;i<24;i++){ rect(-12,-220,24,36,gilt);c.rotate(Math.PI/12) }
    circle(0,0,180,null,gilt,28)
    for(let i=0;i<8;i++){ rect(-8,-174,16,174,gilt);c.rotate(Math.PI/4) }
    circle(0,0,64,'#791618',gilt,18)
    circle(0,0,24,gilt)
    for(let side of [-1,1]) {
      c.save();c.scale(side,1)
      for(let i=0;i<4;i++){
        c.beginPath(); c.moveTo(0,165+i*44);c.lineTo(284,36+i*40);c.lineTo(252,84+i*40);c.lineTo(0,190+i*44);c.fillStyle=gilt;c.fill()
      }
      c.restore()
    }
    c.restore()
  }

  for(let layer=0;layer<depth-1;layer++) {
    if(layer===IRON||layer===BOILER) iron(layer===BOILER)
    else if(layer===MASONRY) brick(false)
    else if(layer===SLATE) slate()
    else if(layer===DIAL) dial()
    else if(layer===LIGHT) rect(0,0,size,size,'#ffffff')
    else if(layer===BANNER) standard()
    else frontage(layer)
    if(layer!==LIGHT && layer!==DIAL) {
      // Eroded surfaces and rain tracks.
      for(let j=0;j<420;j++) {
        const x=r()*size,y=r()*size,h=r()*470,w=r()*16
        rect(x,y,w,h,grad(x,y,x,y+h,'#10090910','#10090900'))
      }
      for(let j=0;j<1500;j++) rect(r()*size,r()*size,1,r()*115,'#ffe9bb13')
    }
    const rgba=c.getImageData(0,0,size,size).data
    const emit=layer===BAYS||layer===MILL||layer===ABBEY||layer===BELFRY||layer===DIAL
    if(layer!==LIGHT) for(let k=0;k<rgba.length;k+=4) {
      const dirt=(r()-.55)*22
      rgba[k+3]=emit && (layer===DIAL || rgba[k]-rgba[k+2]>72) ? (rgba[k]-174)*3.15 : 0
      rgba[k]+=dirt; rgba[k+1]+=dirt;rgba[k+2]+=dirt
    }
    data.set(rgba,size*size*layer*4)
  }
  // Periodic, multi-scale tarnish mask. One lookup carries three independent
  // frequencies for metal roughness, soot and streaking respectively.
  const n=depth-1
  for(let k=0;k<3;k++) {
    const freq=[8,37,113][k], row=[8,23,12][k],field=new Float32Array(freq*row)
    for(let j=0;j<field.length;j++)field[j]=r()
    for(let y=0;y<size;y++) {
      const v=y/size*row,b=v|0,A=b*freq,B=(b+1)%row*freq
      const s=(v-b)*(v-b)*(3-2*(v-b))
      for(let x=0;x<size;x++) {
        const u=x/size*freq,a=u|0,h=(a+1)%freq
        const t=(u-a)*(u-a)*(3-2*(u-a))
        const lo=field[A+a]*(1-t)+field[A+h]*t,hi=field[B+a]*(1-t)+field[B+h]*t
        data[4*(n*size*size+y*size+x)+k]=Math.sqrt(lo*(1-s)+hi*s)*255
      }
    }
  }
  const tiles=new T.DataArrayTexture(data,size,size,depth)
  tiles.name='Meridian • wet masonry, gas lamps, blackened copper'
  tiles.colorSpace=T.SRGBColorSpace
  tiles.wrapS=tiles.wrapT=T.RepeatWrapping
  tiles.magFilter=T.LinearFilter
  tiles.minFilter=T.LinearMipmapLinearFilter
  tiles.generateMipmaps=true
  tiles.anisotropy=4
  tiles.needsUpdate=true
  return tiles
}

export function districtMaterial() {
  const tiles=paintDistrict()
  const mat=new T.MeshStandardMaterial({vertexColors:true})
  mat.name='Meridian • old town'
  mat.onBeforeCompile = shader => {
    softenBoundary(shader)
    shader.uniforms.uCityTiles={value:tiles}
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec3 patina;
        varying vec3 vTile;
        varying vec3 vSurface;
        varying vec3 vDistrict;`)
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        vDistrict=(modelMatrix*vec4(position,1.)).xyz;
        vTile=vec3(uv.x,1.0-uv.y,patina.x);
        vSurface=vec3(patina.y/255.,patina.z/16.,clamp((vDistrict.y+47.)*.024, .1, 1.));`)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>',`#include <common>
        uniform highp sampler2DArray uCityTiles;
        varying vec3 vTile;
        varying vec3 vSurface;
        varying vec3 vDistrict;`)
      .replace('#include <map_fragment>',`
        vec4 city = texture(uCityTiles, vTile);
        vec2 sootUV=vec2(vDistrict.x+vDistrict.z,vDistrict.y+.14*vDistrict.x)/13.;
        vec3 soot=texture(uCityTiles,vec3(sootUV,11.)).rgb;
        float stain=dot(soot,vec3(.43,.28,.38));
        float old=1.-smoothstep(.19,.84,stain);
        float district=max(smoothstep(14.,25.,abs(vDistrict.x)),1.-smoothstep(-23.,-13.,vDistrict.y));
        diffuseColor.rgb *= city.rgb * vSurface.z * (1.06-.55*old*mix(.41,1.,district));
        float lamplight=1.;
        if(vTile.z>.5 && vTile.z<3.5){
          vec2 panels=vTile.z>1.5 && vTile.z<2.5?vec2(3.,2.):vec2(4.,3.);
          vec3 cell=fract(vec3(floor(vTile.xy*panels),dot(vColor.rgb,vec3(4.,16.,26.)))*.1031);
          cell+=dot(cell,cell.yzx+33.33);
          float warmth=fract((cell.x+cell.y)*cell.z);
          lamplight=mix(.03,1.01,smoothstep(.23,.72,warmth));
          city.rgb*=mix(vec3(.06,.15,.21),vec3(1.),lamplight);
          diffuseColor.rgb*=mix(1.,.13+.87*lamplight,city.a);
        }
        totalEmissiveRadiance += city.rgb * city.a * vSurface.y * lamplight * mix(0.28, 1., vSurface.z) * mix(vec3(1.), vColor.rgb, step(8.5,vTile.z));`)
      .replace('#include <roughnessmap_fragment>',`float roughnessFactor=clamp(.78-.51*vSurface.x-.19*city.g+.22*old,.19,.94);`)
      .replace('#include <metalnessmap_fragment>',`float metalnessFactor=vSurface.x;`)
      .replace('#include <opaque_fragment>',`
        vec3 industrial=outgoingLight-totalEmissiveRadiance;
        float cold=1.-smoothstep(.05,.68,dot(industrial,vec3(.25,.65,.10)));
        float heightLight=smoothstep(-47.,-4.,vDistrict.y);
        industrial*=mix(vec3(1.),vec3(.61,1.08,1.43),cold*district);
        industrial*=mix(.07,1.,heightLight);
        outgoingLight=industrial+totalEmissiveRadiance;
        #include <opaque_fragment>`)
      .replace('#include <fog_fragment>',`
        #include <fog_fragment>
        #ifdef USE_FOG
          // The blue fog in the chasm grows denser towards street level.
          float abyss=1.-smoothstep(-69.,-7.,vDistrict.y);
          float thick=abyss*(1.-smoothstep(92.,255.,vFogDepth));
          gl_FragColor.rgb=mix(gl_FragColor.rgb,linearToOutputTexel(vec4(.006,.022,.031,1.)).rgb,thick*.975);
          // Smog above the roofs catches the last orange light of day.
          float high=smoothstep(.027,.31,(vDistrict.y-cameraPosition.y)/length(vViewPosition));
          vec3 sunset=mix(vec3(.73,.78,.82),vec3(1.31,.91,.63),high);
          gl_FragColor.rgb*=mix(vec3(1.),sunset,fogFactor*.66);
        #endif`)
  }
  return mat
}
