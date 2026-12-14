import { buildSedan } from './sedan.js';
import { buildScooters } from './scooters.js';
import * as THREE from 'three';

// Rounded rectangular coachwork lofted through calibrated horizontal sections.
// A section stores height, half beam, rear and front extents in metres.
export function buildVehicles(ctx,lib,poles){
  const {mesh}=lib;
  const pi=Math.PI;
  const shapes=new Map();
  function loft(p,m,rows,power=.4,count=32) {
    const key=[...rows,power,count].join(',');
    if(!shapes.has(key)){
      const pos=[],uv=[],indices=[];
      const pow=t=>Math.sign(t)*Math.abs(t)**power;
      for(let i=0;i<rows.length;i++){
        const [y,x,back,front]=rows[i];
        for(let j=0;j<count;j++){
          const a=j/count*pi*2, u=pow(Math.sin(a)),v=pow(Math.cos(a));
          pos.push(x*u,y,back+(v+1)*.5*(front-back));
          uv.push(j/count,i/(rows.length-1));
          if(i>0){
            const a0=(i-1)*count+j,a1=(i-1)*count+(j+1)%count;
            indices.push(a0,a1,a0+count,a0+count,a1,a1+count);
          }
        }
      }
      const top=(rows.length-1)*count;
      for(let j=1;j<count-1;j++)indices.push(0,j+1,j,top,top+j,top+j+1);
      const geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
      geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
      geo.setIndex(indices);geo.computeVertexNormals();shapes.set(key,geo);
    }
    return mesh(p,shapes.get(key),m);
  }
  buildSedan(ctx,lib);
  buildScooters(ctx,lib,loft);
}
