import * as THREE from 'three';
import {groundShadowField} from './city-road.js';
import { buildPerson, lookCount, visitorLooks } from './crowd-model.js';

const FACE_URL = new URL('./assets/crowd-faces.webp',import.meta.url).href;
const PROFILE_URL = new URL('./assets/crowd-profiles.webp',import.meta.url).href;
const CLOTH_URL = new URL('./assets/crowd-clothing.webp',import.meta.url).href;
const TAU=Math.PI*2;
const walkStyles = [
  {speed:1.04, stride:.64, swing:.95},
  {speed:.81, stride:.61, swing:.72},
  {speed:1.21, stride:.73, swing:1.06},
  {speed:.69, stride:.50, swing:.61},
  {speed:1.09, stride:.47, swing:1.08},
];
const wrapAngle=(a)=>Math.atan2(Math.sin(a),Math.cos(a));
const mix=(a,b,t)=>a+(b-a)*t;
function generator(seed) {
  return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
}

const legRig = `
vec3 rotX(vec3 p,float a) {
  float c=cos(a),s=sin(a);
  return vec3(p.x,c*p.y-s*p.z,s*p.y+c*p.z);
}
vec3 bendLeg(vec3 p,float dir,float side,bool shin,float beat,float follow,float stride) {
    float thigh=-beat*.42*stride;
    float knee=max(0.,-follow-.02)*.67*stride+.04*stride;
    vec3 pivot=vec3(side*.10,.905,0.)*dir;
    vec3 hinge=vec3(side*.10,.459,0.)*dir;
    if(shin) p=rotX(p-hinge,knee)+hinge;
    return rotX(p-pivot,thigh)+pivot;
  }
`;

const rig = `
attribute float bodyJoint;
attribute float surfaceMap;
attribute vec3 profileCoords;
varying vec3 vProfile;
attribute vec4 instancePose;
varying float vSurfaceMap;
varying vec2 vCrowdUV;
${legRig}
vec3 rotY(vec3 p, float a) {
  float c=cos(a),s=sin(a);
  return vec3(c*p.x+s*p.z,p.y,c*p.z-s*p.x);
}
vec3 posed(vec3 p, float dir) {
  float phase=instancePose.x;
  float stride=instancePose.y;
  float task=instancePose.z;
  float attention=instancePose.w;
  float joint=bodyJoint;
  bool isArm=joint>4.5 && joint<8.5;
  bool isLeg=joint>.5 && joint<4.5;
  bool second=joint==2. || joint==4. || joint==6. || joint==8.;
  float side=joint==1. || joint==2. || joint==5. || joint==6. ? -1. : 1.;
  float beat=sin(phase+(side>0.?3.14159:0.));
  float follow=cos(phase+(side>0.?3.14159:0.));
  float work=step(.5,task);
  if (isLeg) p=bendLeg(p,dir,side,second,beat,follow,stride);
  if (isArm) {
    float upper=beat*.31*stride-.035;
    float elbow=-.09-.09*stride+.075*follow*stride;
    if(work>.5) {
      // Four counter jobs: stir, serve, chop and beckon. An elbow always bends forwards.
      if(task<1.5) { upper+=-.30-.12*sin(phase+side); elbow+=-.76-.21*cos(phase+side); }
      else if(task<2.5) { upper+=-.19-.21*sin(phase*.61+side); elbow+=-.66-.33*sin(phase*.61+side); }
      else if(task<3.5) { upper+=-.29-.10*sin(phase*1.8+side); elbow+=-.53-.31*sin(phase*1.8+side); }
      else if(side>0.) { upper+=-.15-.28*sin(phase*.66); elbow+=-.55-.27*sin(phase*.66); }
    } else {
      elbow-=attention*(side>0.?.83:.18);
      upper-=attention*(side>0.?.20:.08);
    }
    vec3 shoulder=vec3(side*.197,1.367,0.)*dir;
    vec3 hinge=vec3(side*.253,1.077,0.)*dir;
    if(second) p=rotX(p-hinge,elbow)+hinge;
    p=rotX(p-shoulder,upper)+shoulder;
  }
  if(joint==9.) {
    vec3 neck=vec3(0.,1.467,0.)*dir;
    float turn=.07*sin(phase*.5)+attention*.19;
    p=rotY(p-neck,turn)+neck;
    p=rotX(p-neck,work*.10+attention*.10)+neck;
  }
  vec3 waist=vec3(0.,.91,0.)*dir;
  if(!isLeg) {
    p=rotY(p-waist,.045*sin(phase)*stride)+waist;
    p=rotX(p-waist,.028*stride+work*(.05+.016*sin(phase)))+waist;
  }
  float bounce=(.5-.5*cos(phase*2.))*.018*stride;
  p.y+=dir*(bounce+.002*sin(phase*.47));
  return p;
}`;

function fabric(faces,clothes,profiles) {
  const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.88,metalness:0});
  material.onBeforeCompile=shader=>{
    shader.uniforms.faces={value:faces};
    shader.uniforms.clothes={value:clothes};
    shader.uniforms.profiles={value:profiles};
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\n'+rig)
      .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nobjectNormal=posed(objectNormal,0.);')
      .replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed=posed(transformed,1.); vSurfaceMap=surfaceMap; vCrowdUV=uv; vProfile=profileCoords;');
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>','#include <common>\nuniform sampler2D faces; uniform sampler2D clothes; uniform sampler2D profiles; varying vec3 vProfile; varying float vSurfaceMap; varying vec2 vCrowdUV;')
      .replace('#include <color_fragment>',`#include <color_fragment>
        if(vSurfaceMap>.5 && vSurfaceMap<1.5) diffuseColor.rgb*=mix(texture2D(faces,vCrowdUV).rgb,texture2D(profiles,vProfile.xy).rgb,vProfile.z)*1.14;
        if(vSurfaceMap>3.5) diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(faces,vCrowdUV).rgb,.55);
        else if(vSurfaceMap>2.5) diffuseColor.rgb*=texture2D(profiles,vCrowdUV).rgb*1.14;
        else if(vSurfaceMap>1.5) diffuseColor.rgb*=clamp(texture2D(clothes,vCrowdUV).rgb*3.5,.14,1.9);
      `);
  };
  return material;
}

function loopFor(points) {
  const segments=[];
  let length=0;
  for(let i=0;i<points.length;i++){
    const p=points[i],q=points[(i+1)%points.length];
    const dx=q.x-p.x,dz=q.z-p.z,len=Math.hypot(dx,dz);
    if(len<.001) continue;
    segments.push({x:p.x,z:p.z,dx:dx/len,dz:dz/len,start:length,end:length+len});
    length+=len;
  }
  return {length,segments};
}
function sample(loop,distance,offset) {
  const s=loop.segments.find(segment=>segment.end>distance) || loop.segments[0];
  const local=distance-s.start;
  return {x:s.x+s.dx*local+s.dz*offset,z:s.z+s.dz*local-s.dx*offset,angle:Math.atan2(s.dx,s.dz)};
}
// Short shop-to-shop circuits share the northern road with the longer neighbourhood loops.
// Parties browse both rows of counters and leave the central sightline open for the player.
function shoppingParties(city,loops,random) {
  const northRoad=city.roads.filter(r=>r.z1===r.z2).sort((a,b)=>a.z1-b.z1)[0];
  const northBlocks=[...city.districts].sort((a,b)=>a.z-b.z || a.x-b.x).slice(0,3);
  const sizes=[
    [2,1,3,1,2,1,2,1,2],
    [1,2,1,2,1,3,1],
    [2,1,2,1,2],
  ];
  const parties=[];
  northBlocks.forEach((district,index)=>{
    const left=district.x-15.1,right=district.x+15.1;
    const front=northRoad.z1-2.14,back=northRoad.z1+2.52;
    const stops=[[left+1,front],[right-1,front],[right,front+.72],[right,back-.72],
      [right-1,back],[left+1,back],[left,back-.72],[left,front+.72]];
    const route=loops.length;
    const loop=loopFor(stops.map(([x,z])=>({x,z})));
    loops.push(loop);
    sizes[index].forEach((size,slot)=>{
      const distance=((slot+.14+random()*.38)/sizes[index].length)*loop.length;
      parties.push({route,loop,distance,size,members:[],speed:.69+random()*.32,
        stepTimer:3+random()*8,pause:slot%3===1?2+random()*2:0,walking:false});
    });
  });
  return parties;
}

function nearestStall(stalls,x,z) {
  let closest=null,best=8.5**2;
  for(const stall of stalls){
    const d=(stall.x-x)**2+(stall.z-z)**2;
    if(d<best){closest=stall;best=d;}
  }
  return closest;
}

function approachAllowed(next,actor,player) {
  const dNext=(next.x-player.x)**2+(next.z-player.z)**2;
  const dNow=(actor.x-player.x)**2+(actor.z-player.z)**2;
  return dNext>.52**2 || dNext>=dNow;
}

function stepParties(parties,stalls,dt,player,random) {
  for(const group of parties){
    group.walking=false;
    if(group.pause>0){group.pause=Math.max(0,group.pause-dt);continue;}
    const next=(group.distance+group.speed*dt)%group.loop.length;
    const samples=group.members.map(actor=>sample(group.loop,(next+actor.trail+group.loop.length)%group.loop.length,actor.offset));
    const clearAhead=parties.every(other=>{
      if(other===group || other.route!==group.route) return true;
      const gap=(other.distance-group.distance+group.loop.length)%group.loop.length;
      return gap>(other.size===3?1.8:1.15)+group.speed*dt;
    });
    if(clearAhead && samples.every((point,i)=>approachAllowed(point,group.members[i],player))){
      group.walking=true;
      group.distance=next;
      group.members.forEach((actor,i)=>{
        actor.x=samples[i].x;actor.z=samples[i].z;
        actor.gaze=samples[i].angle;
      });
    }
    group.stepTimer-=dt;
    if(group.stepTimer<=0){
      group.pause=2+random()*4.5;
      group.stepTimer=6+random()*12;
      for(const actor of group.members){
        const stall=nearestStall(stalls,actor.x,actor.z);
        if(stall) actor.gaze=Math.atan2(stall.x-actor.x,stall.z-actor.z);
      }
    }
  }
}

function shadowGroup(capacity, city) {
  const disk=new THREE.PlaneGeometry(1,1);
  disk.rotateX(-Math.PI/2);
  const stance=new THREE.InstancedBufferAttribute(new Float32Array(capacity*2),2);
  stance.setUsage(THREE.DynamicDrawUsage);
  disk.setAttribute('stance',stance);
  const field=groundShadowField(city);
  const material=new THREE.ShaderMaterial({
    uniforms:{incident:{value:field.texture},extent:{value:field.extent}},
    vertexShader:`
      ${legRig}
      attribute vec2 stance;
      uniform sampler2D incident;
      uniform vec2 extent;
      varying vec2 footSpace,castSpace,lift;
      varying vec4 feet;
      varying float lengthOnGround,weight;
      void main(){
        float beat=sin(stance.x),follow=cos(stance.x);
        vec3 left=bendLeg(vec3(-.10,.014,.045),1.,-1.,true,beat,follow,stance.y);
        vec3 right=bendLeg(vec3(.10,.014,.045),1.,1.,true,-beat,-follow,stance.y);
        feet=vec4(left.xz,right.xz);
        float bounce=(.5-.5*cos(stance.x*2.))*.018*stance.y;
        lift=max(vec2(0.),vec2(left.y,right.y)+bounce-.014);
        vec3 origin=instanceMatrix[3].xyz;
        vec3 moment=texture2D(incident,origin.xz/extent+.5).rgb;
        vec2 direction=moment.rg*2.-1.;
        float strength=length(direction);
        vec2 away=strength>.02 ? direction/strength : vec2(0.,1.);
        vec2 sideways=vec2(away.y,-away.x);
        float scale=length(instanceMatrix[0].xz);
        lengthOnGround=clamp(strength*1.42,0.,1.20);
        weight=moment.b*min(1.,strength*2.);
        castSpace=vec2(position.x*1.14,mix(-.50,.54+lengthOnGround,position.z+.5));
        vec2 offset=sideways*castSpace.x+away*castSpace.y;
        footSpace=vec2(dot(offset,normalize(instanceMatrix[0].xz)),dot(offset,normalize(instanceMatrix[2].xz)));
        vec3 projected=origin+vec3(offset.x,0.,offset.y)*scale;
        gl_Position=projectionMatrix*viewMatrix*vec4(projected,1.);
      }`,
    fragmentShader:`
      varying vec2 footSpace,castSpace,lift;
      varying vec4 feet;
      varying float lengthOnGround,weight;
      void main(){
        vec2 left=(footSpace-feet.xy)/(vec2(.125,.23)+lift.x*.45);
        vec2 right=(footSpace-feet.zw)/(vec2(.125,.23)+lift.y*.45);
        float contact=.56*(exp(-dot(left,left)*1.7-11.*lift.x)+exp(-dot(right,right)*1.7-11.*lift.y));
        vec2 ambient=footSpace/vec2(.36,.29);
        contact+=.20*exp(-dot(ambient,ambient)*2.);
        vec2 shadow=vec2(castSpace.x/.37,(castSpace.y-lengthOnGround*.46)/(.30+.58*lengthOnGround));
        float castOpacity=.31*weight*exp(-dot(shadow,shadow)*2.6);
        gl_FragColor=vec4(0.,0.,0.,1.-(1.-contact)*(1.-castOpacity));
      }`,
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,
  });
  const mesh=new THREE.InstancedMesh(disk,material,capacity);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled=false;
  mesh.renderOrder=1;
  return mesh;
}

export function createCrowd(scene, city, assets={}) {
  const loader=new THREE.TextureLoader();
  const pending=[];
  function photo(existing,url){
    if(existing) return existing;
    let texture;
    pending.push(new Promise((resolve,reject)=>{texture=loader.load(url,resolve,undefined,reject);}));
    return texture;
  }
  const faces=photo(assets.crowdFaces,FACE_URL);
  const clothes=photo(assets.crowdClothing,CLOTH_URL);
  const profiles=photo(assets.crowdProfiles,PROFILE_URL);
  for(const texture of [faces,clothes,profiles]) {
    texture.colorSpace=THREE.SRGBColorSpace;
    texture.anisotropy=4;
  }
  const material=fabric(faces,clothes,profiles);
  const random=generator(39081);
  const loops=city.walkerRoutes.map(loopFor);
  const neighbourhoodCount=loops.length;
  const parties=shoppingParties(city,loops,random);
  const shoppers=parties.flatMap(party=>Array.from({length:party.size},(_,member)=>({party,member})));
  const actors=[], bins=[], draw=new THREE.Object3D();
  const root=new THREE.Group();
  root.name='榕安居民與攤商';
  scene.add(root);
  for(let index=0;index<lookCount*2;index++){
    const style=index%lookCount;
    const person=buildPerson(style,index>=lookCount);
    const capacity=style<visitorLooks?Math.ceil(102/visitorLooks):Math.ceil(154/(lookCount-visitorLooks));
    const poses=new THREE.InstancedBufferAttribute(new Float32Array(capacity*4),4);
    poses.setUsage(THREE.DynamicDrawUsage);
    person.geometry.setAttribute('instancePose',poses);
    const mesh=new THREE.InstancedMesh(person.geometry,material,capacity);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled=false;
    mesh.count=0;
    mesh.name=(style<visitorLooks?'遊客':'店員')+' '+(style+1);
    root.add(mesh);
    bins.push({...person,mesh,poses,count:0});
  }
  for(let i=0;i<102;i++){
    const style=(i*13)%visitorLooks, bin=bins[style];
    const shopper=shoppers[i],party=shopper?.party;
    const local=i-shoppers.length;
    const route=party?.route ?? local%neighbourhoodCount;
    const loop=loops[route];
    const slot=Math.floor(local/neighbourhoodCount);
    const routeCount=Math.floor((101-shoppers.length-route)/neighbourhoodCount)+1;
    const trail=shopper?.member===2?-1.03:shopper?.member===1?-.28:0;
    const distance=party ? (party.distance+trail+loop.length)%loop.length
      : ((slot+.14+random()*.46+route*.19)/routeCount*loop.length)%loop.length;
    const offset=party && party.size>1 ? [-.31,.32,-.08][shopper.member] : (random()-.5)*.46;
    const pos=sample(loop,distance,offset);
    const gait=bin.child?4:bin.elder?3:(i+Math.floor(i/3))%3;
    const stall=party?.pause?nearestStall(city.stalls,pos.x,pos.z):null;
    const actor={...pos,style,route,distance,offset,gait,party,trail,speed:party?.speed ?? walkStyles[gait].speed*(.85+random()*.3),
      phase:random()*TAU,energy:.8,pause:i%9===1? .5+random()*2:0,stepTimer:3+random()*16,
      gaze:stall?Math.atan2(stall.x-pos.x,stall.z-pos.z):pos.angle,attention:0,
      scale:bin.height/1.765*(.97+random()*.06),radius:bin.child?.18:.22,job:0};
    if(stall) actor.angle=actor.gaze;
    if(party) party.members.push(actor);
    actors.push(actor);
  }
  city.workerSites.slice(0,154).forEach((site,i)=>{
    const style=visitorLooks+(i*5)%(lookCount-visitorLooks);
    const phase=random()*TAU;
    actors.push({...site,style,homeX:site.x,homeZ:site.z,homeAngle:site.angle,phase,
      speed:.57+random()*.67,scale:bins[style].height/1.765*(.97+random()*.05),radius:.22,
      attention:0,energy:0,job:i<116?1+i%4:4,drift:random()*TAU});
  });
  const shadows=shadowGroup(actors.length,city);
  root.add(shadows);
  const cells=new Map();
  const hash=(x,z)=>(Math.floor(x/2)+100)*256+Math.floor(z/2)+100;
  function fillCells(){
    for(const a of cells.values()) a.length=0;
    for(const actor of actors){
      const key=hash(actor.x,actor.z);
      let bucket=cells.get(key);
      if(!bucket){bucket=[]; cells.set(key,bucket);}
      bucket.push(actor);
    }
  }
  function collision(x,z,radius,previousX,previousZ) {
    const key=hash(x,z);
    for(let dx=-1;dx<=1;dx++) for(let dz=-1;dz<=1;dz++){
      const list=cells.get(key+dx*256+dz);
      if(!list) continue;
      for(const a of list){
        const r=radius+a.radius;
        const distance=(a.x-x)**2+(a.z-z)**2;
        if(distance>=r*r) continue;
        if(previousX===undefined || distance<(a.x-previousX)**2+(a.z-previousZ)**2) return true;
      }
    }
    return false;
  }

  const blocks=(x,z,radius=.26)=>collision(x,z,radius);
  const blocksMove=(x,z,previousX,previousZ,radius=.26)=>collision(x,z,radius,previousX,previousZ);

  let distanceLimit=57, detailLimit=18;
  function update(dt,player=city.spawn) {
    dt=Math.max(0,Math.min(.1,dt));
    for(const bin of bins) bin.count=0;
    const forwardX=-Math.sin(player.yaw), forwardZ=-Math.cos(player.yaw);
    let visible=0;
    stepParties(parties,city.stalls,dt,player,random);
    for(const a of actors){
      if(a.job){
        a.phase+=dt*a.speed;
        a.drift+=dt*.31;
        const slide=.10*Math.sin(a.drift);
        a.x=a.homeX+Math.cos(a.homeAngle)*slide;
        a.z=a.homeZ-Math.sin(a.homeAngle)*slide;
        a.angle=a.homeAngle+.095*Math.sin(a.phase*.43);
      }else{
        const gait=walkStyles[a.gait],loop=loops[a.route];
        let walking=false;
        if(a.party){
          walking=a.party.walking;
          a.pause=a.party.pause;
          a.angle+=wrapAngle(a.gaze-a.angle)*Math.min(1,dt*(walking?6:2.4));
        }else if(a.pause>0){
          a.pause=Math.max(0,a.pause-dt);
          a.angle+=wrapAngle(a.gaze-a.angle)*Math.min(1,dt*2.4);
        }else{
          const distance=(a.distance+a.speed*dt)%loop.length;
          const next=sample(loop,distance,a.offset);
          // Keep people from walking into a stationary player; the open lane stays usable.
          if(approachAllowed(next,a,player)){
            a.x=next.x; a.z=next.z; a.distance=distance; walking=true;
            a.angle+=wrapAngle(next.angle-a.angle)*Math.min(1,dt*6);
          }
          a.stepTimer-=dt;
          if(a.stepTimer<=0){
            const closest=nearestStall(city.stalls,a.x,a.z);
            if(closest){
              a.pause=2+random()*4;
              a.gaze=Math.atan2(closest.x-a.x,closest.z-a.z);
            }
            a.stepTimer=7+random()*16;
          }
        }
        a.energy=mix(a.energy,walking?gait.swing:0,Math.min(1,dt*6));
        a.attention=mix(a.attention,a.pause>0?1:0,Math.min(1,dt*2.5));
        a.phase+=dt*(walking?Math.PI*a.speed/gait.stride:.72);
      }
      const dx=a.x-player.x, dz=a.z-player.z;
      if(dx*dx+dz*dz>distanceLimit**2 || dx*forwardX+dz*forwardZ < -2) continue;
      const bin=bins[a.style+(dx*dx+dz*dz>detailLimit**2?lookCount:0)],idx=bin.count++;
      draw.position.set(a.x,a.y ?? 0,a.z);
      draw.rotation.y=a.angle;
      draw.scale.setScalar(a.scale);
      draw.updateMatrix();
      bin.mesh.setMatrixAt(idx,draw.matrix);
      bin.poses.setXYZW(idx,a.phase,a.energy,a.job,a.attention);
      draw.position.y+=.003;draw.updateMatrix();
      shadows.geometry.attributes.stance.setXY(visible,a.phase,a.energy);
      shadows.setMatrixAt(visible++,draw.matrix);
    }
    for(const bin of bins){
      bin.mesh.count=bin.count; bin.mesh.visible=bin.count>0;
      if(bin.count){ bin.mesh.instanceMatrix.needsUpdate=true; bin.poses.needsUpdate=true; }
    }
    shadows.count=visible; shadows.instanceMatrix.needsUpdate=true;
    shadows.geometry.attributes.stance.needsUpdate=true;
    fillCells();
  }
  update(0,city.spawn);
  return {
    update,blocks,blocksMove,ready:Promise.all(pending), counts:{looks:lookCount,walkers:102,workers:actors.length-102,gaits:walkStyles.length},
    setQuality(quality){
      distanceLimit=quality==='low'?30:quality==='high'?72:52;
      detailLimit=quality==='low'?10:quality==='high'?26:17;
    },
  };
}
