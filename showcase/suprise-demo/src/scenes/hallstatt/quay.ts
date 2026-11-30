import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Water } from 'three/addons/objects/Water.js';
import { churchyardHeightAt } from './churches';
import type { WalkSurface, Obstacle } from '../../shared/types';
import { groundY, shoreX, stairStartZ, stairRun, stairCount, stairWidth, stairX, stairY } from './land';

const direction = new T.Vector3();
const up = new T.Vector3(0, 1, 0);
const docks = [{z:14, length:8.2}, {z:-14,length:5.4}, {z:-45,length:9.4}, {z:-75,length:6}];
const quayHeight = 1.05;

export function makeQuay(scene: T.Scene, mobile: boolean) {
  const loader = new T.TextureLoader();
  function texture(path:string, color = true) {
    const map = loader.load(new URL('../assets/'+path, document.baseURI).href);
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.anisotropy = 4;
    if (color) map.colorSpace = T.SRGBColorSpace;
    return map;
  }
  const green = new T.MeshStandardMaterial({map:texture('hallstatt/slope-groundcover.webp'),color:0xf7f3db,roughness:.98});
  const wall = new T.MeshStandardMaterial({map:texture('shirasagi/rampart/fieldstone.webp'),color:0xa2a29a,roughness:1});
  const paving = new T.MeshStandardMaterial({map:texture('hallstatt/quay-gravel.webp'),normalMap:texture('shirasagi/grounds/leaf_scattered_gravel_nor_gl.jpg',false),color:0xf2ece1});
  const cap = new T.MeshStandardMaterial({map:texture('shirasagi/rampart/stair-granite.webp'),color:0xc2bca7});
  // Extrude along the actual shoreline so the walkway and its retaining wall meet at every bend.
  function strip(name:string, sections:[number, number | null][], material:T.Material, scale:number, fromZ=-150, toZ=92) {
    const positions:number[]=[],uv:number[]=[],idx:number[]=[];
    for(let z=fromZ;z<=toZ;z++) {
      for(const [offset,elevation] of sections){
        const x=shoreX(z)+offset;
        let y=elevation??groundY(x,z);
        if(elevation===null && z>=stairStartZ-1 && z<=stairStartZ+stairRun+1){
          const blend=Math.max(0, Math.min(1,(2-Math.abs(x-stairX(z)))/.8));
          y-=blend*1.1;
        }
        positions.push(x,y,z);uv.push(z/scale,(offset+y)/scale);
      }
      if(z===toZ)continue;
      const start=(z-fromZ)*sections.length;
      for(let i=0;i<sections.length-1;i++){
        const a=start+i,b=a+sections.length;
        idx.push(a,b,a+1,b,b+1,a+1);
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(idx);g.computeVertexNormals();
    const mesh=new T.Mesh(g,material);mesh.name=name;mesh.receiveShadow=true;scene.add(mesh);
  }
  strip('Hillside terraces',Array.from({length:146},(_,i)=>[i+4,null]),green,3.8);
  strip('Quayside gravel',[[.22,1.059],[4.45,1.059]],paving,3.5);
  strip('Waterside masonry',[[-.03,-1],[-.03,.92]],wall,2.65);
  strip('Granite coping',[[-.15,.92],[-.15,1.08],[.34,1.08],[.34,1.052]],cap,2.6);
  // Paths both above the escarpment and across the two church precincts.
  for(const [from,to] of [[-95,-26],[-14,55]]) {
    strip('Upper lane',[[21.2,10.57],[23.2,10.57]],paving,3.6,from,to);
  }

  const batches = new Map<T.Material,T.BufferGeometry[]>();
  const boardMaterials = [0x6e5843,0x806951,0x85735c,0x75644e,0x8d7d65].map(color=>new T.MeshStandardMaterial({color,roughness:.87}));
  const iron = new T.MeshStandardMaterial({color:0x403e39,roughness:.65,metalness:.36});
  const rope = new T.MeshStandardMaterial({color:0x9e927a,roughness:1});
  const post = new T.MeshStandardMaterial({color:0x584b3c,roughness:1});
  function add(geom:T.BufferGeometry,mat:T.Material,x=0,y=0,z=0,rotation?:T.Quaternion) {
    if(rotation)geom.applyQuaternion(rotation);geom.translate(x,y,z);
    if(!batches.has(mat))batches.set(mat,[]);batches.get(mat)!.push(geom);
  }
  function box(x:number,y:number,z:number,w:number,h:number,d:number,mat:T.Material) {
    add(new T.BoxGeometry(w,h,d),mat,x,y,z);
  }
  function beam(a:T.Vector3,b:T.Vector3,r:number,mat:T.Material, sides=8) {
    direction.subVectors(b,a);
    const g=new T.CylinderGeometry(r,r,direction.length(),sides);
    const rot=new T.Quaternion().setFromUnitVectors(up,direction.normalize());
    const centre=a.clone().lerp(b,.5);
    add(g,mat,centre.x,centre.y,centre.z,rot);
  }
  const v=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);
  let lastPost:T.Vector3|undefined;
  for(let z=-112;z<57;z+=3){
    const x=shoreX(z)+.13;
    if(docks.some(d=>Math.abs(z-d.z)<2.1)){lastPost=undefined;continue;}
    const top=v(x,quayHeight+.86,z);
    beam(v(x,quayHeight,z),top,.039,iron);
    if(lastPost && !docks.some(d=>d.z>lastPost!.z-1.4 && d.z<z+1.4)) {
      const mid=top.clone().lerp(lastPost,.5);mid.y-=.11;
      beam(lastPost,mid,.013,iron,5);beam(mid,top,.013,iron,5);
    }
    lastPost=top;
  }

  const surfaces:WalkSurface[]=[{x:30,z:-26,w:200,d:168,y:1.05,heightAt:(x,z)=>{
    const offset=x-shoreX(z);
    if(offset<-.08 || offset>75)return;
    return stairY(x,z)??Math.max(churchyardHeightAt(x,z)??-Infinity,groundY(x,z));
  }}];
  const stepMeshPositions:number[]=[],stepUVs:number[]=[],stepIndices:number[]=[];
  function stairFace(a:T.Vector3,b:T.Vector3,c:T.Vector3,d:T.Vector3) {
    const start=stepMeshPositions.length/3;
    for(const q of [a,b,c,d]){stepMeshPositions.push(q.x,q.y,q.z);stepUVs.push((q.x+q.y)/2,q.z/2);}
    stepIndices.push(start,start+1,start+2,start,start+2,start+3);
  }
  const stairTop: T.Vector3[]=[];
  for(let k=0;k<stairCount;k++){
    const za=stairStartZ+stairRun*k/stairCount,zb=stairStartZ+stairRun*(k+1)/stairCount;
    const h=stairY(stairX(za+.001),za+.001)!;
    const leftA=v(stairX(za)-stairWidth/2,h,za),rightA=v(stairX(za)+stairWidth/2,h,za);
    const leftB=v(stairX(zb)-stairWidth/2,h,zb),rightB=v(stairX(zb)+stairWidth/2,h,zb);
    stairFace(leftA,leftB,rightB,rightA);
    stairFace(leftA,rightA,rightA.clone().addScaledVector(up,-.19),leftA.clone().addScaledVector(up,-.19));
    stairFace(leftA,leftA.clone().addScaledVector(up,-1.3),leftB.clone().addScaledVector(up,-1.3),leftB);
    stairFace(rightB,rightB.clone().addScaledVector(up,-1.3),rightA.clone().addScaledVector(up,-1.3),rightA);
    if(k%7===0||k===stairCount-1){
      const base=leftA.clone();base.x+=.035;
      const top=base.clone().addScaledVector(up,.87);
      beam(base,top,.035,iron);stairTop.push(top);
    }
  }
  for(let k=1;k<stairTop.length;k++)beam(stairTop[k-1],stairTop[k],.035,iron);
  const stairGeometry=new T.BufferGeometry();
  stairGeometry.setAttribute('position',new T.Float32BufferAttribute(stepMeshPositions,3));
  stairGeometry.setAttribute('uv',new T.Float32BufferAttribute(stepUVs,2));
  stairGeometry.setIndex(stepIndices);stairGeometry.computeVertexNormals();
  const stairMesh=new T.Mesh(stairGeometry,cap);stairMesh.receiveShadow=true;scene.add(stairMesh);
  const obstacles:Obstacle[]=[];
  const lifering=new T.MeshStandardMaterial({color:0xb84b26,roughness:.8});
  const linen=new T.MeshStandardMaterial({color:0xe5dbc6,roughness:.9});
  // Benches face the water. Keep the passage between each seat and the guard chain clear.
  for(const [i,z] of [-87,-62,-39,-6,20,41].entries()){
    const x=shoreX(z)+3.9,y=quayHeight;
    for(const dz of [-.76,.76]){
      box(x,y+.21,z+dz,.39,.42,.065,iron);
      box(x+.19,y+.55,z+dz,.052,.56,.057,iron);
    }
    for(let j=0;j<4;j++)box(x-.17+j*.106,y+.45,z,.095,.065,1.92,boardMaterials[(i+j)%5]);
    for(let j=0;j<3;j++)box(x+.2,y+.64+j*.119,z,.068,.098,1.92,boardMaterials[(i+j+2)%5]);
    obstacles.push({x,z,w:.53,d:1.94,h:y+.95});
  }
  // Two safety rings hung on the quay, and iron ladders descending below the waterline.
  for(const z of [-48,11]){
    const x=shoreX(z)+.24;
    box(x,1.73,z,.10,1.35,.10,post);
    const lay=new T.Quaternion().setFromAxisAngle(up,Math.PI/2);
    for(let i=0;i<8;i++){
      const ring=new T.TorusGeometry(.26,.052,8,14,Math.PI/4);
      ring.rotateZ(i*Math.PI/4);
      add(ring,i%2===0?lifering:linen,x+.09,1.94,z,lay);
    }
    for(const side of [-.28,.28])beam(v(x-.67,-.46,z+side),v(x-.67,1.39,z+side),.026,iron);
    for(let k=0;k<6;k++)beam(v(x-.67,-.18+k*.26,z-.28),v(x-.67,-.18+k*.26,z+.28),.024,iron);
  }
  const boats:T.Group[]=[];
  function boat(x:number,z:number, length:number, hullColor:number, direction:number) {
    const boat=new T.Group(), outside=new T.MeshStandardMaterial({color:hullColor,side:T.DoubleSide,roughness:.46}),
      inside=new T.MeshStandardMaterial({color:0x8c6b49,side:T.DoubleSide,roughness:.8});
    const pos:number[]=[], inds:number[]=[];
    // A clinker-built hull with a raised stem, flared ribs, curved bilge and an open cockpit.
    for(let j=0;j<=22;j++){
      const t=j/22, flare=Math.pow(Math.max(0,Math.sin(Math.PI*t)),.69);
      const edge=.37+.19*(1-flare), width=.76*flare+.015;
      for(const [sx,sy] of [[-1,edge],[-.85,.12],[-.45,-.17],[0,-.23],[.45,-.17],[.85,.12],[1,edge]])pos.push(sx*width,sy,(t-.5)*length);
      if(j<22)for(let k=0;k<6;k++){const a=j*7+k;inds.push(a,a+1,a+7,a+1,a+8,a+7);}
    }
    const hull=new T.BufferGeometry();hull.setAttribute('position',new T.Float32BufferAttribute(pos,3));hull.setIndex(inds);hull.computeVertexNormals();
    boat.add(new T.Mesh(hull,outside));
    const liner=new T.Mesh(hull,inside);liner.scale.set(.955,.94,.99);liner.position.y=.018;boat.add(liner);
    for(const at of [-.27,-.02,.24]){
      const bench=new T.Mesh(new T.BoxGeometry(1.33*Math.pow(Math.sin((at+.5)*Math.PI),.69),.071,.27),boardMaterials[1]);
      bench.position.set(0,.235,length*at);boat.add(bench);
    }
    boat.position.set(x,.05,z);boat.rotation.y=direction;scene.add(boat);boats.push(boat);
  }
  for(const [i,dock] of docks.entries()){
    const {z,length}=dock, x=shoreX(z);
    const count=Math.ceil(length/.21), step=length/count;
    for(let j=0;j<count;j++)box(x+.22-(j+.5)*step,.806,z,step-.009,.135,1.76,boardMaterials[(j*13+i)%5]);
    surfaces.push({x:x+.22-length/2,z,w:length,d:1.76,y:.874});
    for(const offset of [.7,length*.54,length-.21])for(const side of [-1,1]){
      const px=x-offset,pz=z+side*.77;
      beam(v(px,-.8,pz),v(px,offset>1?1.16:.79,pz),.091,post,10);
      if(offset>1)beam(v(px,1.01,pz),v(px,1.075,pz),.098,rope,10);
    }
    for(const side of [-1,1])box(x+.22-length/2,.65,z+side*.65,length,.2,.14,post);
    boat(x-length+.9,z-2.6,4.25+i*.1,[0x3f5c56,0x894f3a,0x566c77,0x796044][i],Math.PI*.46);
  }
  for(const [mat,geoms] of batches){
    const merged=mergeGeometries(geoms);const mesh=new T.Mesh(merged,mat);
    mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);geoms.forEach(g=>g.dispose());
  }
  const water = new Water(new T.PlaneGeometry(1710,1710),{
    waterNormals:texture('shared/water-normal.jpg',false),textureWidth:mobile?384:768,textureHeight:mobile?384:768,
    sunDirection:new T.Vector3(-.5,1,.18).normalize(),sunColor:0xe7e5d8,waterColor:0x596b63,distortionScale:1.5,fog:true
  });
  water.rotation.x=-Math.PI/2;water.position.x=-180;water.material.uniforms.size.value=7.0;
  const waves=texture('hallstatt/lake-wavelets.webp',false);
  water.material.uniforms.wavelets={value:waves};
  water.material.fragmentShader=water.material.fragmentShader
    .replace('uniform sampler2D normalSampler;', 'uniform sampler2D normalSampler; uniform sampler2D wavelets;')
    .replace('vec3 outgoingLight = albedo;', `
      vec2 waveUV=worldPosition.xz*vec2(.074,.145);
      float lightA=texture2D(wavelets,waveUV+vec2(.021,.008)*time).r-.5;
      float lightB=texture2D(wavelets,waveUV*1.77-vec2(.014,.011)*time).r-.5;
      float micro=(lightA+.45*lightB)*exp(-distance*.009);
      vec3 outgoingLight=mix(albedo,vec3(.23,.27,.255),.24)+vec3(.24,.25,.23)*micro;
    `);
  scene.add(water);
  return {surfaces,obstacles,animate:(seconds:number)=>{
    water.material.uniforms.time.value=seconds*.18;
    boats.forEach((boat,i)=>{boat.rotation.z=.013*Math.sin(seconds*.97+i*2.1);boat.position.y=.05+.014*Math.sin(seconds*1.2+i);});
  }};
}
