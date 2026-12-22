// Dimensions in metres. Hull origin is the bottom of the gondola. -Z is the bow.
import * as T from 'three';

const TAU = 2 * Math.PI;
const v = (x,y,z) => new T.Vector3(x,y,z);
const up = v(0,1,0), aft = v(0,0,1);
const cache = new Map();
const gilt = 0xe8ae58, bronze = 0x9a5931, steel = 0x343d43, black = 0x171b23, wine = 0x8d2922;
const amber = 0xffc575, alert = 0xff351f;

// Hand-painted gas cells. Both sides carry the same navigation-house insignia.
function livery(patrol) {
  if (typeof document === 'undefined') return null;
  const sheet = document.createElement('canvas');
  const W = sheet.width = patrol ? 768 : 1536, H = sheet.height = W * 2 / 3;
  const c = sheet.getContext('2d');
  c.scale(W/1536,H/1024);
  c.fillStyle = patrol ? '#384049' : '#e9cfa3';
  c.fillRect(0,0,1536,1024);
  const garnet = patrol ? '#811e1d' : '#94291f';
  const ink = patrol ? '#1d252e' : '#243943';
  const gold = '#efb961';
  for (const flip of [false,true]) {
    c.save();
    c.translate(0,flip ? 768 : 256);
    if (!flip) c.scale(1,-1);
    c.fillStyle = ink;
    c.fillRect(0,118,1536,140);
    c.fillRect(0,-256,1536,64);
    c.fillRect(0,-39,1536,78);
    c.fillStyle = gold;
    for (const y of [-194,-184,-43,40,117,124]) c.fillRect(0,y,1536,3);
    for (const x of [0,1536]) {
      c.save();
      c.translate(x,0);
      if (x) c.scale(-1,1);
      c.fillStyle = garnet;
      c.beginPath();
      c.moveTo(0,-256);
      for (let i=0;i<8;i++) {
        const y=i*64-256;
        c.lineTo(230,y);
        c.quadraticCurveTo(238,y+24,332,y+32);
        c.quadraticCurveTo(238,y+40,230,y+64);
      }
      c.lineTo(0,256);
      c.fill(); c.strokeStyle=gold; c.lineWidth=4; c.stroke();
      c.fillStyle = ink;
      c.fillRect(0,-256,132,512);
      c.fillStyle = gold;
      for (const p of [33,121,138,161,200,213]) c.fillRect(p,-256,p===138 ? 12 : 3,512);
      if (x) {
        c.fillStyle = garnet;
        for (let i=0;i<3;i++) {
          const s=337+i*34;
          c.beginPath(); c.moveTo(s,-256); c.lineTo(s+62,0); c.lineTo(s,256);
          c.lineTo(s+17,256); c.lineTo(s+79,0); c.lineTo(s+17,-256); c.fill();
        }
      }
      c.restore();
    }
    c.translate(747,0);
    for (const k of [-1,1]) {
      c.save(); c.scale(k,1);
      c.fillStyle = garnet;
      c.beginPath(); c.moveTo(50,-12); c.lineTo(260,-105); c.lineTo(199,16); c.lineTo(57,47);
      c.fill();
      c.fillStyle = gold;
      for (let i=0;i<5;i++) {
        c.beginPath(); c.moveTo(45,-5+i*12); c.lineTo(279-i*21,-98+i*29);
        c.lineTo(232-i*19,-65+i*27); c.lineTo(60,5+i*12); c.fill();
      }
      c.restore();
    }
    for (const r of [93,86,73,62]) {
      c.beginPath(); c.arc(0,0,r,0,TAU); c.fillStyle = r===93 || r===73 ? ink : garnet; c.fill();
      c.strokeStyle=gold; c.lineWidth=3; c.stroke();
    }
    for (let i=0;i<8;i++) {
      c.rotate(TAU/8);
      c.beginPath(); c.moveTo(-10,0); c.lineTo(0,i%2 ? 78 : 47); c.lineTo(10,0);
      c.fillStyle=gold; c.fill();
    }
    c.restore();
  }
  // Woven canvas sections darken toward the seams.
  for (let y=0;y<1024;y+=32) {
    const g=c.createLinearGradient(0,y,0,y+32);
    g.addColorStop(0,'rgba(18,7,6,.34)');
    g.addColorStop(.15,'rgba(40,25,12,.08)');
    g.addColorStop(.35,'rgba(255,249,222,.1)');
    g.addColorStop(1,'rgba(26,13,7,.23)');
    c.fillStyle=g; c.fillRect(0,y,1536,32);
  }
  c.fillStyle='rgba(38,23,18,.37)';
  for (let x=0;x<1536;x+=48) c.fillRect(x,0,1.5,1024);
  const d = c.getImageData(0,0,W,H);
  let seed = 1095;
  for (let i=0;i<d.data.length;i+=4) {
    seed = Math.imul(seed,1664525)+1013904223 | 0;
    const grain = seed/2147483648 * 12;
    for (let j=0;j<3;j++) d.data[i+j]+=grain;
  }
  c.putImageData(d,0,0);
  const tex = new T.CanvasTexture(sheet);
  tex.colorSpace=T.SRGBColorSpace; tex.anisotropy=4; tex.flipY=false;
  return tex;
}

// Rigid parts are assembled only once, in shared indexed buffers, by material.
class Batch {
  pos=[]; norm=[]; color=[]; uv=[]; idx=[];
  put(p,n,rgb,u=0,v=0) {
    this.pos.push(p.x,p.y,p.z); this.norm.push(n.x,n.y,n.z);
    this.color.push(rgb.r,rgb.g,rgb.b); this.uv.push(u,v);
  }
  mesh(material) {
    const g=new T.BufferGeometry();
    for (const [name,attr,size] of [['position',this.pos,3],['normal',this.norm,3],['color',this.color,3],['uv',this.uv,2]]) {
      g.setAttribute(name,new T.Float32BufferAttribute(attr,size));
    }
    g.setIndex(this.idx);
    return new T.Mesh(g,material);
  }
  part(g,hex,at,rotation) {
    const i=this.pos.length/3, c=new T.Color(hex);
    if (rotation) g.applyQuaternion(rotation);
    g.translate(at.x,at.y,at.z);
    const {normal,position}=g.attributes;
    for (let j=0;j<position.count;j++) this.put(v().fromBufferAttribute(position,j),v().fromBufferAttribute(normal,j),c);
    if (g.index) for (const j of g.index.array) this.idx.push(i+j);
    else for (let j=0;j<position.count;j++) this.idx.push(i+j);
    g.dispose();
  }
  bar(a,b,r,c,r2=r,n=7,open=false) {
    this.part(new T.CylinderGeometry(r2,r,a.distanceTo(b),n,1,open),c,
      a.clone().lerp(b,.5),new T.Quaternion().setFromUnitVectors(up,b.clone().sub(a).normalize()));
  }
  box(x,y,z,w,h,d,c) { this.part(new T.BoxGeometry(w,h,d),c,v(x,y,z)); }
  // Cross-sections [z, radiusX, centerY, radiusY].
  shell(rows,hex,n=20) {
    const rgb=new T.Color(hex);
    const p=(j,i)=>{
      const [z,r,y,h=r]=rows[j], a=TAU*(i/n-.25);
      return v(Math.cos(a)*r,y+Math.sin(a)*h,z);
    };
    const offset=this.pos.length/3;
    for (let j=0;j<rows.length;j++) for (let i=0;i<=n;i++) {
      const at=p(j,i);
      const normal = p(j,i+1).sub(p(j,i-1)).cross(
        p(Math.min(rows.length-1,j+1),i).sub(p(Math.max(j-1,0),i))).normalize();
      this.put(at,normal,rgb,(at.z+30)/60,i/n);
      if (i<n&&j) {
        const k=offset+j*(n+1)+i;
        this.idx.push(k-n-1,k-n,k, k,k-n,k+1);
      }
    }
  }
  fin(points,w,c) {
    const shape=new T.Shape(points.map(([z,y])=>new T.Vector2(-z,y)));
    this.part(new T.ExtrudeGeometry(shape,{depth:w,bevelEnabled:false}).rotateY(Math.PI/2),c,v(-w*.5,0,0));
  }
}

function design(patrol) {
  const metal = new Batch(), lamps = new Batch(), cloth = new Batch(), wheel = new Batch();
  const trim = patrol ? 0x946e48 : gilt;
  const light = patrol ? alert : amber;
  const cells = [[-30,.03],[-29.7,1.5],[-29,3.45],[-27.5,5.05],[-25,6.55],[-22.5,7.55],
    [-19,8.39],[-15,8.87],[-11,9.09],[-7.5,9.15],[-3.75,9.16],[0,9.16],[3.75,9.11],
    [7.5,8.9],[11.25,8.58],[15,7.97],[18.75,7.11],[22.5,5.95],[25,4.75],[27.5,3.25],
    [29,1.9],[30,.6],[30.5,.05]];
  const ry=patrol ? .78 : 1;
  const frame=cells.map(([z,r])=>[z,r,14,r*ry]);
  cloth.shell(frame,0xffffff,patrol?24:40);
  for (const [j,[z,r]] of cells.entries()) {
    if (j===0 || j===cells.length-1 || (patrol && j%2)) continue;
    const heavy=j%4===0 || j===3||j===19;
    const gauge=heavy ? .12 : .055;
    const rim=new T.TorusGeometry(r+.006,gauge,4,patrol?24:40).scale(1,ry,1);
    metal.part(rim,heavy ? trim : bronze,v(0,14,z));
  }
  // Bow cap, navigation slits and signal lance
  metal.bar(v(0,14,-30.9),v(0,14,-29),.55,steel,3.55,20);
  metal.bar(v(0,14,-29.9),v(0,14,-29.6),2.23,trim,2.7,20);
  lamps.bar(v(0,14,-31.1),v(0,14,-30.45),.31,light,1.4,16);
  metal.bar(v(0,14,-30.9),v(0,14,-33),.28,trim,.04);
  metal.bar(v(0,14,28),v(0,14,31),2.94,steel,.7,20);
  metal.bar(v(0,14,30.4),v(0,14,31.3),1.06,bronze,.67,12);

  // A stepped, clinker-built observation gondola with a lit gallery and wheelhouse.
  const keel=[[-21,.05,3.5,.1],[-19.5,1.65,2.93,.85],[-16,2.72,2.35,1.8],
    [-12,3.08,2,2],[9,3.08,2,2],[15,2.82,2.38,1.8],[18,1.97,2.66,1.32],[21,.03,3.68,.12]];
  metal.shell(keel,patrol ? black : 0x463132,16);
  metal.box(0,.67,-1,3.5,.77,24,steel);
  // The last jump looks nearly straight up into the cable winch.
  metal.bar(v(0,.02,0),v(0,.45,0),1.43,bronze,1.47,24);
  metal.part(new T.TorusGeometry(1.25,.09,6,24).rotateX(Math.PI/2),trim,v(0,.09,0));
  metal.bar(v(0,.002,0),v(0,.09,0),.67,black,.72,16);
  for (const side of [-1,1]) {
    metal.bar(v(side*1.53,.17,-12),v(side*1.53,.17,10),.137,bronze,.137,8);
    for (const z of [-10,-7,-4,4,7,9]) {
      metal.box(side*.92,.203,z,.82,.23,1.94,black);
      lamps.box(side*.92,.09,z,.52,.083,1.38,light);
      metal.box(side*.92,.082,z,.58,.113,.092,trim);
    }
  }
  metal.box(0,2.12,-1,6.15,.23,30,trim);
  metal.box(0,3.53,-1,5.7,.41,31,bronze);
  metal.box(0,4.28,-1,4.6,1.19,29,steel);
  metal.box(0,4.89,-1,5.2,.24,30,trim);
  metal.box(0,5.16,-1,3.78,.5,28,black);
  if (patrol) {
    // Armoured cockpit and ventral cannon
    metal.box(0,5,0,3.5,4,16,steel);
    metal.bar(v(0,1.07,-13),v(0,1.07,-23),1.15,steel,.7,10);
    metal.bar(v(0,1.07,-23),v(0,1.07,-24),.91,black,.91,12);
    lamps.bar(v(0,1.07,-24),v(0,1.07,-24.1),.68,alert,.68,12);
  } else {
    metal.box(0,4.3,-16.8,3.7,1.13,3,black);
    metal.box(0,4.95,-16.8,4.14,.24,3.32,trim);
    lamps.box(0,4.3,-18.31,3.25,.69,.04,amber);
  }

  // Dorsal and ventral rudders. Pinstripes follow the swept trailing edges.
  metal.fin([[12,20],[22,21.5],[28,26.1],[32,26.1],[29,14],[25,14]],.59,patrol?steel:wine);
  metal.fin([[18,10],[27,7],[31,3.1],[33,3.1],[29.5,14]],.55,steel);
  metal.fin([[20,21],[22,22.3],[28,26.75],[32.25,26.75],[32,26],[28,26]],.73,trim);
  metal.fin([[27,14],[30,25.9],[30.6,25.9],[27.8,14]],.66,trim);

  const thrusters=[];
  for (const k of [-1,1]) {
    const q = (x,y,z)=>v(k*x,y,z);
    // Longitudinal exposed trusses. Their cables meet successive circumferential ribs.
    for (let j=3;j<cells.length-4;j++) {
      const rod=i=>q(cells[i][1]*.664,14-cells[i][1]*.758*ry,cells[i][0]);
      metal.bar(rod(j),rod(j+1),.086,trim,.086,5,true);
      if (j>=6&&j<=17) {
        const at=q(2.42,3.76,(cells[j][0]-.5)*.76);
        metal.bar(at,rod(j),.053,black,.055,4,true);
        if (!patrol) metal.bar(at,rod(j+1),.037,bronze,.037,4,true);
      }
    }
    for(let j=0;j<(patrol ? 8:21);j++) {
      const z=-14+j*(patrol?3.55:1.3);
      lamps.box(k*2.31,4.23,z,.05,.72,patrol?2.6:1.06,light);
      if (!patrol) metal.box(k*2.51,4.29,z-.603,.39,1.31,.11,bronze);
    }
    for(let j=0;j<12;j++) {
      const z=-11+j*1.81;
      metal.bar(q(3.03,1.59,z),q(3.19,1.59,z),.33,trim,.33,10);
      lamps.bar(q(3.2,1.59,z),q(3.23,1.59,z),.23,light,.23,8);
    }
    // Tapered stabilizer and diagonal bracing
    const fin = new T.ExtrudeGeometry(new T.Shape([
      new T.Vector2(0,14),new T.Vector2(k*12.5,24),new T.Vector2(k*13.2,30),
      new T.Vector2(k*3,27),new T.Vector2(0,24)]), {depth:.42,bevelEnabled:false}).rotateX(Math.PI/2);
    metal.part(fin,steel,v(0,14.17,0));
    metal.bar(q(4,14,17),q(12.5,14,24),.18,trim);
    metal.bar(q(12,14,26),q(0,25,30),.05,steel,.05,4);
    lamps.bar(q(12.88,14,27),q(13.04,14,29),.19,light);
    metal.bar(q(2,2.3,3),q(8,5,10),.37,bronze,.4);
    metal.bar(q(2,3,13.4),q(8,5,7),.27,steel);
    const engine = (z,r,x,y)=>{
      metal.bar(q(x,y,z-6*r),q(x,y,z-5*r),.47*r,bronze,1.25*r,14);
      metal.bar(q(x,y,z-5*r),q(x,y,z-r),1.24*r,steel,1.04*r,14);
      for (const dz of [-5,-4.37,-1.67,-1]) {
        metal.bar(q(x,y,z+dz*r),q(x,y,z+(dz+.24)*r),1.3*r,trim,1.3*r,14);
      }
      lamps.bar(q(x,y,z-.84*r),q(x,y,z-.61*r),1.22*r,light,1.22*r,14);
      metal.bar(q(x,y,z-r),q(x,y,z+.62*r),.78*r,black,.24*r,12);
      thrusters.push([q(x,y,z),r,k]);
    };
    engine(12,1,8,5);
    if (patrol) {
      metal.bar(q(3.1,4,-11),q(8,7,-8),.78,black,.78);
      engine(-6,.85,8,7);
    }
    metal.bar(q(1.75,4.95,-15),q(4,8,-22),.08,trim);
    lamps.box(k*3.09,2.51,-11,.1,.41,3.2,light);
  }
  if (!patrol) {
    metal.bar(v(0,15,-17),v(0,26.8,-17),.29,black,.058);
    metal.bar(v(0,17,-24),v(0,26.7,-17),.043,black);
    metal.bar(v(0,22,-4),v(0,26.7,-17),.043,black);
    metal.fin([[-17,26.7],[-11,26.5],[-13,25.9],[-10,25.4],[-17,25]],.1,wine);
    lamps.bar(v(0,26.73,-17),v(0,27.18,-17),.16,alert);
    thrusters.push([v(0,14,31.62),1.55,1]);
  }
  for(let j=0;j<4;j++) {
    const a=j*TAU/4;
    const blade=new T.Shape([[-.1,.22],[-.21,1.5],[-.13,2.94],[.11,3.09],[.42,2.85],[.22,.62]]
      .map(([x,y])=>new T.Vector2(x,y)));
    const rot=new T.Quaternion().setFromAxisAngle(aft,a);
    wheel.part(new T.ExtrudeGeometry(blade,{depth:.08,bevelEnabled:false}).rotateY(.49),bronze,v(0,0,0),rot);
    wheel.part(new T.BoxGeometry(.46,.24,.112).rotateY(.49),gilt,v(.12,2.74,-.04).applyQuaternion(rot),rot);
  }
  wheel.bar(v(0,0,-.14),v(0,0,.43),.6,trim,.42,12);
  const metalMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.4,metalness:.6});
  const clothMat=new T.MeshStandardMaterial({map:livery(patrol),roughness:patrol?.55:.81,metalness:patrol?.42:.12});
  const lampMat=new T.MeshBasicMaterial({vertexColors:true,color:new T.Color(3.3,2.4,1.72),toneMapped:false});
  return {frame:[cloth.mesh(clothMat),metal.mesh(metalMat),lamps.mesh(lampMat)],
    rotor:wheel.mesh(metalMat),thrusters};
}

export function createShip(patrol=false) {
  if (!cache.has(patrol)) cache.set(patrol,design(patrol));
  const {frame,rotor,thrusters}=cache.get(patrol);
  const group=new T.Group(), body=new T.Group();
  group.add(body);
  body.scale.setScalar(patrol ? .2 : 1);
  for (const m of frame) body.add(m.clone());
  const props=thrusters.map(([at,r,k])=>{
    const m=rotor.clone();
    m.position.copy(at); m.scale.setScalar(r);
    body.add(m);
    return {m,k,r};
  });
  return {group,update(t) {
    for(const {m,k,r} of props) m.rotation.z=t*(patrol?19:10)*k/r;
  }};
}
