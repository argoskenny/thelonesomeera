import * as T from 'three';
import { VillageMesh, type Point, type UV, type Ink } from '../hallstatt/village-mesh';

const white = 0xffffff;
const photoUV: UV[] = [[0,0],[1,0],[1,1],[0,1]];

function materials() {
  const loader = new T.TextureLoader();
  const texture = (name:string, repeat=false, data=false) => {
    const map=loader.load(new URL('../assets/'+name, document.baseURI).href);
    map.colorSpace=data?T.NoColorSpace:T.SRGBColorSpace;
    if(repeat) map.wrapS=map.wrapT=T.RepeatWrapping;
    map.anisotropy=6;
    return map;
  };
  const local=(name:string,repeat=false)=>texture('riverbend/viaduct/'+name+'.webp',repeat);
  const mat=(values:T.MeshStandardMaterialParameters)=>new T.MeshStandardMaterial({vertexColors:true,...values});
  const normal=texture('shared/concrete-normal.jpg',true,true);
  return {
    concrete:mat({map:local('cement',true),normalMap:normal,normalScale:new T.Vector2(.32,.32),roughness:.92}),
    edge:mat({map:local('edge'),roughness:.9}),
    paint:mat({map:local('mural'),roughness:.76}),
    stain:mat({map:local('soot',true),roughness:.91}),
    plate:mat({map:local('plate',true),roughness:.67,metalness:.12}),
    metal:mat({roughness:.6,metalness:.24}),
    solid:mat({roughness:.85}),
    bus:mat({roughness:.28,metalness:.22}),
    screen:mat({map:local('coach-screen'),roughness:.19,metalness:.05}),
    windows:mat({map:local('coach-saloon'),roughness:.15,metalness:.12}),
    decals:mat({map:local('coach-livery'),roughness:.31}),
    rear:mat({map:local('coach-rear'),roughness:.36}),
    glass:mat({roughness:.13,metalness:.27}),
  };
}
type Surface = ReturnType<typeof materials>;

// Extruded cross-sections keep the flange recesses, cantilevers and cap bevels in silhouette.
function alongX(b:VillageMesh,x0:number,x1:number,yz:number[][],m:T.Material,tint:Ink,factors?:number[]) {
  const start=yz.map(([y,z]):Point=>[x0,y,z]), end=yz.map(([y,z]):Point=>[x1,y,z]);
  b.face(start.slice().reverse(),m,tint); b.face(end,m,tint);
  yz.forEach(([y,z],k)=>{
    const n=(k+1)%yz.length, [yy,zz]=yz[n];
    const height=Math.hypot(y-yy,z-zz);
    const factor=factors?.[k]??1;
    b.face([start[k],start[n],end[n],end[k]],m,tint,
      [[x0/8,0],[x0/8,height],[x1/8,height],[x1/8,0]],[factor,factor,factor,factor]);
  });
}
function section(b:VillageMesh,x0:number,x1:number,z:number,low:number,h:number,w:number,
  m:T.Material,tint:Ink,steel=false) {
  // Positive polygon area in the YZ plane, with outward normals on every recess.
  const flange=steel?.085:.15, web=steel?w*.065:w*.31, waist=steel?0:.11;
  const p=[[low,z-w/2],[low+h*flange,z-w/2],[low+h*flange+waist,z-web/2],
    [low+h*(1-flange)-waist,z-web/2],[low+h*(1-flange),z-w/2],[low+h,z-w/2],
    [low+h,z+w/2],[low+h*(1-flange),z+w/2],[low+h*(1-flange)-waist,z+web/2],
    [low+h*flange+waist,z+web/2],[low+h*flange,z+w/2],[low,z+w/2]];
  alongX(b,x0,x1,p,m,tint,[.84,.72,.62,.60,.78,.88,.82,.64,.75,.81,.94,.69]);
}
function concretePier(b:VillageMesh,m:Surface,x:number,z:number,base:number,top:number,width:number,
  depth:number,pattern:number) {
  const steps=24, count=steps/2;
  const ring=(k:number,level:number,w=width,d=depth):Point=>{
    const a=2*Math.PI*k/steps-Math.PI/2, sx=Math.sin(a), sz=Math.cos(a);
    const pow=(n:number)=>Math.sign(n)*Math.pow(Math.abs(n),.78);
    return [x+w*.5*pow(sx),level,z+d*.5*pow(sz)];
  };
  for(let i=0;i<steps;i++){
    const j=i+1;
    const u=i%count/count, next=u+1/count;
    const mat=pattern<0?m.stain:m.paint;
    const root=pattern<0?0:pattern/6, span=pattern<0?1:1/6;
    const uv:UV[]=[[root+(.003+u*.994)*span,.004],[root+(.003+next*.994)*span,.004],
      [root+(.003+next*.994)*span,.996],[root+(.003+u*.994)*span,.996]];
    b.face([ring(i,base),ring(j,base),ring(j,top),ring(i,top)],mat,pattern<0?0x898584:white,uv,[.84,.84,.94,.94]);
  }
}
function pierCap(b:VillageMesh,m:Surface,x:number,z0:number,z1:number,y:number,w:number){
  // The cast-in-place crosshead carries individual dark elastomeric beam bearings.
  const h=.8, bevel=.36;
  alongX(b,x-w/2,x+w/2,[[y,z0+bevel],[y+h*.58,z0],[y+h,z0],[y+h,z1],
    [y+h*.55,z1],[y,z1-bevel]],m.concrete,0xa19a8b);
  b.box(x,y+h+.035,(z0+z1)/2,w-.07,.07,z1-z0-.15,m.concrete,0xa8a294);
}
function island(b:VillageMesh,m:Surface,x:number,center:number,len:number,width:number) {
  const xw=width/2, ze=len/2, off=.48, outline=[
    [-xw+off,ze],[xw-off,ze],[xw,ze-off],[xw,-ze+off],[xw-off,-ze],
    [-xw+off,-ze],[-xw,-ze+off],[-xw,ze-off]
  ];
  const top=outline.map(([u,v]):Point=>[x+u,-.39,center+v]);
  const bottom=outline.map(([u,v]):Point=>[x+u,-1.8,center+v]);
  b.face(top,m.concrete,0x9a9987);
  top.forEach((v,i)=>{
    const j=(i+1)%top.length, up=top[j], mid:Point=[v[0],-.66,v[2]], mid2:Point=[up[0],-.66,up[2]];
    b.face([bottom[i],bottom[j],mid2,mid],m.concrete,0x596345);
    b.face([mid,mid2,up,v],m.concrete,0x92917a);
  });
}
function parapet(b:VillageMesh,m:Surface,z:number,y:number,front:boolean){
  const dir=front?1:-1, x0=-83,x1=115;
  const line=[[y,z-.41*dir],[y+.68,z-.37*dir],[y+.72,z+.04*dir],[y-1.0,z+.04*dir],[y-1.0,z-.35*dir]];
  alongX(b,x0,x1,dir===1?line:line.slice().reverse(),m.concrete,0xb1aca3);
  for(let x=x0;x<x1;x+=24){
    const end=Math.min(x1,x+24);
    const strip:Point[]=[[x,y-1.00,z+.055*dir],[end,y-1.00,z+.055*dir],
      [end,y+.095,z+.055*dir],[x,y+.095,z+.055*dir]];
    b.face(dir===1?strip:strip.slice().reverse(),m.edge,white,photoUV);
    b.box(x,y+.36,z-.15*dir,.026,.72,.43,m.solid,0x56554e);
  }
  b.box((x0+x1)/2,y+.76,z-.01*dir,x1-x0,.07,.19,m.concrete,0xc0bab0);
  b.box((x0+x1)/2,y+1.03,z-.03*dir,x1-x0,.077,.094,m.metal,0x77776e);
  for(let x=x0+.3;x<x1;x+=2.75){
    b.box(x,y+.886,z-.034*dir,.095,.254,.083,m.metal,0x71736b);
    b.box(x,y+.786,z-.031*dir,.18,.026,.16,m.metal,0x62625b);
  }
  // Along-deck drainage and retrofitted surface lighting are set off the face.
  b.box((x0+x1)/2,y-.20,z+.095*dir,x1-x0,.041,.068,m.metal,0x78776d);
  for(let x=x0+1.4;x<x1;x+=3.25)
    b.box(x,y-.2,z+.107*dir,.065,.082,.075,m.metal,0x54564e);
  for(let x=-74;x<x1;x+=12.1){
    b.box(x,y-.27,z+.145*dir,.29,.48,.18,m.concrete,0x9c9789);
    b.box(x-.07,y-.043,z+.132*dir,.43,.055,.11,m.metal,0x77796e);
  }
}
function asphalt(b:VillageMesh,m:Surface,zc:number,width:number,y:number){
  b.box(16,y-.10,zc,198,.2,width,m.concrete,0x596064);
  for(const z of [-width/2+.93,width/2-.93])
    b.box(16,y+.007,zc+z,197,.014,.095,m.solid,0xc3c0ae);
  for(const z of [-width/4,0,width/4]){
    for(let x=-83;x<114;x+=7)
      b.box(x+1.8,y+.013,zc+z,3.6,.016,.095,m.solid,z===0?0xd9b26e:0xc4c2b6);
  }
}
function concreteFlyover(b:VillageMesh,m:Surface){
  const back=-9.75,front=9.75,y=6.35;
  asphalt(b,m,0,19.45,y);
  b.box(16,y-.39,0,198,.58,19.58,m.concrete,0x999282);
  parapet(b,m,front,y,true);parapet(b,m,back,y,false);
  for(let k=0;k<13;k++){
    const z=back+.63+k*1.51;
    section(b,-83,115,z,4.81,.99,.72,m.concrete,k%3===0?0x787165:0x847b69);
  }
  for(const x of [-63,-34,-5.9,16,44,72,100]){
    const painted=x===-5.9, inWater=x>=16;
    if(inWater)island(b,m,x,0,20.65,3.13);
    if(painted)b.box(x,.105,.1,1.84,.25,20.0,m.concrete,0x96958a);
    pierCap(b,m,x,back-.08,front+.08,3.87,1.88);
    const positions=[8.65,6.17,3.69,1.21,-1.27,-3.75,-6.23,-8.71];
    positions.forEach((z,k)=>{
      concretePier(b,m,x,z,inWater?-.39:.20,3.91,painted?1.31:1.25,painted?1.38:1.28,
        painted?k%6:-1);
    });
    for(let k=0;k<13;k++)
      b.box(x,4.744,back+.63+k*1.51,1.04,.164,.54,m.metal,0x353732);
  }
  for(const x of [-48,-21,5.5,30,58,86])
    b.box(x,5.58,0,.22,.53,18.94,m.concrete,0x7a766a);
}
function steelFlyover(b:VillageMesh,m:Surface){
  const deck=7.54, back=-11,front=11;
  asphalt(b,m,0,22,deck);
  b.box(16,deck-.28,0,198,.42,22.1,m.concrete,0xa2a297);
  parapet(b,m,front,deck,true);parapet(b,m,back,deck,false);
  for(let i=0;i<7;i++){
    const z=back+.36+i*3.53;
    section(b,-83,115,z,5.95,1.18,.91,m.plate,0xb9c4ac,true);
    for(let x=-80;x<115;x+=3.30){
      b.box(x,6.535,z,.056,.98,.72,m.plate,0x98a49c);
      if(Math.round((x+80)/3.3)%3===0){
        b.flat(x,6.52,z+.058,.53,.91,m.plate,0xb1b7a7);
        for(const xx of [x-.19,x-.10,x+.10,x+.19]){
          for(const yy of [6.17,6.39,6.64,6.88])
            b.box(xx,yy,z+.075,.032,.033,.023,m.metal,0x687068);
        }
      }
      if(i<6){
        b.at(x,0,z,Math.PI/2,()=>{
          b.brace(-3.52,6.94,0,6.12,0,.076,.085,m.plate,0xb7bab0);
          b.brace(-3.52,6.12,0,6.94,0,.075,.078,m.plate,0x949e95);
        });
      }
    }
  }
  for(const x of [-62,-34,-3.80,11.3,43,71,99]){
    if(x>8)island(b,m,x,.2,22.95,2.85);
    pierCap(b,m,x,back-.15,front+.15,5.0,1.93);
    for(const z of [-9.72,-3.33,3.42,9.70]){
      const base=x>8?-.39:.02, h=5.02-base, radius=x===11.3?.67:.81;
      b.at(x,base,z,0,()=>{
        // These older plain columns are heavier and have fine horizontal shutter joints.
        const count=20,ring=(k:number,y:number,r:number):Point=>[r*Math.sin(k*2*Math.PI/count),y,r*Math.cos(k*2*Math.PI/count)];
        for(let k=0;k<count;k++){
          b.face([ring(k,0,radius),ring(k+1,0,radius),ring(k+1,h,radius+.04),ring(k,h,radius+.04)],m.concrete,0xb3b0a5);
          for(const cut of [1.54,3.17]) b.face([ring(k,cut,radius+.03),ring(k+1,cut,radius+.03),ring(k+1,cut+.015,radius+.03),ring(k,cut+.015,radius+.03)],m.solid,0x82847b);
        }
      });
    }
  }
}
function coachWheel(b:VillageMesh,m:Surface,x:number,z:number,side:number) {
  const wheelY=.51, circle=(k:number,r:number,zz:number):Point=>[
    x+r*Math.cos(k*Math.PI/10),wheelY+r*Math.sin(k*Math.PI/10),zz
  ];
  const ring=(inner:number,outer:number,depth:number,tint:Ink,mat:T.Material)=>{
    const zz=z+side*depth;
    for(let k=0;k<20;k++){
      const p=[circle(k,inner,zz),circle(k,outer,zz),circle(k+1,outer,zz),circle(k+1,inner,zz)];
      b.face(side>0?p:p.reverse(),mat,tint);
    }
  };
  for(let k=0;k<20;k++){
    const p=[circle(k+1,.505,z-side*.14),circle(k,.505,z-side*.14),circle(k,.505,z),circle(k+1,.505,z)];
    b.face(side>0?p:p.reverse(),m.solid,0x292b29);
  }
  ring(.30,.504,.015,0x222522,m.solid);
  ring(.268,.30,.021,0xa8afb1,m.metal); ring(.034,.268,.023,0x656d6d,m.metal);
  ring(.0001,.123,.039,0x9ca4a0,m.metal);
  for(let k=0;k<8;k++){
    const [xx,yy]=circle(k*2.5,.19,z);
    b.box(xx,yy,z+side*.044,.043,.04,.027,m.metal,0xc2c3bb);
  }
}
function coach(b:VillageMesh,m:Surface){
  const silhouette=[[-5.51,.71],[-5.64,1.00],[-5.62,2.65],[-5.53,2.90],[-5.28,3.14],
    [-4.97,3.23],[4.57,3.23],[4.79,3.10],[5.22,2.58],[5.55,2.00],[5.69,1.08],
    [5.60,.68],[4.17,.63],[4.10,.92],[3.93,1.14],[3.68,1.21],[3.42,1.14],
    [3.24,.92],[3.16,.63],[-2.68,.63],[-2.78,.91],[-2.96,1.12],[-3.20,1.19],
    [-3.45,1.12],[-3.63,.91],[-3.73,.63]];
  const green=0x53923f, high=0x80a65b;
  // Round six shoulder strips on both sides so roof highlights continue into the side body.
  for(const side of [1,-1]){
    const z=1.18*side;
    const pts=silhouette.map(([x,y]):Point=>[x,y,z]);
    // A convex saloon and independent rocker panels retain open wheel arches.
    const triangles=T.ShapeUtils.triangulateShape(silhouette.map(([x,y])=>new T.Vector2(x,y)),[]);
    for(const tri of triangles){
      const corners=tri.map(i=>pts[i]);
      b.face(side>0?corners:corners.reverse(),m.bus,green);
    }
    for(const [x,w] of [[-4.78,1.67],[.15,5.72],[4.93,1.32]])
      b.box(x,.935,0,w,.64,2.35,m.bus,green);
    for(let i=0;i<pts.length;i++){
      const a=pts[i],c=pts[(i+1)%pts.length];
      const inset=(p:Point):Point=>[p[0]*.997,p[1]+.04,side*1.11];
      b.face(side>0?[a,inset(a),inset(c),c]:[c,inset(c),inset(a),a],m.bus,green);
    }
    const sideFace=(p:number[][],surface:T.Material,tint:Ink,uv?:UV[])=>{
      const points=p.map(([x,y]):Point=>[x,y,side*1.186]);
      b.face(side>0?points:points.reverse(),surface,tint,side<0&&uv?uv.slice().reverse():uv);
    };
    sideFace([[-5.40,1.54],[4.57,1.54],[4.58,2.12],[-5.40,2.13]],m.decals,white,photoUV);
    sideFace([[-5.34,2.08],[4.61,2.08],[4.53,3.075],[-5.35,3.073]],m.windows,white,photoUV);
    sideFace([[-5.52,2.08],[-5.37,2.08],[-5.37,3.07],[-5.52,2.85]],m.bus,high);
    sideFace([[-5.50,3.03],[4.62,3.04],[4.52,3.18],[-5.24,3.18]],m.bus,high);
    sideFace([[-5.50,1.19],[-3.69,1.19],[-3.69,1.52],[-5.50,1.52]],m.bus,green);
    sideFace([[-3.69,.69],[3.17,.69],[3.17,1.53],[-3.69,1.53]],m.bus,green);
    sideFace([[4.16,1.01],[5.55,1.01],[5.44,1.99],[4.48,2.80],[4.16,2.72]],m.glass,0x334947);
    sideFace([[4.61,2.13],[5.38,2.05],[4.91,2.83],[4.62,3.06]],m.glass,0x283738);
    for(let i=0;i<7;i++){
      const x=-5.29+i*1.403;
      b.box(x,2.57,z+.011*side,.055,.961,.026,m.bus,0x28332d);
      b.box(x-.024,2.55,z+.015*side,.013,.89,.029,m.metal,0x70766b);
    }
    for(const y of [1.09,1.15,1.21,1.27,1.33,1.39,1.45]) b.box(-4.63,y,z+.010*side,1.23,.024,.027,m.solid,0x354437);
    for(const x of [-2.43,-.40,1.62]){
      b.box(x,.99,z+.012*side,.014,.59,.024,m.solid,0x435846);
      b.box(x+.91,1.22,z+.017*side,.17,.034,.028,m.metal,0x9a9d90);
    }
    b.box(-.06,.65,z,5.94,.065,.064,m.metal,0x5c625b);
    b.box(-.13,1.51,z,10.84,.041,.055,m.bus,0xa9ab72);
    b.box(4.30,1.49,z+.021*side,.036,1.62,.05,m.solid,0x172522);
    b.box(5.31,1.38,z+.020*side,.038,.82,.05,m.solid,0x172522);
    b.box(5.46,2.37,1.29*side,.55,.042,.059,m.metal,0x35563d);
    b.box(5.71,2.29,1.41*side,.066,.18,.16,m.bus,green);
    // Amber side markers sit just above each wheel.
    for(const xx of [-5.23,-2.39,2.67,5.32]) b.box(xx,.87,side*1.202,.111,.053,.021,m.solid,0xd59842);
    coachWheel(b,m,-3.20,side*1.163,side);coachWheel(b,m,3.68,side*1.163,side);
  }
  // Deliberately independent front glazing and rear grille; the coach is equally readable from the fly view.
  for(let i=0;i<silhouette.length;i++){
    const [x,y]=silhouette[i],[x2,y2]=silhouette[(i+1)%silhouette.length];
    let mat=m.bus,tint=green;
    if(i>=7&&i<=8) {
      const v=i===7?1:.57, next=i===7?.57:0;
      b.face([[x,y,-1.11],[x,y,1.11],[x2,y2,1.11],[x2,y2,-1.11]],m.screen,white,[[1,v],[0,v],[0,next],[1,next]]);
      continue;
    }
    b.face([[x,y,-1.11],[x,y,1.11],[x2,y2,1.11],[x2,y2,-1.11]],mat,tint);
  }
  b.at(-5.644,0,0,-Math.PI/2,()=>b.flat(0,1.96,.001,2.16,1.63,m.rear,white,{uv:photoUV}));
  for(const side of [-1,1]){
    const xx=side*.82;
    b.face([[5.50,2.10,xx-.36],[5.48,2.13,xx-.36],[5.46,2.20,xx+.31],[5.48,2.17,xx+.31]],m.solid,0x232d2c);
    b.box(5.695,1.16,xx,.047,.16,.42,m.glass,0xb5c0b2);
  }
  b.at(5.69,0,0,Math.PI/2,()=>{
    b.flat(0,1.08,.018,2.12,.38,m.bus,green);
    for(const x of [-.88,.88]) b.flat(x,1.25,.023,.32,.14,m.glass,0xd1d9c6);
    b.flat(0,1.14,.03,.39,.16,m.solid,0xc9c6a6);
  });
  for(const s of [-1,1])b.box(-5.64,1.18,s*.92,.044,.36,.11,m.glass,0x9c4735);
  b.box(-1.7,3.27,0,2.68,.14,1.37,m.bus,0x8d9984);
  for(let i=0;i<13;i++) b.box(-2.89+i*.154,3.347,0,.048,.018,1.12,m.metal,0x657469);
}
function carriageLights(b:VillageMesh,m:Surface){
  for(const x of [-47,-14,18,54,86]){
    const z=-5.76,y=6.37;
    b.box(x,y+1.55,z,.066,3.1,.07,m.metal,0x8c9086);
    for(const dir of [-1,1]){
      const curve=[0,.13,.39,.79,1.07], rise=[3.05,3.45,3.75,3.9,3.91];
      for(let i=0;i<curve.length-1;i++)
        b.brace(x+dir*curve[i],y+rise[i],x+dir*curve[i+1],y+rise[i+1],z,.035,.045,m.metal,0x92958c);
      b.box(x+dir*1.10,y+3.89,z,.28,.077,.14,m.metal,0x8a8f85);
    }
  }
}
export function buildViaduct(scene:T.Scene):void {
  const m=materials(),b=new VillageMesh();
  b.at(0,0,-7.75,.065,()=>{concreteFlyover(b,m);carriageLights(b,m);});
  b.at(0,0,18.83,.047,()=>steelFlyover(b,m));
  const bridges=new T.Group(); bridges.name='Concrete carriageway and steel plate-girder flyover';b.finish(bridges);
  scene.add(bridges);
  const busGeometry=new VillageMesh();coach(busGeometry,m);
  const bus=new T.Group();bus.name='Green intercity coach';
  busGeometry.finish(bus);bus.position.set(9.7,6.382,-1.0);bus.scale.set(.64,.78,.82);bus.rotation.y=.065;scene.add(bus);
}
