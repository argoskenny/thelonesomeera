import * as T from 'three'
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'
import {sculptHand,skinTones} from './fare-grip.js'
import {handScale} from './fare-pose.js'

const {lerp,smoothstep,clamp}=T.MathUtils
const V=(...p)=>new T.Vector3(...p)
const ridge=(d,w)=>Math.exp(-d*d/(w*w))

// Time is measured from noticing this bus. One short greeting, then a
// rest before trying again. Opening the door acknowledges the signal.
export function hailPose(elapsed,opening,style=0) {
  const pace=[1,.92,.78,1.09,.86][style%5]
  // Stop leading the gesture as soon as the bus acknowledges the queue.
  const t=(Math.max(0,elapsed-opening/1.15)*pace)%(7.14+style*.23)
  const release=1-smoothstep(opening,0,.86)
  const lift=release*smoothstep(t,.15,.91)*(1-smoothstep(t,2.32,3.08))
  if(lift<=0)return null
  const u=clamp((t-.81)/(style===2?1.19:1.42),0,1)
  // A larger outward beat followed by a softer return. The palm trails
  // the elbow by a few frames and settles before we drop the shoulder.
  const swing=x=>Math.sin(Math.PI*x)*Math.sin((style===2?2.28:3.62)*Math.PI*x+.32)*(1.22-.58*x)
  const arc=[1,.85,.66,1.06,.79][style%5]
  return {lift,open:smoothstep(lift,.22,.95),bend:arc*swing(u),
    flick:arc*swing(Math.max(0,u-.046)),high:style===2?-.095:style===3?.062:0}
}

// Shape a single left hand in millimetres. The rest and the gripping
// poses use the same vertices as the open hand to avoid a mesh change.
function palmGeometry() {
  const fingers=[[-27,-35,157,8.9],[-9,-11,166,9.05],[10,15,159,8.7],[27,40,138,7.65]]
  const {g,read}=sculptHand(88,3,V(0,61,0),({sweep,volume})=>{
    for(const side of [-1,1]) {
      sweep([[side*8,-34,0,18],[side*9,2,0,17],[side*15,37,0,19],[side*19,72,0,16]],6,1,.83)
    }
    // A broad metacarpal pad joins the thenar and hypothenar mounds.
    volume([0,6,0,20],[0,70,1,30],7,1,.53)
    volume([-27,73,0,12],[26,72,1,12],6,1,.96)
    volume([-22,31,7,15],[-23,58,7,12],5,1,.87)
    sweep([[-23,39,6,14],[-43,64,10,11],[-55,82,14,9.7],[-59,95,19,8.35]],4)
    for(const [base,x,end,r] of fingers){
      sweep([[base,72,0,r+1],[base,88,0,r],[lerp(base,x,.54),lerp(88,end,.49),1,r-.47],
        [lerp(base,x,.83),lerp(88,end,.76),3,r-1.21],[x,end,7,r-1.76]],2.7)
    }
  })
  const pos=g.attributes.position,p=V(),colors=[]
  for(let i=0;i<pos.count;i++) {
    const {x,y,z}=read(p,i)
    const depth=smoothstep(z,1,10)
    const line=ridge(y-61+.26*x,1.42)+ridge(y-48-.33*x-.004*x*x,1.37)+ridge(y+.05*x-6,1.18)
    // Soft pad across the centre of the palm and the heel of the hand.
    const pad=depth*ridge(x,19)*ridge(y-34,33)
    let joints=0,nail=0
    for(const [,tip,end] of fingers) {
      const d=x-tip
      joints+=ridge(d,12)*(ridge(y-lerp(88,end,.49),1.42)+ridge(y-lerp(88,end,.76),1.24))
      nail+=smoothstep(-z,-1,1)*(1-smoothstep(d*d/27+(y-end+3)**2/44,.64,1.12))
    }
    const blush=.11*depth+.12*smoothstep(y,101,158)
    const shade=1-.19*depth*line-.14*joints-.14*ridge(y+26,13)+.017*Math.sin(x*7+z*4-y*8)
    colors.push(shade*(1+blush*.58+nail*.18),shade*(1-blush*.39+nail*.28),shade*(1-blush*.3+nail*.34))
    pos.setXYZ(i,x*.001,y*.001,(z+1.2*pad-.24*line*depth-.27*joints)*.001)
  }
  g.normalizeNormals()
  const n=g.attributes.normal
  for(let i=0;i<pos.count;i++) {
    const {x,y,z}=p.fromBufferAttribute(pos,i)
    const flatten=smoothstep(z,.004,.011)*(1-smoothstep(Math.abs(x),.015,.032))
      *(1-smoothstep(Math.abs(y-.043),.022,.045))
    p.fromBufferAttribute(n,i)
    p.z+=1.65*flatten
    p.normalize()
    n.setXYZ(i,p.x,p.y,p.z)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  const palm=mergeVertices(g,.00001)
  const curled=palm.attributes.position.clone()
  for(let i=0;i<curled.count;i++) {
    const {x,y,z}=p.fromBufferAttribute(curled,i)
    const thumb=smoothstep(-x,.038,.051)
    const knuckle=.08-.009*smoothstep(x,.018,.035)
    const length=Math.max(0,y-knuckle)
    const angle=length*(26+7*smoothstep(x,.012,.042))
    const r=length/Math.max(.0001,angle)
    curled.setXYZ(i,
      lerp(x*(1-.23*smoothstep(y,knuckle,.168)),x+.033,thumb),
      lerp(Math.min(knuckle,y)+(r-z)*Math.sin(angle),y-.019,thumb),
      lerp(r-(r-z)*Math.cos(angle),z+.026,thumb))
  }
  const bent=new T.BufferGeometry().setIndex(palm.index).setAttribute('position',curled)
  bent.computeVertexNormals()
  palm.morphAttributes.position=[curled]
  palm.morphAttributes.normal=[bent.attributes.normal]
  palm.computeBoundingSphere()
  return palm
}

let shared
export function leftHand(id,color=skinTones[id]) {
  const material=new T.MeshStandardMaterial({color,vertexColors:true,roughness:.59})
  material.color.multiplyScalar(.84)
  // Sub-millimetre folds stay attached to the same patches of skin as
  // the fingers curl. Fade them below the projected pixel footprint.
  material.onBeforeCompile=shader=>{
    const vary='varying vec3 skinPoint;\n'
    shader.vertexShader=vary+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n skinPoint=position*1000.;')
    shader.fragmentShader=vary+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 p=skinPoint.xy;
      float px=max(length(fwidth(p)),.12);
      if(px<3. && skinPoint.z>0.) {
        float x=p.x, y=p.y;
        float life=x+6.+.017*(y-37.)*(y-37.);
        float heart=y-63.+.17*x+.0045*x*x;
        float head=y-44.+.29*x-.0026*x*x;
        float wrist=y+2.-.004*x*x;
        float joint=y-122.+.008*x*x+max(0.,x-16.)*.57;
        float crease=min(min(abs(heart),abs(head)),min(abs(wrist),abs(wrist+4.5)));
        if(y>16. && y<51.)crease=min(crease,abs(life));
        if(y>98.)crease=min(abs(joint),abs(joint-19.));
        float fold=1.-smoothstep(.08,.58+.19*px,crease);
        float palm=smoothstep(.2,5.,skinPoint.z)*(1.-smoothstep(1.2,3.,px));
        diffuseColor.rgb*=1.-fold*palm*vec3(.18,.29,.28);
      }
    `)
  }
  material.userData.fareDetail=true
  const palm=new T.Mesh(shared??=palmGeometry(),material)
  palm.castShadow=palm.receiveShadow=true
  palm.scale.setScalar(handScale(id))
  return palm
}

const side=V(),up=V(),normal=V(),basis=new T.Matrix4()
// Rotate around the elbow first. Interpolating the wrist directly from
// thigh to eye level would collapse the forearm through the upper arm.
export function raiseArm(upper,lower,hail) {
  const {lift,bend,high}=hail
  upper.lerp(up.set(.574,-.22+high+.036*bend,.80),lift).normalize()
  const pitch=lerp(Math.atan2(lower.y,lower.z),1.19+.055*bend,lift)
  const lateral=lerp(lower.x,.094+.188*bend,lift)
  const yz=Math.sqrt(Math.max(0,1-lateral*lateral))
  lower.set(lateral,yz*Math.sin(pitch),yz*Math.cos(pitch))
}

export function poseLeft(hand,shoulder,arm,upper,lower,hail,hold) {
  hand.position.copy(shoulder).addScaledVector(upper,arm.u).addScaledVector(lower,arm.v)
  const open=hail?.open||0
  up.copy(lower)
  up.x+=open*(.162*(hail?.flick||0)-.016)
  up.z-=open*.318
  up.normalize()
  // Construct the tangent frame from the pitch before rolling the palm
  // out. This stays continuous even while the arm points at the driver.
  const roll=open*Math.PI*.5
  normal.set(0,-up.z,up.y).normalize().multiplyScalar(Math.sin(roll))
  normal.x=-Math.cos(roll)
  side.crossVectors(up,normal).normalize()
  normal.crossVectors(side,up)
  hand.quaternion.setFromRotationMatrix(basis.makeBasis(side,up,normal))
  hand.morphTargetInfluences[0]=.53*(1-open)+.034+.415*hold
}
