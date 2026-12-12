import * as T from 'three';
import type { Palette } from './materials';
import { buildTerraces } from './terraces';
import { buildValley,riverX } from './valley';
import { buildAirship } from './airship';
import { buildBeacon } from './beacon';
import { buildPalace } from './palace';
import { weather } from './weather';
import { waterworks } from './water';
import { highlands } from './highlands';

export function createPort(scene:T.Scene, m:Palette, touch:boolean){
  buildValley(scene,m);
  buildPalace(scene,m);
  buildBeacon(scene,m);
  const {surfaces,obstacles}=buildTerraces(scene,m);
  const gate=riverX(-25), a=-.24;
  surfaces.push({x:gate-4,z:-26,w:41,d:17,y:17.4,heightAt(x,z){
    const u=(x-gate)*Math.cos(a)-(z+25)*Math.sin(a);
    const v=(x-gate)*Math.sin(a)+(z+25)*Math.cos(a);
    if(u>=-16.6&&u<=12.8&&Math.abs(v)<1.91)return 17.4;
    return undefined;
  }});
  const float=buildAirship(scene,m);
  highlands(scene,m);
  const air=weather(scene,m.sky,touch);
  const river=waterworks(scene,m.water,m.sky,touch);
  function update(camera:T.PerspectiveCamera, seconds:number, renderer:T.WebGLRenderer) {
    float(seconds);
    air(camera,seconds);
    river(camera,seconds,renderer);
  }
  return {surfaces,obstacles,update};
}
