// Ruined arcades and peristyles. One indexed draw per ruin, with the deep
// occlusion under the cornice and in the fluting baked into the vertex tint.
import * as THREE from 'three';

export function ruin(seed, material) {
  let state = ((seed | 0) * 2654435761) >>> 0;
  const random = () => ((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296);
  for (let i=0;i<4;i++) random();
  const between = (a, b) => a + (b - a) * random();
  const arcade = (seed & 1) === 1;
  const bays = arcade ? 3 : (random() < .55 ? 5 : 6);
  const span = arcade ? between(4.08, 4.55) : between(2.32, 2.72);
  const left = -span * bays / 2;
  const pillar = arcade ? between(1.06, 1.34) : between(.84, 1.03);
  const radius = (span - pillar) / 2;
  const spring = 8.46 - radius;
  const crown = arcade ? 9.06 : 8.34;
  const depth = arcade ? 1.66 : 1.22;
  const xAt = i => left + i * span;
  const positions = [], colors = [], uvs = [], indices = [];

  // The fourth component of a point is local ambient occlusion.
  function face(a, b, c, d, tint) {
    const i = positions.length / 3;
    for (const p of d ? [a, b, c, d] : [a, b, c]) {
      const v = tint * (p[3] ?? 1);
      positions.push(p[0], p[1], p[2]);
      colors.push(v, v * .975, v * .925);
      uvs.push(.28 * (p[0] + .67*p[2]), .28 * (p[1] + .41*p[2]));
    }
    indices.push(i,i+1,i+2);
    if (d) indices.push(i,i+2,i+3);
  }

  // A voussoir or limestone course, with a chipped silhouette and a dark soffit.
  function stone(a,b,c,d,thick,tint,z=0,wear=.009) {
    const h = thick / 2;
    const vertices = (side) => [a,b,c,d].map(([x,y,shade]) =>
      [x+between(-wear,wear),y+between(-wear,wear),z+side*h+between(-wear,wear),shade]);
    const f=vertices(1), r=vertices(-1);
    face(...f,tint);
    face(r[3],r[2],r[1],r[0],tint);
    for (let i=0; i<4; i++) {
      const j=(i+1)%4;
      face(f[i],r[i],r[j],f[j],tint * [.57,.86,1,.86][i]);
    }
  }
  function block(x,y,w,h,d,tint=1,z=0,wear=.009,ao=.93) {
    const l=x-w/2,r=x+w/2;
    stone([l,y],[r,y],[r,y+h,ao],[l,y+h,ao],d,tint,z,wear);
  }

  // Leave a load-bearing section standing and fracture the adjacent bays.
  const reverse = random() < .5;
  const first = arcade ? (random()<.43 ? 1 : 0) : Math.floor(bays * between(.17,.55));
  const last = arcade ? 2 : Math.min(bays-1, first + 1 + Math.floor(random()*2));
  const intact = i => (reverse ? bays-i : i) >= first && (reverse ? bays-i : i) <= last;
  const heights = Array.from({length:bays+1}, (_,i) =>
    intact(i) ? 1 : random() < .17 ? .98 : between(.06,.73));

  // A broken shaft terminates in a ragged oblique plane.
  function column(x,z,y,end,r,h,fluted) {
    const full = h === 1;
    const body = end - y;
    const steps = fluted ? 32 : 16;
    const cut = y + .47 + (body - 1.12) * h;
    const fracture = between(0,Math.PI*2);
    const ring = (level,rad,scallop,broken) => {
      const points=[];
      for (let i=0; i<steps; i++) {
        const a=i*2*Math.PI/steps;
        const groove = scallop && i%2;
        const rho = rad * (groove ? .946 : 1);
        const rise = broken ? r * (.66*Math.cos(a+fracture) + between(-.19,.19)) : 0;
        points.push([x+rho*Math.cos(a),level+rise,z-rho*Math.sin(a),groove ? .65 : 1]);
      }
      return points;
    };
    function connect(lo,hi,tint) {
      for(let i=0;i<steps;i++){
        const j=(i+1)%steps;
        face(lo[i],lo[j],hi[j],hi[i],tint);
      }
    }
    function profile(rows) {
      let prev;
      for (const [level,rad,tint] of rows) {
        const next=ring(level,rad*r,false,false);
        if (prev) connect(prev,next,tint);
        prev=next;
      }
    }
    block(x,y,2.62*r,.21,2.62*r,.89,z);
    profile([[y+.2,1.24],[y+.29,1.28,1],[y+.34,1.06,.91],
      [y+.42,1.13,.66],[y+.48,1,.98]]);
    const count = Math.max(1,Math.ceil((cut-y-.47)/1.41));
    let lo=ring(y+.47,r,fluted,false);
    for(let n=1;n<=count;n++) {
      const t=n/count, level=y+.47+t*(cut-y-.47);
      const rad=r*(1-.2*t*h+.048*Math.sin(t*h*Math.PI));
      const hi=ring(level,rad,fluted,n===count && !full);
      connect(lo,hi,between(.81,1.02));
      if(!full && n===count) {
        for(let i=0;i<steps;i++) face(hi[i],hi[(i+1)%steps],[x,level,z],null,.85);
      }
      lo=hi;
    }
    if(!full) return;
    profile([[cut-.01,.8],[cut+.065,.95,.62],[cut+.13,.86,.85],
      [cut+.2,.86,.56],[cut+.38,1.2,.8],[cut+.44,1.27,1]]);
    block(x,end-.22,r*2.75,.15,r*2.75,.82,z,.007,.75);
    block(x,end-.075,r*3.02,.075,r*3.02,1,z,.006);
  }

  function arch(i) {
    const x=xAt(i)+span/2;
    const stones=17;
    const whole = intact(i) && intact(i+1);
    const nL= intact(i) ? Math.floor(between(2,7)) : 0;
    const nR= intact(i+1) ? Math.floor(between(2,7)) : 0;
    const at = (r,a,shade) => [x-r*Math.cos(a),spring+r*Math.sin(a),shade];
    for (let j=0; j<stones; j++) {
      if (!whole && j>=nL && j<stones-nR) continue;
      const a=Math.PI*j/stones-.006, b=Math.PI*(j+1)/stones+.006;
      const key=j===8;
      const outer=radius+.405, inner=radius - (key ? .105 : 0);
      const tint=between(.81,1.02);
      stone(at(inner,a,.83),at(inner,b,.83),at(outer,b),at(outer,a),
        depth+(key ? .34 : .16)+between(-.03,.03),tint);
      stone(at(outer-.11,a),at(outer-.11,b),at(outer,b),at(outer,a),depth+.265,.97);
      // The spandrel is built separately, recessed from the arch moulding.
      if (!whole && (j===nL-1 || j===stones-nR)) continue;
      const top = ang => {
        const p=at(outer,ang);
        p[1] = crown + (whole ? .023 : between(-.56,-.17));
        p[2] = .76;
        return p;
      };
      stone(at(outer,a,.67),at(outer,b,.67),top(b),top(a),depth-.035,between(.76,.91));
    }
  }

  for(let i=0;i<=bays;i++) {
    const x=xAt(i), h=heights[i];
    const worn=h<1 && (!i || i===bays);
    // Stepped stylobate, partially dislodged at the two ends.
    for(let k=0;k<3;k++) {
      const edge = .81-k*.105;
      const l=i ? x-span*.5 : x-edge, r=i===bays ? x+edge : x+span*.5;
      block((l+r)/2,k*.24,r-l+.015,.26,depth+1.28-k*.32,
        between(.69,.91),0,worn ? .075 : .01);
    }
    // Fallen masonry, concentrated near broken shafts and the ends of the ruin.
    if(h<1) {
      const fragments = Math.round(between(2,9)*(1-h));
      for(let j=0;j<fragments;j++){
        const side = i===0 ? 1 : i===bays ? -1 : (random()<.5 ? 1 : -1);
        const mid=x+side*between(.43,span*.55);
        const z=between(-.48,.48)*depth;
        const size=between(.08,.31);
        const y=.675+between(-.03,.03);
        stone([mid-size,y],[mid+size,y],[mid+size*.65,y+size],
          [mid-size*.71,y+size*between(.38,1.64)],size*1.65,between(.46,.8),z,size*.25);
      }
    }
    if (!arcade) {
      column(x,0,.72,crown,pillar*.5,h,true);
      continue;
    }
    block(x,.72,pillar+.38,.39,depth+.38,.75);
    block(x,1.1,pillar+.22,.17,depth+.22,.98);
    const n=Math.max(1,Math.round(h*9));
    const dh=(spring-1.27-.31)/9;
    for(let k=0;k<n;k++) {
      const y=1.27+k*dh;
      const r=pillar/2;
      const cracked = k===n-1 && h<1;
      const rise=()=>y+dh+(cracked ? between(-.29,.12) : .027);
      stone([x-r,y],[x+r,y],[x+r,rise(),.85],[x-r,rise(),.85],depth+between(-.025,.025),
        between(.72,.91),0,cracked?.063:.012);
    }
    if(h===1) {
      block(x,spring-.31,pillar+.18,.16,depth+.2,.77);
      block(x,spring-.15,pillar+.38,.15,depth+.42,1);
      block(x,spring,pillar-.78,crown-spring+.016,depth-.035,.79);
    }
    if(random()>.2 || h===1) column(x,depth*.49,.72,spring-.15,pillar*.29,h,false);
  }

  // Layered architrave with a scored frieze, rows of dentils and cantilevered
  // fragments. Exposed ends are sheared rather than broken on a straight seam.
  for(let i=0;i<bays;i++) {
    if(arcade) arch(i);
    const a=intact(i),b=intact(i+1);
    if(!a&&!b) continue;
    const l=xAt(i)-(a && i===0 ? .78 : 0), r=xAt(i+1)+(b && i===bays-1 ? .78 : 0);
    const start = a ? l : r-between(.65,span*.43);
    const end = b ? r : l+between(.65,span*.43);
    const H=10-crown;
    const d=depth+(arcade ? .24 : .16);
    for (const [base,top,offset,shade] of [
      [0,.12,0,.71],[.12,.2,.11,.91],[.2,.56,-.04,.8],
      [.56,.62,.04,1],[.62,.78,.095,.58],[.78,.9,.44,.96],[.9,1,.6,1]
    ]) {
      const bottom=crown+H*base-.018, y=crown+H*top;
      const ll=()=>start+(a?0:between(-.18,.26));
      const rr=()=>end+(b?0:between(-.26,.18));
      stone([ll(),bottom],[rr(),bottom],[rr(),y,.8],[ll(),y,.8],d+offset,shade);
    }
    for(let t=start+.14;t<end-.14;t+=.274)
      if (random()>.13) block(t,crown+.62*H,.148,.16*H,.26,.86,d/2+.026,.005);
  }

  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  const mesh = new THREE.Mesh(geo,material);
  mesh.name = arcade ? 'Arcade' : 'Peristyle';
  return mesh;
}
