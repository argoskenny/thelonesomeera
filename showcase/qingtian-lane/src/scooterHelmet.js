import * as T from 'three';

// The open face is part of the mould. Rings below the brow stop at each
// temple, with a rolled edge returning into a second, smaller liner shell.
// Dimensions in mm here, converted to metres by the local assembly.
const rings = [
  // height, half width, half length, fore-aft centre, angle cut from the front
  [  5,109,125, -9,1.42], [  7,113,129, -9,1.28],
  [ 13,116,133, -9,1.16], [ 25,119,137, -9,1.09],
  [ 49,123,140, -9,1.046],[ 76,126,143, -8,1.046],
  [106,128,145, -7,1.07],
  ...[[131,1.066],[146,1.014],[156,.939],[162,.823],[166,.688],
    [169,.494],[171,.271],[172],[182],[197],[211],[224],[235],
    [244],[251],[256],[258],[258.7]].map(([y,cut=0])=>{
      const k=Math.sqrt(Math.max(0,1-((y-118)/140.7)**2));
      return [y,128.25*k,146.5*k,-6,cut];
    }),
];
const pi = Math.PI, V = T.Vector3;
const brow = rings.findIndex(row=>!row[4]);
const collections = new WeakMap();

function finishes(lib) {
  if (collections.has(lib)) return collections.get(lib);
  const {mat,paint} = lib;
  const polished = options => {
    const m = new T.MeshStandardMaterial(options);
    m.userData.scooterReflect = 1;
    return m;
  };
  // Custom enamel, paired swept stripes, maker's oval, rear size/care label.
  // Cylindrical UVs put the seam in the middle of the forehead.
  const enamel = paint(1024,352,(c,w,h)=>{
    const ivory = c.createLinearGradient(0,0,0,h);
    ivory.addColorStop(0,'#fff8e5'); ivory.addColorStop(.69,'#f1ead9');
    ivory.addColorStop(1,'#bfb5a1'); c.fillStyle=ivory; c.fillRect(0,0,w,h);
    for(const sign of [-1,1]){
      c.save(); c.translate(w/2,0); c.scale(sign,1);
      for(const [dy,thickness,color] of [[-8,4,'#b98444'],[0,23,'#274454'],[28,10,'#a43e27'],[41,3,'#b98444']]){
        c.fillStyle=color; c.beginPath(); c.moveTo(-1,115+dy);
        c.bezierCurveTo(151,115+dy,166,237+dy,325,238+dy*.65);
        c.bezierCurveTo(181,243+dy,155,115+dy+thickness,-1,115+dy+thickness);
        c.closePath(); c.fill();
      }
      c.restore();
    }
    c.textAlign='center';
    for(const x of [0,1024,512]){
      const y=x===512?203:73;
      c.beginPath();c.ellipse(x,y,41,18,0,0,2*pi);
      c.fillStyle='#253b47';c.fill();c.strokeStyle='#b68342';c.lineWidth=2.5;c.stroke();
      c.fillStyle='#fff7d7';c.font='italic bold 22px serif';c.fillText('HÉ',x,y+7);
    }
    c.fillStyle='#ecece4'; c.fillRect(484,249,56,33);
    c.strokeStyle='#6c706d';c.lineWidth=1;c.strokeRect(484,249,56,33);
    c.fillStyle='#323936';c.font='bold 10px sans-serif';c.fillText('M   57–58',512,262);
    c.font='8px sans-serif';c.fillText('製造地  台灣',512,276);
  });
  // A grayscale height texture leaves the visor transparent between beads.
  const beads = paint(512,256,(c,w,h)=>{
    c.fillStyle='#111';c.fillRect(0,0,w,h);
    let seed=93854;
    const rng=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
    for(let i=0;i<312;i++){
      const x=w*rng(),y=h*rng(),r=.54+2.27*rng()**4;
      const drop=c.createRadialGradient(x,y,0,x,y,r);
      drop.addColorStop(0,'#ffffff');drop.addColorStop(.61,'#a2a2a2');drop.addColorStop(1,'#111');
      c.fillStyle=drop;c.fillRect(x-r,y-r,r*2,r*2);
    }
  });
  beads.colorSpace=T.NoColorSpace;
  const visor = polished({color:0xa9c4ce,roughness:.078,metalness:.26,
    transparent:true,opacity:.295,depthWrite:false,side:T.DoubleSide,bumpMap:beads,bumpScale:.031});
  visor.forceSinglePass=true;
  const shadow = new T.MeshBasicMaterial({
    map:paint(128,128,c=>{
      const shade=c.createRadialGradient(64,64,3,64,64,64);
      shade.addColorStop(0,'rgba(0,0,0,.59)');shade.addColorStop(.46,'rgba(0,0,0,.62)');
      shade.addColorStop(.64,'rgba(0,0,0,.36)');shade.addColorStop(1,'rgba(0,0,0,0)');
      c.fillStyle=shade;c.fillRect(0,0,128,128);
    }),
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
  });
  const set={
    shell:polished({map:enamel,roughness:.205,metalness:.114,bumpMap:beads,bumpScale:.016}),
    visor, shadow, rim:polished({color:0x7a919b,metalness:.58,roughness:.185}),
    nickel:polished({color:0xddd9c7,metalness:.84,roughness:.225}),
    gasket:mat(0x2b201d,.54,.045), fabric:mat(0x26242a,.95,.012),
    webbing:new T.MeshStandardMaterial({color:0x272428,roughness:.94,side:T.DoubleSide}),
    leather:mat(0x835138,.71,.016), hard:mat(0x151719,.38,.18),
    thread:mat(0xd9ad7c,.66,.017), release:mat(0xb42c20,.43,.09),
  };
  collections.set(lib,set);
  return set;
}

// Build an indexed surface with an optional inward-facing winding.
function grid(nx,ny,point,reverse=false) {
  const p=[],uv=[],idx=[];
  for(let j=0;j<=ny;j++) for(let i=0;i<=nx;i++){
    const u=i/nx,v=j/ny;
    const [x,y,z,s=u,t=v]=point(u,v,j);
    p.push(x,y,z);uv.push(s,t);
    if(i===nx||j===ny)continue;
    const a=i+j*(nx+1),b=a+nx+1;
    if(reverse)idx.push(a,b,a+1,a+1,b,b+1);
    else idx.push(a,a+1,b,a+1,b+1,b);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(idx);geo.computeVertexNormals();
  return geo;
}

function mould(row, u, inset=0) {
  const [h,w,d,z,cut]=rings[row],a=cut+u*(2*pi-2*cut);
  const lift=Math.max(0,-Math.cos(a))**1.6*Math.max(0,1-h/100)*21;
  const y=h+lift+inset*(1-19*Math.min(1,(h/237)**2));
  const x=(!cut && u===1)?0:Math.sin(a)*w*(1-.127*inset);
  return [x,y,z+Math.cos(a)*d*(1-.116*inset),a/(2*pi),h/259];
}

function cap(inner=false) {
  const n=inner?28:44;
  const geo=grid(n,rings.length-1,(u,v,j)=>mould(j,u,inner?1:0),inner);
  const norm=geo.attributes.normal;
  // A continuous highlight over the dome, including the narrow rows used to
  // shape the visor opening. Triangle weighting alone leaves a false ridge.
  if(!inner)for(let i=7*(n+1);i<norm.count;i++){
    const v=new V().fromBufferAttribute(geo.attributes.position,i);
    v.set(v.x/128.25**2,(v.y-118)/140.7**2,(v.z+6)/146.5**2).normalize();
    norm.setXYZ(i,v.x,v.y,v.z);
  }
  // Average the duplicated normals across the UV seam and close the crown.
  for(let j=brow;j<rings.length-1;j++){
    const i=j*(n+1);
    const a=new V().fromBufferAttribute(norm,i).add(new V().fromBufferAttribute(norm,i+n)).normalize();
    norm.setXYZ(i,a.x,a.y,a.z);norm.setXYZ(i+n,a.x,a.y,a.z);
  }
  for(let i=norm.count-1-n;i<norm.count;i++)norm.setXYZ(i,0,inner?-1:1,0);
  return geo;
}

function shield(u,v){
  const a=(u-.5)*pi, c=Math.max(0,Math.cos(a)),s=Math.sin(a);
  const lo=38+8*s*s+78*(1-c)**2.37,hi=156+32*c**.66;
  const bulge=Math.sin(v*pi);
  return [s*(131+3*v+5*bulge-8*v*c),lo+(hi-lo)*v,18+c*(143-34*v+30*bulge)];
}

function trimLoop(depth){
  const path=[];
  for(let j=brow;j>0;j--)path.push(mould(j,0,depth).slice(0,3));
  for(let i=0;i<=36;i++)path.push(mould(0,i/36,depth).slice(0,3));
  for(let j=1;j<brow;j++)path.push(mould(j,1,depth).slice(0,3));
  return path;
}

function chinStrap(g,h,lib,m) {
  const {mesh,group,box,rod}=lib;
  // The loose strap creases over the scooter's seat, not the helmet's axis.
  h.updateMatrix();
  const anchor = new V(-87,47,42).applyMatrix4(h.matrix);
  const spine = new T.CatmullRomCurve3([anchor,
    new V(-.093,.812,-.552),new V(-.124,.802,-.542),new V(-.145,.794,-.535),
    new V(-.161,.779,-.53),new V(-.171,.758,-.527),new V(-.179,.737,-.524),
    new V(-.184,.705,-.522)]);
  const cloth=grid(2,16,(u,v)=>{
    const p=spine.getPointAt(v);
    p.z+=(u-.5)*.021;p.x-=.0014*Math.sin(pi*u);
    return p.toArray();
  },true);
  mesh(g,cloth,m.webbing);
  const latch=group(g,-.185,.684,-.522);
  latch.rotation.z=-.065;
  box(latch,m.hard,0,.002,0,.014,.044,.032);
  box(latch,m.release,-.007,.001,0,.006,.019,.023);
  box(latch,m.nickel,0,-.022,0,.007,.006,.028);
  for(const z of [-.009,.009])rod(latch,m.nickel,[-.011,.015,z],[-.006,.015,z],.0019,7);
  const tail=new T.CatmullRomCurve3([new V(85,51,32),new V(72,21,58),
    new V(59,2,83),new V(42,-2,105),new V(23,-3,122)]);
  mesh(h,grid(1,12,(u,v)=>{
    const p=tail.getPointAt(v);
    p.x+=14*(u-.5);p.z+=14*(u-.5);p.y-=3*(u-.5);
    return p.toArray();
  }),m.webbing);
  const tongue=group(h,17,-4.2,129,-.8);
  tongue.rotateZ(-.17);tongue.rotateX(.16);
  box(tongue,m.hard,0,1,-5,24,7,10);
  for(const x of [-7,7])box(tongue,m.nickel,x,0,4,4,2.5,16);
  box(tongue,m.nickel,0,0,11,17,2.5,4);
}

function contactPatch(g,lib,m) {
  // Reuse the curved seat skin itself so the shadow follows its piping
  // and cannot hang in the air beyond the saddle.
  for(const part of [...g.children]){
    if(part.geometry?.type!=='BufferGeometry')continue;
    const geo=part.geometry;
    if(!geo.boundingBox)geo.computeBoundingBox();
    const {min,max}=geo.boundingBox;
    if(min.y<.59||max.y<.79||max.y>.83||min.z>-.68||max.z<-.14)continue;
    const skin=geo.clone(),p=skin.attributes.position,uv=skin.attributes.uv;
    for(let i=0;i<p.count;i++){
      uv.setXY(i,.5+p.getX(i)/.362,.5+(p.getZ(i)+.53)/.37);
    }
    lib.mesh(g,skin,m.shadow);
  }
}

export function helmet(g,lib,kind) {
  const {group,mesh,tube,egg,cyl,ring,box}=lib;
  // Both cheek pads touch the saddle at its curved shoulders.
  const h=group(g,0,.8036,-.53,kind===1?-1.07:-.92);
  h.rotateZ(-.045);
  h.scale.setScalar(.001);
  const m=finishes(lib);
  mesh(h,cap(),m.shell);
  mesh(h,cap(true),m.fabric);
  const lip=trimLoop(0),lining=trimLoop(1);
  mesh(h,grid(lip.length,1,(u,v)=>{
    const j=Math.round(u*lip.length)%lip.length;
    return v?lining[j]:lip[j];
  },true),m.leather);
  for(const [path,material,r] of [[lip,m.gasket,4.3],[lining,m.leather,6.1]]){
    const curve=new T.CatmullRomCurve3(path.map(p=>new V(...p)),true);
    mesh(h,new T.TubeGeometry(curve,96,r,7,true),material);
  }
  // Visor floats outside the brow on a pair of stepped pivot discs.
  mesh(h,grid(36,12,shield),m.visor);
  for(const v of [0,1]){
    const points=Array.from({length:33},(_,i)=>shield(i/32,v));
    tube(h,v?m.gasket:m.rim,points,v?1.95:1.34,40,5);
  }
  const tab=shield(.426,0);
  egg(h,m.rim,tab[0],tab[1],tab[2],12,2.3,5.6,12,5).rotation.y=-.23;
  for(const side of [-1,1]){
    // Split cheek bolster and bound leather edge, visible through the shield.
    egg(h,m.leather,side*92,68,23,19,58,35,14,9).rotation.x=.1;
    egg(h,m.fabric,side*83,72,19,15,47,30,12,8);
    tube(h,m.thread,[[side*91,22,46],[side*90,47,56],[side*90,86,57],[side*95,111,49]],.77,12,4);
    function disc(x,y,z,r,depth,material,n=20){
      cyl(h,material,side*x,y,z,r,depth,1,n).rotation.z=pi/2;
    }
    disc(126,140,19,23,10,m.gasket);
    disc(132,140,19,20,6,m.hard);
    disc(136,140,19,16.8,3,m.nickel);
    disc(138,140,19,13.4,3,m.gasket);
    disc(140,140,19,10.7,2,m.nickel);
    ring(h,m.rim,side*141,140,19,9.1,.66,20,4).rotation.y=pi/2;
    box(h,m.hard,side*141.2,140,19,.7,2.5,14).rotation.x=side*.61;
    for(const z of [-15,28]){
      const x=z<0?124:120;
      disc(x,48,z,5.9,3,m.gasket,12);
      disc(x+1.8,48,z,4.1,1.6,m.nickel,12);
    }
  }
  egg(h,m.fabric,0,60,-102,78,34,20,16,8);
  chinStrap(g,h,lib,m);
  contactPatch(g,lib,m);
  return h;
}
