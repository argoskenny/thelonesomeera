import * as THREE from 'three';

const PI = Math.PI, TAU = PI * 2;
const { sin, cos, abs, exp, pow, sqrt } = Math;
const clamp = x => Math.max(0, Math.min(1, x));
const smooth = (a,b,x) => { const t = clamp((x-a)/(b-a)); return t*t*(3-2*t); };
const bell = x => exp(-x*x);
const vec = (x,y,z) => new THREE.Vector3(x,y,z);

// Cubic loft through profile stations. Limit the slope at local extrema to
// preserve the narrow peduncle and the profile of the lower jaw.
function stations(rows) {
  const slopes = rows.map((r,i) => r.map((v,j) => {
    const a = rows[i-1], b = rows[i+1];
    const l = a && (v-a[j])/(r[0]-a[0]);
    const h = b && (b[j]-v)/(b[0]-r[0]);
    if (!a || !b) return a ? l : h;
    return l*h>0 ? 2*l*h/(l+h) : 0;
  }));
  return x => {
    let i=0;
    while (i<rows.length-2 && x>rows[i+1][0]) ++i;
    const a = rows[i], b = rows[i+1];
    const d=b[0]-a[0], t=clamp((x-a[0])/d), w=t*t*(3-2*t);
    return a.slice(1).map((v,k) => {
      const j=k+1;
      return v+(b[j]-v)*w + d*t*(1-t)*((1-t)*slopes[i][j]-t*slopes[i+1][j]);
    });
  };
}

// x, dorsal profile, ventral profile, half beam, gape
const body = stations([
  [-5,.311,.309,.001,.31],[-4.988,.365,.253,.115,.331],
  [-4.94,.416,.144,.239,.342],[-4.77,.485,-.078,.424,.34],
  [-4.46,.546,-.335,.594,.307],[-4.02,.586,-.53,.722,.226],
  [-3.55,.635,-.673,.817,.107],[-3.04,.707,-.793,.879,.005],
  [-2.58,.816,-.905,.945,-.028],[-2.36,.924,-.943,.964,.001],
  [-2.22,.98,-.963,.979,.025],[-1.67,1.024,-1.019,1.005,.003],
  [-.91,1.006,-1.033,.95,0],[0,.936,-.933,.843,0],
  [1,.787,-.692,.651,0],[1.44,.711,-.564,.559,0],
  [2,.53,-.437,.411,0],[2.62,.358,-.309,.274,0],
  [3.13,.277,-.245,.18,0],[3.61,.217,-.198,.127,0],
  [3.95,.155,-.125,.124,0],[4.23,.084,-.084,.189,0],
  [4.49,.051,-.044,.181,0],[4.64,.001,-.001,.002,0]
]);

// Local coordinates along the span, centreline, half chord, thickness.
const flipper = stations([
  [0,-1.622,-.309,.69,.29,.156],
  [.102,-1.447,-.49,.977,.321,.181],
  [.211,-1.269,-.676,1.233,.326,.152],
  [.337,-1.008,-.845,1.445,.401,.12],
  [.488,-.675,-1.133,1.726,.439,.094],
  [.645,-.354,-1.482,2.041,.387,.078],
  [.815,.083,-1.837,2.423,.255,.057],
  [.947,.471,-2.035,2.664,.123,.039],
  [1,.651,-2.09,2.774,.002,.003]
]);
const wing = stations([
  [0,3.724,4.585,.157,0],[.076,3.817,4.734,.143,.008],
  [.18,3.89,4.777,.12,.029],[.401,3.945,4.702,.095,.076],
  [.679,4.16,4.642,.068,.109],[.832,4.408,4.682,.05,.092],
  [.94,4.719,4.807,.028,.059],[1,4.998,5,.002,.018]
]);
const dorsal = stations([
  [0,.62,2.019,.17],[.27,.974,1.829,.117],[.47,1.31,1.712,.102],
  [.643,1.471,1.732,.091],[.82,1.603,1.786,.061],
  [.959,1.748,1.855,.025],[1,1.853,1.854,.001]
]);

// Seamless dermal mottling and fine pores shared by all individuals.
// Linear colour texture doubles as a low-amplitude bump field.
let skin;
function skinTexture() {
  if (skin) return skin;
  const size=256, data = new Uint8Array(size*size*4);
  let seed=317974;
  function rand() {
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    return seed/4294967296;
  }
  const f = new Float32Array(size*size);
  for(let n=4; n<=size; n*=2) {
    const grid = Float32Array.from({length:n*n},rand);
    const gain = 33*pow(4/n,.18);
    for(let y=0; y<size; y++) {
      const v=n*y/size, b=v|0, q=smooth(0,1,v-b);
      const row=b*n, next=((b+1)%n)*n;
      for(let x=0; x<size; x++) {
        const u=n*x/size, a=u|0, c=(a+1)%n, p=smooth(0,1,u-a);
        const l=grid[row+a]*(1-p)+grid[row+c]*p;
        const h=grid[next+a]*(1-p)+grid[next+c]*p;
        f[y*size+x]+=gain*(l*(1-q)+h*q-.5);
      }
    }
  }
  for(let i=0; i<f.length; i++) {
    const m = 225 + f[i] + 10*(rand()-.5) - 12*smooth(-13,-22,f[i]);
    data[4*i]=data[4*i+1]=data[4*i+2]=Math.min(255,m);
    data[4*i+3]=255;
  }
  skin=new THREE.DataTexture(data,size,size);
  skin.magFilter=THREE.LinearFilter;
  skin.minFilter=THREE.LinearMipmapLinearFilter;
  skin.wrapS=skin.wrapT=THREE.RepeatWrapping;
  skin.generateMipmaps=true;
  skin.needsUpdate=true;
  return skin;
}

let hull;
function sculpt() {
  if (hull) return hull;
  const xyz=[], rgb=[], uv=[], fin=[], faces=[], seams=[];
  function vertex(p,col,u,v,span=0) {
    xyz.push(p.x,p.y,p.z);
    rgb.push(...col);
    uv.push(u,v);
    fin.push(span);
  }
  function loft(steps,around,invert,section) {
    const start=fin.length, stride=around+1;
    for(let i=0;i<=steps;++i) {
      const ring=section(i/steps);
      seams.push([fin.length,fin.length+around]);
      for(let j=0;j<=around;++j) {
        ring(j/around);
        if (!i || !j) continue;
        const a=start+(i-1)*stride+j-1, b=a+stride;
        if(invert) faces.push(a,a+1,b, a+1,b+1,b);
        else faces.push(a,b,a+1, a+1,b,b+1);
      }
    }
  }

  // More angular samples around the curved mouth than at the crown. The
  // ventral grooves converge on the chin and die out just past the flippers.
  const half = 116;
  loft(183,half*2,false,t => {
    const x=-5+9.64*t*t*(1.68-.68*t);
    const [top,bottom,width,gape]=body(x);
    const h=(top-bottom)*.5, yc=(top+bottom)*.5;
    const lip=smooth(-5,-4.959,x)*smooth(-2.242,-2.412,x);
    const offset=Math.asin(Math.min(.6,(gape-yc)/h))*lip;
    const jaw=smooth(-5,-4.961,x)*smooth(-1.9,-2.48,x);
    const nodules=smooth(-5,-4.84,x)*smooth(-2.63,-3.07,x);
    const caudal=smooth(1.4,3.44,x)*smooth(4.4,4.14,x);
    return a=>{
      const j=(a<=.5 ? a : 1-a)*2*half;
      const v=j<60 ? .466*j/60 : j<72 ? .466+(j-60)*.076/12 : .542+(j-72)*.458/44;
      const sign=a<=.5?1:-1;
      const theta=PI*v + offset*sin(PI*v);
      const z=sin(theta), y=-cos(theta);
      const pleat = smooth(-4.98,-4.52,x)*smooth(.6-.74*v,-1.44*v,x)
        * smooth(.47,.31,v);
      const valley = .5+.5*cos(TAU*(v*25+.092*sin(7*v+x)*v*4+.071*sin(v*51+sign*x*.54)));
      const fold = pow(valley,2.75)*pleat*(.85+.15*cos(x*1.45+87*v));
      const mouth = lip*bell((v-.501)/.0125);
      const cheek = jaw*(.047*bell((v-.462)/.047)-.032*smooth(.49,.524,v));
      const brow = bell((x+2.191)/.19)*bell((v-.477)/.032);
      const socket = bell((x+2.194)/.101)*bell((v-.469)/.014);
      const knob = (step,phase) => pow(.5+.5*cos(x*TAU/step+phase+.84*sin(5*x+phase)),2.65);
      const tubercles = nodules*(
          (.036+.008*cos(x*17))*knob(.282,.1)*bell((v-1)/.053)
        + .037*knob(.316,1.49*sign)*bell((v-.746-.036*sin(x*3))/.042)
        + .028*knob(.221,4.8*sign)*bell((v-.565-.018*sin(x*6))/.033)
        + .032*knob(.33,1.2*sign)*bell((v-.414)/.029));
      const blowhole = bell((x+2.347)/.136)*bell((v-.972-.02*(x+2.37))/.009);
      const spout = bell((x+2.37)/.21)*bell((v-.966)/.026);
      const keel = caudal*.072*pow(abs(y),7);
      const d = .004*pleat-.021*fold-.034*mouth+.032*brow-.046*socket+
        tubercles+.027*spout-.032*blowhole+keel;
      const point = vec(x,yc+(h+d)*y,(width+d+cheek)*z*sign);
      const back = smooth(.36,.86,v);
      const patch = .038*sin(8*v+x*4)*sin(x*1.8-v*18) + .013*cos(42*v+.83*x);
      const shoulder = bell((x+1.45)/.452)*bell((v-.338)/.087);
      const light = (1-.19*back+patch-.184*fold-.066*pleat-.081*caudal-.263*shoulder)
        *(1-.93*mouth)*(1-.74*socket)*(1-.76*blowhole);
      vertex(point,[light*(.978-.106*back),light*(.959-.039*back),light*(.903+.079*back)],
        x*.45,a*3);
    };
  });

  for(const side of [-1,1]) {
    // Eye, set into a recessed orbital fold just aft of the corner of the mouth.
    const eyeX=-2.188, eyeY=-.08;
    loft(14,24,side>0,t=>{
      const angle=PI*t, r=sin(angle);
      return a=>{
        const q=TAU*a;
        const p=vec(eyeX-.049*cos(angle),eyeY+.024*r*cos(q),side*(.977+.022*r*sin(q)));
        const c=.017+.17*pow(abs(cos(angle)),5)+.85*bell((p.x-eyeX+.014)/.007)*bell((p.y-eyeY-.007)/.006);
        vertex(p,[c*.81,c*.86,c],t,a);
      };
    });

    // Fins twist around a swept centreline. Scallops are cut into the actual
    // leading edge rather than painted on the surface of the flipper.
    loft(104,30,side>0,u=>{
      const [x,y,z,chord,thick]=flipper(u);
      const a=flipper(u-.002), b=flipper(u+.002);
      const tangent=vec(b[0]-a[0],b[1]-a[1],side*(b[2]-a[2])).normalize();
      const across=vec(1,0,0).addScaledVector(tangent,-tangent.x)
        .normalize().applyAxisAngle(tangent,side*(.13-.45*u));
      const normal=vec().crossVectors(tangent,across).multiplyScalar(side);
      const swell=pow(.5+.5*cos(TAU*(10*u+1.6*u*u+.12*sin(u*15))),2.2);
      const scallop=(swell-.33)*.094*smooth(.123,.28,u)*smooth(.99,.68,u);
      return a=>{
        const q=TAU*a, s=sin(q), c=cos(q);
        const edge=pow(Math.max(0,-c),6);
        const p=vec(x,y,z*side)
          .addScaledVector(across,c*chord-edge*scallop)
          .addScaledVector(normal,s*thick*(1-.29*c)+.02*c*c*sin(PI*u));
        const l=.595+.263*smooth(.023,.21,u)+.112*smooth(.2,.5,u)-.09*edge*(1-swell);
        vertex(p,[l,l*.99,l*.935],1.5*u,a,side*u);
      };
    });

    // Paired flukes taper to a knife edge, with a medial notch and a gently
    // serrated trailing edge characteristic of the species.
    loft(75,28,side>0,u=>{
      const [front,back,thick,y]=wing(u);
      const tooth=.031*(pow(.5+.5*cos(142*u+2*sin(18*u)),2)-.38)
        *smooth(.043,.16,u)*smooth(.94,.74,u);
      return a=>{
        const q=TAU*a, s=sin(q), f=.5+.5*cos(q);
        const p=vec(front+(back+tooth-front)*f,y+s*thick*(1.26-.78*f),side*1.961*u);
        const l=.938-.129*s-.123*smooth(.737,1,f)-.11*pow(u,6);
        vertex(p,[.945*l,.952*l,.958*l],u,a);
      };
    });
  }

  loft(27,20,false,u=>{
    const [front,back,width]=dorsal(u);
    return a=>{
      const f=.5+.5*cos(TAU*a);
      const p=vec(front+(back-front)*f,.438+.558*u,width*sin(TAU*a)*(1.32-.68*f));
      vertex(p,[.704,.765,.792],u*.42,a);
    };
  });
  hull = new THREE.BufferGeometry();
  hull.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
  hull.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  hull.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
  hull.setAttribute('finSpan',new THREE.Float32BufferAttribute(fin,1));
  hull.setIndex(faces);
  hull.computeVertexNormals();
  const n=hull.getAttribute('normal');
  for (const [a,b] of seams) {
    const m=vec().fromBufferAttribute(n,a).add(vec().fromBufferAttribute(n,b)).normalize();
    n.setXYZ(a,m.x,m.y,m.z);
    n.setXYZ(b,m.x,m.y,m.z);
  }
  hull.computeBoundingSphere();
  hull.boundingSphere.radius+=.4;
  return hull;
}

const rig = /* glsl */`
uniform float whaleTime;
attribute float finSpan;
mat2 whRotate(float a) {
  float c=cos(a),s=sin(a);
  return mat2(c,s,-s,c);
}
void whBend(inout vec3 p, inout vec3 n, float centre, float angle) {
  mat2 m=whRotate(angle);
  p.xy=m*(p.xy-vec2(centre,0.))+vec2(centre,0.);
  n.xy=m*n.xy;
}
void whSwim(inout vec3 p, inout vec3 n) {
  float t=whaleTime*.812;
  float x=p.x;
  if (finSpan!=0.) {
    float k=sign(finSpan);
    float u=abs(finSpan);
    vec2 joint=vec2(-.35,k*.87);
    float reach=.32*sin(.624*t-.97*u+.86*k) + .14*k - .16;
    mat2 paddle=whRotate(k*smoothstep(.0,.74,u)*reach);
    p.yz=paddle*(p.yz-joint)+joint;
    n.yz=paddle*n.yz;
  } else if (x> -1.83) {
    // Distal joints move last in time, but are applied first in local space.
    // The flukes change angle of attack at each end of the stroke.
    whBend(p,n,3.77,.34*sin(t-3.2)*smoothstep(3.42,4.13,x));
    whBend(p,n,2.37,.27*sin(t-1.8)*smoothstep(1.42,3.32,x));
    whBend(p,n,.89,.154*sin(t-.81)*smoothstep(-.44,2.22,x));
    whBend(p,n,-.86,.077*sin(t)*smoothstep(-1.83,.11,x));
    mat2 yaw=whRotate(.07*sin(t*.653)*smoothstep(.55,3.91,x));
    p.xz=yaw*(p.xz-vec2(1.5,0.))+vec2(1.5,0.);
    n.xz=yaw*n.xz;
  }
  mat2 roll=whRotate(.109*sin(t*.54+.5)+.119*sin(t-1.41)*smoothstep(1.,4.3,x));
  p.yz=roll*p.yz;
  n.yz=roll*n.yz;
}`;

// One draw call per whale. The geometry and skin are shared while each
// individual retains an independent swimming clock.
export function createWhale() {
  const clock={value:0};
  const group=new THREE.Group();
  const skinMap=skinTexture();
  const material=new THREE.MeshStandardMaterial({
    vertexColors:true, roughness:.53, map:skinMap, bumpMap:skinMap, bumpScale:.017
  });
  material.onBeforeCompile=shader=>{
    shader.uniforms.whaleTime=clock;
    shader.vertexShader=rig+"\n"+shader.vertexShader
      .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
        vec3 whPosition=position;
        whSwim(whPosition,objectNormal);`)
      .replace('#include <begin_vertex>',`vec3 transformed=whPosition;`);
  };
  const whale=new THREE.Mesh(sculpt(),material);
  whale.name='Megaptera';
  group.add(whale);
  return {group, update(tSeconds) { clock.value=tSeconds; }};
}
