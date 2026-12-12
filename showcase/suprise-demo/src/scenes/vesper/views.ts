import { Vector3 } from 'three';
import type { SceneView } from '../../shared/types';

function view(name:string,position:number[],target:number[],fov:number,walk=false) {
  return {name,label:name,position:new Vector3(...position),target:new Vector3(...target),fov,walk};
}

export const views: (SceneView & {fov:number;walk:boolean})[] = [
  view('南塔全景',[0,86,124],[0,74,-40],43),
  view('暮鐘長橋',[-14,67.1,78],[12,69,77],65,true),
  view('玫瑰廣場',[-20.8,23.7,30.5],[-12,38.5,-17],61,true),
  view('拱橋回望',[12,94,-67],[-16,47,78],60),
  view('山城屋脊',[88,134,-78],[-38,50,-160],57),
  view('北境鐘樓',[12,88,-235],[155,133,-355],55),
];
export const bounds = {minX:-274,maxX:274,minZ:-278,maxZ:290,maxY:223};
