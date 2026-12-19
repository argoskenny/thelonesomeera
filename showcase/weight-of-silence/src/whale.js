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

// Sample in the undeformed mesh so the pigment and scars flex with the animal.
// The two channels of the existing wind texture hold adjacent slices of noise.
const dermis = /* glsl */`
uniform sampler2D field;
uniform float time,other;
varying vec3 restSkin, anatomy;
float whNoise(vec3 p) {
  vec3 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  vec2 uv=i.xy+vec2(37.,17.)*i.z+f.xy;
  vec2 values=texture2D(field,(uv+.5)/256.).rg;
  return mix(values.x,values.y,f.z);
}
float whRake(vec2 p, vec2 axis, float spread) {
  vec2 q=vec2(dot(p,axis),dot(p,vec2(-axis.y,axis.x)));
  float v=q.y+.17*q.x*q.x;
  float width=max(.003,fwidth(v)*.58);
  float cut=abs(v);
  cut=min(cut,abs(v-spread+.025*q.x));
  cut=min(cut,abs(v+spread-.019*q.x));
  return (1.-smoothstep(0.,.004+width,cut))*(1.-smoothstep(.09,.32,abs(q.x)))
    *min(1.,.007/width);
}
`;

const pigment = /* glsl */`
  #include <color_fragment>
  vec3 p=restSkin;
  float part=anatomy.x;
  float side=anatomy.y;
  float throat=anatomy.z;
  float footprint=max(length(dFdx(p)),length(dFdy(p)));
  float broad=whNoise(p*vec3(1.65,3.8,2.4));
  float cloud=whNoise(p*vec3(4.5,7.3,6.7)+broad*1.5);
  float grain=whNoise(p*vec3(14.,21.,19.)+cloud*1.8);
  float pits=mix(whNoise(p*48.),.5,smoothstep(.014,.052,footprint));
  float pore=mix(whNoise(p*vec3(62.,174.,124.)),.5,smoothstep(.003,.017,footprint));
  float noiseField=.42*broad+.29*cloud+.21*grain+.08*pits;
  float wash=1.-smoothstep(.27,.63,noiseField);
  float broken=1.-smoothstep(.29,.46,cloud*.44+grain*.38+pits*.18);
  float flecks=smoothstep(.61,.83,grain*.69+pits*.31);
  // The pale belly breaks into a slate saddle above the lateral line.
  float back=smoothstep(.27,.78,side+.36*(noiseField-.5));
  float dusk=smoothstep(.25,.69,back*.45+wash*.53+broken*.16);
  float shoulder=exp(-pow(abs(p.x+1.39)*1.68,2.)-pow(abs(side-.35)*8.,2.));
  float w=.0, scratches=.0, crust=.0;
  if(part<.5){
    w=clamp(.56*dusk+.28*broken+.19*back+.12*shoulder,0.,1.);
    w*=.33+.67*smoothstep(.17,.425,side);
    vec2 hide=vec2(p.x,side*3.);
    float bias=sign(p.z);
    hide.y+=.011*(cloud-.5)+.008*(grain-.5);
    scratches=whRake(hide-vec2(.04+.17*bias,1.22),vec2(.956,.293),.041)
      +.74*whRake(hide-vec2(1.48,1.37),vec2(.86,-.51),.037)
      +.6*whRake(hide-vec2(-3.21,1.01),vec2(.97,-.24),.052);
    crust=(1.-smoothstep(-4.47,-3.12,p.x))*(1.-smoothstep(.025,.13,abs(side-.45)));
    crust+=.65*exp(-dot((hide-vec2(-4.47,.58))*3.,(hide-vec2(-4.47,.58))*3.));
  }else if(part<1.5){
    w=0.;
  }else if(part<2.5){
    float worn=1.-smoothstep(.05,.35,side+.19*(grain-.5));
    w=.05+.17*wash+.31*broken+.43*worn;
    crust=worn*.86;
  }else if(part<3.5){
    float border=smoothstep(.63,.95,side+.2*(cloud-.5));
    w=.1+.35*wash+.29*broken+.36*border;
    crust=border*.56;
  }else{
    w=.29+.36*wash+.28*broken;
  }
  vec3 ivory=vec3(.98,.971,.935);
  vec3 slate=vec3(.074,.162,.209);
  vec3 hideColor=mix(ivory,slate,clamp(w,0.,1.));
  hideColor*=.74+.35*noiseField+.14*pits+.13*(pore-.5);
  hideColor*=1.-(.235+.11*cloud)*throat;
  hideColor*=1.+.11*(whNoise(p*vec3(3.,37.,24.))-.5);
  hideColor=mix(hideColor,vec3(.91,.885,.806),.56*flecks+.68*scratches);
  // Scattered pale calcareous rims with recessed centers on chin and fin edges.
  vec2 chart=part<.5?vec2(p.x,side*2.35):vec2(abs(p.z)+p.x*.39,p.y+side*.26);
  vec2 cell=chart*13.+vec2(1.9*cloud,grain*.62);
  vec2 jitter=texture2D(field,(floor(cell)+.5)/256.).rg;
  vec2 delta=fract(cell)-.5+.41*(jitter-.5);
  float radius=length(delta)/(.185+.249*jitter.x);
  float colonies=smoothstep(.44,.85,crust*(.54+jitter.y*.61)+.24*(cloud-.5))
                 *(1.-smoothstep(.025,.068,footprint));
  float rim=colonies*(1.-smoothstep(.07,.52,abs(radius-.72)));
  float pit=colonies*(1.-smoothstep(.18,.62,radius));
  hideColor=mix(hideColor,vec3(.98,.869,.712),rim)* (1.-.77*pit);
  diffuseColor.rgb*=hideColor;
  float height=.026*(noiseField-.5)+.006*(grain-.5)+.003*pits+.0015*pore
              +.009*rim-.003*pit-.003*scratches;
  float wetness=clamp(.78+.48*(cloud-.5)+.36*(broad-.5)-.52*rim-.2*throat,0.,1.);
`;

const relief = /* glsl */`
  #include <normal_fragment_maps>
  vec3 uSlope=dFdx(-vViewPosition),vSlope=dFdy(-vViewPosition);
  vec3 du=cross(vSlope,normal),dv=cross(normal,uSlope);
  float det=dot(uSlope,du);
  vec3 grad=(dFdx(height)*du+dFdy(height)*dv)*sign(det)/max(abs(det),1.e-8);
  normal=normalize(normal-.39*grad/(1.+length(grad)));
`;

// Bounce from the water reaches the lower jaw even with the sun behind it.
const fill = /* glsl */`
  vec3 wn=inverseTransformDirection(normal,viewMatrix);
  float facing=max(dot(normal,normalize(vViewPosition)),0.);
  float graze=pow(1.-clamp(facing,0.,1.),3.);
  float bounce=max(0.,dot(wn,normalize(vec3(-.34,-.48,.81))));
  bounce*=bounce;
  // The near pectoral cuts light off at the shoulder. The far paddle lies
  // mostly in the shadow of the torso until its tip reaches clear water.
  float occlusion=1.;
  if(part<.5){
    vec2 under=vec2((p.x+1.36)*1.31,(side-.34)*8.1);
    float root=exp(-dot(under,under));
    occlusion-=.67*root+.17*exp(-dot(under,under)*.23);
  }else if(part>1.5&&part<2.5){
    occlusion=mix(.31,1.,smoothstep(.76,1.54,abs(p.z)));
    if(p.z<0.)occlusion*=.36+.34*smoothstep(1.57,2.8,abs(p.z));
  }
  float jaw=1.-smoothstep(.16,.61,side);
  vec3 sea=mix(vec3(.152,.21,.29),vec3(.123,.159,.201),other);
  outgoingLight+=diffuseColor.rgb*sea*(.12+1.05*bounce)*(.88+.12*jaw);
  outgoingLight*=occlusion;
  // Bright catchlight in the wet cornea, kept out of the surrounding folds.
  if(part>.5&&part<1.5){
    vec2 glint=(p.xy-vec2(-2.198,-.076))*vec2(104.,135.);
    outgoingLight=vec3(.004,.006,.009)+vec3(1.48,1.12,.79)*exp(-dot(glint,glint));
  }
  vec3 edge=mix(vec3(.42,.56,.74),vec3(1.,.68,.37),other);
  outgoingLight+=edge*graze*(.054+.51*max(0.,wn.y))*wetness*occlusion;
  vec2 wp=(cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz).xy;
  float fogPattern=.58*texture2D(field,(wp*.92+time*.06)/256.).x+.42*texture2D(field,wp*2.8/256.).y;
  float veil=clamp(.54-.54*fogPattern+.09*(12.-wp.y),.075,.8);
  outgoingLight=mix(outgoingLight*.88,vec3(.015,.03,.048),veil*(1.-other));
  #include <opaque_fragment>
`;

let hull;
function sculpt() {
  if (hull) return hull;
  const xyz=[], rgb=[], regions=[], fin=[], faces=[], seams=[];
  function vertex(p,col,part,v,fold=0,span=0) {
    xyz.push(p.x,p.y,p.z);
    rgb.push(...col);
    regions.push(part,v,fold);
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
  const half = 148;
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
      const v=j<92 ? .466*j/92 : j<104 ? .466+(j-92)*.076/12 : .542+(j-104)*.458/44;
      const sign=a<=.5?1:-1;
      const theta=PI*v + offset*sin(PI*v);
      const z=sin(theta), y=-cos(theta);
      const pleat = smooth(-4.98,-4.52,x)*smooth(.76-1.38*v+.14*sin(v*96),-.38-1.62*v,x)
        * smooth(.47,.31,v);
      const valley = .5+.5*cos(TAU*(v*26+.17*sin(7*v+x)*v*4+.085*sin(v*51+sign*x*.54)+.074*cos(81*v+1.19*x)));
      const fold = pow(valley,2.75)*pleat*(.82+.12*cos(x*1.45+87*v)+.06*sin(3.4*x+54*v));
      const mouth = lip*bell((v-.501)/.016);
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
      const d = .004*pleat-.025*fold-.034*mouth+.032*brow-.046*socket+
        tubercles+.027*spout-.032*blowhole+keel;
      const point = vec(x,yc+(h+d)*y,(width+d+cheek)*z*sign);
      const back = smooth(.36,.86,v);
      const patch = .038*sin(8*v+x*4)*sin(x*1.8-v*18) + .013*cos(42*v+.83*x);
      const shoulder = bell((x+1.45)/.452)*bell((v-.338)/.087);
      const light = (1-.19*back+patch-.282*fold-.066*pleat-.081*caudal-.263*shoulder)
        *(1-.93*mouth)*(1-.74*socket)*(1-.76*blowhole);
      vertex(point,[light*(.978-.106*back),light*(.959-.039*back),light*(.903+.079*back)],
        0,v,fold);
    };
  });

  for(const side of [-1,1]) {
    // Eye, set into a recessed orbital fold just aft of the corner of the mouth.
    const eyeX=-2.188, eyeY=-.08;
    loft(14,24,side>0,t=>{
      const angle=PI*t, r=sin(angle);
      return a=>{
        const q=TAU*a;
        const p=vec(eyeX-.054*cos(angle),eyeY+.032*r*cos(q),side*(.984+.032*r*sin(q)));
        const c=.015;
        vertex(p,[c*.81,c*.86,c],1,t);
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
        vertex(p,[l,l*.99,l*.935],2,.5+.5*c,0,side*u);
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
        vertex(p,[.945*l,.952*l,.958*l],3,f);
      };
    });
  }

  loft(27,20,false,u=>{
    const [front,back,width]=dorsal(u);
    return a=>{
      const f=.5+.5*cos(TAU*a);
      const p=vec(front+(back-front)*f,.438+.558*u,width*sin(TAU*a)*(1.32-.68*f));
      vertex(p,[.704,.765,.792],4,u);
    };
  });
  hull = new THREE.BufferGeometry();
  hull.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
  hull.setAttribute('whRegion',new THREE.Float32BufferAttribute(regions,3));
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
attribute vec3 whRegion;
varying vec3 restSkin, anatomy;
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
export function createWhale(u) {
  const clock={value:0};
  const group=new THREE.Group();
  const material=new THREE.MeshPhysicalMaterial({
    vertexColors:true, transparent:true, roughness:.42, clearcoat:.36, clearcoatRoughness:.23
  });
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{whaleTime:clock,field:u.field,time:u.time,other:u.other});
    shader.fragmentShader=dermis+shader.fragmentShader
      .replace('#include <color_fragment>',pigment)
      .replace('#include <roughnessmap_fragment>',`float roughnessFactor=mix(.59,.295,wetness);`)
      .replace('#include <normal_fragment_maps>',relief)
      .replace('#include <opaque_fragment>',fill);
    shader.vertexShader=rig+"\n"+shader.vertexShader
      .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
        restSkin=position;anatomy=whRegion;
        vec3 whPosition=position;
        whSwim(whPosition,objectNormal);`)
      .replace('#include <begin_vertex>',`vec3 transformed=whPosition;`);
  };
  const whale=new THREE.Mesh(sculpt(),material);
  whale.name='Megaptera';
  group.add(whale);
  return {group, update(tSeconds) { clock.value=tSeconds; }};
}
