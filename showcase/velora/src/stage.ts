import * as T from 'three'
import { tunnel } from './tunnel'

// A reproducible, tileable noise field. Separate channels carry pores and cloud density.
function grain() {
  const n = 512,
    texels = new Uint8Array(n * n * 4)
  let seed = 53293
  const random = () => ((seed = Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const curve = (v: number) => v * v * (3 - 2 * v)
  const field = new Float32Array(n * n)
  for (let size = 4; size <= n; size *= 2) {
    const grid = Float32Array.from({ length: size * size }, random)
    const read = (x: number, y: number) => grid[(x % size) + (y % size) * size] - 0.5
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const u = (i * size) / n,
          v = (j * size) / n
        const x = Math.floor(u),
          y = Math.floor(v)
        const a = curve(u - x),
          b = curve(v - y)
        field[i + j * n] +=
          ((read(x, y) * (1 - a) + read(x + 1, y) * a) * (1 - b) +
            (read(x, y + 1) * (1 - a) + read(x + 1, y + 1) * a) * b) *
          Math.pow(4 / size, 0.65)
      }
  }
  field.forEach((v, i) => {
    texels[4 * i] = random() * 255
    texels[4 * i + 1] = T.MathUtils.clamp(126 + v * 154, 0, 255)
    texels[4 * i + 2] = random() * 255
    texels[4 * i + 3] = 255
  })
  const texture = new T.DataTexture(texels, n, n)
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.magFilter = T.LinearFilter
  texture.minFilter = T.LinearMipmapLinearFilter
  texture.generateMipmaps = texture.needsUpdate = true
  return texture
}

// The same outline is used for the boot screen and the brushed metal lettering
// in the cyclorama. Keeping it in the backdrop pass gives correct occlusion.
export const word =
  'M5 118L123 6Q126 3 129 6L246 118M500 6H270V117H500M271 53H492M533 6H718Q746 6 746 29Q746 53 718 53H533V118M657 53L743 118M767 118L884 6Q887 3 890 6L1007 118'
function logo() {
  const c = document.createElement('canvas')
  c.width = 4064
  c.height = 496
  const g = c.getContext('2d')!
  g.scale(4, 4)
  g.strokeStyle = 'white'
  g.lineWidth = 8
  g.stroke(new Path2D(word))
  return new T.CanvasTexture(c)
}

export function makeStage(camera: T.PerspectiveCamera) {
  const world = new T.Scene(),
    screen = new T.Camera()
  const mirror = new T.WebGLRenderTarget(512, 320, {
    minFilter: T.LinearMipmapLinearFilter,
    generateMipmaps: true,
    depthBuffer: true,
  })
  const uniforms = {
    invP: { value: camera.projectionMatrixInverse },
    pose: { value: camera.matrixWorld },
    grain: { value: grain() },
    type: { value: logo() },
    reflected: { value: mirror.texture },
    clockTime: { value: 0 },
    speed: { value: 0 },
    reveal: { value: 0 },
    wordAlpha: { value: 0 },
    ratio: { value: 1 },
    atmosphere: { value: 0 },
    lights: { value: 1 },
    technical: { value: 0 },
    sunset: { value: 0 },
    scroll: { value: 0 },
    lift: { value: 0 },
  }
  const bg = new T.ShaderMaterial({
    depthWrite: false,
    depthTest: false,
    uniforms,
    vertexShader: `
      varying vec2 st;
      void main() { st=uv; gl_Position=vec4(position.xy,1.,1.); }
    `,
    fragmentShader: `
      varying vec2 st;
      uniform mat4 invP,pose;
      uniform float clockTime, speed, reveal, wordAlpha, ratio, atmosphere, lights, technical, sunset, scroll, lift;
      uniform sampler2D grain, reflected, type;
      ${tunnel}
      float gaussian(vec2 p) { return exp(-dot(p,p)); }
      float cloud(vec2 p){
        float f=texture2D(grain,p).g;
        f+=.42*texture2D(grain,p*3.63+f*.176).g;
        return f+.187*texture2D(grain,p*9.+f*.17).g;
      }
      void main(){
        vec3 ro=pose[3].xyz;
        vec3 rd=normalize(mat3(pose)*(invP*vec4(st*2.-1.,1.,1.)).xyz);
        vec3 scheme=mix(vec3(1.0,.947,.899),vec3(.56,.79,1.),atmosphere);
        scheme=mix(scheme,vec3(1.38,.59,.31),sunset);
        float clock=clockTime*.008;
        float n=texture2D(grain,gl_FragCoord.xy/512.).r-.5;
        vec2 q=st-.5;
        float azimuth=atan(rd.x,rd.z);
        float horizon=.47+.065*lift;
        float v=st.y-horizon;
        vec2 vapour=vec2(q.x*1.5+azimuth*.14+clock,v*1.41*max(1.,1./ratio)+scroll*.015-clock*.23);
        float mist=cloud(vapour+vec2(.0,sin(q.x*12.+clock)*.036));
        float key=gaussian(vec2((q.x-.37)*4.,(v-.084)*7.));
        float fill=gaussian(vec2((q.x+.41)*5.1,(v-.04)*11.));
        float high=gaussian(vec2((q.x-.31)*2.42,(v-.071)*3.63));
        vec3 sky=vec3(.023,.023,.026)+scheme*(.056*high+.018*mist+.028*exp(-abs(v)*7.)+
          (.46*key+.263*fill+.11*high)*pow(max(.0,mist),2.)+
          (.37*fill+.41*key+.039)*exp(-abs(v)*63.));
        sky+=scheme*(.16*atmosphere+.08*sunset)*exp(-abs(v)*2.35);
        vec2 pos=ro.xz+rd.xz*min(86.,ro.y/max(-rd.y,.0001));
        vec2 a=abs(pos);
        float base=pow(pow(a.x/1.067,4.)+pow(a.y/2.52,4.),.25);
        float shadow=.86*(1.-smoothstep(.76,1.18,base))+.21*exp(-base*base*.54);
        vec2 tire=a-vec2(.936,1.505);
        shadow+=.9*gaussian(tire/vec2(.269,.372))+.68*gaussian(tire/vec2(.165,.13));
        shadow=clamp(shadow,0.,1.);
        float plane=smoothstep(.001,.046,-rd.y);
        float contact=smoothstep(.36,.82,-rd.y*length(ro)/ro.y);
        float surface=max(contact,mix(smoothstep(-.024,.003,-v),plane,lift));
        vec2 uv=pos*.443;
        vec3 grit=texture2D(grain,uv*2.73).rgb;
        float slate=texture2D(grain,uv*.47).g*.6+grit.g*.27+texture2D(grain,uv*6.).g*.13;
        float pores=(grit.r-.5)*.25+(slate-.52)*.86+n*.17;
        float wash=gaussian((pos-vec2(1.58,2.42))/vec2(2.8,1.12))+
          gaussian((pos+vec2(.0,2.7))/vec2(4.1,1.47));
        float pool=(.65*exp(-abs(q.x-.34)*13.)+.36*exp(-abs(q.x+.33)*14.)+.086)*exp(-abs(v)*3.44);
        float castLight=lights*gaussian(vec2((a.x-.79)*2.5,(pos.y-3.1)*2.5));
        vec3 ground=vec3(.042)+scheme*(.114*wash+pool+.122*castLight+.18*atmosphere+.04*sunset)*(.86+pores*1.64);
        vec2 offset=vec2(grit.g-.51,pores)*vec2(.014,.053);
        vec4 mirror=texture2D(reflected,clamp(st+offset,.001,.999),1.57);
        ground*=1.-.64*mirror.a;
        ground+=sqrt(max(mirror.rgb,vec3(.0)))*(.294+pores*.61);
        ground*=1.-.968*shadow;
        vec3 col=mix(sky,ground,surface);
        if(speed>.001){
          vec3 tunnelColor=tunnelScene(ro,rd,clockTime);
          tunnelColor=mix(tunnelColor,tunnelColor*(1.-shadow*.93)*(1.-.61*mirror.a)+
            sqrt(mirror.rgb)*.28+castLight*.089,plane);
          col=mix(col,tunnelColor,speed);
        }
        col*=1.-technical*.71;
        col*=.22+.78*reveal;
        col*=1.-.64*dot(q,q);
        if(wordAlpha>.001) {
          float w=min(.84,1.56/ratio), h=w*ratio*.122*mix(1.44,1.,smoothstep(.45,1.1,ratio));
          vec2 t=vec2((st.x-.5)/w,(st.y-mix(.684,.717,smoothstep(.68,1.,ratio)))/h)+.5;
          float mask=texture2D(type,clamp(t,.0,1.)).a;
          float edge=mask-texture2D(type,clamp(t+vec2(.00068,-.006),.0,1.)).a;
          float shine=.45+.25*t.y+.16*sin(14.*t.x+3.*t.y+sin(clock*22.))+.14*exp(-abs(t.y-.6)*13.)+n*.054;
          vec3 alloy=vec3(1.,.981,.96)*(shine+.36*edge+.24*pow(t.y,6.));
          if(abs(t.x-.5)<.5 && abs(t.y-.5)<.5) col=mix(col,alloy,mask*wordAlpha);
        }
        gl_FragColor=vec4(col+n*.017,1.);
      }
    `,
  })
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), bg)
  quad.frustumCulled = false
  world.add(quad)
  return { world, screen, mirror, uniforms }
}
