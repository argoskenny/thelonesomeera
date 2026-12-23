import * as T from 'three'
import { makeBird, species } from './anatomy.ts'
import type { Bird } from '../flock.ts'
import { clamp } from '../terrain.ts'

// The wing is driven by a shoulder and a delayed wrist, with blended weights on
// the carpals. Bone coordinates are in cm. In articular space +Y is up and -Z is forward.
const poseGLSL = `
attribute vec3 wingRest;
attribute vec3 wingNormal;
attribute float joint;
attribute vec2 form; // bill compensation and crouch
attribute vec2 stridePose; // foot elevation and head thrust
varying vec3 featherUV;
attribute vec4 wingPose; // extension, humeral angle, wrist angle, leg tuck
attribute vec4 gaitPose; // step, head yaw, peck, head tilt

mat2 swing(float a){
  float c=cos(a), s=sin(a);
  return mat2(c,s,-s,c);
}
void skeleton(out vec3 p,out vec3 n){
  p=position;
  n=normal;
  float bone=abs(joint);
  featherUV=vec3(position.x+.55*position.y,position.z-.35*position.y,1.);
  if(bone==0.||bone>=10.) featherUV.xy=vec2(position.x+.54*position.z-.41*position.y,.52*position.z-.76*position.y);
  float peck=gaitPose.z;
  float tuck=wingPose.x;
  if(bone==2.){
    float side=sign(joint);
    mat2 shoulder=swing(side*wingPose.y);
    mat2 wrist=swing(side*wingPose.z);
    vec2 base=vec2(2.55*side,1.55+form.y);
    vec2 pivot=vec2(side*10.,2.2+form.y);
    float weight=smoothstep(7.8,12.5,abs(wingRest.x));
    vec3 w=wingRest;
    w.xy=mix(w.xy,pivot+wrist*(w.xy-pivot),weight);
    w.xy=base+shoulder*(w.xy-base);
    w.z+=weight*wingPose.z*2.1;
    p=mix(position,w,wingPose.x);
    vec3 wn=wingNormal;
    wn.xy=shoulder*mix(wn.xy,wrist*wn.xy,weight);
    n=mix(n,wn,wingPose.x);
    featherUV=vec3(wingRest.z*.82-abs(wingRest.x)*.56,wingRest.z*.42+.67*abs(wingRest.x),.6);
  }else if(bone==1.||bone==4.||bone>=10.){
    // Lower the head by flexing the cervical chain, without pitching the tail skyward.
    float weight=bone>=10.?bone-10.:1.;
    mat2 neck=swing((-1.12*peck-.18*tuck)*weight);
    mat2 look=swing(gaitPose.y*weight);
    mat2 cock=swing(gaitPose.w*weight);
    vec2 skull=vec2(0.,5.1+form.y);
    p.xy=skull+cock*(p.xy-skull);
    n.xy=cock*n.xy;
    vec2 hinge=vec2(3.2+form.y,-3.6);
    p.yz=hinge+neck*(p.yz-hinge);
    p.z+=4.;
    p.xz=look*p.xz;
    p.z-=4.;
    p.y-=weight*((2.33+form.x)*peck+.63*tuck);
    p.z-=weight*(2.13*peck+stridePose.y+.73*tuck);
    n.yz=neck*n.yz;
    n.xz=look*n.xz;
    if(bone<10.)featherUV=vec3(1.31*position.x+.43*position.y,1.1*position.z-.76*position.y,bone==4.||position.z<-8.?0.:.83);
  }else if(bone==5.){
    p.x*=1.+.69*tuck;
    p.y+=(.29*tuck-.031*peck)*(p.z-5.);
    featherUV=vec3(p.x*2.85,p.z,.57);
  }
  if(bone==3.){
    float stepPhase=sign(joint)*gaitPose.x;
    float footWeight=smoothstep(3.,9.75,-p.y);
    p.z+=stepPhase*2.86*footWeight;
    p.y+=max(0.,-sign(joint)*stridePose.x)*1.49*footWeight;
    p.y-=1.16*peck*(1.-footWeight);
    p.z+=1.53*peck*(1.-footWeight);
    mat2 leg=swing(-1.63*wingPose.w);
    vec2 hip=vec2(-2.9+form.y,0.);
    p.yz=hip+leg*(p.yz-hip);
    n.yz=leg*n.yz;
    featherUV.z=0.;
  }else{
    mat2 bend=swing(.026*(1.-tuck)-.315*peck);
    p.yz=bend*p.yz;
    n.yz=bend*n.yz;
    p.y-=1.16*peck;
  }
}
`
const featherGLSL = `
varying vec3 featherUV;
float featherHash(vec2 p){
  vec3 p3=fract(p.xyx*.1031);
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
float contourFeather(vec2 uv){
  vec2 p=uv*vec2(1.68,1.29);
  float width=length(fwidth(p));
  float amount=1.-smoothstep(.36,1.58,width);
  float row=floor(p.y);
  p.x+=row*.517;
  vec2 tile=floor(p);
  float seed=featherHash(tile);
  float barb=fract(p.x)-.5;
  float lip=fract(p.y)-.98+.92*barb*barb;
  float fringe=smoothstep(-.13,.024,lip)*(1.-smoothstep(.014,.084,lip));
  float streak=sin(56.*abs(barb)-p.y*10.+seed*4.)*(1.-smoothstep(.048,.21,width));
  float shaft=1.-smoothstep(.006,.053,abs(barb));
  return 1.+amount*(.18*(seed-.5)-.219*fringe+.068*shaft+.082*streak);
}
`
function attachPose(material: T.Material) {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      poseGLSL +
      shader.vertexShader
        .replace('void main() {', 'void main() {\n vec3 posedP,posedN; skeleton(posedP,posedN);')
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=posedN;')
        .replace('#include <begin_vertex>', 'vec3 transformed=posedP;')
    shader.fragmentShader =
      featherGLSL +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        '#include <color_fragment>\n diffuseColor.rgb*=mix(1.,contourFeather(featherUV.xy),featherUV.z);',
      )
  }
}
class Batch {
  mesh: T.InstancedMesh
  wing: T.InstancedBufferAttribute
  gait: T.InstancedBufferAttribute
  stride: T.InstancedBufferAttribute
  constructor(
    scene: T.Scene,
    body: T.Material,
    depth: T.Material,
    s: number,
    lod: number,
    capacity: number,
  ) {
    const g = makeBird(s, lod)
    this.wing = new T.InstancedBufferAttribute(new Float32Array(capacity * 4), 4).setUsage(
      T.DynamicDrawUsage,
    )
    this.gait = new T.InstancedBufferAttribute(new Float32Array(capacity * 4), 4).setUsage(
      T.DynamicDrawUsage,
    )
    this.stride = new T.InstancedBufferAttribute(new Float32Array(capacity * 2), 2).setUsage(
      T.DynamicDrawUsage,
    )
    g.setAttribute('stridePose', this.stride)
    g.setAttribute('wingPose', this.wing)
    g.setAttribute('gaitPose', this.gait)
    this.mesh = new T.InstancedMesh(g, body, capacity)
    this.mesh.name = species[s].name + ' LOD' + lod
    this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    this.mesh.instanceColor = new T.InstancedBufferAttribute(
      new Float32Array(capacity * 3),
      3,
    ).setUsage(T.DynamicDrawUsage)
    this.mesh.frustumCulled = false
    this.mesh.castShadow = lod === 0
    this.mesh.customDepthMaterial = depth
    this.mesh.receiveShadow = true
    this.mesh.count = 0
    scene.add(this.mesh)
  }
  refresh() {
    const m = this.mesh
    m.visible = m.count > 0
    if (!m.visible) return

    for (const a of [this.wing, this.gait, this.stride, m.instanceMatrix, m.instanceColor!]) {
      a.needsUpdate = true
      a.clearUpdateRanges()
      a.addUpdateRange(0, m.count * a.itemSize)
    }
  }
}

function contactShadow(scene: T.Scene, n: number) {
  const m = new T.ShaderMaterial({
    vertexShader: `varying vec2 vUv;
      void main(){vUv=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 vUv;
      void main(){float r=dot(vUv,vUv);gl_FragColor=vec4(.067,.046,.021,.62*exp(-r*5.));}`,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  })
  const g = new T.PlaneGeometry(2, 2)
  g.rotateX(-Math.PI / 2)
  const mesh = new T.InstancedMesh(g, m, n)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.count = 0
  mesh.frustumCulled = false
  scene.add(mesh)
  return mesh
}

export class FlockView {
  private batches: Batch[] = []
  private frustum = new T.Frustum()
  private body = new T.Object3D()
  private marker = new T.Object3D()
  private tint = new T.Color()
  private m = new T.Matrix4()
  private ball = new T.Sphere()
  private contact: T.InstancedMesh
  visible = 0
  airborneVisible = 0
  constructor(scene: T.Scene, max: number) {
    const body = new T.MeshStandardMaterial({
      side: T.DoubleSide,
      vertexColors: true,
      roughness: 0.79,
      metalness: 0,
    })
    const depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide })
    attachPose(body)
    attachPose(depth)
    for (let s = 0; s < 6; s++)
      for (let lod = 0; lod < 3; lod++) this.batches.push(new Batch(scene, body, depth, s, lod, max))
    this.contact = contactShadow(scene, max)
  }
  update(birds: Bird[], camera: T.PerspectiveCamera) {
    camera.updateMatrixWorld()
    this.frustum.setFromProjectionMatrix(
      this.m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    )
    this.contact.count = this.visible = this.airborneVisible = 0
    const { body, marker, ball } = this
    for (const b of this.batches) b.mesh.count = 0
    for (const b of birds) {
      if (!b.active) continue
      ball.center.copy(b.pos)
      ball.radius = b.radius * (b.flying ? 3.85 : 1.6)
      if (!this.frustum.intersectsSphere(ball)) continue
      const dist = b.pos.distanceTo(camera.position),
        scale = b.size
      const projected = dist / scale
      if (projected > 140) continue
      this.visible++
      if (b.flying) this.airborneVisible++
      const lod = projected < 4.6 ? 0 : projected < 17.5 ? 1 : 2
      const batch = this.batches[3 * b.species + lod]
      const idx = batch.mesh.count++
      body.position.copy(b.pos)
      const bob = b.walk * Math.abs(Math.sin(b.stride))
      body.position.y +=
        scale *
        (0.005 * bob +
          0.0014 * Math.sin(b.phase * 0.23) +
          b.spread * b.effort * 0.011 * Math.cos(b.phase))
      body.rotation.set(b.tilt, b.yaw, b.bank, 'YXZ')
      body.scale.setScalar(scale * 0.01)
      body.updateMatrix()
      batch.mesh.setMatrixAt(idx, body.matrix)
      const value = b.tone,
        warm = b.warmth
      batch.mesh.setColorAt(idx, this.tint.setRGB(value * (1 + warm), value, value * (1 - 0.82 * warm)))
      const shoulder = 0.13 + b.effort * (0.08 + 0.927 * Math.sin(b.phase))
      const wrist = -0.115 + b.effort * (0.44 * Math.sin(b.phase - 1.3) - 0.13)
      batch.wing.setXYZW(idx, b.spread, shoulder, wrist, b.tuck)
      batch.gait.setXYZW(idx, Math.sin(b.stride) * b.walk, b.look, b.peck, b.headTilt)
      const nod = b.species === 3 || b.species === 4 ? 0.79 : 0.32
      batch.stride.setXY(
        idx,
        Math.cos(b.stride) * b.walk,
        nod * b.walk * Math.sin(2 * b.stride) + 0.12 * Math.sin(0.17 * b.phase),
      )
      if (dist < 24 && !b.perched && b.pos.y - b.floor < 0.53) {
        marker.position.set(b.pos.x, b.floor + 0.012, b.pos.z)
        marker.rotation.set(0, b.yaw, 0)
        const a = scale * (1 - clamp((b.pos.y - b.floor - 0.1) * 2.1))
        marker.scale.set(0.128 * a, 1, 0.184 * a)
        marker.updateMatrix()
        this.contact.setMatrixAt(this.contact.count++, marker.matrix)
      }
    }
    for (const b of this.batches) b.refresh()
    this.contact.visible = this.contact.count > 0
    if (this.contact.visible) this.contact.instanceMatrix.needsUpdate = true
  }
}
