import * as T from 'three';
import { seededRandom } from '../../shared/geometry';
import type { WalkSurface } from '../../shared/types';
import { shoreX } from './land';

const minX=-3.7, lip=11.5, front=33.4, back=38.5;
const deckHeight=(x:number)=>lip-Math.max(0,x-14)*.044;
export const overlookSurface:WalkSurface={
  x:15.15,z:(front+back)/2,w:37.7,d:back-front,y:lip,
  heightAt:(x,z)=>x>=minX && x<=shoreX(z)+21.45?deckHeight(x):undefined,
};

export function makeBelvedere(scene:T.Scene) {
  const loader=new T.TextureLoader();
  function map(file:string, repeat=false){
    const tex=loader.load(new URL('../assets/'+file,document.baseURI).href);
    tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
    if(repeat)tex.wrapS=tex.wrapT=T.RepeatWrapping;
    return tex;
  }
  const rock=new T.MeshStandardMaterial({map:map('shirasagi/rampart/fieldstone.webp',true),color:0xb5aca0,roughness:.96});
  const paver=new T.MeshStandardMaterial({map:map('shirasagi/rampart/stair-granite.webp',true),color:0xd4c4b2});
  const positions:number[]=[],uv:number[]=[],indices:number[]=[];
  const v=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);
  const quad=(a:T.Vector3,b:T.Vector3,c:T.Vector3,d:T.Vector3)=>{
    const i=positions.length/3;
    for(const p of [a,b,c,d]){positions.push(p.x,p.y,p.z);uv.push((p.x+.73*p.z)/3.5,(p.y+.04*p.z)/2.5);}
    indices.push(i,i+1,i+2,i,i+2,i+3);
  };
  // A raised, masonry passage runs out from the hill. The arch leaves the lakeside path open under it.
  for(let i=0;i<114;i++){
    const xa=minX+i/3, xb=minX+(i+1)/3;
    const soffit=(x:number,z:number)=>{
      const centre=shoreX(z)+2.55,k=(x-centre)/3.75;
      return Math.abs(k)>=1?-.45:2.5+4.7*Math.sqrt(1-k*k);
    };
    for(const z of [front,back]){
      const ca=v(xa,soffit(xa,z),z),cb=v(xb,soffit(xb,z),z);
      const ta=v(xa,deckHeight(xa)-.14,z),tb=v(xb,deckHeight(xb)-.14,z);
      if(z===front)quad(ca,ta,tb,cb);else quad(cb,tb,ta,ca);
    }
    quad(v(xa,soffit(xa,front),front),v(xb,soffit(xb,front),front),v(xb,soffit(xb,back),back),v(xa,soffit(xa,back),back));
  }
  quad(v(minX,-.45,front),v(minX,-.45,back),v(minX,lip-.14,back),v(minX,lip-.14,front));
  const facades=new T.BufferGeometry();facades.setAttribute('position',new T.Float32BufferAttribute(positions,3));facades.setAttribute('uv',new T.Float32BufferAttribute(uv,2));facades.setIndex(indices);facades.computeVertexNormals();
  rock.side=T.DoubleSide;const walls=new T.Mesh(facades,rock);walls.castShadow=walls.receiveShadow=true;scene.add(walls);
  const floor=new T.PlaneGeometry(38,back-front,114,1).rotateX(-Math.PI/2).translate(19+minX,0,(front+back)/2);
  const p=floor.getAttribute('position'), tex=floor.getAttribute('uv');
  for(let i=0;i<p.count;i++){p.setY(i,deckHeight(p.getX(i)));tex.setXY(i,p.getX(i)*.58,p.getZ(i)*.58);}
  floor.computeVertexNormals();const deck=new T.Mesh(floor,paver);deck.receiveShadow=true;scene.add(deck);
  const rail=new T.MeshStandardMaterial({color:0x434842,metalness:.52,roughness:.68});
  const bars:T.Matrix4[]=[],wood:T.Matrix4[]=[];
  const up=v(0,1,0);
  function stick(a:T.Vector3,b:T.Vector3,r:number,into:T.Matrix4[]){
    const d=b.clone().sub(a),len=d.length();
    into.push(new T.Matrix4().compose(a.clone().lerp(b,.5),new T.Quaternion().setFromUnitVectors(up,d.normalize()),v(r,len,r)));
  }
  for(const z of [front+.10,back-.10]){
    let last:T.Vector3|undefined;
    for(let x=minX+.15;x<34;x+=1.95){
      const y=deckHeight(x),top=v(x,y+.84,z);stick(v(x,y,z),top,.036,bars);
      if(last){stick(last,top,.040,bars);stick(last.clone().addScaledVector(up,-.41),top.clone().addScaledVector(up,-.41),.018,bars);}
      last=top;
    }
  }
  for(const y of [lip+.43,lip+.84])stick(v(minX+.15,y,front+.10),v(minX+.15,y,back-.10),.04,bars);
  const bark=new T.MeshStandardMaterial({color:0x78664b,roughness:1});
  const rnd=seededRandom(763);
  const leaves:T.Matrix4[]=[],colors:T.Color[]=[];
  const trunk=[v(15.5,1.05,28.8),v(15.37,4.1,28.7),v(14.6,7.5,28.55),v(13.9,9.4,28.4)];
  for(let j=1;j<trunk.length;j++)stick(trunk[j-1],trunk[j],.20-j*.037,wood);
  for(let k=0;k<36;k++){
    const start=trunk[1+k%3].clone(),angle=k*2.40,radius=1.3+rnd()*2.0;
    const tip=v(14.48+radius*Math.cos(angle),8.2+rnd()*3.18,28.6+radius*Math.sin(angle));
    const mid=start.clone().lerp(tip,.58);mid.y-=.38;
    stick(start,mid,.052,wood);stick(mid,tip,.030,wood);
    for(let t=0;t<11;t++){
      const a=angle+(rnd()-.5)*2.3,reach=.24+rnd()*.52;
      const base=mid.clone().lerp(tip,rnd());
      const end=base.clone().add(v(Math.cos(a)*reach,.12+rnd()*.42,Math.sin(a)*reach));
      stick(base,end,.011,wood);
      for(let j=0;j<14;j++){
        const leaf=end.clone().lerp(base,rnd()*.9);
        leaf.x+=(rnd()-.5)*.29;leaf.z+=(rnd()-.5)*.28;leaf.y+=rnd()*.13;
        const scale=.15+rnd()*.18;
        leaves.push(new T.Matrix4().compose(leaf,new T.Quaternion().setFromEuler(new T.Euler(-.5-rnd()*.99,rnd()*6.28,rnd()*1.5,'YXZ')),v(scale*.73,scale,scale)));
        colors.push(new T.Color().setHSL(.181+rnd()*.04,.56+rnd()*.23,.31+rnd()*.22,T.SRGBColorSpace));
      }
    }
  }
  const limestoneMap=map('hanami/promenade-rock.webp',true);
  const strata=new T.MeshStandardMaterial({map:limestoneMap,color:0xb7ba9d,roughness:.98,side:T.DoubleSide});
  const ledge=new T.CylinderGeometry(1,1,1,18,6,false),cliff=ledge.getAttribute('position');
  for(let i=0;i<cliff.count;i++){
    const xx=cliff.getX(i),zz=cliff.getZ(i),level=cliff.getY(i)+.5;
    const angle=Math.atan2(zz,xx),face=1+.09*Math.cos(5*angle)+.07*Math.sin(9*angle);
    const sides=(1-.24*level)*face*(1+.035*Math.cos(17*level));
    cliff.setXYZ(i,3.2+xx*4.95*sides,level*(7.65+.50*Math.cos(2*angle)*Math.hypot(xx,zz))-.5,32.1+zz*5.4*sides);
    ledge.attributes.uv.setXY(i,ledge.attributes.uv.getX(i)*9,ledge.attributes.uv.getY(i)*2.6);
  }
  ledge.computeVertexNormals();const bluff=new T.Mesh(ledge,strata);bluff.receiveShadow=true;scene.add(bluff);
  const sprays:number[]=[],sprayUV:number[]=[],sprayColors:number[]=[],sprayIndices:number[]=[];
  const root=v(3.6,7.13,30.36);
  for(let j=0;j<40;j++){
    const ang=j*2.399, radius=1.0+rnd()*1.62;
    const crown=v(3.83+Math.cos(ang)*radius,9.78+rnd()*1.62,30.05+Math.sin(ang)*radius);
    const elbow=root.clone().lerp(crown,.58);elbow.y-=.39;stick(root,elbow,.040,wood);stick(elbow,crown,.023,wood);
    for(let k=0;k<13;k++){
      const side=ang+(rnd()-.5)*2.8;
      const tip=crown.clone().add(v(Math.cos(side)*rnd()*.62,rnd()*.4,Math.sin(side)*rnd()*.62));
      stick(crown,tip,.008,wood);
      const centre=tip,heading=side+(rnd()-.5)*1.8,extent=.28+rnd()*.30;
      const dx=Math.cos(heading)*extent,dz=Math.sin(heading)*extent;
      const lean=(rnd()-.5)*.32;
      const idx=sprays.length/3,tile=Math.floor(rnd()*4);
      const brightness=.66+.25*(crown.y-9.7)/2+rnd()*.18;
      for(const [ix,iy] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
        sprays.push(centre.x+ix*dx+iy*lean,centre.y+iy*extent*.73,centre.z+ix*dz);
        sprayUV.push((tile+(ix+1)*.496+.004)/4,(iy+1)*.496+.004);
        sprayColors.push(brightness,brightness,.95*brightness);
      }
      sprayIndices.push(idx,idx+1,idx+2,idx,idx+2,idx+3);
    }
  }
  const crowns=new T.BufferGeometry();
  crowns.setAttribute('position',new T.Float32BufferAttribute(sprays,3));crowns.setAttribute('uv',new T.Float32BufferAttribute(sprayUV,2));
  crowns.setAttribute('color',new T.Float32BufferAttribute(sprayColors,3));crowns.setIndex(sprayIndices);
  scene.add(new T.Mesh(crowns,new T.MeshBasicMaterial({map:map('hallstatt/beech-sprays.webp'),alphaTest:.42,vertexColors:true,side:T.DoubleSide})));
  function instances(geo:T.BufferGeometry,mat:T.Material,mats:T.Matrix4[],name:string) {
    const mesh=new T.InstancedMesh(geo,mat,mats.length);
    for(let i=0;i<mats.length;i++)mesh.setMatrixAt(i,mats[i]);
    mesh.name=name;mesh.receiveShadow=true;scene.add(mesh);return mesh;
  }
  instances(new T.CylinderGeometry(1,1,1,7),rail,bars,'Overlook handrail');
  instances(new T.CylinderGeometry(.80,1,1,7),bark,wood,'Lakeside beech branches');
  const leaf=new T.PlaneGeometry(1,1,2,2);
  const verts=leaf.getAttribute('position');
  for(let j=0;j<verts.count;j++)verts.setZ(j,.12*(1-Math.abs(verts.getX(j))*2));
  leaf.computeVertexNormals();
  const foliage=instances(leaf,new T.MeshStandardMaterial({map:map('aerie/leaf.png'),alphaTest:.32,side:T.DoubleSide,roughness:.92}),leaves,'Beech foliage');
  colors.forEach((color,j)=>foliage.setColorAt(j,color));
}
