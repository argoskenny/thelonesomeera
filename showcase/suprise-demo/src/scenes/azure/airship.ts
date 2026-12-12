import * as T from 'three';
import { GeometryBatch, vec, seededRandom } from '../../shared/geometry';
import type { Palette } from './materials';

const circle = Math.PI * 2;
const up = vec(0, 1, 0);
type V = T.Vector3;
type Surface = (u: number, v: number) => V;
const curve = (pts:number[][]) => new T.CatmullRomCurve3(pts.map(p => vec(p[0], p[1], p[2])));

// The hull sections and the flying bow use the same lofting routine. Preserve
// indices until the normals have been blended through the length of the shell.
function panel(surface:Surface, width:number, height:number) {
  const geometry = new T.BufferGeometry(), p:number[]=[], uv:number[]=[], indices:number[]=[];
  for(let j=0;j<=height;j++) for(let i=0;i<=width;i++) {
    const point=surface(i/width,j/height);
    p.push(point.x,point.y,point.z);
    uv.push(i/width,j/height);
    const k=i+j*(width+1);
    if(i && j) indices.push(k-width-2,k-width-1,k,k-width-2,k,k-1);
  }
  geometry.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function buildAirship(scene:T.Scene, m:Palette) {
  const ship=new T.Group(), b=new GeometryBatch(), random=seededRandom(41);
  ship.name='The Nautilus • 空港信使';
  scene.add(ship);
  const plate=(color:number, metalness:number, roughness:number)=>{
    const alloy=m.roof.clone();
    alloy.color.setHex(color);
    alloy.normalScale.set(.075,.075);
    alloy.metalness=metalness;
    alloy.roughness=roughness;
    alloy.side=T.DoubleSide;
    return alloy;
  };
  const indigo=plate(0x454161,.47,.66), blue=plate(0x506c89,.51,.59),
    silver=plate(0x8aabbe,.66,.47), brass=plate(0xe5a668,.64,.52),
    bronze=plate(0x976057,.55,.66), ribs=plate(0x282332,.37,.65),
    silk=plate(0x74384f,.45,.67), copper=plate(0x874755,.56,.66);
  const warm=new T.MeshStandardMaterial({color:0xffd882,emissive:0xff801f,emissiveIntensity:3.9});
  const amber=new T.MeshStandardMaterial({color:0xe9b177,emissive:0xff6222,emissiveIntensity:1.6});
  const cool=new T.MeshStandardMaterial({color:0xc2ffff,emissive:0x17d8ff,emissiveIntensity:3});
  const lights:number[]=[], spans:number[]=[], colors:number[]=[];
  function glow(p:V,w:number,isCool=false) {
    lights.push(p.x,p.y,p.z);
    spans.push(w);
    colors.push(...(isCool?[.045,.66,.94]:[1,.39,.095]));
  }
  const draw=(line:(u:number)=>V, r:number, mat:T.Material, n=22)=>{
    const pts=Array.from({length:n+1},(_,i)=>line(i/n));
    b.tube(pts,r,mat,n);
  };
  const disk=(r:number,h:number,p:V,axis:V,mat:T.Material,n=12)=>{
    const geo=new T.CylinderGeometry(r,r,h,n,1,false);
    geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,axis));
    b.add(geo,mat,p.x,p.y,p.z);
  };
  const lathe=(profile:number[][],mat:T.Material,segments=24)=>{
    b.add(new T.LatheGeometry(profile.map(q=>new T.Vector2(q[0],q[1])),segments),mat);
  };

  // Each section stores the beam, waterline and fore/aft shift of the keel.
  const radius=curve([[.012,-20,.02],[.36,-14,.55],[1.12,-10,1.72],[3.25,-7,5.3],
    [5.2,-4,8.2],[6.5,.1,10.3],[6,3.4,9.6]]);
  const keel=(v:number)=>3.8*(1-T.MathUtils.smoothstep(v,.16,.80));
  function shell(a:number,v:number,offset=0) {
    const q=radius.getPoint(v);
    return vec(Math.sin(a)*(q.x+offset),q.y,Math.cos(a)*(q.z+offset)+keel(v));
  }
  b.add(panel((u,v)=>shell(u*circle,v,-.029),64,45),ribs);
  const deck=new T.CylinderGeometry(1,1,.22,56);
  deck.scale(6,1,9.6);
  b.add(deck,ribs,0,3.4);
  for(let i=0;i<14;i++) {
    const meridian=(v:number)=>(i+(v-.35)*.75)*circle/14;
    const stripe:Surface=(u,v)=>shell(meridian(v)+(u-.5)*.424,.03+.96*v,.046+.10*Math.sin(u*Math.PI));
    b.add(panel(stripe,5,23),[indigo,blue,indigo,blue][i%4]);
    draw(v=>stripe(0,v),.053,bronze);
  }
  for(const [v,r] of [[.18,.078],[.273,.105],[.36,.084],[.43,.09],[.75,.18],[.947,.09],[.996,.18]]) {
    draw(u=>shell(u*circle,v,.05),r,brass,48);
  }
  // Fins grow from the keel. Their fluting is part of the mesh so a low sun
  // catches the edges at a glancing angle from either side.
  function leaf(side:number, outer:number[][], inner:number[][], material:T.Material, ribsCount=3) {
    const left=curve(outer),right=curve(inner);
    const blade:Surface=(u,v)=>{
      const p=left.getPoint(v).lerp(right.getPoint(v),u);
      p.x+=Math.sin(Math.PI*u)*Math.sin(Math.PI*v)*(.76+.045*Math.sin(circle*ribsCount*u));
      p.x*=side;
      return p;
    };
    b.add(panel(blade,14,30),material);
    draw(t=>blade(0,t),.126,silver,30);
    draw(t=>blade(1,t),.118,bronze,30);
    for(let i=1;i<ribsCount;i++)draw(t=>blade(i/ribsCount,t),.042,brass,24);
    return blade;
  }
  for(const s of [-1,1]) {
    // Sweep of the outer stern against the water below.
    leaf(s,[[.16,-12,3.1],[2.5,-7.3,-2.6],[4.35,-4.2,-9.4],[4.8,4.1,-11.1],[3.65,10.8,-13.2]],
      [[.13,-12,3.15],[3.5,-6.9,-.7],[6.9,-.8,-5.3],[5.2,3.32,-9.5],[3.65,10.8,-13.2]],blue,4);
    // Scythe-like prows and copper lines which follow their compound curves.
    const prow=leaf(s,[[.04,-13.3,4.3],[1.5,-6.2,8.6],[1.3,-.8,11.5],[.8,4.3,13.85],[.02,10.3,17.3]],
      [[.05,-13.3,4.3],[2.7,-5.4,5.95],[4.7,1.8,7.2],[3.45,4.85,9.5],[.02,10.3,17.3]],blue,3);
    // The leading edge closes around a rounded brass cutwater.
    b.add(panel((u,v)=>{
      const p=prow(0,v);
      p.x*=u;
      p.z+=Math.cos(u*Math.PI/2)*.35;
      return p;
    },6,30),bronze);
    draw(t=>prow(.16,t),.04,bronze);
    for(let j=1;j<6;j++){
      const t=.31+.111*j;
      draw(u=>prow(u,t-.042*Math.sin(Math.PI*u)),.025,indigo,9);
    }
    const crescent=leaf(s,[[.15,-12.75,4],[3,-6.8,6.8],[6.2,-1.6,6.35],[5.9,5.7,4.6],[2.65,10.1,6.1],[1.7,14.4,8.8]],
      [[.15,-12.75,4],[4.7,-4.45,3.92],[6.8,.9,.9],[6.1,5.95,1.6],[3,9.6,5.95],[1.7,14.4,8.8]],indigo,3);
    draw(t=>crescent(.11,t),.047,brass);
    draw(t=>crescent(.88,t),.042,silver);
    for(let i=0;i<20;i++) {
      const u=.22+i*.0292;
      const p=crescent(.218,u);
      b.add(new T.OctahedronGeometry(.093),brass,p.x,p.y,p.z);
    }
    for(let i=0;i<5;i++){
      draw(t=>crescent(t,.26+.086*i-.06*Math.sin(t*Math.PI)),.037,blue,12);
    }
    // The scalloped edge of the large wing is chased with a brass flourish.
    for(let j=0;j<2;j++){
      draw(t=>crescent(.33+.10*(1-t)*Math.cos(t*circle),.55+.26*t+.036*Math.sin(t*circle)+j*.02),.031,brass,18);
    }
    // A string of recessed amber scuttles follows the curve of the bow.
    const rail=curve([[2.6,-6.1,7.16],[4.1,-3.8,7.58],[4.93,-.1,7.23],[5.13,4.53,5.8]]);
    for(let i=0;i<10;i++) {
      const p=rail.getPoint(i/9);p.x*=s;
      const normal=vec(.59*s,-.16,.80).normalize();
      p.addScaledVector(normal,.26);
      disk(.42,.29,p,normal,bronze);
      disk(.32,.41,p,normal,brass);
      p.addScaledVector(normal,.23);
      disk(.207,.085,p,normal,i%3?warm:amber);
      glow(p.clone().addScaledVector(normal,.08),2.4);
    }
    // The strip is bonded into a continuous fluted fairing between the two blades.
    const shoulder:Surface=(u,v)=>{
      const p=rail.getPoint(v);
      p.x*=s;
      const q= u>.5 ? crescent(0,.28+.268*v) : prow(1,.242+.427*v);
      return p.lerp(q,Math.abs(.5-u)*2);
    };
    b.add(panel(shoulder,8,20),blue);
    for(const u of [.24,.74])draw(v=>shoulder(u,v),.045,brass);
    draw(v=>shoulder(.5,v),.39,ribs,23);
    // Two short stays suspend the upper shoulder from the promenade.
    b.tube([shoulder(.5,1),vec(4.12*s,4.85,4.84),vec(3.82*s,5.2,2.81)],.126,bronze,10);
    // Long keel fan, with a row of windows just beneath its upper lip.
    const flange=leaf(s,[[.23,-12.5,3.69],[2.7,-8.2,1.9],[5.95,-4.9,-2.3],[6.8,-.85,-6.2],[5.4,4.3,-7.8]],
      [[.23,-12.5,3.69],[3.18,-6.1,2.8],[6.58,-3.1,.7],[7.6,.38,-3.9],[5.4,4.3,-7.8]],blue,2);
    for(let j=0;j<9;j++) {
      const p=flange(.56,.21+.062*j),normal=vec(s,-.54,0).normalize();
      const w=.13+.21*Math.sin(j/9*Math.PI);
      disk(w*1.29,.28,p,normal,bronze);
      p.addScaledVector(normal,.17);
      disk(w*.85,.09,p,normal,j%3?warm:amber);
      glow(p,2.8);
    }
    leaf(s,[[.3,4.8,14],[.28,7.7,11],[.16,10.2,10.5],[.04,13.2,11.2]],
      [[.3,4.8,14],[.89,5.6,9],[.38,9.45,9],[.04,13.2,11.2]],silver,2);
    // Plated ribs echo the sweep of the engine seat.
    const bands:Surface=(u,v)=>shell(s*(.965+1.66*u),.812-.115*Math.sin(Math.PI*u)+.11*v,.222);
    b.add(panel(bands,26,4),blue);
    for(const v of [0,1])draw(u=>bands(u,v),.071,bronze);
    for(let i=0;i<13;i++){
      const angle=1.01+i*.126;
      const p=shell(s*angle,.73-.118*Math.sin(Math.PI*i/12),.24);
      const n=vec(s*Math.sin(angle),-.25,.66*Math.cos(angle)).normalize();
      disk(.074,.21,p,n,brass,6);
    }
    // Bent supports between the aft state room and the copper spur.
    for(let i=0;i<3;i++) draw(t=>shell(s*(1.52+i*.32+t*.2),.61+t*.366,.1),.102,brass);
    for(let i=6;i<15;i++) {
      const p=shell(s*(.622+i*.129),.868,.232);
      const n=vec(p.x*.16,0,p.z*.066).normalize();
      disk(.43,.45,p,n,bronze);
      p.addScaledVector(n,.1);
      disk(.357,.27,p,n,ribs);
      p.addScaledVector(n,.13);
      disk(.223,.07,p,n,i%5?amber:ribs);
      if(i%5)glow(p,2.2);
    }
  }

  // A compass rose set into the stern face, above a pair of copper exhaust cones.
  b.at(0,-9.64,Math.PI,()=>{
    const n=vec(0,0,1);
    disk(2.37,.65,vec(0,.14,0),n,ribs,36);
    disk(2.12,.67,vec(0,.14,.18),n,blue,36);
    for(let i=0;i<3;i++)b.torus(.45+i*.88,.097,0,.14,.534,brass,new T.Euler(),32);
    for(let i=0;i<16;i++) {
      const angle=i*circle/16;
      b.box(.121,i%2?.65:1.61,.135,1.29*Math.sin(angle),.14+1.29*Math.cos(angle),.56,brass,0,new T.Euler(0,0,-angle));
    }
    b.sphere(.38,0,.14,.57,cool);
    for(const s of [-1,1]) {
      const axis=vec(.29*s,-.23,.96).normalize();
      const p=vec(2.55*s,-1.15,-1.32);
      disk(.86,3.91,p,axis,bronze,20);
      p.addScaledVector(axis,1.86);
      disk(1,.23,p,axis,brass,16);
      p.addScaledVector(axis,.135);
      disk(.83,.21,p,axis,ribs,16);
      p.addScaledVector(axis,.11);
      disk(.68,.145,p,axis,cool,16);
      glow(vec(-p.x,p.y,-9.64-p.z),4.15,true);
    }
  });
  glow(vec(0,.14,-10.56),3.82,true);
  // Metal lantern towers with flared silk roofs. Window recesses
  // are dark in places to break up the marching rhythm along the promenade.
  function tower(x:number,z:number,y:number,r:number,h:number,spire:number,panes:number) {
    b.at(x,z,0,()=>{
      lathe([[r*.3,-2],[r*1.04,-.12],[r*1.06,.17],[r*.94,.30],[r,.55*h],[r*1.04,.94*h],[r,h]],indigo);
      const levels=h>3.27?2:1;
      b.cylinder(0, r*.3, .63,0,-2.315,0,brass,10,new T.Euler(Math.PI,0,0));
      for(let k=0;k<levels;k++) {
        const bottom=.34+h*k/levels, room=h/levels-.52;
        b.cylinder(r*1.07,r*1.1,.21,0,bottom-.12,0,bronze,24);
        b.torus(1.1*r,.076,0,bottom,0,brass);
        for(let i=0;i<panes;i++) b.at(0,0,i*circle/panes,()=>{
          const w=r*Math.tan(Math.PI/panes)*.98;
          b.box(w*1.28,room*.95,.15,0,bottom+room*.5,r*1.024,ribs);
          b.box(w*.74,room*.68,.082,0,bottom+room*.48,r*1.024+.094,random()>.35?amber:random()>.42?warm:m.glass);
          b.box(.039,room*.76,.055,0,bottom+room*.5,r*1.024+.143,bronze);
          b.box(w*.96,.051,.09,0,bottom+room*.676,r*1.024+.157,bronze);
          b.cylinder(.066,.105,room+.08,w,bottom+room*.5,r*1.04,brass,5);
          b.box(.17,.14,.19,w,bottom+room-.072,r*1.04,bronze);
          b.box(w*1.25,.14,.23,0,bottom+.07,r*1.036,bronze);
          if(r>2) {
            b.tube([vec(-w,bottom+room-.1,r*1.04),vec(-.57*w,bottom+room*.91,r*1.047+.12),
              vec(0,bottom+room*.95,r*1.047+.152),vec(.57*w,bottom+room*.91,r*1.047+.12),
              vec(w,bottom+room-.1,r*1.04)],.061,brass,6);
          }
        });
      }
      const path=[[1,.01],[1.23,.05],[1.25,.12],[1.09,.1],[.88,.16],[.67,.25],[.37,.41],[.21,.56],[.123,.72],[.088,.89],[0,1]];
      lathe(path.map(([a,d])=>[r*a,h+spire*d]),x===0?silk:copper,32);
      b.torus(1.24*r,.099,0,h+spire*.113,0,brass);
      b.torus(r*1.13,.078,0,h+spire*.045,0,bronze);
      b.torus(r*.67,.057,0,h+spire*.25,0,bronze);
      b.torus(r*.37,.042,0,h+spire*.41,0,brass);
      b.cylinder(r*1.19,r*1.03,.12,0,h-.07,0,bronze,32);
      for(let i=0;i<10;i++)b.at(0,0,i*circle/10,()=>{
        b.tube(path.slice(2).map(([a,d])=>vec(0,h+d*spire,a*r)),.05,bronze,9);
      });
      b.cylinder(.033,.12,.98+spire*.39,0,h+.99*spire,0,brass,8);
      b.sphere(.19,0,h+spire*.86,0,brass);
      b.sphere(.09,0,h+spire*1.18+.43,0,cool);
      if(h>5) {
        // An open lantern atop the pilot house carries the high signal.
        b.cylinder(.66,.79,.2,0,h+spire*.826,0,brass,16);
        b.cylinder(.49,.47,.89,0,h+spire*.826+.54,0,amber,12);
        for(let i=0;i<8;i++) b.at(0,0,i*circle/8,()=>{
          b.cylinder(.055,.065,1.04,0,h+spire*.826+.54,.591,brass,6);
        });
        lathe([[.88,h+spire*.826+.99],[.91,h+spire*.826+1.1],[.47,h+spire+.46],[.22,h+spire+.88],[0,h+spire+1.44]],silk,16);
        b.cylinder(.012,.081,1.52,0,h+spire+1.77,0,brass,6);
        b.sphere(.104,0,h+spire+2.45,0,cool);
        glow(vec(x,y+h+spire+2.45,z),1.98,true);
      }
      glow(vec(x,y+h+spire*1.18+.43,z),1.8,true);
    },y);
  }
  tower(0,.2,3.34,3.68,5.95,5.3,20);
  tower(0,-6,3.4,2.68,3.63,4.06,16);
  tower(0,6.55,3.3,2.58,2.73,2.32,16);
  for(const s of [-1,1]) {
    tower(s*5.3,-4.82,2.49,2.48,3.37,3.76,14);
    tower(s*4.66,.09,3.28,1.06,1.75,3.52,9);
    for(let i=0;i<4;i++) {
      const end=vec(s*(6.42-.34*i),5.74,-5.61-i*.42);
      b.tube([vec(.01,14.31-i*.42,.2),end.clone().lerp(vec(0,13,.2),.43),end],.027,bronze,8);
    }
    b.tube([vec(0,14.35,.2),vec(1.15*s,8.34,8.25),vec(0,10.27,17.24)],.045,brass);
    for(let i=0;i<10;i++) {
      const a=i/9*Math.PI,n=vec(Math.sin(a)*s,0,Math.cos(a));
      b.cylinder(.062,.086,1,5.92*n.x,3.95,9.52*n.z,brass,6);
    }
  }
  for(let j=0;j<5;j++) {
    const z=3.8;
    b.cylinder(.62-.077*j,.56-.08*j,.22,0,-13.82-j*.78,z,j%2?brass:blue,12);
  }
  for(const y of [3.68,4.42])draw(t=>vec(5.92*Math.sin(t*circle),y,9.52*Math.cos(t*circle)),.062,brass,40);
  // The eye of the vessel and its mechanical clockwork.
  const axis=new T.Group();axis.position.set(0,-10.8,6.28);ship.add(axis);
  const wheels=new GeometryBatch();
  for(let i=0;i<2;i++) wheels.torus(.78+i*.24,.082,0,0,0,i?brass:blue,new T.Euler(0,0,0));
  for(let i=0;i<12;i++) {
    const angle=i*circle/12;
    wheels.box(.155,i%3?.26:.53,.156,Math.sin(angle),Math.cos(angle),0,brass,0,new T.Euler(0,0,-angle));
  }
  wheels.sphere(.57,0,0,0,cool);
  wheels.flush(axis);
  glow(vec(0,-10.8,6.91),4.8,true);
  disk(.86,2.12,vec(0,-10.8,5.12),vec(0,0,1),bronze,16);
  b.add(new T.ConeGeometry(.32,7.66,9),brass,0,-16.09,3.8,new T.Euler(Math.PI,0,0));
  b.sphere(.17,0,-19.75,3.8,cool);
  glow(vec(0,-19.75,3.8),3,true);
  b.sphere(.14,0,10.28,17.24,cool);
  glow(vec(0,10.28,17.24),2.6,true);
  b.flush(ship);
  // Moving vehicles remain receivers of the cached city shadow map.
  ship.traverse(o=>o.castShadow=false);

  const flares = new T.InstancedBufferGeometry();
  const source=new T.PlaneGeometry();
  flares.index=source.index;
  flares.setAttribute('position',source.attributes.position);
  flares.setAttribute('anchor',new T.InstancedBufferAttribute(new Float32Array(lights),3));
  flares.setAttribute('tint',new T.InstancedBufferAttribute(new Float32Array(colors),3));
  flares.setAttribute('size',new T.InstancedBufferAttribute(new Float32Array(spans),1));
  flares.instanceCount=spans.length;
  const stars=new T.Mesh(flares,new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`
      attribute vec3 anchor, tint;
      attribute float size;
      varying vec3 lit;
      varying vec2 st;
      void main(){
        vec4 p=modelViewMatrix*vec4(anchor,1.);
        st=position.xy; lit=tint*(1.-smoothstep(60.,400.,-p.z));
        p.xy+=st*size; p.z+=.22;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec3 lit;
      varying vec2 st;
      void main(){
        float r=dot(st,st);
        if(r>.25) discard; gl_FragColor=vec4(lit,.41*exp(-28.*r)+.066*exp(-12.*r));
      }`,
  }));
  stars.frustumCulled=false;
  stars.renderOrder=4;
  ship.add(stars);

  function move(t:number) {
    ship.position.set(-25+.28*Math.sin(t*.18),94+.32*Math.sin(t*.31),29);
    ship.rotation.set(.017*Math.sin(t*.22),-.57+.05*Math.sin(t*.091),.026*Math.sin(t*.3));
    axis.rotation.z=t*.33;
    cool.emissiveIntensity=3+.57*Math.sin(t*1.9);
  }
  move(0);
  return move;
}
