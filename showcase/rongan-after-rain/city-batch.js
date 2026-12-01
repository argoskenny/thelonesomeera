import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

const white = new THREE.Color(0xffffff);
const matrix = new THREE.Matrix4(), quaternion = new THREE.Quaternion();
const position = new THREE.Vector3(), scale = new THREE.Vector3();
const euler = new THREE.Euler(0,0,0,'YXZ');

export function makeBatch(scene) {
  const groups = new Map(), surfaces = new Map(), lines = [], detailGroups = [];
  const box = new THREE.BoxGeometry(1,1,1), tube = new THREE.CylinderGeometry(.5,.5,1,10);
  const disk = new THREE.CylinderGeometry(.5,.5,1,20);
  const globe = new THREE.SphereGeometry(.5,12,9);
  const ring = new THREE.TorusGeometry(.43,.068,6,20);
  const cabinet = new RoundedBoxGeometry(1,1,1,1,.022);
  const primitive = {box,tube,disk,globe,ring,cabinet};
  const materials = {
    paint:new THREE.MeshLambertMaterial({color:0xffffff}),
    metal:new THREE.MeshStandardMaterial({color:0xffffff,roughness:.37,metalness:.57}),
    glow:new THREE.MeshBasicMaterial({color:0xffffff}),
    dark:new THREE.MeshBasicMaterial({color:0xffffff}),
    tarp:new THREE.MeshStandardMaterial({color:0xffffff,roughness:.65,metalness:.1,side:THREE.DoubleSide})
  };
  function put(shape,material,x,y,z,w,h,d,color=white,yaw=0,pitch=0,roll=0) {
    const geometry=typeof shape==='string'?primitive[shape]:shape;
    const mat=typeof material==='string'?materials[material]:material;
    const maxDimension=Math.max(w,h,d);
    const limit=geometry.userData.detailDistance ?? (material==='glow'?0:maxDimension<.38?25:maxDimension<.91?36:0);
    const key=geometry.uuid+mat.uuid+limit;
    if(!groups.has(key))groups.set(key,{geometry,mat,items:[],limit});
    position.set(x,y,z);scale.set(w,h,d);quaternion.setFromEuler(euler.set(pitch,yaw,roll,'YXZ'));
    const transform=matrix.compose(position,quaternion,scale).clone();
    groups.get(key).items.push([transform,color instanceof THREE.Color?color:new THREE.Color(color)]);
  }
  function face(material,corners,rect=[0,0,1,1],tint=white) {
    if(!surfaces.has(material))surfaces.set(material,{positions:[],uv:[],colors:[],indices:[]});
    const bucket=surfaces.get(material), start=bucket.positions.length/3;
    const color=tint instanceof THREE.Color?tint:new THREE.Color(tint);
    for(const pt of corners){bucket.positions.push(...pt);bucket.colors.push(color.r,color.g,color.b);}
    const [u0,v0,u1,v1]=rect;
    bucket.uv.push(u0,v0,u1,v0,u1,v1,u0,v1);
    bucket.indices.push(start,start+1,start+2,start,start+2,start+3);
  }
  function cable(a,b,sag=.35,segments=10) {
    let prev=a;
    for(let i=1;i<=segments;i++) {
      const t=i/segments, pt=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-sag*4*t*(1-t),a[2]+(b[2]-a[2])*t];
      lines.push(...prev,...pt);prev=pt;
    }
  }
  function finish(){
    for(const {geometry,mat,items,limit} of groups.values()) {
      const mesh=new THREE.InstancedMesh(geometry,mat,items.length);
      for(let i=0;i<items.length;i++){mesh.setMatrixAt(i,items[i][0]);mesh.setColorAt(i,items[i][1]);}
      mesh.computeBoundingSphere();mesh.name='Street fixtures';scene.add(mesh);
      if(limit)detailGroups.push({mesh,items,limit});
    }
    for(const [mat,b] of surfaces) {
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.Float32BufferAttribute(b.positions,3));
      g.setAttribute('uv',new THREE.Float32BufferAttribute(b.uv,2));
      g.setAttribute('color',new THREE.Float32BufferAttribute(b.colors,3));
      g.setIndex(b.indices);g.computeVertexNormals();g.computeBoundingSphere();
      scene.add(new THREE.Mesh(g,mat));
    }
    if(lines.length){
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(lines,3));
      scene.add(new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0x111620})));
    }
  }
  let oldX=Infinity,oldZ=Infinity,qualityFactor=1;
  function update(camera) {
    const {x,z}=camera.position;
    if((x-oldX)**2+(z-oldZ)**2<5.8)return;
    oldX=x;oldZ=z;
    for(const {mesh,items,limit} of detailGroups){
      let count=0;
      const radius2=(limit*qualityFactor)**2;
      for(const [transform,col] of items){
        const m=transform.elements;
        if((m[12]-x)**2+(m[14]-z)**2>radius2)continue;
        mesh.setMatrixAt(count,transform);mesh.setColorAt(count,col);count++;
      }
      mesh.count=count;mesh.visible=count>0;
      mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;
    }
  }
  function setQuality(mode){qualityFactor=mode==='high'?1.25:mode==='low'?.66:1;oldX=Infinity;}
  return {put,face,cable,finish,update,setQuality,materials};
}

export function frontage(batch,site) {
  const a=site.angle,c=Math.cos(a),s=Math.sin(a);
  const at=(x,y,z)=>[site.x+c*x+s*z,y,site.z-s*x+c*z];
  const put=(shape,material,x,y,z,w,h,d,color,yaw=0,pitch=0,roll=0)=>{
    batch.put(shape,material,...at(x,y,z),w,h,d,color,a+yaw,pitch,roll);
  };
  const plaque=(mat,x,y,z,w,h,rect,tint)=>batch.face(mat,[
    at(x-w/2,y-h/2,z),at(x+w/2,y-h/2,z),at(x+w/2,y+h/2,z),at(x-w/2,y+h/2,z)
  ],rect,tint);
  const onTop=(mat,x,y,z,w,d,rect,tint)=>batch.face(mat,[
    at(x-w/2,y,z+d/2),at(x+w/2,y,z+d/2),at(x+w/2,y,z-d/2),at(x-w/2,y,z-d/2)
  ],rect,tint);
  return {at,put,plaque,onTop};
}

export function atlasRect(index,columns=4,rows=2,inset=.007) {
  const c=index%columns,r=Math.floor(index/columns);
  return [(c+inset)/columns,1-(r+1-inset)/rows,(c+1-inset)/columns,1-(r+inset)/rows];
}
