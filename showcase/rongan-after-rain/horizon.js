import * as THREE from 'three';
import {randomFor} from './city-layout.js';
import {atlasRect} from './city-batch.js';

// Neighbouring streets continue beyond the playable blocks. Each terrace has its
// own bounding volume, so the opposite side of town can be culled as one mesh.
export function addHorizon(scene, batch, signs, graphics, masonry) {
  const random=randomFor(91641);
  const box=new THREE.BoxGeometry(1,1,1);
  const tank=new THREE.CylinderGeometry(.5,.5,1,10);
  const stone=new THREE.MeshLambertMaterial();
  const lamp=new THREE.MeshBasicMaterial();
  const dummy=new THREE.Object3D();
  const stoneColours=['#756965','#696e68','#6c7874','#7f776c','#806d66','#707273'];
  const litWindows=['#c29a66','#667467','#9b9472','#8c7559','#ae8e69'];
  function terrace(x,z,angle,far=false){
    const groups=new Map();
    function part(px,y,pz,w,h,d,colour,geometry=box,material=stone) {
      const key=geometry.uuid+material.uuid;
      if(!groups.has(key))groups.set(key,{geometry,material,parts:[]});
      groups.get(key).parts.push([px,y,pz,w,h,d,colour]);
    }
    let edge=-13;
    for(let i=0;i<3;i++){
      const w=far?8+random()*3.4:7.3+random()*2.3, d=(far?10:7)+random()*4.3;
      const cx=edge+w/2;edge+=w+.23+random()*.63;
      const f=d/2, floors=far?4+Math.floor(random()*5):2+Math.floor(random()*4);
      const h=3.45+2.8*(floors-1);
      const col=stoneColours[Math.floor(random()*stoneColours.length)];
      const finish=far?stone:masonry[Math.floor(random()*masonry.length)];
      const openBay=!far && random()<.57;
      // Set the core back. Front piers and spandrels leave actual window openings.
      part(cx,h/2,-.56,w,h,d-1.12,col,box,finish);
      part(cx,.18,f+.12,w,.36,.68,'#555750');
      part(cx,1.68,f-.15,w-.42,2.94,.12,'#394040');
      part(cx,3.18,f+.22,w,.39,.77,col);
      const bays=w>9?3:2, bw=w/bays;
      for(let j=0;j<bays;j++){
        const wx=cx-w/2+(j+.5)*bw;
        part(wx-bw*.43,1.58,f+.12,.22,3.16,.49,col);
        if(openBay && j===0){
          part(wx,1.62,f-.89,bw*.83,2.50,.09,'#8b7d62');
          part(wx,.62,f-.17,bw*.67,1.13,.66,'#785f42');
          for(let shelf=0;shelf<3;shelf++)part(wx,1.23+shelf*.44,f-.68,bw*.68,.071,.25,'#8b816b');
          part(wx,2.65,f-.12,bw*.57,.039,.088,'#dac297',box,lamp);
          for(let product=0;product<9;product++){
            const p=wx+(product%3-1)*bw*.19, y=1.42+Math.floor(product/3)*.44;
            part(p,y,f-.64,.19+random()*.14,.28,.19,['#a98c5c','#6f7964','#a56142'][product%3]);
          }
        }else{
          part(wx,1.53,f-.16,bw*.82,2.44,.12,random()<.22?'#79705a':'#525857');
          if(!far)for(let rib=0;rib<11;rib++)part(wx,.49+rib*.19,f-.085,bw*.82,.030,.046,'#5b615b');
        }
        part(wx,2.82,f+.4,bw*.88,.17,.63,'#5d645e');
      }
      for(let level=1;level<floors;level++){
        const y=3.45+(level-1)*2.8;
        part(cx,y+.46,f-.16,w,.92,.5,col,box,finish);
        part(cx,y+2.60,f-.16,w,.40,.5,col,box,finish);
        for(let j=0;j<bays;j++){
          const wx=cx-w/2+(j+.5)*bw, wy=y+1.65;
          part(wx-bw*.42,wy,f-.16,bw*.16,1.52,.50,col);
          const lit=random()<.23;
          part(wx,wy,f-.45,bw*.71,1.44,.09,lit?litWindows[Math.floor(random()*litWindows.length)]:'#303b43',box,lit?lamp:stone);
          part(wx,wy,f-.34,.055,1.5,.09,'#4e5655');
          part(wx,y+.92,f+.025,bw*.82,.10,.42,'#827f72');
          if(!far && random()<.32){
            part(wx,y+1.01,f+.26,bw*.72,.12,.75,col);
            part(wx,y+1.59,f+.60,bw*.72,.11,.09,'#61665c');
            for(const sign of [-1,1])part(wx+sign*bw*.32,y+1.32,f+.60,.07,.55,.09,'#686c62');
          }
        }
      }
      if(!far){
        const idx=46+Math.floor(random()*58);
        const site={x:x+Math.cos(angle)*cx+Math.sin(angle)*(f+.32),
          z:z-Math.sin(angle)*cx+Math.cos(angle)*(f+.32),angle};
        const pos=(l,dy,out)=>[site.x+l*Math.cos(angle)+out*Math.sin(angle),dy,site.z-l*Math.sin(angle)+out*Math.cos(angle)];
        part(cx,2.98,f+.31,w*.73,.60,.23,'#514c43');
        batch.face(signs,[pos(-w*.355,2.71,.13),pos(w*.355,2.71,.13),pos(w*.355,3.25,.13),pos(-w*.355,3.25,.13)],
          atlasRect(idx,graphics.cols,graphics.rows),'#aba99b');
        part(cx,.13,f+.40,w+.14,.26,1.16,'#66695f');
        part(cx+w*.31,4.51,f+.22,.77,.48,.56,'#908f81');
        part(cx+w*.32,4.51,f+.51,.43,.32,.035,'#515851');
        part(cx+w*.46,h*.50,f+.07,.095,h,.12,'#77796e');
        if(openBay){
          for(const side of [-1,1])part(cx+side*w*.31,2.41,f+.57,.23,.29,.24,'#d1904f',tank,lamp);
        }
      }
      part(cx,h+.10,0,w+.20,.23,d+.15,col);
      if(random()<.74){
        const tx=cx+(random()-.5)*w*.6;
        part(tx,h+.76,0,1.28,1.27,1.28,'#8b8d81',tank);
        part(tx,h+1.43,0,1.34,.10,1.34,'#797c75',tank);
      }
      if(random()<.52)part(cx-w*.21,h+.78,-f*.27,w*.49,1.31,d*.37,'#626b64');
    }
    const cluster=new THREE.Group();
    cluster.position.set(x,0,z);cluster.rotation.y=angle;
    for(const {geometry,material,parts} of groups.values()){
      const mesh=new THREE.InstancedMesh(geometry,material,parts.length);
      parts.forEach(([px,y,pz,w,h,d,col],i)=>{
        dummy.position.set(px,y,pz);dummy.scale.set(w,h,d);dummy.updateMatrix();
        mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,new THREE.Color(col));
      });
      mesh.computeBoundingSphere();cluster.add(mesh);
    }
    cluster.name='Neighbouring shophouses';scene.add(cluster);
  }
  for(const distance of [0,34]){
    const far=distance>0;
    for(let i=-3;i<=3;i++){
      const shift=(far?11:0)+i*29;
      for(const side of [-1,1]){
        terrace(shift,(83+distance+random()*3)*side,side<0?0:Math.PI,far);
        if(Math.abs(i)<3||far)terrace((91+distance+random()*4)*side,shift,side<0?Math.PI/2:-Math.PI/2,far);
      }
    }
  }
}
