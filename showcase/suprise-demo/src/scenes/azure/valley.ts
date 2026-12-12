import * as T from 'three';
import { GeometryBatch, seededRandom, vec } from '../../shared/geometry';
import type { Palette } from './materials';

const { abs, sin, cos, hypot, PI, max, min, floor } = Math;
const smooth = T.MathUtils.smoothstep;

export function riverX(z:number) { return 16*Math.sin((z+40)*.042)+9*Math.cos(z*.025); }
export function branchX(z:number) { return riverX(z)-59+12*cos(.035*z); }

function bank(z:number) {return 12+2*sin(z*.058)+2*cos(z*.034)+11*smooth(-z,325,381);}
function arm(z:number) {return 6.3+1.6*sin(z*.07)+cos(z*.025);}
function coast(x:number,z:number) {return z+371+11*sin(x*.034)+3*cos(x*.082);}
function shore(x:number,z:number) {
  return min(abs(x-riverX(z))-bank(z),abs(x-branchX(z))-arm(z),coast(x,z));
}
const castle = (x:number,z:number) => x>25&&x<89&&z>-53&&z<26;
function elevation(x:number,z:number) {
  const d = max(0,shore(x,z)), t=smooth(d,0,25);
  const hill = smooth(abs(x),38,268)*(35+13*cos(.038*x+.023*z)+10*sin(.047*z-.021*x));
  const shelf = 4.8+2*sin(.043*z-.054*x)+1.4*cos(.035*z+x*.03);
  const noise = 4*sin(.031*x-.076*z)+4*cos(.056*x+.04*z)+1.8*sin(.135*x-.08*z);
  return shelf+t*(hill+8+noise)+smooth(d,0,9)*2+10*smooth(z,15,125)*t;
}

function texture(pixels:Uint8ClampedArray,w:number,h:number) {
  const t=new T.DataTexture(new Uint8Array(pixels.buffer),w,h);
  t.wrapS=t.wrapT=T.RepeatWrapping;
  t.generateMipmaps=t.needsUpdate=true;
  t.magFilter=T.LinearFilter;
  t.minFilter=T.LinearMipmapLinearFilter;
  t.colorSpace=T.SRGBColorSpace;
  t.anisotropy=4;
  return t;
}

// Four carved bays, two registers. Window light is independent of the sun.
function facade() {
  const pixels=new Uint8ClampedArray(512*512*4), lights=new Uint8ClampedArray(pixels.length);
  const random=seededRandom(501);
  const stone=Array.from({length:512},()=>201+random()*34);
  for(let j=0;j<512;j++)for(let i=0;i<512;i++){
    const y=j%256, x=abs(i%128-64), n=floor(i/128)+4*floor(j/256), row=floor(j/16);
    const joint=(i+12*(row%3))%32;
    let a=stone[(row*16+floor((i+12*(row%3))/32))%512]-(joint<1||j%16===0?38:0), g=.98,b=.95,lit=0;
    const arch=max(46-y,hypot(x+(j<256?7:0),max(0,y-157))-35);
    if(arch<10)a=arch>8?125:arch>4?252:arch>0?176:62;
    if(arch<-3) {
      a=30+.16*y;g=1.25;b=1.53;
      if(n===1||n===7){a=80;g=.77;b=.48;lit=236-abs(y-95)*.91;}
      if(x<1.8||y%35<2||abs(hypot(x-14,max(0,y-147))-13)<1.2){
        a=87;g=.91;b=.79;lit=0;
      }
    }
    if(y<14||y>247)a=y<4?89:y<9?249:y<14?172:130;
    if(y>31&&y<48&&x<46)a=y<37?94:y<41?142:254;
    if(x>57)a=x<59?148:236;
    a*=1-.44*smooth(y,222,248);
    a+=random()*13-6;
    const id=(i+j*512)*4;
    pixels.set([a,a*g,a*b,255],id);
    lights.set([lit,lit*.63,lit*.3,255],id);
  }
  const map=texture(pixels,512,512);
  return new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.064,roughness:.85,emissive:0xffd69f,
    emissiveMap:texture(lights,512,512),emissiveIntensity:2.1});
}

function tileRoof() {
  const data=new Uint8ClampedArray(256*256*4), random=seededRandom(792);
  const tiles=Array.from({length:512},()=>178+random()*66);
  for(let j=0;j<256;j++)for(let i=0;i<256;i++) {
    const row=floor(j/16), dx=(i+row%2*4)%256, dy=j%16;
    let a=tiles[row*32+floor(dx/8)]+random()*13;
    if(dx%8===0)a*=.5;
    if(dy<2)a*=.53;
    if(dy===2)a+=37;
    data.set([a,a,a,255],(i+j*256)*4);
  }
  const map=texture(data,256,256);
  return new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.084,metalness:.13,roughness:.8});
}

function roof(hip:number) {
  const p:number[]=[], uv:number[]=[];
  const vertex=(i:number,up:boolean)=>{
    const x=(i%4<2?1:-1)*(up?0:.5), z=(i%4===0||i%4===3?1:-1)*(up?hip:.5);
    p.push(x,+up,z);uv.push(x+z+.5,+up);
  };
  for(let i=0;i<4;i++) {
    if(hip===.5&&i%2)continue;
    vertex(i,false);vertex(i+1,false);vertex(i,true);
    if(i%2===0) {vertex(i,true);vertex(i+1,false);vertex(i+1,true);}
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.computeVertexNormals();
  return g;
}

// A crown is made of crossed, sloping cards. Each individual branch fans
// out into lit leaf clusters; open gaps allow the skyline to show through.
function foliage() {
  const n=256,p=new Uint8ClampedArray(n*n*4),random=seededRandom(910);
  for(let layer=0;layer<3;layer++)for(let j=0;j<48;j++){
    const a=random()*PI*2,d=Math.sqrt(random())*.72;
    const x0=128+121*d*cos(a),y0=118+109*d*sin(a)+layer*9;
    const tone=74+layer*47+random()*45;
    for(let i=0;i<78;i++){
      const ang=random()*PI*2,r=32*Math.sqrt(random());
      const cx=floor(x0+cos(ang)*r),cy=floor(y0+sin(ang)*r*.8),w=floor(1+random()*5);
      for(let k=-w;k<=w;k++)for(let h=-2;h<=2;h++){
        const x=cx+k,y=cy+h+Math.round(k*cos(a)*.71);
        if(x>0&&x<n-1&&y>0&&y<n-1&&k*k/(w*w)+h*h*.19<1.1) {
          const v=tone+random()*32+h*13;
          p.set([v,v,v*.93,255],4*(x+y*n));
        }
      }
    }
  }
  const leaf=texture(p,n,n);
  leaf.wrapS=leaf.wrapT=T.ClampToEdgeWrapping;
  return new T.MeshStandardMaterial({map:leaf,alphaTest:.43,side:T.DoubleSide,roughness:1});
}
function canopy() {
  const p:number[]=[],uv:number[]=[];
  for(let j=0;j<6;j++){
    const a=j*2.4,fall=j===5?0:.4, r=.43;
    for(const i of [0,1,2,0,2,3]){
      const x=i===0||i===3?-r:r, y=i<2?-.5:.5;
      const z=(j===5?0:.12)-y*(j===5?1:.65);
      p.push(x*cos(a)-z*sin(a),fall*y+(j===5?.125:.043),x*sin(a)+z*cos(a));
      uv.push(x<0?0:1,y+.5);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.computeVertexNormals();
  const norms=g.attributes.normal;
  for(let i=0;i<norms.count;i++)norms.setXYZ(i,0,.98,0);
  return g;
}

// Continental banks follow the same analytic centre-lines as the bridge piers.
function land(scene:T.Scene,m:Palette) {
  const p:number[]=[], c:number[]=[],uv:number[]=[],indices:number[]=[];
  const random=seededRandom(313);
  for(let region=0;region<3;region++){
    const cols=region===1?15:62,rows=156;
    const start=p.length/3;
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++) {
      const u=i/cols;
      let z=-371+j*662/rows;
      const edge=()=>[[-313,branchX(z)-arm(z)],[branchX(z)+arm(z),riverX(z)-bank(z)],[riverX(z)+bank(z),311]][region];
      let [a,b]=edge(),x=a+(b-a)*u;
      z-=(11*sin(.034*x)+3*cos(.082*x))*(1-smooth(z,-371,-322));
      [a,b]=edge();
      x=a+(b-a)*u;
      const y=elevation(x,z);
      p.push(x,y,z);uv.push(x/6,z/6);
      const v=.7+.24*cos(x*.14-z*.21)+.29*random();
      const col=new T.Color(shore(x,z)<4?0x908780:0x587462).multiplyScalar(v);
      c.push(col.r,col.g,col.b);
      const k=p.length/3-1;
      if(i&&j)indices.push(k-cols-2,k-1,k,k-cols-2,k,k-cols-1);
    }
    const skirt=(from:number,to:number,step:number)=>{
      let first=p.length/3;
      for(let j=from;j<=to;j+=step) {
        const k=3*(start+j),x=p[k],y=p[k+1],z=p[k+2];
        const i=p.length/3;
        p.push(x,y,z,x,-3,z); uv.push((x+z)/5,y/5,(x+z)/5,-.6);
        c.push(.39,.37,.35,.055,.082,.076);
        if(i!==first)indices.push(i-2,i-1,i,i,i-1,i+1);
      }
    };
    skirt(0,cols,1);skirt(0,(cols+1)*rows,cols+1);
    skirt(cols,(cols+1)*rows+cols,cols+1);
    skirt((cols+1)*rows,(cols+1)*rows+cols,1);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('color',new T.Float32BufferAttribute(c,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(indices);g.computeVertexNormals();
  const material=m.wall.clone();
  material.color.setHex(0xffffff);material.vertexColors=true;material.side=T.DoubleSide;
  const mesh=new T.Mesh(g,material);
  mesh.receiveShadow=true;mesh.castShadow=true;scene.add(mesh);
}

function wallBays(n:number){
  const g=new T.BoxGeometry(),uv=g.attributes.uv;
  for(let i=0;i<uv.count;i++) {
    const count=abs(g.attributes.normal.getX(i))>.5?4:3;
    uv.setXY(i,uv.getX(i)*count/4+(n%4)*.25,uv.getY(i)*n/2);
  }
  return g;
}

export function buildValley(scene:T.Scene,m:Palette) {
  land(scene,m);
  const district=new T.Group();
  district.name='AZURE · delta wards';
  scene.add(district);
  const craft=seededRandom(3013),rng=seededRandom(812), pick=(arr:number[])=>arr[floor(rng()*arr.length)];
  const world=new T.Matrix4(),local=new T.Matrix4(), batches:(()=>void)[]=[];
  function batch(g:T.BufferGeometry,mat:T.Material,shadow=true) {
    const matrices:T.Matrix4[]=[],colors:number[]=[];
    batches.push(()=>{
      if(!matrices.length)return;
      const mesh=new T.InstancedMesh(g,mat,matrices.length);
      mesh.castShadow=shadow;mesh.receiveShadow=true;
      const color=new T.Color();
      matrices.forEach((t,i)=>{mesh.setMatrixAt(i,t);mesh.setColorAt(i,color.setHex(colors[i]));});
      district.add(mesh);
    });
    return (x:number,y:number,z:number,w:number,h:number,d:number,tone=0xffffff)=>{
      local.makeScale(w,h,d).setPosition(x,y,z);
      matrices.push(new T.Matrix4().multiplyMatrices(world,local));
      colors.push(tone);
    };
  }
  const faced=facade(), tiles=tileRoof();
  const floors=[2,3,4,5].map(n=>batch(wallBays(n),faced));
  const roofs=[.5,.26,.04].map(hip=>batch(roof(hip),tiles));
  const cornice=batch(new T.BoxGeometry(),m.light),stone=batch(new T.BoxGeometry(),m.stone);
  const base=batch(new T.BoxGeometry(),m.wall),eye=batch(new T.CircleGeometry(.5,8),m.glass);
  const trees=batch(canopy(),foliage());
  const shutters=batch(new T.BoxGeometry(),m.glass);
  const copper=batch(new T.BoxGeometry(),m.bronze);
  const gableEdge=new T.Matrix4(), frame=new T.Matrix4();
  const cypress=batch(new T.SphereGeometry(.5,5,4),m.wall);
  const trunks=batch(new T.CylinderGeometry(.23,.5,1,5,1,true),m.dark);
  const gable=new T.BufferGeometry();
  gable.setAttribute('position',new T.Float32BufferAttribute([-.5,0,0,.5,0,0,0,1,0,.5,0,-1,-.5,0,-1,0,1,-1],3));
  gable.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,.5,1,0,0,1,0,.5,1],2));gable.computeVertexNormals();
  const front=batch(gable,m.light);
  const eaves=batch(new T.BoxGeometry(),m.roof);
  const spire=batch(new T.ConeGeometry(.5,1,8),m.roof);
  const tips=batch(new T.ConeGeometry(.5,1,5),m.gold);
  const lit=new T.MeshStandardMaterial({color:0xffcd7f,emissive:0xff8b24,emissiveIntensity:3});
  const lamp=batch(new T.BoxGeometry(),lit);
  const bark=[0x7e624d,0x82765b,0x8a725c];
  const leaf=[0x316a4d,0x599342,0x4f8638,0x3d895a,0x76a446,0x478761,0x799d4f,0x447450];
  const colours=[0xf7f1e5,0xffeada,0xffe9cb,0xf6e9dd,0xfdfdff,0xe2e3e3,0xeccebc,0xc3b3aa,0xfffaff];
  const slates=[0x395366,0x4a5b6a,0x4d585f,0x61555a,0x546474,0x49505c,0x485666,0x706764,0xb2694e,0x576870,0x354867];
  function tree(x:number,z:number,h:number,detailed:boolean) {
    const y=elevation(x,z), tone=pick(leaf);
    world.makeRotationY(rng()*2*PI).setPosition(x,y,z);
    trunks(0,h*.38-1,0,h*.074,h*.83+2,h*.074,pick(bark));
    trees(0,h*.78,0,h*1.12,h,h,tone);
    if(detailed) {
      trees(.17*h,.71*h,.1*h,h*.84,h*.8,h*.86,pick(leaf));
      trees(-.17*h,.62*h,.12*h,h*.77,h*.8,h*.78,tone);
    }
  }

  function house(x:number,z:number,angle:number,w:number,d:number,detail:boolean){
    const y=elevation(x,z)+.5;
    const n=2+floor(rng()*3.12), h=n*(2.03+rng()*.45),rise=w*(.5+rng()*.5);
    const tone=pick(colours), lead=pick(slates),style=rng()<.61?0:rng()<.73?1:2;
    world.makeRotationY(angle).setPosition(x,y,z);
    const deep=shore(x,z)<10?y+3:10;
    base(0,-deep*.5,0,w+.54,deep+.25,d+.54,0xaca19b);
    floors[n-2](0,h*.5,0,w,h,d,tone);
    roofs[style](0,h,0,w+.51,rise,d+.48,lead);
    if(!style) {
      front(0,h,d*.5+.25,w+.42,rise*.998,d+.5,tone);
      if(detail)eye(0,h+rise*.31,d*.5+.27,rise*.184,rise*.184,1);
    }
    if(!detail)return;
    const grade=shore(x,z);
    // Narrow paved terraces tie the ground floors into the hillside.
    base(0,-.13,0,w+1.42,.39,d+1.83,0xdbd1bc);
    if(grade<16) {
      stone(0,-deep*.29,0,w+.69,.23,d+.69,0xbcb1a5);
      trees(-w*.36,.94,d*.55,2.96,4.55,2.75,0x60853c);
      trees(-w*.23,.71,d*.57,2.64,3.7,2.3,0x4a783d);
    }
    if(style===0) {
      const width=(rise*.173);
      const sill=h+rise*.31;
      cornice(0,sill-.6*width,.5*d+.31,width*1.52,.09,.23,tone);
      stone(-.08,sill,.5*d+.33,.07,.95*width,.16,tone);
      stone(.08,sill,.5*d+.33,.07,.95*width,.16,tone);
      // Cap stones follow the actual rafter pitch at the ridge and gables.
      const run=w*.5+.26;
      const pitch=Math.atan2(rise,run);
      const length=hypot(run,rise)+.17;
      frame.copy(world);
      for(const side of [-1,1]) {
        const rake=gableEdge.makeRotationZ(-pitch*side);
        rake.setPosition(side*run*.5,h+rise*.5,0);
        world.multiplyMatrices(frame,rake);
        cornice(0,.009,d*.5+.282,length,.168,.21,0xdecdb7);
        eaves(0,.012,-d*.5-.255,length,.165,.19,0xa9a4a3);
      }
      world.copy(frame);
      copper(0,h+rise+.08,0,.115,.125,d+.8);
      if(craft()<.69) {
        // Small gabled attic windows stand clear of the roof plane.
        const cx=craft()<.5?1:-1;
        const turn=gableEdge.makeRotationY(cx*PI/2);
        turn.setPosition(cx*run*.62,h+.34*rise,0);
        world.multiplyMatrices(frame,turn);
        for(const pz of [-d*.205,d*.205]) {
          const ht=rise*.305;
          stone(pz,ht*.5,-.29,1.26,ht,1.45,tone);
          shutters(pz,ht*.52,.45,.78,ht*.8,.07);
          cornice(pz,ht*.51,.49,.059,ht*.86,.074);
          cornice(pz,.04,.45,1.35,.122,.35);
          roofs[0](pz,ht,-.3,1.57,.82,1.67,lead);
          front(pz,ht,.54,1.56,.82,1.68,tone);
        }
        world.copy(frame);
      }
      const grip=.061*w;
      for(const sx of [-1,1])
        cornice(sx*(w*.5-.073),h*.5,d*.49,grip,h,grip,0xe6d1ba);
    }
    cornice(0,h-.12,0,w+.48,.34,d+.55,tone);
    if(rng()<.5)cornice(0,h/n,0,w+.21,.17,d+.21,tone);
    if(rng()<.67){
      const px=w*.27*(rng()<.5?-1:1), pz=-d*.24;
      stone(px,h+rise*.43,pz,.73,rise*.96+.62,.87,tone);
      cornice(px,h+rise*.91+.31,pz,.94,.27,1.1,tone);
    }
    if(style&&rng()<.36) {
      stone(0,h+1,d*.35,w*.32,2,d*.23,tone);
      roofs[0](0,h+2,d*.35,w*.37,1.53,d*.27,lead);
      front(0,h+2,d*.485,w*.37,1.53,d*.27,tone);
      eye(0,h+1.2,d*.472,.7,.88,1);
    }else if(!style&&rng()<.49)eaves(0,h+rise,0,.15,.15,d+.61);
    if(grade<12||craft()<.15){
      const sx=craft()<.5?1:-1;
      cypress(sx*(w*.51+.45),h*.42,d*.46,1.4,h*.88,1.57,0x2a5037);
      cypress(sx*(w*.51+.55),h*.35,d*.052,1.66,h*.77,1.78,0x416448);
    }
    if(rng()<.23){
      const s=rng()<.5?-1:1;
      cornice(s*w*.32,h/n-.15,d*.53,w*.35,.24,.93,tone);
      lamp(s*w*.32,h/n+.55,d*.55,.18,.34,.18);
    }
  }

  const bridges = [
    // z, river, deck height, rotation, half span
    [-25,0,17.4,-.24,23],[-104,0,10,.21,20],[-185,0,11,-.15,20],
    [-270,0,8,.11,21],[-334,0,9,-.25,20],[47,0,13,-.12,23],
    [141,0,12,-.25,20],[225,0,11,.2,20],
    [5,1,9,-.22,14],[-64,1,12,.18,17],[-147,1,9,-.12,15],
    [-228,1,10,.25,15],[-301,1,11,-.12,15],[90,1,11,.24,15],[198,1,12,.13,16],
  ].map(([z,side,h,a,w])=>({x:side?branchX(z):riverX(z),z,h,a,w}));
  const bridgeClear=(x:number,z:number,r:number)=>bridges.some(b=>{
    const dx=x-b.x,dz=z-b.z;
    return abs(dx*cos(b.a)-dz*sin(b.a))<b.w+r+2&&abs(dx*sin(b.a)+dz*cos(b.a))<r+3.7;
  });

  // Lots follow small neighbouring parishes and rotate with the quays.
  // Near the water the plots break into gardens and willow groves.
  const tx=9.15, tz=10.4;
  for(let i=-32;i<=32;i++)for(let j=-36;j<=27;j++){
    const x=i*tx+2.1*sin(j*.65)+1.7*cos(j*.31+i*.39)+1.27*(rng()-.5);
    const z=j*tz+2.1*cos(i*.52)+1.9*sin(i*.25+j*.33)+1.32*(rng()-.5);
    if(coast(x,z)<8||castle(x,z)||bridgeClear(x,z,4))continue;
    const dist=shore(x,z);
    const angle=.19*sin(i*.41+j*.38)+.16*cos(i*.52-j*.49)+(rng()-.5)*.22;
    const detail=hypot(x,(z+18)*.76)<136;
    const open=.18+.09*cos(.09*x+.13*z)+.11*sin(z*.037-x*.021)+.13*smooth(abs(x),175,296);
    if(dist<5.4||rng()<open) {
      if(dist<.2)continue;
      for(let k=0;k<(detail?5:3);k++){
        const a=x+(rng()-.5)*9,b=z+(rng()-.5)*10;
        if(shore(a,b)>.4)tree(a,b,4+rng()*7.8,detail);
      }
    }else {
      const side=rng()<.15?PI/2:0;
      house(x,z,angle+side,5.13+rng()*1.75,6.05+rng()*1.78,detail);
      if(rng()<.66)tree(x+4.23,z-3.87+rng()*6,5.4+rng()*6.6,detail);
      if(rng()<.057&&dist>12){
        const b=2.4+rng()*1.5,h=15+rng()*16;
        world.makeRotationY(angle).setPosition(x+2.5,elevation(x,z)-2,z-3);
        stone(0,h*.5,0,b,h,b);
        for(const y of [h*.45,h*.84]){
          cornice(0,y,0,b+.24,.34,b+.24);
          floors[1](0,y-h*.156,0,b+.053,h*.29,b+.053);
        }
        for(const s of [-1,1]){
          stone(s*b*.5,h*.5,b*.5,.28,h,.29,0xe2cab6);
          stone(s*b*.5,h*.5,-b*.5,.28,h,.29,0xe2cab6);
        }
        cornice(0,h,0,b*1.18,.4,b*1.18);
        floors[0](0,h+2.6,0,b+.21,5.2,b+.21);
        cornice(0,h+5.2,0,b*1.26,.45,b*1.26);
        spire(0,h+5.2+b,0,b*1.5,b*2,b*1.5);
        tips(0,h+6.1+b*2,0,.37,2,.37);
      }
    }
  }
  // Water gardens occupy the breaks in the quay and spill over the retaining walls.
  for(let i=-300;i<270;i+=2.3) {
    for(const path of [riverX,branchX])for(const s of [-1,1]){
      const x=path(i)+s*(path===riverX?bank(i):arm(i));
      if(castle(x,i)||bridgeClear(x,i,1.6)||craft()<.4)continue;
      const level=elevation(x,i);
      world.makeRotationY(craft()*PI*2).setPosition(x,level,i);
      const tone=pick(leaf);
      trees(0,.12,0,3+craft()*3,3.65,3.19,tone);
      for(let j=1;j<3;j++)trees(0,-j*.69,0,3.54-j*.75,1.94,2.23,tone);
    }
  }
  for(const fn of batches)fn();

  const b=new GeometryBatch(true),box=b.box.bind(b);
  const blueTile=tiles.clone();
  blueTile.color.setHex(0x2f5673);
  const vault=(w:number,r:number,h:number,d:number,segments:number)=>{
    const outline=new T.Shape(),s=h*.32,rise=h*.6;
    outline.moveTo(-w,-2);outline.lineTo(-r,-2);
    for(let i=0;i<=segments;i++){
      const a=PI*i/segments;
      outline.lineTo(-r*cos(a),s+rise*sin(a));
    }
    outline.lineTo(r,-2);outline.lineTo(w,-2);outline.lineTo(w,h);
    outline.lineTo(-w,h);outline.closePath();
    const wall=new T.ExtrudeGeometry(outline,{depth:d,bevelEnabled:false});
    wall.userData.metricUV=true;
    b.add(wall,m.wall,0,0,-d*.5);
    for(let j=0;j<segments;j++) {
      const start=j*PI/segments+.002,end=(j+1)*PI/segments-.002;
      const piece=new T.Shape();
      piece.moveTo(-r*cos(start),s+rise*sin(start));
      piece.lineTo(-r*cos(end),s+rise*sin(end));
      piece.lineTo(-(r+.7)*cos(end),s+(rise+.55)*sin(end));
      piece.lineTo(-(r+.7)*cos(start),s+(rise+.55)*sin(start));
      piece.closePath();
      b.add(new T.ExtrudeGeometry(piece,{depth:d+.22,bevelEnabled:false}),j%5?m.stone:m.trim,0,0,-d*.5-.11);
    }
    for(const side of [-1,1]) {
      box(.71,s+2,d+.24,(r+.35)*side,s*.5-1,0,m.stone);
      box(1.14,.56,d+.71,(r+.47)*side,s,0,m.light);
      box(1.47,.58,d+.97,(r+.54)*side,.58,0,m.dark);
    }
  };
  function beacon(x:number,y:number,z:number,scale:number){
    const k=scale;
    b.cylinder(.13*k,.2*k,k,x,y+.5*k,z,m.bronze,6);
    b.cylinder(.27*k,.17*k,.72*k,x,y+1.36*k,z,lit,6);
    b.cylinder(.075*k,.32*k,.47*k,x,y+1.95*k,z,m.gold,6);
    b.cylinder(.235*k,.204*k,.081*k,x,y+k,z,m.gold,6);
    b.cylinder(.33*k,.31*k,.084*k,x,y+k*1.72,z,m.bronze,6);
    for(let j=0;j<6;j++) {
      const s=sin(PI*j/3)*k, c=cos(PI*j/3)*k;
      b.beam(vec(x+.17*s,y+k,z+.17*c),vec(x+.29*s,y+1.72*k,z+.29*c),.042*k,.042*k,m.bronze);
    }
  }
  function gate(h:number){
    b.at(0,0,PI/2,()=>vault(3.86,2.03,6.46,5.6,16),h);
    // Upper chamber and the four corner pinnacles.
    box(6.36,.42,8.18,0,h+6.5,0,m.trim);
    box(5.81,5.8,7.6,0,h+9.55,0,m.light);
    box(6.25,.34,8.05,0,h+12.4,0,m.trim);
    for(const s of [-1,1])for(const t of [-1,1]) {
      const x=s*2.87,z=t*3.59;
      b.cylinder(.49,.58,12.4,x,h+6.2,z,m.light,8);
      b.cylinder(.67,.64,.39,x,h+12.4,z,m.trim,8);
      b.cylinder(.08,.73,3.64,x,h+14.32,z,m.roof,8);
      beacon(x,h+16.1,z,.46);
    }
    for(let q=0;q<4;q++)b.at(0,0,q*PI/2,()=>{
      const dz=q%2?2.92:3.81;
      if(q%2) {
        const cy=h+9.46,frontal=new T.Euler(PI/2,0,0);
        b.cylinder(2.31,2.3,.33,0,cy,dz,m.trim,40,frontal);
        b.cylinder(2.13,2.13,.32,0,cy,dz+.074,m.bronze,40,frontal);
        b.cylinder(1.98,1.98,.17,0,cy,dz+.192,m.roof,48,frontal);
        for(const r of [.33,1.35,1.96,2.17])b.torus(r,.041,0,cy,dz+.3,m.gold,new T.Euler(),36);
        for(let j=0;j<60;j++){
          const a=j*PI/30,r=j%5===0?1.65:1.82;
          box(j%5===0?.088:.04,j%5===0?.41:.13,.065,r*sin(a),cy+r*cos(a),dz+.31,j%5===0?lit:m.trim,0,new T.Euler(0,0,-a));
        }
        // Gilded tide dial below the hands. Four pairs of inlaid compass
        // points are engraved into the darker ring around the face.
        for(const r of [.65,.72,1.22])b.torus(r,.019,0,cy,dz+.312,m.bronze,new T.Euler(),32);
        for(let j=0;j<8;j++) {
          const a=PI*j/4;
          for(const side of [-1,1]){
            b.beam(vec(.51*sin(a+.19*side),cy+.51*cos(a+.19*side),dz+.31),
              vec(1.19*sin(a),cy+1.19*cos(a),dz+.31),.027,.034,m.gold);
          }
          b.add(new T.OctahedronGeometry(.061),lit,1.28*sin(a),cy+1.28*cos(a),dz+.32);
        }
        for(const [a,r] of [[.77,1.17],[-1.06,1.7]]) {
          b.beam(vec(0,cy,dz+.44),vec(r*sin(a),cy+r*cos(a),dz+.44),.14,.093,m.gold);
          b.add(new T.OctahedronGeometry(.136),lit,r*sin(a),cy+r*cos(a),dz+.44);
        }
        b.cylinder(.17,.17,.24,0,cy,dz+.43,lit,8,frontal);
        for(const side of [-1,1]){
          box(.11,5.26,.28,side*2.74,cy,dz,m.trim);
          box(.34,.39,.56,side*2.74,cy-2.24,dz,m.trim);
        }
        return;
      }
      for(let j=-1;j<=1;j++) {
        const x=j*1.52,z=dz+.05;
        box(1.21,2.82,.18,x,h+9,z,m.shadow);
        b.cylinder(.6,.6,.18,x,h+10.41,z,m.shadow,12,new T.Euler(PI/2,0,0));
        box(.82,2.3,.13,x,h+8.87,z+.047,m.glass);
        box(.085,2.86,.19,x,h+9,z+.074,m.trim);
        box(.72,.43,.16,x,h+10.5,z+.047,lit);
        box(1.43,.22,.41,x,h+7.49,z,m.trim);
      }
    });
    box(6.49,.33,8.59,0,h+12.65,0,m.dark);
    b.add(roof(.21).scale(6.47,6.8,8.56),blueTile,0,h+12.76,0);
    for(const sx of [-1,1])for(const sz of [-1,1])
      b.beam(vec(3.21*sx,h+12.81,4.26*sz),vec(.02*sx,h+19.6,1.76*sz),.12,.13,m.gold);
    const base=h+15.2;
    b.cylinder(1.92,2.14,6.24,0,base+3.12,0,m.stone,8);
    b.cylinder(2.23,2.18,.54,0,base+6.35,0,m.trim,8);
    for(let j=0;j<8;j++) b.at(0,0,PI*(j+.5)/4,()=>{
      box(.94,2.85,.26,0,base+4.31,1.8,m.shadow);
      box(.42,2.22,.19,0,base+4.3,1.85,lit);
      box(.087,2.29,.24,0,base+4.3,1.87,m.bronze);
    });
    b.cylinder(.21,2.3,5.58,0,base+9.27,0,m.bronze,8);
    for(let j=0;j<5;j++)b.cylinder(2.41-.402*j,2.54-.402*j,.23,0,base+6.6+j*1.05,0,m.gold,8);
    b.cylinder(.015,.18,3.5,0,base+13.75,0,m.gold,6);
    b.cylinder(2.21,2.27,.23,0,base+2.66,0,m.trim,8);
    b.cylinder(2.19,2.31,.14,0,base+2.43,0,m.bronze,8);
    b.cylinder(1.88,2.19,.24,0,base+6.03,0,m.gold,8);
    for(let j=0;j<8;j++)b.at(0,0,j*PI/4,()=>{
      box(.18,3.45,.21,0,base+4.29,2.04,m.trim);
      b.cylinder(.24,.16,.31,0,base+5.95,2.04,m.gold,6);
    });
    // Small spandrels and the mouldings around the passage mouth.
    for(const q of [-1,1])b.at(2.86*q,0,q*PI/2,()=>{
      for(const side of [-1,1]){
        box(.24,3.95,.39,side*2.43,h+1.96,0,m.trim);
        box(.45,.24,.58,side*2.43,h+.31,0,m.dark);
        box(.42,.29,.59,side*2.43,h+3.88,0,m.trim);
        box(.34,.23,.88,side*2.43,h+4.09,.19,m.bronze);
        beacon(side*2.43,h+4.16,.47,.71);
      }
      const sign=new T.TorusGeometry(2.39,.089,4,24,PI);
      b.add(sign.scale(1,1.68,1),m.trim,0,h+2.054,.135);
      for(let j=0;j<12;j++) {
        const t=PI*(j+.5)/12;
        b.add(new T.OctahedronGeometry(.129),m.gold,2.61*cos(t),h+2.07+4.22*sin(t),.12);
      }
    });
  }

  for(const [index,{x,z,h,a,w}] of bridges.entries())b.at(x,z,a,()=>{
    const main=index===0, d=main?5.5:3.67;
    const r=w*.7;
    vault(w,r,h-.48,d,main?31:15);
    box(2*w,.48,d+.72,0,h-.24,0,m.stone);
    for(const side of [-1,1]) {
      const z0=side*(d*.5+.08);
      box(2*w,.26,.4,0,h+.14,z0,m.light);
      box(2*w,.17,.36,0,h+1.2,z0,m.trim);
      const rail=main?44:16;
      for(let j=0;j<=rail;j++){
        const x0=-w+j*2*w/rail;
        box(.19,1.08,.17,x0,h+.64,z0,main?m.bronze:m.stone);
        if(j%(main?11:8)===0) {
          box(.52,1.45,.56,x0,h+.71,z0,m.stone);
          box(.65,.17,.69,x0,h+1.51,z0,m.trim);
          beacon(x0,h+1.6,z0,.73);
        }
      }
      if(main) {
        const cable=(q:number)=>vec(q*17.5,h+2.4+5.4*q*q,z0);
        b.tube([-1,-.75,-.5,-.25,0,.25,.5,.75,1].map(cable),.108,m.gold,24);
        for(let j=-12;j<=12;j++) {
          const pt=cable(j/12);
          box(.088,pt.y-h-1.23,.088,pt.x,(pt.y+h+1.23)/2,z0,m.bronze);
        }
        for(const sx of [-17.5,17.5]){
          box(.65,h+10,.69,sx,(h+8)*.5,z0,m.light);
          box(.82,.29,.93,sx,h+8.68,z0,m.gold);
          beacon(sx,h+8.83,z0,1);
        }
      }
    }
    if(main) {
      b.at(-19.8,0,0,()=>gate(h));
      // Flagstone inlays, rivets and drop-shaped gilt railings.
      for(const q of [-1,1]) {
        box(w*2,.041,.09,0,h+.007,q*2.13,m.trim);
        box(w*2,.036,.044,0,h+.003,q*1.96,m.bronze);
        for(let i=-16;i<16;i++){
          const z0=q*(d*.5+.08);
          const dx=w/22;
          const x0=(i+.5)*dx;
          for(const sx of [-1,1]) {
            b.beam(vec(x0,h+.3,z0),vec(x0+.31*sx,h+.73,z0),.046,.052,m.bronze);
            b.beam(vec(x0,h+1.125,z0),vec(x0+.31*sx,h+.73,z0),.046,.052,m.bronze);
          }
          b.add(new T.OctahedronGeometry(.093),m.gold,x0,h+.73,z0);
        }
      }
      for(const side of [-1,1]) {
        for(let i=0;i<18;i++){
          const at=side*(w+.16+i*.32),level=h-i*.19;
          box(.33,level+2,d+.72,at,level*.5-1,0,m.wall);
          box(.364,.186,d+.77,at,level-.079,0,m.stone);
        }
        for(const q of [-1,1]){
          const z0=q*(d*.5+.065);
          b.beam(vec(side*w,h+1.24,z0),vec(side*(w+5.72),h-2.15,z0),.18,.27,m.trim);
          for(let j=0;j<=16;j++)box(.119,1.23,.18,side*(w+j*.344),h+.53-.201*j,z0,m.bronze);
        }
      }
    }
  });
  // Narrow ferries moored below the arches.
  for(const z of [-319,-217,-126,-77,-47,9,73,169,258]){
    const yaw=Math.atan((riverX(z+1)-riverX(z-1))*.5);
    const x=riverX(z)+bank(z)*(craft()-.66);
    b.at(x,z,yaw,()=>{
      b.add(new T.CylinderGeometry(1,.66,.66,10).scale(1.08,1,3.86),m.bronze,0,.18,0);
      b.add(new T.CylinderGeometry(1,1,.11,10).scale(.93,1,3.65),m.dark,0,.529,0);
      for(let i=-2;i<=2;i++)box(1.55,.063,.48,0,.61,i,m.trim);
      b.cylinder(.055,.091,4.83,0,2.85,.42,m.dark,6);
      b.beam(vec(0,4.8,.48),vec(0,1.18,3.48),.067,.067,m.wall);
      b.beam(vec(0,5.13,.38),vec(0,.61,-3.61),.046,.046,m.bronze);
      beacon(0,.5,-2.87,.52);
      const sail=new T.PlaneGeometry(2.76,3.75,5,7),pos=sail.attributes.position;
      for(let i=0;i<pos.count;i++){
        const a=pos.getX(i)/2.76+.5,t=pos.getY(i)/3.75+.5;
        pos.setXYZ(i,.54*sin(PI*a)*(1-.85*t),1.28+t*3.69,.54+a*2.91*(1-t*.97));
      }
      sail.computeVertexNormals();
      const aft=sail.clone().rotateY(PI);
      b.add(sail,m.light);
      b.add(aft,m.light,0,.02,.9);
    });
  }
  b.flush(district);
}
