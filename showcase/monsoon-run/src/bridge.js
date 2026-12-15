import * as T from 'three';
import {seed} from './course.js';

const {abs,cos,sin,PI,min}=Math;
const V=(x,y,z)=>new T.Vector3(x,y,z);
const offset=(a,x,y,z)=>V(a.x+x,a.y+y,a.z+z);
const signs=[-1,1];
function placard(type){
  const canvas=document.createElement('canvas');
  const sign=type==='plate',h=canvas.height=512,w=canvas.width=sign?1536:256;
  const c=canvas.getContext('2d');
  c.fillStyle=sign?'#143a36':'#f2a22a';c.fillRect(0,0,w,h);
  if(sign){
    c.fillStyle='#d5d1b6'; c.textAlign='center';
    c.font='bold 252px "PingFang TC", sans-serif';
    c.fillText('龍　瀑　橋',w/2,283);
    c.font='bold 92px Arial'; c.fillText('L O N G P U    /    0 7',w/2,434);
    c.lineWidth=13; c.strokeStyle='#e1dcc5';c.strokeRect(21,21,w-42,h-42);
  } else {
    c.fillStyle='#161a1b';
    for(let i=-1;i<5;i++){
      c.beginPath();c.moveTo(0,i*144);c.lineTo(w,i*144+127);
      c.lineTo(w,i*144+202);c.lineTo(0,i*144+75);c.fill();
    }
    c.lineWidth=11; c.strokeStyle='#ece6d5';c.strokeRect(7,7,w-14,h-14);
  }
  // Edge wear and oxidized rivets.
  const rand=seed(1943);
  for(let i=0;i<9600;i++){
    let x=w*rand(),y=h*rand(),edge=min(x,w-x,y,h-y);
    c.fillStyle=rand()>.3?'#332f2a56':'#b8b29348';let r=rand()*(edge<23?9:3.3);
    c.fillRect(x,y,r,r*.8);
  }
  for(let x of [.075,.925])for(let y of [.09,.91]){
    c.fillStyle='#101d1c';c.beginPath();c.arc(w*x,h*y,10,0,2*PI);c.fill();
    c.fillStyle='#867d6a';c.beginPath();c.arc(w*x,h*y-3,7,0,2*PI);c.fill();
  }
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  return new T.MeshStandardMaterial({map:tex,emissiveMap:tex,emissive:0xffffff,emissiveIntensity:sign?.16:.33,roughness:.36,side:T.DoubleSide});
}

// Build all spans from one-dimensional surveyed heights. Every timber and wire
// uses real geometry, combined into one draw per finish per bridge.
function beamBatch(group,material,shadow=true){
  const xyz=[],uv=[],color=[],indices=[];
  function quad(a,b,c,d,shade,l=1,w=1,u=0,v=0){
    const k=xyz.length/3;
    for(const p of [a,b,c,d]){xyz.push(p.x,p.y,p.z);color.push(shade,shade,shade)}
    uv.push(u,v,u+w,v,u+w,v+l,u,v+l);
    indices.push(k,k+1,k+2,k,k+2,k+3);
  }
  function section(a,b){
    const axis=b.clone().sub(a),len=axis.length();axis.normalize();
    const across=V(0,1,0);
    if(abs(axis.y)>.85)across.set(0,0,1);
    across.cross(axis).normalize();
    const up=axis.clone().cross(across);
    return {axis,across,up,len};
  }
  function beam(a,b,w,h,c=1){
    const {across,up,len}=section(a,b);
    const P=(p,x,y)=>p.clone().addScaledVector(across,x*w/2).addScaledVector(up,y*h/2);
    const corners=p=>[P(p,-1,-1),P(p,1,-1),P(p,1,1),P(p,-1,1)];
    const A=corners(a),B=corners(b);
    let u=abs(a.x*.316+a.z*.429)%1,v=abs(b.x*.323+b.z*.561)%1;
    for(let i=0;i<4;i++){
      let j=(i+1)%4;
      quad(A[i],A[j],B[j],B[i],c*(i===0?.54:1),len*.158,(i%2?h:w)*.83,u,v);
    }
    quad(A[0],A[3],A[2],A[1],c*.69,h,w,u,v);
    quad(B[0],B[1],B[2],B[3],c*.68,h,w,u,v);
  }
  function cable(a,b,r,c=1,n=6,end=false){
    const {across,up,len}=section(a,b);
    function radial(p,t){return p.clone().addScaledVector(across,r*cos(t)).addScaledVector(up,r*sin(t))}
    let f=radial(a,0),g=radial(b,0);
    for(let j=1;j<=n;j++){
      const t=2*PI*j/n,h=radial(a,t),k=radial(b,t);
      quad(f,h,k,g,c,len*.4,.12);
      if(end){quad(a,h,f,a,c*.8);quad(b,g,k,b,c);}
      f=h;g=k;
    }
  }
  function commit(){
    if(!xyz.length)return;
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setAttribute('color',new T.Float32BufferAttribute(color,3));
    g.setIndex(indices);g.computeVertexNormals();
    const mesh=new T.Mesh(g,material);mesh.castShadow=shadow;mesh.receiveShadow=true;
    group.add(mesh);
  }
  return {beam,cable,quad,commit};
}
function woodMaterial(texture,vars){
  const mat=new T.MeshStandardMaterial({color:0x917e71,map:texture,bumpMap:texture,bumpScale:.036,vertexColors:true,roughness:.47,side:T.DoubleSide});
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,vars);
    s.vertexShader='varying vec3 timberPos, timberLocal;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      timberPos=(modelMatrix*vec4(position,1.)).xyz;
      timberLocal=position;
    `);
    s.fragmentShader='uniform vec4 vehicle; uniform vec2 heading; uniform vec4 timberWeather; varying vec3 timberPos,timberLocal;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>',`
      float g=texture2D(map,vMapUv).r;
      float crown=1.-smoothstep(1.9,2.61,abs(timberLocal.x));
      float track=exp(-12.*pow(abs(abs(timberLocal.x)-.99),2.));
      vec3 stain=texture2D(map,timberLocal.xz*vec2(.21,.137)+timberLocal.y*vec2(.13,.08)).rgb;
      float patina=smoothstep(.19,.48,stain.r);
      float wet=clamp(1.31-1.91*g-.47*patina+.17*track,0.,1.);
      float roughnessFactor=mix(.63,.209,wet);
      float edge=smoothstep(2.16,2.558,abs(timberLocal.x));
      float weather=clamp(1.-2.17*stain.r+edge*.32+.22*track,0.,1.);
      diffuseColor.rgb*=mix(vec3(.82,.86,.84),vec3(.26,.34,.19),weather)*mix(.57,1.,patina);
      diffuseColor.rgb*=1.-.31*track;
    `).replace('#include <opaque_fragment>',`
      vec2 delta=timberPos.xz-vehicle.xz;
      vec2 rel=vec2(dot(delta,vec2(-heading.y,heading.x)),dot(delta,heading));
      vec2 closest=abs(rel)-vec2(.90,1.35);
      float grounded=1.-smoothstep(.35,1.5,vehicle.y-timberPos.y);
      vec2 footprint=vec2(rel.x*.58,(rel.y+.34)*.35);
      float ao=clamp(.89*exp(-dot(footprint,footprint))+.78*exp(-dot(closest*vec2(3.6,2.1),closest*vec2(3.6,2.1))),0.,.91)*grounded;
      float beam=step(0.,vehicle.w)*smoothstep(1.85,4.2,rel.y)*exp(-length(vec2(max(0.,abs(rel.x)-.83)*3.5,rel.y-5.))*0.142);
      float aim=1.-smoothstep(.24,.62,abs(rel.x)/(abs(rel.y)+.01));
      float rear=step(0.,vehicle.w)*exp(-abs(abs(rel.x)-.78)*4.-abs(rel.y+2.63)*1.18);
      outgoingLight+=beam*aim*(vec3(.095,.087,.074)+diffuseColor.rgb*vec3(3.9,3.6,2.9));
      outgoingLight+=vec3(1.,.024,.002)*rear*(.17+vehicle.w*.53);
      outgoingLight*=(1.-ao)*mix(.46,.79,patina)*(1.-.27*track)*(1.-.32*edge);
      outgoingLight*=mix(vec3(1.),vec3(.74,.92,.61),.74*edge*(1.-patina));
      float lampDist=length(vec2(abs(timberLocal.x)-2.716,min(abs(timberLocal.z+1.177),abs(timberLocal.z+timberWeather.z-2.49))));
      float lamp=exp(-lampDist*1.98)*(.73+.19*patina+.08*sin(timberWeather.x*16.));
      outgoingLight+=vec3(.121,.047,.011)*lamp*(.33+wet);
      gl_FragColor=vec4(outgoingLight,1.-.103*wet*crown*(1.-ao));
    `);
  };
  return mat;
}

export async function createBridge(scene,course,vars={}){
  const bark=await new T.TextureLoader().loadAsync('./forest/camphor-diff.webp');
  bark.colorSpace=T.SRGBColorSpace;
  bark.wrapS=bark.wrapT=T.RepeatWrapping;bark.anisotropy=8;
  const timberWeather={value:new T.Vector4()};
  const surfaces={
    timber:woodMaterial(bark,{timberWeather,vehicle:vars.vehicle||{value:new T.Vector4(0,0,0,0)},heading:vars.heading||{value:new T.Vector2(0,-1)}}),
    iron:new T.MeshStandardMaterial({map:bark,color:0x766960,metalness:.52,roughness:.37,vertexColors:true,side:T.DoubleSide}),
    strand:new T.MeshStandardMaterial({color:0x4a4943,metalness:.64,roughness:.57,vertexColors:true,side:T.DoubleSide}),
    warning:placard('hazard'),
    plate:placard('plate'),
    amber:new T.MeshStandardMaterial({color:0xffaf3b,emissive:0xff6b06,emissiveIntensity:4.8,side:T.DoubleSide}),
    reflect:new T.MeshStandardMaterial({color:0xffc158,emissive:0xff7909,emissiveIntensity:1.6,side:T.DoubleSide})
  };
  const spans=[];
  for(const [start,end] of course.spans){
    const group=new T.Group(),base=course.base(start);
    group.name='龍瀑橋';
    group.position.set(base.x,base.y,base.z);group.rotation.y=-base.a;
    const L=end-start,rand=seed(9412+start);
    const P=(x,y,s)=>V(x,course.base(start+s).y-base.y+y,-s);
    const {timber,iron,strand,warning,plate,amber,reflect}=Object.fromEntries(Object.entries(surfaces).map(([name,material])=>[name,beamBatch(group,material,['timber','iron'].includes(name))]));
    function board(batch,d,h,s,w,t,mirror=false){
      const half=w*(mirror?-.5:.5);
      batch.quad(P(d-half,h-t/2,s),P(d+half,h-t/2,s),P(d+half,h+t/2,s),P(d-half,h+t/2,s),1);
    }
    function lamp(d,h,s,r=.116){
      const cap=y=>P(d,h+y,s);
      iron.cable(cap(-.115),cap(-.074),r*1.3,1.1,9,true);
      amber.cable(cap(-.077),cap(.127),r,1,10,true);
      iron.cable(cap(.126),cap(.17),r*1.19,1.08,9,true);
      for(let k=0;k<4;k++){
        const x=cos(k*PI/2)*r,y=sin(k*PI/2)*r;
        strand.cable(offset(cap(-.081),x,0,y),offset(cap(.129),x,0,y),.009,.86,4);
      }
    }
    // Interlocked timbers and pitch-black seal in the thin expansion joints.
    const count=Math.round((L+.44)/.297);
    const plank=(L+.44)/count;
    for(let i=0;i<count;i++){
      const s=(i+.5)*plank-.22;
      const dy=(rand()-.5)*.013,skew=(rand()-.5)*.008;
      const r=2.645+.066*rand();
      timber.beam(P(-r,-.076+dy,s+skew),P(r,-.076-dy,s-skew),plank-.009,.151,.52+.48*rand());
      for(let d of signs){
        const x=d*(2.016+rand()*.06),y=dy*(-d)*.72;
        strand.cable(P(x,y-.009,s),P(x,y+.005,s),.022,.76,5,true);
      }
    }
    const segments=Math.ceil(L/3.46),setback=1.83,span=L-setback*2;
    for(let i=0;i<segments;i++){
      const a=L*i/segments,b=L*(i+1)/segments;
      timber.beam(P(0,-.169,a-.03),P(0,-.169,b+.03),5.23,.071,.088);
      for(let d of signs){
        // Longitudinal reinforcement strips, offset scarf joints and nail heads.
        for(let j of [0,1]){
          const x=d*(.81+j*.357),tone=.45+.29*rand();
          const y=.012+rand()*.004;
          timber.beam(P(x,y,a),P(x,y,b-.008),.343,.023,tone);
          for(let s of [a+.112,b-.112])strand.cable(P(x,.021,s),P(x,.031,s),.016,.99,5,true);
        }
        for(let x of [.91,2.174])timber.beam(P(x*d,-.354,a-.026),P(x*d,-.354,b+.026),.29,.41,.71);
        timber.beam(P(d*2.54,.075,a-.054),P(d*2.54,.075,b+.03),.218,.167,.72);
        // Rail has a low open field of view down the gorge.
        const left=i===0?setback+.28:a-.041;
        const right=i===segments-1?L-setback-.713:b+.032;
        timber.beam(P(2.61*d,.877,left),P(2.61*d,.877,right),.137,.159,.79+.15*rand());
        for(let y of [.365,.587])strand.cable(P(2.613*d,y,left),P(2.613*d,y,right),.022,.76);
        if(i===0){
          timber.beam(P(2.617*d,.378,-.095),P(2.617*d,.378,setback-.407),.117,.103,.81);
          timber.beam(P(2.617*d,.378,L-setback+.437),P(2.617*d,.378,L+.121),.117,.103,.81);
        }
        timber.beam(P(2.647*d,-.461,a),P(2.647*d,1.061+rand()*.112,a),.181,.171,.93);
        timber.beam(P(2.921*d,-.329,a),P(2.649*d,.675,a),.126,.112,.84);
        iron.beam(P(d*2.648,.723,a),P(d*2.648,.824,a),.212,.2,1.18);
        iron.beam(P(d*2.648,1.031,a),P(d*2.648,1.063,a),.205,.215,1.31);
        strand.cable(P(d*2.54,.767,a),P(d*2.521,.767,a),.044,1.24,6,true);
        reflect.beam(P(d*2.642,.947,a-.103),P(d*2.642,1.034,a-.103),.098,.017);
      }
      timber.beam(P(-3.112,-.377,a),P(3.112,-.377,a),.297,.241,.82);
    }
    // Raked trestle bents, mortised portals and galvanized cable saddles.
    for(let s of [setback,L-setback]){
      const direction=s<.5*L?1:-1;
      for(let d of signs){
        for(let side of signs){
          const foot=s+side*.343;
          timber.beam(P(2.737*d,-7.2,foot),P(2.843*d,5.911,foot),.398,.417,.899);
          timber.beam(P(3.65*d,-9.15,foot),P(2.737*d,-.39,foot),.246,.268,.72);
          timber.beam(P(d*2.74,-5.42,foot),P(-d*2.74,-.564,foot),.244,.235,.8);
          timber.beam(P(2.853*d,3.661,foot),P(d*1.381,5.238,foot),.249,.258,.83);
        }
        for(let y of [.19,1.727,3.6,4.271,5.484]){
          const p=d*(2.785+y*.011);
          iron.beam(P(p,y-.114,s),P(p,y+.094,s),.491,1.183,1.04);
          for(let k of signs)strand.cable(P(p+k*.164,y,s-.585),P(p+k*.164,y,s-.611),.039,1.7,6,true);
        }
        for(let y of [1.184,3.073,5.1])timber.beam(P(2.785*d,y,s-.499),P(2.785*d,y,s+.499),.379,.23,.81);
        const x=d*2.723;
        const f=s-.654;
        iron.beam(P(x,.433,f+.055),P(x,1.649,f+.055),.586,.091,.92);
        board(warning,x,1.04,f,.551,1.187,d>0);
        iron.beam(P(x,1.663,s),P(x,1.663,f-.075),.179,.12,.93);
        lamp(x,1.822,f);
        iron.cable(P(2.698*d,5.759,s),P(3.021*d,5.759,s),.227,.93,12,true);
        for(let k of [-1,1]){
          strand.cable(P(d*2.871+.093*k,5.98,s),P(d*3.693+.17*k,.084,s-9.937*direction),.046,1.38,8);
          timber.beam(P(d*3.683+.19*k,-.764,s-9.937*direction),P(d*3.683+.19*k,.616,s-9.937*direction),.221,.219,.88);
        }
      }
      for(let k of [-1,1])timber.beam(P(-3.201,5.125,s+k*.341),P(3.201,5.125,s+k*.341),.4,.464,.96);
      timber.beam(P(-3.194,5.583,s),P(3.194,5.583,s),.254,.145,.98);
      iron.beam(P(-1.091,5.164,s-.56),P(1.091,5.164,s-.56),.095,.752,.89);
      board(plate,0,5.164,s-.614,2.116,.701);
      for(let d of signs){
        lamp(d*2.83,6.045,s);
        iron.beam(P(d*2.83,5.911,s-.406),P(d*2.83,5.911,s+.405),.286,.147,1.1);
      }
    }
    for(let d of signs){
      const sag=t=>1.343+4.625*(2*t-1)**2;
      const point=(t,k)=>P(d*2.871+k*.093,sag(t),setback+t*span);
      const n=Math.round(span/2);
      for(let i=0;i<n;i++){
        let t=i/n;
        for(let k of signs){
          strand.cable(point(t,k),point(t+.5/n,k),.053,1.51,8);
          strand.cable(point(t+.5/n,k),point(t+1/n,k),.053,1.51,8);
        }
        if(i===0)continue;
        const s=setback+t*span,y=sag(t);
        iron.beam(P(d*2.871,y-.092,s),P(d*2.871,y+.083,s),.331,.118,1.26);
        strand.cable(P(d*2.871,y,s),P(d*2.816,-.342,s),.021,1.23);
        iron.cable(P(d*2.816,-.377,s),P(d*2.821,-.192,s),.063,1.21,6,true);
        timber.beam(P(d*2.984,-.343,s),P(d*1.925,-.343,s),.126,.185,.66);
      }
    }
    // Rust-coloured binding straps at the approach anchorages.
    for(let direction of signs)for(let d of signs){
      const s=(direction>0?setback:L-setback)-9.937*direction;
      const x=d*3.683;
      for(let y of [.211,.493])iron.beam(P(x,y,s),P(x,y+.076,s),.687,.275,1.27);
      for(let k of signs)strand.cable(P(x+k*.193,.56,s-.141),P(x+k*.193,.56,s-.177),.026,1.14,6,true);
    }
    for(const batch of [timber,iron,strand,warning,plate,amber,reflect])batch.commit();
    spans.push({group,start,end});
    for(const child of group.children)if(child.material===surfaces.timber){
      child.onBeforeRender=()=>{timberWeather.value.z=L};
    }
    scene.add(group);
  }
  return {update(s,time,flash=0){
    for(const {group,start,end} of spans)group.visible=s>start-171&&s<end+33;
    timberWeather.value.x=time;
    surfaces.amber.emissiveIntensity=5.9+.32*sin(time*17)+flash*.45;
  }};
}
