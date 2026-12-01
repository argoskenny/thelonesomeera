import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { pathX } from './river';

export function buildEmbankment(scene:THREE.Scene){
  const loader=new THREE.TextureLoader();
  const tile=(name:string)=>{
    const texture=loader.load(new URL('../assets/hanami/'+name,document.baseURI).href);
    texture.colorSpace=THREE.SRGBColorSpace;
    texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
    texture.anisotropy=4;
    return texture;
  };
  const grass=new THREE.MeshStandardMaterial({map:tile('promenade-meadow.webp'),color:0x92977e,roughness:.98});
  const masonry=new THREE.MeshStandardMaterial({map:tile('promenade-masonry.webp'),color:0x94938b,roughness:.92});
  function section(from:number,to:number,low:number,high:number,material:THREE.Material){
    const coords:number[]=[],uv:number[]=[],indices:number[]=[];
    for(let z=-248;z<=112;z+=2){
      const x=pathX(z);
      coords.push(x-from,low,z,x-to,high,z);
      uv.push(0,z/3.3,Math.hypot(to-from,high-low)/3.3,z/3.3);
      const i=coords.length/3-2;
      if(i)indices.push(i-2,i-1,i,i-1,i+1,i);
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(coords,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();
    const mesh=new THREE.Mesh(g,material);mesh.receiveShadow=true;scene.add(mesh);
  }
  section(2.12,6.9,-.055,.04,grass);
  section(6.9,7.05,.04,.75,masonry);
  section(7.05,18,.75,5.35,grass);
  section(18,125,5.35,5.75,grass);

  let seed=25128;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const canopy=tile('promenade-copse.webp');
  const sprays=tile('promenade-sprays.webp');
  const plant=new THREE.Object3D();
  for(const [layer,slot] of [['trees',2],['trees',3],['weeds',0],['weeds',2]] as const){
    const trees=layer==='trees',columns=trees?4:3;
    const card=new THREE.PlaneGeometry(1,1);
    card.translate(0,.5,0);
    const uv=card.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,(slot+.013+uv.getX(i)*.974)/columns,trees ? .507+uv.getY(i)*.486:uv.getY(i));
    const material=new THREE.MeshLambertMaterial({map:trees?canopy:sprays,side:THREE.DoubleSide,alphaTest:.47,color:trees?0xbbc0a9:0xb4ac8b});
    const count=trees?120:650;
    const batch=new THREE.InstancedMesh(card,material,count*3);
    for(let i=0;i<count;i++){
      const z=-246+random()*362;
      // Leave the inspection strips alongside the two decks clear.
      const offset=trees?22+random()*38:7.3+random()*10.5;
      const groundY=trees?5.36:.75+(offset-7.05)*.42;
      const height=(trees?3.2+random()*6:.12+random()*.47)*(Math.abs(z-16)<10||Math.abs(z+3)<11 ? .28 : 1);
      const yaw=random()*Math.PI;
      plant.position.set(pathX(z)-offset,groundY-.03,z);
      plant.scale.set(height*(trees?1.23:.63),height,1);
      for(let j=0;j<3;j++){
        plant.rotation.y=yaw+j*Math.PI/3;
        plant.updateMatrix();batch.setMatrixAt(i*3+j,plant.matrix);
      }
    }
    batch.receiveShadow=true;scene.add(batch);
  }

  // A continuous handrail on top of the inland levee follows the bicycle path.
  const rails:THREE.BufferGeometry[]=[];
  const railMaterial=new THREE.MeshStandardMaterial({color:0x717773,metalness:.55,roughness:.55});
  function tube(a:THREE.Vector3,b:THREE.Vector3,r:number){
    const d=b.clone().sub(a);
    const g=new THREE.CylinderGeometry(r,r,d.length(),6);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize()));
    const m=a.clone().lerp(b,.5);rails.push(g.translate(m.x,m.y,m.z));
  }
  for(let z=-236;z<100;z+=3){
    const a=new THREE.Vector3(pathX(z)-18.2,5.36,z),b=new THREE.Vector3(pathX(z+3)-18.2,5.36,z+3);
    tube(a.clone(),a.clone().add(new THREE.Vector3(0,1.15,0)),.044);
    for(const height of [.62,1.12])tube(a.clone().setY(a.y+height),b.clone().setY(b.y+height),.035);
  }
  const rail=new THREE.Mesh(mergeGeometries(rails),railMaterial);rail.castShadow=true;scene.add(rail);
  rails.forEach(g=>g.dispose());
}
