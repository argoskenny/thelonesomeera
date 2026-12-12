import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera } from 'three';
import { Navigation } from '../src/shared/navigation.ts';
import { views, bounds } from '../src/scenes/vesper/views.ts';
import { centreline, bridgeSurface } from '../src/scenes/vesper/bridge.ts';

test('Vesper has six distinct, accessible views within flight bounds', () => {
  assert.equal(views.length,6);
  assert.equal(new Set(views.map(v=>v.name)).size,views.length);
  for(const {position:p,target,fov} of views){
    assert.ok(p.x>=bounds.minX && p.x<=bounds.maxX);
    assert.ok(p.z>=bounds.minZ && p.z<=bounds.maxZ);
    assert.ok(p.y>.45 && p.y<bounds.maxY && p.distanceTo(target)>1);
    assert.ok(fov>=40 && fov<80);
  }
});

test('The curving viaduct supports the walking camera and stops at both parapets', () => {
  const deck=bridgeSurface(), path=centreline(), view=views[1];
  assert.ok(Math.abs(deck.heightAt(view.position.x,view.position.z)+1.7-view.position.y)<1e-6);
  for(let i=3;i<path.length-4;i++){
    const {x,z}=path[i];
    assert.equal(deck.heightAt(x,z),deck.y);
  }
  for(const [x,z] of [[-59,78],[-14,76],[-14,80],[35,-28],[0,32]]) {
    assert.equal(deck.heightAt(x,z),undefined);
  }
});

test('A free flyer can land on the viaduct and return to the original view', () => {
  globalThis.window=new EventTarget();
  globalThis.document=Object.assign(new EventTarget(),{hidden:false,pointerLockElement:null});
  globalThis.matchMedia=()=>({matches:false});
  const canvas=Object.assign(new EventTarget(),{focus(){}});
  const camera=new PerspectiveCamera();
  camera.position.copy(views[0].position);
  const deck=bridgeSurface();
  const nav=new Navigation(camera,canvas,[],views,bounds,[deck],true);
  nav.setMode('fly');
  nav.setMode('walk');
  assert.equal(nav.mode,'walk');
  const {x,y,z}=camera.position;
  assert.equal(deck.heightAt(x,z)+1.7,y);
  nav.setMode('fly');
  nav.goTo(0);
  nav.update(2);
  assert.ok(camera.position.distanceTo(views[0].position)<1e-6);
});
