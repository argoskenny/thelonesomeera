import * as THREE from 'three';
import {makeLayout} from './city-layout.js';
import {makeBatch} from './city-batch.js';
import {addHorizon} from './horizon.js';
import {streetGraphics} from './city-graphics.js';
import {marketWeather} from './city-weather.js';
import {addBuildings} from './city-architecture.js';
import {makeMasonryMaterials} from './city-elevations.js';
import {addStalls,marketplaceShapes} from './city-stalls.js';
import {addStreets} from './city-streets.js';
import {airEffects,bakeShopLights} from './city-atmosphere.js';

function photoSurface(map,emission) {
  return new THREE.MeshLambertMaterial({map,vertexColors:true,emissiveMap:map,emissive:0xffffff,emissiveIntensity:emission});
}
function letterSurface(map){
  return new THREE.MeshBasicMaterial({map,vertexColors:true,color:0xffffff});
}

export function createCity(scene,assets){
  const city=makeLayout(),batch=makeBatch(scene),g=streetGraphics(city),geo=marketplaceShapes();
  const m={
    masonry:makeMasonryMaterials(assets.masonry),
    food:photoSurface(assets.food,.34),fixture:photoSurface(assets.fixtures,.24),
    sign:letterSurface(g.panel),signVertical:letterSurface(g.vertical),
    menu:[assets.menuA,assets.menuB,assets.menuC].map(map=>map?photoSurface(map,.38):null),
    steel:assets.steel?new THREE.MeshStandardMaterial({map:assets.steel,vertexColors:true,roughness:.37,metalness:.58}):null,
    wood:assets.wood?photoSurface(assets.wood,.12):null,
    flag:letterSurface(g.flag),ac:photoSurface(g.ac,.12),signCols:g.cols,signRows:g.rows,
  };
  batch.materials.tarp.map=g.cloth;
  batch.materials.striped=batch.materials.tarp.clone();batch.materials.striped.map=g.striped;
  batch.materials.lantern=new THREE.MeshBasicMaterial({map:g.lantern});
  bakeShopLights(city,[...m.masonry,m.fixture,m.food,m.ac,m.steel,m.wood,...m.menu,batch.materials.metal,batch.materials.paint,batch.materials.tarp,batch.materials.striped]);
  addBuildings(batch,city,m,g,geo);addStalls(batch,city,m,g,geo);addStreets(batch,city,m,g,geo);
  addHorizon(scene,batch,m.sign,g,m.masonry);
  batch.finish();
  const weather=marketWeather(scene,city,assets);
  const updateAir=airEffects(scene,city);
  return Object.assign(city,{
    setQuality(mode){weather.setQuality(mode);batch.setQuality(mode);},
    update(dt,camera){weather.update(dt,camera);batch.update(camera);updateAir(dt);}
  });
}
