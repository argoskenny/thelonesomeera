import * as T from 'three';
import { GeometryBatch, seededRandom, vec } from '../../shared/geometry';
import { metricUV } from '../../shared/procedural';
import type { Obstacle, WalkSurface } from '../../shared/types';
import type { Palette } from './materials';

const tau = 2 * Math.PI;
const steps = 168;
const bezels = [0, 1, 2, 0, 2, 3];

// The same cross-sections drive the stairs, their facing and foot placement.
function promenade() {
  const spline = new T.CatmullRomCurve3([
    [7,96], [14,91.5], [17,87], [17.5,80], [18.8,72], [18.3,65],
    [20,57], [27,52], [34,47], [38,37], [41,19]
  ].map(([x,z])=>vec(x,0,z)));
  const points=spline.getSpacedPoints(steps);
  const normals=points.map((_,i)=>{
    const t=points[Math.min(i+1,steps)].clone().sub(points[Math.max(i-1,0)]).normalize();
    return vec(-t.z,0,t.x);
  });
  const rise=(i:number)=>74+T.MathUtils.clamp(Math.floor(i)-18,0,7)/7+
      T.MathUtils.clamp(Math.floor(i)-30,0,20)*.15-T.MathUtils.clamp(Math.floor(i)-141,0,7)/7;
  const pos=(t:number,w:number,y:number)=>{
    const i=Math.min(steps-1,Math.max(0,Math.floor(t)));
    return points[i].clone().lerp(points[i+1],t-i)
      .addScaledVector(normals[i].clone().lerp(normals[i+1],t-i),w).setY(y);
  };
  const surfaces:WalkSurface[]=[
    {x:41,y:77,z:16.85,w:4,d:5},
    {x:7,z:96,w:9.2,d:9.2,y:74,heightAt:(x,z)=>Math.hypot(x-7,z-96)<4.41?74:undefined},
    {x:24,z:57,w:40,d:81,y:78,heightAt(x,z) {
      for(let i=0;i<steps;i++){
        const a=points[i],b=points[i+1],dx=b.x-a.x,dz=b.z-a.z;
        const u=((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz);
        if(u<-.14||u>1.14)continue;
        if((x-a.x-u*dx)**2+(z-a.z-u*dz)**2<1.54**2)return rise(i);
      }
      return undefined;
    }}
  ];
  return {pos,rise,surfaces};
}

export function buildTerraces(scene:T.Scene,m:Palette):{surfaces:WalkSurface[],obstacles:Obstacle[]} {
  const {pos,rise,surfaces}=promenade(),rng=seededRandom(75042),b=new GeometryBatch(true);
  const obstacles:Obstacle[]=[{x:41,z:14.05,minY:76.95,h:85,w:5.5,d:.19}];
  const masonry=m.stone.clone();
  masonry.color.set(0xffffff);
  masonry.vertexColors=true;
  const leaves=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.7});
  const dressed:number[]=[],tones:number[]=[],flora:number[]=[],leafColor:number[]=[];
  const joint=new T.Color(0x4e4546),stone=new T.Color(0xa69380),sand=new T.Color(0xd6bc93);
  const leafPaint=new T.Color();
  function quad(a:T.Vector3,c:T.Vector3,d:T.Vector3,e:T.Vector3,tint:T.Color,plant=false){
    const v=plant?flora:dressed, colors=plant?leafColor:tones;
    const q=[a,c,d,e];
    for(const i of bezels){
      const p=q[i]; v.push(p.x,p.y,p.z); colors.push(tint.r,tint.g,tint.b);
    }
  }
  function block(top:T.Vector3[],h:number,color:T.Color,bevel=.0,slope=0){
    const tint=color.clone().multiplyScalar(.73+.32*rng());
    const base=top.map((p,i)=>p.clone().setY(p.y-h-(i>1?slope:0)));
    if(bevel){
      const center=vec(0,0,0);
      for(const p of top)center.addScaledVector(p,.25);
      const inset=top.map(p=>p.clone().lerp(center,bevel));
      quad(inset[0],inset[1],inset[2],inset[3],tint);
      top.forEach(p=>p.y-=.017);
      for(let i=0;i<4;i++){
        const j=(i+1)%4;
        quad(top[i],top[j],inset[j],inset[i],tint);
      }
    }else quad(top[0],top[1],top[2],top[3],tint);
    tint.multiplyScalar(.83);
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      quad(base[i],base[j],top[j],top[i],tint);
    }
    quad(base[3],base[2],base[1],base[0],tint);
  }
  function strip(a:number,c:number,w1:number,w2:number,y:number,depth:number,color:T.Color,bevel=0,slope=0){
    block([pos(a,w1,y),pos(a,w2,y),pos(c,w2,y),pos(c,w1,y)],depth,color,bevel,slope);
  }
  const radial=(t:number,r:number,y:number)=>vec(7+r*Math.sin(t),y,96+r*Math.cos(t));
  function ring(t:number,u:number,r:number,R:number,y:number,d:number,color:T.Color,bevel=0) {
    block([radial(t,r,y),radial(t,R,y),radial(u,R,y),radial(u,r,y)],d,color,bevel);
  }
  const lampGlass=new T.MeshStandardMaterial({color:0xffc46e,emissive:0xff7b23,emissiveIntensity:5});
  const bright=new T.MeshBasicMaterial({color:0xfff6ce,toneMapped:false});
  const lights:number[]=[],diameters:number[]=[];
  function halo(p:T.Vector3,size:number){
    lights.push(p.x,p.y,p.z);
    diameters.push(size);
  }
  function lathe(points:number[][],mat:T.Material,segments=12){
    b.add(new T.LatheGeometry(points.map(([r,y])=>new T.Vector2(r,y)),segments),mat);
  }

  // Bronze tulip lamps and the taller harbour beacon.
  function post(p:T.Vector3,lit:boolean,beacon=false){
    b.at(p.x,p.z,0,()=>{
      b.box(.7,.23,.7,0,.12,0,m.dark);
      b.box(.58,.91,.58,0,.6,0,m.wall);
      b.box(.75,.11,.75,0,1.075,0,m.trim);
      b.box(.68,.08,.68,0,1.17,0,m.dark);
      if(!lit) {
        b.cylinder(.125,.21,.16,0,1.28,0,m.bronze,6);
        b.add(new T.OctahedronGeometry(.2).scale(1,1.7,1),m.gold,0,1.59,0);
        return;
      }
      if(beacon) {
        lathe([[.89,0],[.89,.24],[.7,.32],[.56,.85],[.67,1],[.59,1.5],[.45,1.8],
          [.3,4.1],[.49,5.6],[.61,5.79],[.64,6.1],[1,6.4],[1.1,6.66],[.44,6.67]],m.dark,18);
        for(let i=0;i<8;i++)b.at(0,0,i*tau/8,()=>{
          b.tube([vec(0,.83,.57),vec(0,2.3,.414),vec(0,4,.3),vec(0,5.63,.51),vec(0,6.37,1.02),vec(0,7.1,.96)],.066,m.gold,12);
          b.cylinder(0,.099,.52,0,7.28,.96,m.bronze,6);
        });
        for(const [y,r] of [[1.3,.67],[1.56,.61],[4.88,.44],[5.51,.51],[5.86,.63],[6.65,1.11]])b.torus(r,.065,0,y,0,m.gold);
        for(let i=0;i<12;i++) {
          const f=i*tau/12,x=.33*Math.sin(f),z=.33*Math.cos(f),h=.68+rng()*1.56;
          b.tube([vec(x,6.66,z),vec(x*.8,6.9+h*.35,z*.68),vec(x*.38-.17,6.83+h*.8,z*.41),vec(x+.05,6.72+h,z)],.08+rng()*.08,lampGlass,7);
        }
        b.sphere(.53,0,7.19,0,bright,vec(1,1.6,1));
        halo(vec(p.x,p.y+7.43,p.z),7.8);
        return;
      }
      lathe([[.24,1.21],[.18,1.31],[.1,1.42],[.088,1.72],[.24,1.89],[.26,1.96],[0,1.96]],m.bronze,8);
      b.cylinder(.212,.155,.46,0,2.18,0,lampGlass,8);
      for(const [radius,y] of [[.13,1.43],[.106,1.69],[.269,1.948],[.296,2.401]]){
        b.cylinder(radius,radius,.037,0,y,0,m.gold,10);
      }
      b.add(new T.OctahedronGeometry(.067),m.gold,0,2.734,0);
      b.cylinder(.07,.29,.29,0,2.54,0,m.bronze,8);
      b.cylinder(0,.08,.27,0,2.79,0,m.gold,6);
      for(let i=0;i<8;i++)b.at(0,0,i*tau/8,()=>{
        b.beam(vec(0,1.9,.188),vec(0,2.4,.246),.031,.027,m.bronze);
        b.beam(vec(0,1.9,.185),vec(.062,2.124,.186),.015,.017,m.gold);
        b.beam(vec(0,2.41,.237),vec(.062,2.124,.186),.014,.016,m.gold);
      });
      halo(vec(p.x,p.y+2.2,p.z),2.45);
    },p.y);
  }

  // Individual folded leaves catch rim light. Drooping runners vary in length.
  function sprig(p:T.Vector3,size:number,n:number,flowers=false){
    for(let i=0;i<n;i++){
      const t=tau*rng(),len=size*(.48+.59*rng());
      const dir=vec(Math.sin(t),0,Math.cos(t)),side=vec(dir.z,0,-dir.x);
      const end=p.clone().addScaledVector(dir,len).setY(p.y+len*(rng()*1.37-.37));
      const mid=p.clone().lerp(end,.55);mid.y+=.34*len;
      const w=len*(.14+.15*rng());
      const l=mid.clone().addScaledVector(side,w),r=mid.clone().addScaledVector(side,-w);
      l.y-=.14*len;r.y-=.12*len;
      leafPaint.setHSL(.185+.15*rng(),.33+.45*rng(),.115+.18*rng());
      quad(p,l,end,mid,leafPaint,true);
      quad(p,mid,end,r,leafPaint.multiplyScalar(.78),true);
      if(flowers&&i%6===0){
        const c=end.clone();c.y+=.067;
        const hue=leafPaint.set(i%12===0?0xf0c09b:0xd57169);
        // Lift the flower on a stem of two crossed leaflets.
        quad(end.clone().addScaledVector(dir,.007),end.clone().addScaledVector(dir,-.007),
          c.clone().addScaledVector(dir,-.003),c.clone().addScaledVector(dir,.003),new T.Color(0x4f651e),true);
        for(let j=0;j<5;j++){
          const f=tau*j/5;
          const tip=vec(.058*Math.sin(f),.032,.058*Math.cos(f)).add(c);
          const s=vec(.026*Math.cos(f),.002,-.026*Math.sin(f));
          quad(c,tip.clone().sub(s),tip.clone().addScaledVector(dir,.012),tip.clone().add(s),hue,true);
        }
      }
    }
  }
  function ivy(p:T.Vector3,dir:T.Vector3,L:number){
    const start=p.clone();
    sprig(start,.38,17,true);
    start.addScaledVector(dir,.16);
    for(let k=0;k<L;k+=.18){
      start.y-=.18;
      start.x+=.096*(rng()-.5);start.z+=.096*(rng()-.5);
      sprig(start,.16+(.17*rng())*(1-k/L),4);
    }
  }

  // Segmented masonry deck and voussoirs under the open spans.
  const piers=[0,26,53,78,104,128,150,168];
  function underside(i:number){
    let span=0;
    while(i>piers[span+1])span++;
    const u=(i-piers[span])/(piers[span+1]-piers[span]);
    return Math.min(rise(piers[span]),rise(piers[span+1]))-3-10*(1-Math.sqrt(Math.max(0,4*u*(1-u))));
  }
  for(const i of piers){
    if(!i)continue;
    const p=pos(i,0,rise(i)-8);
    b.at(p.x,p.z,0,()=>{
      b.cylinder(2.16,3.42,p.y+3,0,(p.y-3)/2,0,m.dark,10);
      b.cylinder(2.32,2.8,4,0,p.y-10,0,m.wall,10);
      for(let j=0;j<10;j++)b.at(0,0,tau*j/10,()=>{
        b.beam(vec(0,1,3.45),vec(0,p.y-5,2.11),.52,.62,m.wall);
        b.box(.73,.53,.78,0,p.y-5,2.08,m.trim);
      });
      for(const h of [p.y*.5,p.y-12,p.y-8,p.y-4.73])b.cylinder(2.96,2.82,.44,0,h,0,m.wall,10);
      b.cylinder(2.08,2.27,8,0,p.y+3.53,0,m.wall,10);
    });
  }
  for(let i=0;i<steps;i++){
    const y=rise(i),a=underside(i),d=underside(i+1);
    strip(i,i+1,-2.08,2.08,y-.24,y-a-.24,stone,0,a-d);
    strip(i,i+1,-2.26,2.26,y-.24,.28,joint);
    strip(i,i+1,-2.09,2.09,y-.04,.23,joint);
    strip(i+.019,i+.988,-2.22,2.22,a+.54,.62,sand,0,a-d);
    if(i<8)continue;
    const breaks = i%2 ? [-1.88,-.8,.2,1.26,1.88] : [-1.88,-1.38,-.32,.73,1.88];
    for(let j=0;j<4;j++) strip(i+.006,i+.994,breaks[j]+.004,breaks[j+1]-.004,i<=9?y+.003:y,.16,stone,.054);
    for(const s of [-1,1]){
      const off=2*s;
      strip(i,i+1,off-.19,off+.19,y+.76,.8,joint);
      const lower=Math.min(rise(i-1),rise(i+1),y);
      if(lower<y)strip(i,i+1,off-.26,off+.26,y-.033,.36,joint);
      for(let k=0;k<3;k++){
        const mid=off+.013*(rng()-.5);
        strip(i+.007,i+.993,mid-.21,mid+.21,y+.256*(k+1),.253,stone,.042);
      }
      strip(i+.006,i+.994,off-.273,off+.273,y+.89,.125,sand,.068);
      // A low gilt string course makes the stair edge easy to read at dusk.
      if(i<87) {
        const w=off-.212*s;
        strip(i,i+1,w-.018,w+.018,y+.681,.034,sand);
      }
      if(i%7===0&&!(s<0&&i===70)){
        const beacon=i===63&&s<0;
        const foot=pos(i,off+(beacon?-.36:0),y);
        if(beacon) {
          b.at(foot.x,foot.z,0,()=>{
            b.cylinder(1.27,1.04,.44,0,y-.17,0,m.wall,12);
            b.cylinder(1.27,.91,.22,0,y-.46,0,m.trim,12);
            b.cylinder(.95,.89,.82,0,y-.96,0,m.dark,12);
            b.cylinder(.97,.21,2.23,0,y-2.47,0,m.wall,12);
            b.cylinder(.33,.18,.54,0,y-3.56,0,m.bronze,10);
            b.add(new T.OctahedronGeometry(.23).scale(1,1.75,1),m.gold,0,y-3.93,0);
          });
        }
        post(foot,beacon||i%14===0,beacon);
        if(beacon)obstacles.push({x:foot.x,z:foot.z,w:1.5,d:1.5,minY:y-.2,h:y+8});
      }
      if(i<60&&i%4===2) sprig(pos(i,off-.34*s,y),.29,16,true);
      if((i>9&&i<14||i>30&&i<36||i>44&&i<49)&&s===-1){
        for(let n=0;n<3;n++)sprig(pos(i+n/3,off+.03,y+.887),.31,15,true);
      }
      if(i%7!==0&&rng()<.35) {
        const p=pos(i,off+.21*s,y+.88);
        ivy(p,pos(i,s,0).sub(pos(i,0,0)),.45+2.1*rng());
      }
    }
  }
  // Belvedere, including the two lower bays carrying the hanging gardens.
  function lookout(x:number,z:number,y:number,r:number,main=false){
    b.at(x,z,0,()=>{
      b.cylinder(r*.78,r*1.34,y+1,0,y/2-2.4,0,m.dark,24);
      for(let i=0;i<12;i++)b.at(0,0,tau*i/12,()=>{
        b.beam(vec(0,1,r*1.29),vec(0,y-6.48,r*.78),r*.25,r*.24,m.wall);
        b.box(r*.32,.71,r*.35,0,y-6.2,r*.77,m.dark);
        b.box(r*.28,3.8,r*.31,0,y-4.1,r*.73,m.wall);
        b.beam(vec(0,y-4.4,r*.79),vec(0,y-1.21,r*.95),r*.3,r*.27,m.dark);
      });
      b.cylinder(r*.97,r*.83,1.95,0,y-2.29,0,m.wall,24);
      b.cylinder(r*1.012,r,.39,0,y-1.41,0,m.trim,36);
      b.cylinder(r,r,1.18,0,y-.645,0,m.dark,48);
      b.cylinder(r*1.03,r,.21,0,y-.29,0,m.wall,48);
      for(const t of [-7.1,-6.57,-5.86,-3.26,-2.83,-2]) b.cylinder(r*.965,r*.93,.17,0,y+t,0,m.wall,36);
      if(!main)b.cylinder(r*.985,r,.08,0,y-.037,0,m.dark,36);
    });
    if(!main)for(let i=0;i<30;i++){
      const f=tau*i/30,u=vec(Math.sin(f),0,Math.cos(f));
      ivy(vec(x,y,z).addScaledVector(u,r),u,.65+3.2*rng());
      sprig(vec(x,y,z).addScaledVector(u,r*rng()),.55,11,true);
    }
  }
  lookout(7,96,74,5.1,true);
  lookout(12.55,97.3,72.71,3.15);
  lookout(14,61.5,76.12,3.23);

  // Radial paving laid in staggered rings, with a brass compass at the centre.
  for(let k=0;k<10;k++){
    const n=(k+1)*6;
    for(let i=0;i<n;i++){
      const t=(i+.5*(k%2))*tau/n;
      ring(t+.003,t+tau/n-.003,k*.51+.005,(k+1)*.51-.005,74,.092,k===2||k===8?sand:stone,.06);
    }
  }
  for(const r of [.27,.935,1.015,1.49,4.48])b.torus(r,.023,7,74.004,96,m.gold,undefined,64);
  b.cylinder(.267,.267,.06,7,73.987,96,m.bronze,32);
  for(let i=0;i<16;i++){
    const a=i*tau/16;
    b.at(7,96,a,()=>{
      const tip=i%2===0?1.39:.77;
      b.beam(vec(-.115,74.008,.26),vec(0,74.008,tip),.047,.027,m.bronze);
      b.beam(vec(.115,74.008,.26),vec(0,74.008,tip),.047,.026,m.gold);
    });
  }
  const n=48;
  for(let i=0;i<n;i++){
    const a=i*tau/n,u=(i+1)*tau/n;
    if(i>=13&&i<19)continue;
    ring(a,u,4.75,5.125,74.827,.86,joint);
    for(let j=0;j<3;j++)ring(a+.001,u-.001,4.71,5.141,74.278+j*.276,.27,stone,.056);
    ring(a+.001,u-.001,4.618,5.245,74.99,.159,sand,.058);
    if((i%4===0&&i!==20)||i===19){
      post(radial(a,4.922,74),i===24||i===4||i===19);
    }else if(rng()<.52||i>34&&i<41){
      const p=radial(a,5.14,74.97);
      ivy(p,vec(Math.sin(a),0,Math.cos(a)),1.16+3.44*rng());
      sprig(radial(a,4.51,74),.32,12,true);
    }
  }
  // Two sculpted stone buds facing the gorge.
  for(const i of [29,43]){
    const p=radial(i*tau/n,4.34,74);
    for(let j=0;j<12;j++){
      const t=tau*j/12, offset=vec(Math.sin(t),0,Math.cos(t));
      sprig(p.clone().addScaledVector(offset,.54),.41,13,true);
    }
    obstacles.push({x:p.x,z:p.z,w:1.03,d:1.03,minY:73.8,h:77});
    b.at(p.x,p.z,0,()=>{
      b.box(1.03,.19,1.03,0,.1,0,m.dark,.04);
      b.box(.89,1.31,.89,0,.84,0,m.wall,.035);
      b.box(1.06,.22,1.06,0,1.52,0,m.trim,.036);
      lathe([[.48,1.63],[.39,1.76],[.24,1.86],[.32,2],[.1,2.06]],m.bronze);
      for(let j=0;j<9;j++)b.at(0,0,tau*j/9,()=>{
        const g=new T.LatheGeometry([new T.Vector2(.11,1.92),new T.Vector2(.39,2.28),
          new T.Vector2(.39,2.48),new T.Vector2(.24,2.77),new T.Vector2(.003,3.14)],5,0,tau/9-.009);
        b.add(g,m.stone);
        b.tube([vec(0,1.92,.11),vec(0,2.28,.398),vec(0,2.48,.398),vec(0,2.77,.25),vec(0,3.14,.005)],.022,m.bronze,8);
      });
    },74);
  }

  // Warm spill is baked into the masonry colours to avoid 24 dynamic lights.
  for(let i=0;i<dressed.length;i+=3) {
    const x=dressed[i],y=dressed[i+1],z=dressed[i+2];
    if(y<73.7) continue;
    let light=0;
    for(let j=0;j<lights.length;j+=3) {
      const dx=x-lights[j],dz=z-lights[j+2];
      const d=dx*dx+dz*dz;
      if(d<12) light+=Math.max(0,1-d/12)**3;
    }
    tones[i]*=1+light*.8;
    tones[i+1]*=1+light*.29;
  }
  // Use a single additive pass for all lantern halos, independent of camera roll.
  const glow=new T.InstancedBufferGeometry();
  const unit=new T.PlaneGeometry(1,1);
  glow.setIndex(unit.index);
  glow.setAttribute('position',unit.attributes.position);
  glow.setAttribute('uv',unit.attributes.uv);
  glow.setAttribute('center',new T.InstancedBufferAttribute(new Float32Array(lights),3));
  glow.setAttribute('diameter',new T.InstancedBufferAttribute(new Float32Array(diameters),1));
  glow.instanceCount=diameters.length;
  const sprites=new T.Mesh(glow,new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      attribute vec3 center;
      attribute float diameter;
      varying vec2 tex;
      void main(){
        tex=uv-.5;
        vec4 eye=modelViewMatrix*vec4(center,1.);
        eye.xy+=position.xy*diameter;
        eye.z+=diameter*.119;
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`
      varying vec2 tex;
      void main(){
        float r=length(tex);
        if(r>=.5)discard;
        float a=max(0.,1.-r*2.);
        gl_FragColor=vec4(vec3(1.,.335,.073),.54*a*a*a+.23*exp(-r*5.)*a+exp(-r*27.));
      }`,
  }));
  sprites.frustumCulled=false;
  scene.add(sprites);
  // Bake lantern falloff into the walkway, avoiding dozens of live point lights.
  for(let i=0;i<dressed.length;i+=3){
    let lit=0;
    for(let j=0;j<lights.length;j+=3){
      const dy=dressed[i+1]-lights[j+1];
      if(dy>0||dy< -5.4)continue;
      const d=(dressed[i]-lights[j])**2+dy*dy+(dressed[i+2]-lights[j+2])**2;
      if(d<34)lit+=Math.max(0,5.7/(1+d)-.18);
    }
    tones[i]*=1+lit*1.5;tones[i+1]*=1+lit*.72;tones[i+2]*=1+lit*.16;
  }
  for(const [v,c,material] of [[dressed,tones,masonry],[flora,leafColor,leaves]] as const){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(v,3));
    g.setAttribute('color',new T.Float32BufferAttribute(c,3));
    g.setAttribute('uv',new T.BufferAttribute(new Float32Array(v.length/3*2),2));
    g.computeVertexNormals();
    metricUV(g,3.6);
    const mesh=new T.Mesh(g,material);
    mesh.castShadow=mesh.receiveShadow=true;
    scene.add(mesh);
  }
  b.flush(scene);
  return {surfaces,obstacles};
}
