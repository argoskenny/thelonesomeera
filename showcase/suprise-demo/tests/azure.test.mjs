import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildSync } from 'esbuild';
import { createRequire } from 'node:module';
import { views, bounds } from '../src/scenes/azure/views.ts';

test('Azure has eight distinct views, including three walking locations',()=>{
  assert.equal(new Set(views.map(v=>v.name)).size,8);
  assert.equal(views.filter(v=>v.walk).length,3);
  for(const {position:p,target,fov} of views){
    assert.ok(p.x>=bounds.minX&&p.x<=bounds.maxX);
    assert.ok(p.z>=bounds.minZ&&p.z<=bounds.maxZ);
    assert.ok(p.y>0&&p.y<bounds.maxY&&p.distanceTo(target)>1);
    assert.ok(fov>=40&&fov<80);
  }
});

test('Collection still includes Vesper and the full set of 20 independent scenes',()=>{
  const text=readFileSync(new URL('../index.html',import.meta.url),'utf8');
  const paths=Array.from(text.matchAll(/<a class="scene(?: scene-wide)?" href="\.\/([^"]+)\/"/g),m=>m[1]);
  assert.equal(new Set(paths).size,20);
  assert.deepEqual(paths.slice(0,2),['windport','vesper']);
  for(const path of paths)assert.match(readFileSync(new URL('../'+path+'/index.html',import.meta.url),'utf8'),/<title>/);
});

test('The port has valid 3D geometry, a continuous terrace and supported walking viewpoints',async()=>{
  // Bundle as in Vite, but replace image loading for the geometry-only check.
  const bundle=buildSync({stdin:{contents:`
    export * as THREE from 'three';
    export * from './src/scenes/azure/materials.ts';
    export * from './src/scenes/azure/world.ts';
  `,resolveDir:new URL('../',import.meta.url).pathname},bundle:true,platform:'node',format:'cjs',write:false});
  const wrapper={exports:{}};
  new Function('module','require',bundle.outputFiles[0].text)(wrapper,createRequire(import.meta.url));
  const {THREE,loadPalette,createPort}=wrapper.exports;
  globalThis.document={baseURI:'https://example.test/showcase/suprise-demo/windport/'};
  THREE.TextureLoader.prototype.loadAsync=async()=>new THREE.Texture();
  const scene=new THREE.Scene();
  const {surfaces,obstacles}=createPort(scene,await loadPalette(),false);
  const floor=(x,z)=>surfaces.filter(s=>Math.abs(s.x-x)<=s.w/2&&Math.abs(s.z-z)<=s.d/2)
    .map(s=>s.heightAt?s.heightAt(x,z):s.y).find(y=>y!==undefined);
  for(const {position:{x,y,z}} of views.filter(v=>v.walk)){
    assert.ok(Math.abs(floor(x,z)+1.7-y)<.01);
    assert.ok(!obstacles.some(o=>Math.abs(o.x-x)<o.w/2+.19&&Math.abs(o.z-z)<o.d/2+.19));
  }
  const spline=new THREE.CatmullRomCurve3([[7,96],[14,91.5],[17,87],[17.5,80],[18.8,72],[18.3,65],
    [20,57],[27,52],[34,47],[38,37],[41,19]].map(([x,z])=>new THREE.Vector3(x,0,z)));
  let previous=74;
  for(const {x,z} of spline.getSpacedPoints(950)){
    const height=floor(x,z);
    assert.ok(Math.abs(height-previous)<.35,'unreachable stair at '+[x,z]);
    previous=height;
  }
  let tris=0;
  scene.traverse(o=>{
    if(!o.isMesh)return;
    assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));
    if(o.isInstancedMesh)assert.ok(o.instanceMatrix.array.every(Number.isFinite));
    tris+=(o.geometry.index??o.geometry.attributes.position).count*(o.count??1)/3;
  });
  assert.ok(tris>250000&&tris<1800000,'triangle budget '+tris);
});
