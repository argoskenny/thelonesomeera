import assert from 'node:assert/strict';
import test from 'node:test';
import {makeLayout,stallTypes} from '../city-layout.js';
import {bindNotes} from '../journal.js';

const city=makeLayout();

test('published market and population fit the article’s final footprint',()=>{
  assert.deepEqual(city.bounds,{minX:-70,maxX:70,minZ:-63,maxZ:63});
  assert.equal(city.districts.length,6);
  assert.equal(city.buildings.length,58);
  assert.equal(new Set(city.buildings.map(b=>b.name)).size,58);
  assert.equal(city.buildings.find(b=>b.name==='榕安大旅社').floors,7);
  assert.equal(city.stalls.length,116);
  assert.equal(new Set(city.stalls.map(s=>s.type)).size,46);
  assert.equal(stallTypes.length,46);
  assert.equal(city.vending.length,20);
  assert.equal(city.workerSites.length,154);
  assert.ok(city.stalls.filter(s=>Math.abs(s.z+49)<6).length>city.stalls.filter(s=>Math.abs(s.z-49)<6).length);
});

function canStand(x,z){
  const b=city.bounds;
  if(x<b.minX||x>b.maxX||z<b.minZ||z>b.maxZ)return false;
  return !city.colliders.some(box=>
    x>box.minX-.26&&x<box.maxX+.26&&z>box.minZ-.26&&z<box.maxZ+.26);
}

test('all six field notes can be reached on foot from the entrance',()=>{
  const key=(x,z)=>x+','+z;
  const origin=[Math.round(city.spawn.x),Math.round(city.spawn.z)];
  const queue=[origin],visited=new Set([key(...origin)]);
  for(let i=0;i<queue.length;i++){
    const [x,z]=queue[i];
    for(const [dx,dz] of [[0,1],[0,-1],[-1,0],[1,0]]){
      const nx=x+dx,nz=z+dz,k=key(nx,nz);
      if(!visited.has(k)&&canStand(nx,nz)){visited.add(k);queue.push([nx,nz]);}
    }
  }
  const stops=bindNotes(city);
  assert.equal(new Set(stops.map(s=>s.id)).size,6);
  for(const stop of stops)assert.ok(visited.has(key(Math.round(stop.x),Math.round(stop.z))),stop.match);
});

test('walk loops stay outside solid stalls, buildings and vending machines',()=>{
  for(const loop of city.walkerRoutes){
    for(let i=0;i<loop.length;i++){
      const a=loop[i],b=loop[(i+1)%loop.length];
      const steps=Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)*2);
      for(let j=0;j<=steps;j++)assert.ok(canStand(a.x+(b.x-a.x)*j/steps,a.z+(b.z-a.z)*j/steps));
    }
  }
});

test('active crowd uses the full cast and lets a player step away from a collision',async()=>{
  const {Scene,Texture}=await import('three');
  const {createCrowd}=await import('../crowd.js');
  const crowd=createCrowd(new Scene(),city,{crowdFaces:new Texture(),crowdClothing:new Texture(),crowdProfiles:new Texture()});
  await crowd.ready;
  assert.deepEqual(crowd.counts,{looks:44,walkers:102,workers:154,gaits:5});
  for(let i=0;i<120;i++)crowd.update(1/60,city.spawn);
  const worker=city.workerSites[0];
  assert.equal(crowd.blocks(worker.x,worker.z,.26),true);
  assert.equal(crowd.blocksMove(worker.x,worker.z,worker.x+.18,worker.z,.26),true);
  assert.equal(crowd.blocksMove(worker.x+.35,worker.z,worker.x,worker.z,.26),false);
  assert.equal(crowd.blocks(city.spawn.x,city.spawn.z,.26),false);
});
