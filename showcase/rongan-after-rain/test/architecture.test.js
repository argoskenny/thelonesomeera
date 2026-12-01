import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import {makeBatch} from '../city-batch.js';
import {addUpperWalls,makeMasonryMaterials} from '../city-elevations.js';
import {localAt,makeLayout} from '../city-layout.js';

const city=makeLayout();
const glassCenter=new THREE.Vector3();
const towardRoom=new THREE.Vector3(0,0,-1);
const towardStreet=new THREE.Vector3(0,0,1);
const masonry=makeMasonryMaterials();

test('each upper storey has a recessed pane, a clear window opening and a solid masonry pier',()=>{
  for(const building of city.buildings){
    // Rotate each instance into the same local street-facing coordinate system.
    const b={...building,x:0,z:0,angle:0};
    const scene=new THREE.Scene(),batch=makeBatch(scene);
    addUpperWalls(batch,b,{masonry});
    batch.finish();
    scene.updateMatrixWorld();
    const walls=scene.children.filter(mesh=>masonry.includes(mesh.material)||mesh.material===batch.materials.paint);
    const glass=scene.children.filter(mesh=>mesh.material.name==='Window glass');
    const f=b.d/2,matrix=new THREE.Matrix4(),panes=[];
    for(const mesh of glass){
      for(let i=0;i<mesh.count;i++){
        mesh.getMatrixAt(i,matrix);
        glassCenter.setFromMatrixPosition(matrix);
        if(glassCenter.z>f-1 && Math.abs(matrix.elements[10])>.005)panes.push(glassCenter.clone());
      }
    }

    for(let floor=1;floor<b.floors;floor++){
      const label=b.name+' / floor '+(floor+1),base=3.52+(floor-1)*2.7;
      const pane=panes.find(p=>p.y>base && p.y<base+2.7);
      assert.ok(pane,label+' has glazing');
      const depth=f-pane.z;
      assert.ok(depth>.15 && depth<.60,label+' has recessed glazing');

      const outside=new THREE.Vector3(pane.x,pane.y,f+.015);
      const opening=new THREE.Raycaster(outside,towardRoom,0,depth-.02);
      assert.equal(opening.intersectObjects(walls,false).length,0,label+' admits a ray from the face to the glass');

      const pier=new THREE.Vector3(b.w/2-.075,pane.y,f+.04);
      const externalHit=new THREE.Raycaster(pier,towardRoom,0,.55).intersectObjects(walls,false)[0];
      pier.z=f-.50;
      const internalHit=new THREE.Raycaster(pier,towardStreet,0,.54).intersectObjects(walls,false)[0];
      assert.ok(externalHit && internalHit,label+' has both sides of its corner pier');
      assert.ok(externalHit.point.z-internalHit.point.z>.15,label+' pier has physical thickness');
    }
  }
});

function playerFits({x,z}){
  const radius=.26;
  return city.colliders.every(box=>{
    const dx=Math.max(box.minX-x,0,x-box.maxX);
    const dz=Math.max(box.minZ-z,0,z-box.maxZ);
    return dx*dx+dz*dz>=radius*radius;
  });
}

test('all 58 shops have a player-width path from the street onto the interior floor and a solid rear wall',()=>{
  assert.equal(city.buildings.length,58);
  for(const shop of city.buildings){
    const f=shop.d/2;
    let doorway;
    for(let lateral=-shop.w/2+.32;lateral<shop.w/2-.31;lateral+=.15){
      let clear=true;
      for(let offset=.68;offset>=-2.05;offset-=.08){
        if(!playerFits(localAt(shop,lateral,f+offset))){clear=false;break;}
      }
      if(clear){doorway=localAt(shop,lateral,f-2);break;}
    }
    assert.ok(doorway,shop.name+' has a continuous two-metre entrance');
    const floor=city.supportAt(doorway.x,doorway.z);
    assert.equal(floor?.shop,shop,shop.name+' has an interior floor at the player position');
    assert.ok(floor.height>0);
    assert.equal(playerFits(localAt(shop,0,-f+.22)),false,shop.name+' still has a solid rear section');
  }
});
