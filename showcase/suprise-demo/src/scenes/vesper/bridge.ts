import * as T from 'three';
import type { WalkSurface } from '../../shared/types';

export const height = 65.4;
const waypoints = [
  [-59,78],[-31,78],[-5,78],[6,78],[12,75],[15,68],[18,60],[23,54],[35,47],
  [40,40],[41,26],[38,11],[34,-8],[35,-30],
];

export function centreline(){
  const curve = new T.CatmullRomCurve3(waypoints.map(([x,z])=>new T.Vector3(x,height,z)));
  return curve.getSpacedPoints(168);
}

// The playable surface is a union of short capsules following the actual mesh.
export function bridgeSurface(path=centreline()): WalkSurface {
  return {x:-8,z:24,w:109,d:113,y:height,heightAt(x,z){
    if (x < -58.3 || z < -27.6) return undefined;
    let last=path[0];
    for(let i=1;i<path.length;i++){
      const next=path[i],dx=next.x-last.x,dz=next.z-last.z;
      const f=T.MathUtils.clamp(((x-last.x)*dx+(z-last.z)*dz)/(dx*dx+dz*dz),0,1);
      if ((x-last.x-dx*f)**2+(z-last.z-dz*f)**2 < 1.67**2) return height;
      last=next;
    }
    return undefined;
  }};
}
