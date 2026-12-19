// Two floating-point targets per page. Pressure, gravity and damped springs
// act on the same grains even after the original surface is gone.
const pre = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
const float TAU = 6.28318530718;
vec3 dice(uint k) {
  uvec3 p = k * uvec3(1597334677u,3812015801u,2798796415u);
  p = (p ^ (p >> 16u)) * 2246822519u;
  return vec3(p ^ (p >> 13u)) / 4294967296.;
}
vec2 polar(float angle){return vec2(cos(angle),sin(angle));}
`

const integrate =
  pre +
  `
in vec2 uv;
uniform sampler2D positions, speeds, surface;
uniform vec4 clock, sound, cursor, hand, space;
uniform vec4 shock[8]; // center, age, peak pressure
uniform vec3 fuse[8];  // seed, instantaneous impulse, ignition
uniform int count;
layout(location=0) out vec4 nextPosition;
layout(location=1) out vec4 nextSpeed;
void main(){
  ivec2 cell=ivec2(gl_FragCoord.xy);
  uint id=uint(cell.y*textureSize(positions,0).x+cell.x);
  vec3 grain=dice(id+1693u);
  vec3 vein=dice((id>>8u)+811u);
  float t=clock.x, dt=clock.y, a=clock.z, fit=clock.w;
  float inverseMass=.72+.59*grain.x;
  vec4 old=texelFetch(positions,cell,0);
  vec4 speed=texelFetch(speeds,cell,0);
  vec3 p=old.xyz,v=speed.xyz;
  float heat=old.w;
  float phase=speed.w;
  // Neighbouring ejecta share an axis, but have distinct masses and drift.
  // Apply impulses oldest first, exactly once. The pressure wave continues.
  for(int i=count-1;i>=0;i--){
    vec4 w=shock[i];
    vec3 f=fuse[i];
    vec3 d=p-vec3(w.xy*(1.-.18*p.z),0.);
    d.z*=.42;
    float r=length(d);
    vec3 normal=d/max(.001,r);
    if(f.y>0.){
      uint key=uint(f.x*65536.);
      vec3 ray=dice((id>>11u)+key+1u);
      vec3 dust=dice(id+key+53u);
      float z=ray.y*1.92-.96;
      float angle=TAU*ray.x;
      float spray=.002+ray.z*ray.z*.045;
      float kick=(.072+grain.y*(.64+3.88*ray.z)+.58*ray.z)*w.w;
      // A thin shell of similar-mass grains overtakes the heavier jets.
      // Vary its launch angle around the equator to fold it into ripples.
      if(grain.z<.28){
        angle=TAU*dust.y;
        float order=2.+floor(4.99*f.x);
        float fold=sin(angle*order+TAU*f.x);
        z=.33*fold+.22*cos(angle*(order+2.)-TAU*f.x);
        spray=.046;
        float shell=1.78+.095*sin(angle*(order+4.)+f.x*TAU)+.135*dust.z;
        if(grain.z<.086){
          z=-z;
          shell+=.16*fold-.14;
          spray=.016;
        }
        kick=shell*w.w;
      }
      vec3 axis=vec3(polar(angle)*sqrt(1.-z*z),z);
      axis+=spray*(dust-.5);
      if(f.z>.5 || dust.x<.205 || (w.w>1.4 && r<.12)){
        bool inherit=f.z>.5 && space.x>.5 && grain.z>.85;
        if(inherit){
          vec3 q=texture(surface,uv).xyz;
          p=vec3(q.xy,clamp(q.z,-1.,1.)*.28);
          axis=.57*axis+.69*p/max(.01,length(p));
        }else{
          p=vec3(w.xy,0.)+axis*(.006+.007*dust.z)*fit;
        }
        v=axis*kick*fit;
        heat=1.;
        phase=angle;
      }else{
        float push=w.w*(.38+4.7/(1.+6.*r*r/(fit*fit)))*inverseMass;
        v+=(normal+.13*axis)*push*fit;
        heat+=.34*push;
      }
    }else{
      float front=(r/fit-2.42*w.z)/(.065+.08*w.z);
      float amplitude=exp(-front*front-2.7*w.z)*w.w;
      v+=normal*(dt*fit*21.*inverseMass*amplitude*(1.-smoothstep(.18,.6,heat)));
      heat+=dt*1.3*amplitude;
    }
  }
  heat=min(1.5,heat)*exp(-dt*1.95);
  // A resonant chamber. Each group is coupled to one vibrating strand.
  // Its equilibrium precesses slowly. Inertia pulls the grains off it.
  float phi=TAU*vein.x+phase*.12;
  float u=phi+t*(.29+.14*space.z)+.15*sin(2.*phi+t*.31);
  float wave=sin(3.*u-.73*t+space.w);
  float theta=2.*u+.48*t+wave+.83*(vein.y-.5);
  float radius=.63+.21*wave+.12*sound.x+.081*sound.w;
  vec3 anchor=vec3(polar(u)*(radius+.22*cos(theta)),.43*sin(theta));
  anchor.yz=mat2(polar(.66+.61*sin(.23*t)),polar(.66+.61*sin(.23*t)+1.5707963))*anchor.yz;
  float tilt=.56*sin(.32*t)+.26*space.w;
  anchor.xy=mat2(polar(tilt),polar(tilt+1.5707963))*anchor.xy;
  anchor.x*=1.23;
  anchor+=.35*(vein.z-.5)*vec3(cos(2.*u),sin(theta),cos(u));
  anchor*=fit;
  // Standing modes and a solenoidal driving force keep particles in motion
  // between strokes. Dispersed dust couples less tightly to the strands.
  float fine=grain.z*grain.z;
  float cold=1.-smoothstep(.035,.42,heat);
  float coupling=(1.-.88*fine)*cold;
  float amp=.33+.41*space.z+.38*sound.y;
  float frequency=13.+grain.y*17.;
  vec3 vibration=vec3(sin(frequency*space.y+TAU*grain.x),cos(frequency*space.y+phi),sin(frequency*space.y+phase));
  vibration*=fit*(.51+2.5*fine+sound.z*1.8);
  float charge=hand.w*hand.w;
  float grip=cursor.w*(.54+1.25*cursor.z+hand.z*3.4);
  vec3 limits=vec3(a,1.,1.22*fit);
  int steps=int(ceil(dt*100.));
  float h=dt/float(steps);
  for(int j=0;j<steps;j++){
    vec3 q=p/fit;
    vec3 curl=sin(q.yzx*4.1+t*.81)+cos(q.zxy*3.6-t*.48);
    vec3 force=anchor*coupling*5.6-p*(1.04+4.56*coupling);
    force+=fit*(curl*amp*(.09+fine*1.28)*(.055+.945*cold)+vec3(-q.y,q.x,0.)*.56)+vibration*(.15+.85*cold);
    vec3 delta=p-vec3(cursor.xy*(1.-.18*p.z),0.);
    float influence=grip/(.09+dot(delta,delta)/(fit*fit)*3.6);
    force.xy+=influence*(vec2(-delta.y,delta.x)*2.6-delta.xy+.52*fit*hand.xy);
    force=mix(force*inverseMass,-delta*159.,charge);
    float drag=1.54+grain.x*(.135+.42*cold)+18.*charge;
    v=(v+h*force)/(1.+h*drag);
    v*=min(1.,9./max(.01,length(v)));
    p+=h*v;
    // Partially elastic collisions. Fold reflected momentum back into the chamber.
    vec3 hit=step(limits,abs(p))*step(vec3(0.),p*v);
    v*=1.-hit*1.67;
    p=clamp(p,-limits,limits);
    heat+=.064*dot(hit,abs(v));
  }
  nextPosition=vec4(p,heat);
  nextSpeed=vec4(v,phase);
}
`

const scatter =
  pre +
  `
uniform sampler2D positions,speeds;
uniform vec3 lens;
uniform vec2 light;
out float flux;
void main(){
  int columns=textureSize(positions,0).x;
  ivec2 cell=ivec2(gl_VertexID%columns,gl_VertexID/columns);
  vec4 matter=texelFetch(positions,cell,0);
  vec3 velocity=texelFetch(speeds,cell,0).xyz;
  vec3 grain=dice(uint(gl_VertexID)+1693u);
  float projection=1./(1.-.18*matter.z);
  gl_Position=vec4(matter.xy*projection/vec2(lens.x,1.),0.,1.);
  float spark=pow(grain.x,13.);
  float focus=abs(matter.z-.25*sin(light.y*.65));
  float size=(1.68+2.2*spark+focus*1.32)*projection;
  gl_PointSize=max(1.4,size*lens.y);
  float energy=.38+matter.w*.84+min(1.,length(velocity)*.46)*.21;
  energy*=mix(1.68,.4,smoothstep(.03,.69,grain.z));
  float twinkle=.85+.15*sin(4.*light.y+grain.y*78.);
  flux=(.58+spark*4.7)*energy*lens.z*twinkle*(1.+light.x*.47)/(1.+focus*focus*2.);
}
`

const ash =
  pre +
  `
in float flux;
out vec4 ink;
void main(){
  vec2 d=gl_PointCoord*2.-1.;
  ink=vec4(flux*max(0.,exp(-4.*dot(d,d))-.0184),0.,0.,1.);
}
`

function page(g, target, w, h) {
  const atlas = target(g, w, h, true)
  const tex = g.createTexture()
  g.bindTexture(g.TEXTURE_2D, tex)
  g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA16F, w, h)
  g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.NEAREST)
  g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.NEAREST)
  g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT1, g.TEXTURE_2D, tex, 0)
  g.drawBuffers([g.COLOR_ATTACHMENT0, g.COLOR_ATTACHMENT1])
  if (g.checkFramebufferStatus(g.FRAMEBUFFER) !== g.FRAMEBUFFER_COMPLETE)
    throw Error('Particle framebuffer unavailable')
  g.clear(g.COLOR_BUFFER_BIT)
  atlas.velocity = { tex }
  return atlas
}

export class Blast {
  constructor(g, pipeline, screen, target) {
    this.g = g
    this.target = target
    this.step = pipeline(g, screen, integrate)
    this.paint = pipeline(g, scatter, ash)
    this.shock = new Float32Array(8 * 4)
    this.fuse = new Float32Array(8 * 3)
  }

  draw(scene, s, m, pickup, surface, bind, use, plane) {
    const g = this.g,
      aspect = scene.w / scene.h,
      fit = Math.min(1, aspect / 1.1)
    if (!this.read) {
      const [w, h] = g.canvas.clientWidth < 650 ? [512, 256] : [1024, 384]
      this.read = page(g, this.target, w, h)
      this.write = page(g, this.target, w, h)
      if (!s.shocks.some((w) => w.ignition))
        s.shocks = [{ x: 0.5, y: 0.5, time: s.time, seed: s.seed, power: 1.18, ignition: true, fresh: true }]
    }
    const x = (u) => (u * 2 - 1) * aspect,
      y = (v) => 1 - 2 * v
    g.disable(g.BLEND)
    use(this.write)
    let u = this.step()
    bind(u.positions, this.read)
    bind(u.speeds, this.read.velocity, 1)
    bind(u.surface, surface, 2)
    const dt = Math.min(0.06, s.dt) * (s.reduced ? 0.65 : 1)
    g.uniform4f(u.clock, s.flow, dt, aspect, fit)
    g.uniform4f(u.sound, m.low, m.mid, m.high, m.beat)
    g.uniform4f(u.cursor, x(s.x), y(s.y), s.speed, s.presence)
    g.uniform4f(u.hand, s.vx, -s.vy, s.drag, s.charge)
    g.uniform4f(u.space, s.inherit ? 1 : 0, s.time, s.energy, s.bend)
    g.uniform1i(u.count, s.shocks.length)
    s.shocks.forEach((a, i) => {
      this.shock.set([x(a.x), y(a.y), s.time - a.time, a.power], i * 4)
      this.fuse.set([a.seed, a.fresh ? 1 : 0, a.ignition ? 1 : 0], i * 3)
      a.fresh = false
    })
    g.uniform4fv(u.shock, this.shock)
    g.uniform3fv(u.fuse, this.fuse)
    plane()
    pickup.listen(this.write, s)
    const atlas = this.write
    this.write = this.read
    this.read = atlas
    use(scene)
    g.clear(g.COLOR_BUFFER_BIT)
    if (s.charge >= 0.97) return
    g.enable(g.BLEND)
    g.blendFunc(g.ONE, g.ONE)
    u = this.paint()
    bind(u.positions, atlas)
    bind(u.speeds, atlas.velocity, 1)
    const total = atlas.w * atlas.h
    const size = Math.max(0.7, (scene.h * fit) / 1260)
    g.uniform3f(u.lens, aspect, size, Math.pow(393216 / total, 0.76))
    g.uniform2f(u.light, m.high, s.flow)
    const fraction = s.charge < 0.72 ? 1 : Math.max(0.03, (0.97 - s.charge) * 4)
    g.drawArrays(g.POINTS, 0, Math.floor(total * fraction))
  }
}
