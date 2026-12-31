import {
  CanvasTexture,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  type Texture,
  type WebGLRenderer,
} from 'three'
import { clamp, ease, mix, type Score } from '../score'
import { wordCanvas } from '../wordmark'
import { type Library, type Still } from './finishes'

const vertex = `varying vec2 tc;
void main(){
  tc = uv;
  gl_Position=vec4(position.xy,0.,1.);
}`

const screen = `
  varying vec2 tc;
  uniform sampler2D a,b;
  uniform vec2 pointer;
  uniform float clock,aspect,amount,move;
  float hash(vec2 p) {
    vec3 p3=fract(p.xyx*.1031);
    p3+=dot(p3,p3.yzx+33.33);
    return fract((p3.x+p3.y)*p3.z);
  }
  vec2 fit(vec2 p, float ratio){
    return (p-.5)*min(vec2(1.),vec2(aspect/ratio,ratio/aspect))+.5;
  }
  float noise(vec2 p){
    vec2 i=floor(p),f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
  }
  float drift(vec2 uv){
    vec2 p=uv*vec2(3.,4.);
    return noise(p)+.5*noise(p*2.+.5)+.25*noise(p*4.+.5);
  }
  float grain(){return (hash(gl_FragCoord.xy+floor(clock*12.))-.5)*.019;}
`
const wall =
  screen +
  `
  uniform float studio,hero,villa,pull,day,portrait,opacity,focus;
  uniform vec3 paper;
  vec3 hall(vec2 p) {
    // Intersection with the stone floor and wall, reprojected from the taking
    // position. Relative movement increases in front of the grazing line.
    float floorLine=mix(.33,.398,portrait);
    float z=smoothstep(0.,floorLine,floorLine-p.y);
    vec2 uv=p;
    uv.x=(uv.x-.5)*(.985-.16*move)+.5+pointer.x*(.004+z*.006)+move*.034;
    uv.y=(uv.y-.4)*(.986-.14*move)+.4+pointer.y*(.004+z*.004);
    float h=clamp((1.-uv.y)/(1.-floorLine),0.,1.);
    float wing=(1.-smoothstep(.191,.245,uv.x))*smoothstep(.107,.156,uv.x);
    float curtain=(wing+(1.-smoothstep(.035,.09,uv.x)))*smoothstep(floorLine-.033,floorLine+.021,uv.y);
    float breeze=(sin(clock*.95+uv.y*4.)+.33*sin(clock*1.54+uv.x*50.+uv.y*8.))*.004;
    uv.x+=curtain*breeze*h;
    uv.y+=curtain*h*.0025*sin(clock*.83+uv.x*42.);
    vec3 photograph=texture2D(a,uv).rgb;
    // Light suspended in the volume immediately inside the glazing.
    float ray=1.-smoothstep(0.,.5,abs(uv.x-.067-(.75-uv.y)*.82));
    float bands=.53+.47*noise(vec2(uv.x*20.+uv.y*16.,clock*.074));
    photograph+=vec3(.055,.043,.028)*ray*bands*(1.-uv.x)*h;
    float shadow=mix(.75,1.,smoothstep(0.,.16,p.y))*mix(.84,1.,(1.-smoothstep(.9,1.,p.y)));
    return photograph*shadow;
  }
  vec3 home(vec2 p) {
    vec2 uv=p;
    float narrow=1.-smoothstep(.65,1.67,aspect);
    // The portrait crop keeps the junction of window, tree and floor in view.
    uv.x=(p.x-.5)*mix(1.,.51,narrow)+.5-.117*narrow;
    uv.y=(p.y-.4-.109*narrow)*(1.+.25*narrow)+.4;
    float extension=1.-smoothstep(-.12,.04,uv.y);
    float floorTile=.158*pow(p.y/.316,1.74);
    uv.y=mix(uv.y,floorTile,narrow*(1.-smoothstep(.31,.368,p.y)));
    uv.y=max(.0,uv.y);
    float depth=(1.-smoothstep(.08,.36,uv.y));
    uv=(uv-.5)*(.986-.042*move)+.5+pointer*vec2(.004,.003)*(1.+depth);
    uv.y+=depth*move*.012;
    float window=(1.-smoothstep(.24,.26,uv.x))*smoothstep(.35,.46,uv.y);
    // Small wavelength offset on the glazing, a grazing-angle highlight.
    uv.x+=window*.00075*sin(uv.y*4.+day);
    vec3 base=mix(texture2D(a,uv).rgb,texture2D(b,uv).rgb,amount);
    float glint=window*pow(max(0.,1.-abs(.13-uv.x)*4.),2.)*smoothstep(2.,3.,day);
    base+=vec3(.088,.048,.022)*glint;
    float sun=smoothstep(0.,.82,day)*(1.-smoothstep(1.25,2.34,day));
    float mullion=mod(uv.x+.5*uv.y+day*.25, .235);
    base*=1.-.255*sun*(1.-smoothstep(.007,.029,abs(mullion-.11)))*(1.-smoothstep(.32,.46,uv.y));
    return base*(1.-.43*extension)*(.31+.69*smoothstep(.0,.26+.046*narrow,p.y))*(.5+.5*(1.-smoothstep(.855,1.,p.y)));
  }
  void main() {
    vec2 p=tc;
    vec3 color=paper*(1.035-.12*pow(length((p-vec2(.44,.49))*vec2(1.,.85)),1.25));
    float ground=(1.-smoothstep(.1,.4,p.y))*smoothstep(0.,.16,p.y);
    color+=vec3(.041,.038,.034)*ground*max(0.,1.-abs(p.x-.3));
    if(focus>.001){
      // Soft broken light beneath the suspended parts, scattered by the
      // branches outside the high window. A grazing ray travels along the floor.
      vec2 sunlight=vec2(p.x*.74+p.y*2.54,p.y*4.48);
      float pool=drift(sunlight*2.+vec2(pointer.x*.064,0.));
      float penumbra=smoothstep(.054,.281,p.y)*(1.-smoothstep(.21,.38,p.y));
      float spill=.096*(smoothstep(.63,1.21,pool)-.43)*penumbra*(1.-smoothstep(0.,.9,p.x));
      color+=focus*(vec3(spill)+vec3(.036,.023,.014)*(1.-smoothstep(.16,.61,p.x))*ground);
    }
    if(hero>0. && studio<1.) {
      vec3 photo=hall(p);
      float shade=drift(p*1.3);
      float k=smoothstep(.14,.82,studio*1.55-.38+.3*shade-.23*p.x);
      color=mix(photo,color,k);
    }
    if(villa>0.) {
      vec3 room=home(p);
      color=mix(color,room,villa);
    }
    color=mix(color,vec3(.062,.042,.039)+vec3(.052,.032,.021)*max(0.,1.-length((p-vec2(.5,.68))*1.7)),pull);
    gl_FragColor=vec4(color+grain(),opacity);
  }`
const letters =
  screen +
  `
  uniform vec2 center, size;
  uniform float opacity,split,stagger;
  uniform vec3 ink;
  void main(){
    vec2 uv=(tc-center)/size+.5;
    if(abs(uv.y-.5)>.5)discard;
    float front=texture2D(a,uv+vec2(split,0.)).r;
    float tail=texture2D(a,uv-vec2(split,0.)).g;
    gl_FragColor=vec4(ink,(front+tail)*opacity);
  }`
const detail =
  screen +
  `
  uniform float opacity;
  void main(){
    vec2 p=fit(tc,1.7778);
    p=(p-.5)*(.94-.058*move)+.5+.013*pointer;
    float w=drift(p*vec2(1.4,3.7));
    float band=p.y*.26+p.x*.55+.32*w;
    float edge=smoothstep(band-.3,band+.3,amount*1.93-.26);
    vec2 d=vec2(.034,-.022)*sin(edge*3.14159)*w;
    vec3 a1=texture2D(a,p+d).rgb;
    vec3 b1=texture2D(b,p-d).rgb;
    float mask=smoothstep(band-.12,band+.132,opacity*1.83-.21);
    vec2 grainDrift=vec2(.065,-.024)*w*sin(3.14159*mask);
    if(mask>.001&&mask<.999) {
      a1=texture2D(a,p+d+grainDrift).rgb;
      b1=texture2D(b,p-d+grainDrift).rgb;
    }
    vec3 c=mix(a1,b1,edge);
    float shade=.5+.5*smoothstep(.01,.9,tc.y+tc.x*.45);
    shade*=.49+.51*(1.-smoothstep(.837,1.,tc.y));
    gl_FragColor=vec4(c*shade+grain(),mask);
  }`
const portal =
  screen +
  `
  uniform float opacity;
  void main(){
    vec2 uv=fit(tc,1.778);
    vec2 lens=(uv-.5)*(.79-move*.54)+vec2(.521,.445);
    vec3 hide=texture2D(a,lens).rgb;
    float arch=.43+.135*cos(3.1*tc.x-1.63);
    float bend=abs(tc.y-arch)+.024*noise(tc*8.);
    float passage=1.-smoothstep(opacity*.93-.19,opacity*.93,bend);
    float window=smoothstep(1.61-2.19*opacity,2.-2.19*opacity,tc.x+.46*tc.y+.12*drift(tc));
    float cut=mix(passage,window,smoothstep(.455,.566,move));
    float dark=.54-.29*sin(move*3.14);
    gl_FragColor=vec4(hide*dark+vec3(.046,.024,.018)+grain(),cut*smoothstep(.0,.18,opacity));
  }`
// Restore the same studio paper over the reading margins even at 2.55x
// magnification. The surface always stays underneath the zoom controls.
const margins =
  screen +
  `
  uniform vec3 paper;
  uniform float opacity;
  void main(){
    float clear=aspect<.8?(1.-smoothstep(.427,.49,tc.y)):smoothstep(.587,.683,tc.x);
    float base=aspect<.8?(1.-smoothstep(.512,.569,tc.y)):(1.-smoothstep(.074,.152,tc.y));
    float coverage=max(max(clear,base),smoothstep(.843,.943,tc.y));
    if(coverage<=.001)discard;
    vec3 color=paper*(1.035-.12*pow(length((tc-vec2(.44,.49))*vec2(1.,.85)),1.25));
    float ground=(1.-smoothstep(.1,.4,tc.y))*smoothstep(0.,.16,tc.y);
    color+=vec3(.041,.038,.034)*ground*max(0.,1.-abs(tc.x-.3));
    gl_FragColor=vec4(color+grain(),coverage*opacity);
  }`
const quad = (fragmentShader: string, transparent = false) => {
  const mat = new ShaderMaterial({
    vertexShader: vertex,
    fragmentShader,
    depthTest: false,
    depthWrite: false,
    transparent,
    uniforms: {
      a: { value: null as Texture | null },
      b: { value: null as Texture | null },
      pointer: { value: new Vector2() },
      clock: { value: 0 },
      aspect: { value: 1 },
      amount: { value: 0 },
      move: { value: 0 },
      studio: { value: 0 },
      hero: { value: 0 },
      villa: { value: 0 },
      pull: { value: 0 },
      day: { value: 0 },
      portrait: { value: 0 },
      focus: { value: 0 },
      paper: { value: new Vector3() },
      center: { value: new Vector2() },
      size: { value: new Vector2() },
      opacity: { value: 1 },
      split: { value: 0 },
      stagger: { value: 0 },
      ink: { value: new Vector3() },
    },
  })
  const q = new Mesh(new PlaneGeometry(2, 2), mat)
  q.frustumCulled = false
  return q
}
const materials: Still[] = ['oak', 'walnut', 'leather', 'boucle', 'metal']
const hours: Still[] = ['dawn', 'villa', 'gold', 'night']

export class Screen {
  private backdrop = new Scene()
  private foreground = new Scene()
  private camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1)
  private wall = quad(wall, true)
  private type = quad(letters, true)
  private macro = quad(detail, true)
  private tunnel = quad(portal, true)
  private margins = quad(margins, true)
  private mark = new CanvasTexture(wordCanvas())
  private from = 1
  private to = 1
  private changed = -1
  constructor(readonly lib: Library) {
    this.wall.renderOrder = -1
    this.backdrop.add(this.wall, this.type)
    this.foreground.add(this.macro, this.tunnel, this.margins)
    this.type.material.uniforms.a.value = this.mark
  }
  paint(
    gl: WebGLRenderer,
    s: Score,
    aspect: number,
    pointer: Vector2,
    clock: number,
    paper: Vector3,
    inspect: number,
    opacity = 1,
    pull = 0,
  ) {
    const portrait = aspect < 0.8
    const u = this.wall.material.uniforms
    u.paper.value.copy(paper)
    u.opacity.value = opacity
    u.aspect.value = aspect
    u.clock.value = s.quiet ? 0 : clock
    u.pointer.value.copy(pointer)
    u.hero.value = s.t < 1.26 ? 1 : 0
    u.studio.value = inspect + (1 - inspect) * s.studio
    u.focus.value = s.anatomy * (1 - inspect)
    u.villa.value = Number(s.chapter >= 4) * (1 - inspect)
    u.day.value = s.day
    u.portrait.value = Number(portrait)
    u.pull.value = pull
    u.move.value = s.quiet ? 0 : s.room > 0 ? 1 - s.room : ease(0, 1.4, s.t)
    const i = Math.min(2, Math.floor(s.day))
    const hero =
      this.lib.get(portrait ? 'atrium' : 'gallery') ?? this.lib.get(portrait ? 'gallery' : 'atrium')
    u.a.value =
      u.villa.value > 0
        ? (this.lib.get(hours[i]) ?? this.lib.get('villa') ?? hero)
        : u.hero.value > 0
          ? hero
          : null
    u.b.value = u.villa.value > 0 ? (this.lib.get(hours[i + 1]) ?? u.a.value) : null
    u.amount.value = s.day - i
    const word = this.type.material.uniforms
    this.type.visible = s.title < 1 && inspect < 1
    if (this.type.visible) {
      const width = Math.min(portrait ? 0.927 : aspect < 1.33 ? 0.79 : 0.645, aspect < 0.8 ? 1 : 1.4 / aspect)
      const height = (width * aspect * 118) / 435
      word.center.value.set(0.5 + pointer.x * 0.005, portrait ? 0.648 : 0.72 + pointer.y * 0.004)
      word.size.value.set(width, height)
      word.opacity.value = (1 - inspect) * (1 - ease(0.13, 1, s.title))
      word.ink.value.set(1, 0.969, 0.925)
      word.split.value = s.quiet ? 0 : s.title * 0.52
    }
    gl.render(this.backdrop, this.camera)
  }
  finish(
    gl: WebGLRenderer,
    s: Score,
    aspect: number,
    pointer: Vector2,
    clock: number,
    material: number,
    inspect: number,
  ) {
    this.tunnel.visible = s.portal > 0 && inspect < 1
    this.macro.visible = s.surface > 0 && inspect < 1
    this.margins.visible = inspect > 0.61
    if (this.margins.visible) {
      const u = this.margins.material.uniforms
      u.paper.value.copy(this.wall.material.uniforms.paper.value)
      u.opacity.value = ease(0.61, 0.96, inspect)
      u.aspect.value = aspect
      u.clock.value = s.quiet ? 0 : clock
      if (!this.tunnel.visible && !this.macro.visible) gl.render(this.foreground, this.camera)
    }
    if (this.tunnel.visible) {
      const u = this.tunnel.material.uniforms
      u.a.value = this.lib.get('leather') ?? this.lib.get('hide')
      u.opacity.value = s.portal * (1 - inspect)
      u.aspect.value = aspect
      u.move.value = ease(12.025, 12.826, s.t)
      u.clock.value = clock
      gl.render(this.foreground, this.camera)
    }
    if (s.surface <= 0 || inspect >= 1) return
    const u = this.macro.material.uniforms
    if (material !== this.to) {
      if (clock - this.changed > 0.28) this.from = this.to
      this.to = material
      this.changed = clock
    }
    u.a.value = this.lib.get(materials[this.from]) ?? this.lib.get('timber')
    u.b.value = this.lib.get(materials[this.to]) ?? u.a.value
    u.amount.value = s.quiet ? 1 : clamp((clock - this.changed) / 0.73)
    u.opacity.value = s.surface * (1 - inspect)
    u.pointer.value.copy(pointer)
    u.move.value = s.quiet ? 0 : mix(0.1, 0.9, ease(4, 6.26, s.t))
    u.clock.value = s.quiet ? 0 : clock
    u.aspect.value = aspect
    gl.render(this.foreground, this.camera)
  }
  dispose() {
    for (const obj of [this.wall, this.type, this.macro, this.tunnel, this.margins]) {
      obj.geometry.dispose()
      obj.material.dispose()
    }
    this.mark.dispose()
  }
}
