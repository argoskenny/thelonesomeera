import { Vector3 } from 'three';
import type { SceneView } from '../../shared/types';

function point(name:string, p:number[], aim:number[], fov:number, walk=false) {
  return { name, label:name, position:new Vector3(...p), target:new Vector3(...aim), fov, walk };
}
export const views:(SceneView & {fov:number; walk:boolean})[]=[
  point('海風瞭台',[0,89,122],[0,53,-40],55),
  point('懸花步道',[7,75.7,96],[22,79,77],69,true),
  point('雲帆之下',[19.78,79.7,57.45],[-25,94,29],61,true),
  point('潮汐飛艇',[0,93,58],[-25,92,29],61),
  point('翡翠星盤',[-13,87.7,91],[-19,87.7,82],58),
  point('白石宮廷',[51,90,77],[52,89,-5],58),
  point('河灣石橋',[20.6,19.1,-24.06],[-2.6,28,-29.7],67,true),
  point('俯瞰運河',[-84,140,18],[2,30,-83],59),
];
export const bounds={minX:-248,maxX:248,minZ:-319,maxZ:243,maxY:214};
