import * as T from 'three';
import { buildPavement, deckWidth, farEdge, lampStations, nearEdge, surfaceTexture } from './bridge-surface';
import { seededRandom, vec } from '../../shared/geometry';

const yAxis = vec(0,1,0);
const cube = new T.BoxGeometry(1,1,1);
const round = new T.CylinderGeometry(1,1,1,10);
const bar = new T.CylinderGeometry(1,1,1,6);
const white = new T.Color(0xffffff);

class Instances {
  private materials = new Map<T.Material, Map<T.BufferGeometry, { matrices: T.Matrix4[]; colors: T.Color[] }>>();
  add(geo: T.BufferGeometry, mat: T.Material, pos: T.Vector3, size: T.Vector3, rotation = new T.Quaternion(), tint = white) {
    let shapes = this.materials.get(mat);
    if (!shapes) this.materials.set(mat, shapes = new Map());
    let group = shapes.get(geo);
    if (!group) shapes.set(geo, group = { matrices: [], colors: [] });
    group.matrices.push(new T.Matrix4().compose(pos, rotation, size));
    group.colors.push(tint.clone());
  }
  box(x: number, y: number, z: number, w: number, h: number, d: number, mat: T.Material, tint = white) {
    this.add(cube, mat, vec(x,y,z), vec(w,h,d), undefined, tint);
  }
  rod(a: T.Vector3, b: T.Vector3, radius: number, mat: T.Material, tint = white, detailed = false) {
    const delta = b.clone().sub(a);
    const length = delta.length();
    this.add(detailed ? round : bar, mat, a.clone().lerp(b,.5), vec(radius,length,radius),
      new T.Quaternion().setFromUnitVectors(yAxis,delta.normalize()), tint);
  }
  flush(root: T.Object3D) {
    for (const [mat, shapes] of this.materials) for (const [geo, instances] of shapes) {
      const mesh = new T.InstancedMesh(geo, mat, instances.matrices.length);
      instances.matrices.forEach((m,i) => { mesh.setMatrixAt(i,m); mesh.setColorAt(i,instances.colors[i]); });
      mesh.receiveShadow = true;
      root.add(mesh);
    }
  }
}

function weatheredCoating() {
  const rand = seededRandom(8214);
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const data = ctx.createImageData(c.width,c.height);
  for (let i=0;i<data.data.length;i+=4) {
    const value = 225 + 26 * rand();
    data.data[i]=value; data.data[i+1]=value; data.data[i+2]=value; data.data[i+3]=255;
  }
  ctx.putImageData(data,0,0);
  for (let i=0;i<110;i++) {
    ctx.fillStyle='rgba(41,37,42,'+(.012+rand()*.038)+')';
    ctx.fillRect(rand()*128, rand()*512, 1+rand()*3, 5+rand()*85);
  }
  const tex=new T.CanvasTexture(c);
  tex.colorSpace=T.SRGBColorSpace;
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.anisotropy=8;
  return tex;
}

type Span = { near: number; far: number; height: number; red: boolean };
const main: Span={near:8,far:-66,height:19.8,red:false};
const far: Span={near:-67,far:-117.5,height:8.2,red:true};
function archPoint(span: Span, side: number, t: number) {
  const u = Math.max(0,Math.min(1,t));
  const wave = Math.max(0,Math.sin(Math.PI*u));
  const crownRise = span.red ? 0 : 3.85 * wave ** 2.55;
  return vec(side * (5.36 - 4.46 * wave ** .84), -.12 + span.height * wave ** .78 + crownRise, span.near+(span.far-span.near)*u);
}
function archFrame(span: Span, side: number, t: number) {
  const p=archPoint(span,side,t);
  const tangent=archPoint(span,side,t+.0003).sub(archPoint(span,side,t-.0003)).normalize();
  const v=vec(1,0,0).cross(tangent).normalize();
  const u=tangent.clone().cross(v).normalize();
  return {p,u,v};
}
function finishRib(root: T.Object3D, inst: Instances, span: Span, side: number, skin: T.Material, fittings: T.Material) {
  const pos:number[]=[], uvs:number[]=[], colors:number[]=[], flood:number[]=[], idx:number[]=[];
  const width=span.red?.30:.41, depth=span.red?.38:.57, bevel=.055;
  const ring=[[-width+bevel,-depth],[width-bevel,-depth],[width,-depth+bevel],[width,depth-bevel],
    [width-bevel,depth],[-width+bevel,depth],[-width,depth-bevel],[-width,-depth+bevel]];
  const faces=span.red ? ['#fa6945','#df5c3e','#cf4d34','#f1905e','#9d5143','#d86850','#fb754c','#ff9269'] :
    ['#a898cc','#c5b5ed','#9d98a2','#c1b7b0','#938a7f','#b8aea3','#b3a1ed','#c3b7f0'];
  const steps=78;
  for(let face=0;face<8;face++){
    let index=pos.length/3;
    for(let i=0;i<=steps;i++){
      const t=i/steps, {p,u,v}=archFrame(span,side,t);
      const palette=side>0?face:[0,7,6,5,4,3,2,1][face];
      const base=new T.Color(faces[palette]);
      if(!span.red && (palette===6 || palette===0 || palette===7)) {
        const spill=Math.exp(-((t-.665)**2)/.013)*.67;
        base.lerp(new T.Color(0xf68899),spill);
      }
      const pulse=1+.12*Math.cos(t*Math.PI*8.1 + side*.4);
      base.multiplyScalar(pulse);
      const inner=[0,1,6,7].includes(palette)?1:palette===2?.12:0;
      const beam=(center:number,spread:number)=>Math.exp(-((t-center)**2)/spread);
      const intensity=inner*(.07+.72*beam(.028,.00055)+.33*beam(.13,.002)+.53*beam(.255,.004)+.75*beam(.4,.005)+.36*beam(.58,.004));
      const wash=new T.Color(span.red?0xf78063:0xc2aaff).multiplyScalar(intensity);
      for(const j of [face,(face+1)%8]){
        const q=p.clone().addScaledVector(u,ring[j][0]).addScaledVector(v,ring[j][1]);
        pos.push(q.x,q.y,q.z); uvs.push(j===face?0:1,t*26); colors.push(base.r,base.g,base.b); flood.push(wash.r,wash.g,wash.b);
      }
      if(i) idx.push(index-2,index,index-1,index-1,index,index+1);
      index+=2;
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.setAttribute('flood',new T.Float32BufferAttribute(flood,3));
  g.setIndex(idx);g.computeVertexNormals();
  root.add(new T.Mesh(g,skin));

  // Maintenance steps and their paired stand-offs on the outside crown.
  for(let i=1;i<238;i++){
    const t=(1-Math.cos(Math.PI*i/238))*.5, {p,u,v}=archFrame(span,side,t);
    const a=p.clone().addScaledVector(u,-width*.54).addScaledVector(v,depth+.041);
    const b=p.clone().addScaledVector(u,width*.54).addScaledVector(v,depth+.041);
    inst.rod(a,b,.013,fittings);
    if(i%2===0){
      inst.rod(a,a.clone().addScaledVector(v,-.054),.013,fittings);
      inst.rod(b,b.clone().addScaledVector(v,-.054),.013,fittings);
    }
    if(i%13===0){
      const l=p.clone().addScaledVector(u,-width*.92).addScaledVector(v,depth+.005);
      const r=p.clone().addScaledVector(u,width*.92).addScaledVector(v,depth+.005);
      inst.rod(l,r,.018,fittings);
    }
  }
}

function glowTexture() {
  const c=document.createElement('canvas');c.width=c.height=96;
  const ctx=c.getContext('2d')!;
  const gradient=ctx.createRadialGradient(48,48,0,48,48,48);
  for(const [p,a] of [[0,1],[.047,.92],[.115,.40],[.25,.12],[.52,.026],[1,0]] as const)
    gradient.addColorStop(p,'rgba(255,255,255,'+a+')');
  ctx.fillStyle=gradient;ctx.fillRect(0,0,96,96);
  return new T.CanvasTexture(c);
}

function applyRailingLight(steel:T.MeshStandardMaterial) {
  steel.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 railPosition;\n'+shader.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\nrailPosition=(modelMatrix*instanceMatrix*vec4(transformed,1.0)).xyz;');
    shader.fragmentShader='varying vec3 railPosition;\n'+shader.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      vec3 railNormal=inverseTransformDirection(normal,viewMatrix);
      vec3 reflectedDir=reflect(normalize(railPosition-cameraPosition),railNormal);
      float stride=railPosition.x>0.?0.:8.2;
      float bulb=pow(.5+.5*cos((railPosition.z-14.3-stride)*.392699),3.5);
      float horizonBand=exp(-abs(reflectedDir.y-.025)*12.);
      vec3 incident=normalize(vec3(-sign(railPosition.x)*.78,.02,.625));
      float facet=mix(pow(max(.0,dot(railNormal,incident)),3.1),1.,smoothstep(.06,.22,abs(railNormal.y)));
      float band=horizonBand*(.13+.87*facet);
      reflectedLight.indirectSpecular += band*(bulb*vec3(2.7,1.57,.48) + (1.-bulb)*vec3(.42,.29,.72));
    `);
  };
}
function applyFloodlight(skin:T.MeshStandardMaterial) {
  skin.onBeforeCompile=shader=>{
    shader.vertexShader='attribute vec3 flood; varying vec3 ribFlood;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nribFlood=flood;');
    shader.fragmentShader='varying vec3 ribFlood;\n'+shader.fragmentShader.replace(
      '#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=ribFlood;');
  };
}

export function buildBridge(scene: T.Scene): void {
  const root=new T.Group();
  root.name='Steel bowstring footbridge';
  scene.add(root);
  const loader=new T.TextureLoader(), parts=new Instances();
  const env=scene.environment, coating=weatheredCoating();
  const steel=new T.MeshStandardMaterial({color:0xb4b4bd,roughness:.32,metalness:.72,envMap:env,envMapIntensity:1.45});
  applyRailingLight(steel);
  const darkSteel=new T.MeshStandardMaterial({color:0x67616c,roughness:.62,metalness:.48,envMap:env,envMapIntensity:.55});
  const cable=new T.MeshStandardMaterial({color:0xd6cce0,roughness:.48,metalness:.49,emissive:0x33283a,envMap:env});
  const skin=new T.MeshStandardMaterial({map:coating,vertexColors:true,roughness:.65,metalness:.21,envMap:env,envMapIntensity:.47});
  applyFloodlight(skin);
  const ladder=new T.MeshStandardMaterial({color:0xa49c94,roughness:.66,metalness:.28});
  const concrete=new T.MeshStandardMaterial({color:0x88858b,roughness:.91,map:surfaceTexture(loader,'shared/concrete-color.jpg')});
  const paint=new T.MeshStandardMaterial({color:0xd2c8d4,emissive:0x19151c,roughness:.58,metalness:.28,envMap:env,envMapIntensity:.62});
  const crownPaint=paint.clone(); crownPaint.emissive.set(0xa18cd0); crownPaint.emissiveIntensity=.64;
  const joint=new T.MeshStandardMaterial({color:0x24242c,roughness:.85,metalness:.16});
  const warm=new T.MeshBasicMaterial({color:new T.Color(2.8,1.75,.76)});
  const violet=new T.MeshBasicMaterial({color:new T.Color(1.82,1.28,3.35)});
  const cool=new T.MeshBasicMaterial({color:new T.Color(2.5,2.62,2.42)});
  buildPavement(root,loader);
  parts.box(0,-.30,-43,deckWidth,.55,150,concrete);
  // Floorbeams, edge girders, and intermediate river piers appear in fly mode.
  for(const side of [-1,1]){
    parts.box(side*5.14,-.56,-43,.42,1.23,150,darkSteel);
    for(const z of [30.8,8,-66,-116.7]){
      parts.box(side*4.2,-4.35,z,1.38,7.85,2.65,concrete);
      parts.box(side*4.2,-.89,z,1.88,.55,3.05,concrete);
      parts.box(side*4.2,-1.18,z,1.45,.35,2.05,darkSteel);
    }
  }
  for(let z=nearEdge-1;z>=farEdge;z-=4.6) parts.box(0,-.67,z,10.4,.51,.25,darkSteel);

  for(const span of [main,far]){
    for(const side of [-1,1]){
      finishRib(root,parts,span,side,skin,ladder);
      for(const z of [span.near,span.far]){
        parts.box(side*5.32,-.05,z,1.18,.28,1.7,concrete);
        parts.box(side*5.32,.108,z,.98,.075,1.28,darkSteel);
        for(const offset of [-.36,.36])for(const along of [-.45,.45])
          parts.add(round,steel,vec(side*5.32+offset,.18,z+along),vec(.052,.08,.052));
      }
    }
    for(const [i,t] of [.086,.17,.235,.30,.40,.48,.55,.69,.82,.92].entries()){
      const p=archPoint(span,1,t);
      const braceMat=!span.red&&t>.14&&t<.51?crownPaint:paint;
      const hue=span.red?0xd96349:(i%3===0?0xaca3b1:0xbbade1);
      parts.box(0,p.y-.15,p.z,Math.abs(p.x)*2,.38,.52,braceMat,new T.Color(hue));
      parts.box(0,p.y+.068,p.z,Math.abs(p.x)*2.01,.065,.62,braceMat,new T.Color(span.red?0xbe6950:0xbcb3b4));
    }
    for(const side of [-1,1]){
      for(let i=1;i<=10;i++){
        const t=i/11, p=archPoint(span,side,t);
        p.x-=side*.17; p.y-=.37;
        const nearFan=!span.red && i<=5;
        const a=nearFan?vec(side*.30,.51,-8.2-(i-1)*1.56):vec(side*4.86,.28,p.z+(i<6?-1.5:1.5));
        parts.rod(a,p,span.red?.026:.031,cable,new T.Color(span.red?0xffc1a4:0xe7dafe),true);
        const direction=p.clone().sub(a).normalize();
        parts.rod(a,a.clone().addScaledVector(direction,.57),.081,darkSteel);
        parts.rod(p,p.clone().addScaledVector(direction,-.31),.065,steel);
      }
    }
  }
  addCrownTruss(parts,concrete,steel,env);
  addRailings(parts,steel,darkSteel,concrete,warm);
  addLamps(root,parts,steel,darkSteel,cool,violet);
  addIsland(parts,concrete,darkSteel);
  for(let z=29;z>farEdge;z-=6.3){
    parts.box(0,.008,z,10.18,.012,.022,joint);
  }
  for(const z of [12.6,-15,-42,-68.4,-96.1]){
    parts.box(0,.01,z,10.18,.016,.092,joint);
    for(const offset of [-.068,.068])parts.box(0,.016,z+offset,10.18,.015,.045,darkSteel);
  }
  parts.flush(root);
}

/** On the descending half, a second narrow rib carries the warm floodlights.
 * Paired box girders and their transverse diaphragms leave the sky visible
 * through the web. The low feet sit together in a short central splitter. */
function addCrownTruss(parts:Instances, concrete:T.Material, steel:T.Material, env:T.Texture|null) {
  const enamel=new T.MeshStandardMaterial({color:0xffffff,emissive:0x893821,metalness:.24,roughness:.54,envMap:env});
  const flange=new T.MeshStandardMaterial({color:0xffbb96,emissive:0xad4c2b,metalness:.38,roughness:.52,envMap:env});
  const point=(side:number,t:number)=>{
    const s=(t-.5)/.5;
    const p=archPoint(main,side,t);
    p.x=side*(.47+1.02*s**1.26);
    p.y-=.45;
    return p;
  };
  for(const side of [-1,1]){
    for(let i=0;i<42;i++){
      const t=.5+i/84, a=point(side,t), b=point(side,t+1/84);
      const d=b.clone().sub(a), length=d.length();
      const q=new T.Quaternion().setFromUnitVectors(yAxis,d.normalize());
      const mid=a.clone().lerp(b,.5);
      const tone=new T.Color(0xcf87ba).lerp(new T.Color(0xf6763f),Math.min(1,(t-.5)*4));
      parts.add(cube,enamel,mid,vec(.32,length+.026,.53),q,tone);
      parts.add(cube,flange,mid.clone().add(vec(-side*.163,0,0)),vec(.033,length+.022,.56),q,tone);
    }
  }
  for(const t of [.53,.56,.599,.65,.70,.754,.809,.869,.924,.968,.985]){
    const p=point(1,t), tone=new T.Color(0xb8769f).lerp(new T.Color(0xec8b53),Math.min(1,(t-.53)*4));
    parts.box(0,p.y-.07,p.z,p.x*2,.31,.40,enamel,tone);
    parts.box(0,p.y+.088,p.z,p.x*2,.048,.45,flange,tone);
  }
  parts.box(0,.20,-65.6,3.44,.39,1.35,concrete);
  for(const side of [-1,1])parts.box(side*1.47,.39,-65.5,.66,.10,.95,steel);
}

function addRailings(parts: Instances, steel:T.Material, dark:T.Material, concrete:T.Material, warm:T.Material) {
  for(const side of [-1,1]){
    const x=side*5.035;
    parts.box(side*5.12,.059,-43,.25,.116,150,concrete);
    for(let z=nearEdge;z>farEdge;z-=2.5){
      const end=Math.max(farEdge,z-2.5);
      const mix=(1+Math.cos((z+(side>0?0:8))*Math.PI/8))*.5;
      const tint=new T.Color(0xb8acc9).lerp(new T.Color(0xffffd1),mix);
      // A heavy rolled handrail, thinner upper restraint and recessed lower rail.
      parts.rod(vec(x,1.19,z),vec(x,1.19,end),.063,steel,tint,true);
      parts.rod(vec(x,.943,z),vec(x,.943,end),.039,steel,tint,true);
      parts.box(x,.16,(end+z)/2,.060,.080,z-end,steel,tint);
      parts.rod(vec(x,.09,z),vec(x,1.18,z),.052,steel,tint,true);
      parts.box(x,.122,z,.19,.053,.23,steel);
      for(let j=1;j<13;j++){
        const bz=z-(z-end)*j/13;
        parts.rod(vec(x,.17,bz),vec(x,.937,bz),.0175,steel,tint);
      }
    }
    for(let z=14.3+(side>0?0:8.2);z>farEdge;z-=16){
      if(z>nearEdge)continue;
      const x=side*4.988;
      parts.box(x,.37,z,.13,.12,.51,dark);
      parts.box(x-side*.067,.354,z,.018,.052,.37,warm);
    }
    for(let z=25;z>farEdge;z-=6.3) {
      parts.box(side*4.91,.009,z,.20,.012,.45,dark);
      for(let i=0;i<6;i++)parts.box(side*4.91,.018,z-.18+i*.072,.185,.01,.019,steel);
    }
  }
}

function addLamps(root:T.Object3D, parts: Instances, steel:T.Material, dark:T.Material, cool:T.Material, violet:T.Material) {
  const glow=glowTexture();
  const halos=[0xcd89ff,0xffddad,0xbdb7ff].map(color=>new T.SpriteMaterial({
    map:glow,color:new T.Color(color).multiplyScalar(2.4),transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.97
  }));
  const approachGlow=['violet','cool'].map(tone=>{
    const image=new T.TextureLoader().load(new URL('../assets/moonbridge/lamp-'+tone+'.webp',document.baseURI).href);
    image.colorSpace=T.SRGBColorSpace;
    return new T.SpriteMaterial({map:image,color:0xffffff,transparent:true,depthWrite:false,
      toneMapped:false,blending:T.AdditiveBlending});
  });
  for(const [i,z] of lampStations.entries())for(const side of [-1,1]){
    const offset=side>0?0:-1.6;
    const x=5.01*side, at=z+offset;
    const stem=vec(x,3.7,at);
    const top=vec(x-side*.28,4.12,at-.21);
    parts.box(x,.18,at,.23,.25,.26,dark);
    parts.rod(vec(x,.20,at),stem,.045,steel,white,true);
    parts.rod(stem,top,.029,steel);
    const tip=top.clone().add(vec(-side*.14,.39,-.09));
    parts.rod(top,tip,.032,cool);
    const elbow=vec(x-side*.45,3.17,at-.11);
    parts.rod(vec(x,2.73,at),elbow,.044,steel);
    parts.box(elbow.x,elbow.y+.07,elbow.z,.34,.115,.29,dark);
    parts.box(elbow.x,elbow.y,elbow.z,.285,.084,.255,i%3===0?violet:cool);
    const light=new T.Sprite(i===0?approachGlow[side<0?0:1]:halos[i%3===0?0:i%3===1?1:2]);
    light.position.set(elbow.x-side*.035,elbow.y-.023,elbow.z+.18);
    light.scale.setScalar(i===0?3.18:i%3===0?3.2:1.84);
    root.add(light);
    // Upward LED projectors are physically mounted to the outer curb.
    if(i%2===0){
      parts.box(side*4.92,.39,at-1.4,.33,.34,.42,dark);
      parts.box(side*4.92,.57,at-1.4,.26,.025,.31,violet);
    }
  }
}

function addIsland(parts:Instances, concrete:T.Material, dark:T.Material) {
  parts.box(0,.15,-11.8,1.05,.29,7.75,concrete);
  parts.box(0,.31,-11.8,.80,.075,7.5,dark);
  const leaf=new T.IcosahedronGeometry(1,0);
  const leaves=new T.MeshStandardMaterial({color:0x89916e,roughness:.99});
  const rand=seededRandom(569);
  for(let i=0;i<160;i++){
    const scale=.08+rand()*.11;
    parts.add(leaf,leaves,vec((rand()-.5)*.83,.34+rand()*.10,-8.1-rand()*7.4),
      vec(scale,.08+rand()*.18,scale),undefined,new T.Color().setHSL(.18+rand()*.09,.19+rand()*.22,.35+rand()*.32));
  }
}
