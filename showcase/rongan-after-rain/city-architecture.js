import {addUpperWalls} from './city-elevations.js';
import {addShopFloor} from './city-shopfronts.js';
import {addTempleRoofs,addHotelNeon} from './city-landmarks.js';
import {atlasRect,frontage} from './city-batch.js';
import {randomFor,localAt} from './city-layout.js';

const metals=['#8f928b','#8f8f7e','#777c7d','#646e71'];
const painted=['#b8aea0','#baafa2','#8a9694','#b5afa3','#948c81','#b0a18d','#9c9a8e'];
const roofs=['#795d55','#616d71','#475e62','#896944','#6d705c'];
function temple(batch,b,geo){
  const {put}=frontage(batch,b),f=b.d/2;
  for(const x of [-b.w*.40,b.w*.40]){
    put('tube','paint',x,1.48,f+.54,.30,2.96,.30,'#823831');
    put('disk','paint',x,.24,f+.54,.52,.43,.52,'#847e72');
    for(const y of [.55,2.59,2.78])put('disk','metal',x,y,f+.54,.37,.11,.37,'#b39558');
    put(geo.lantern,'glow',x*.72,2.51,f+.88,.54,.58,.54,'#d46f40');
  }
  addTempleRoofs(batch,b);
}

export function addBuildings(batch,city,m,g,geo){
  for(const b of city.buildings) {
    const rng=randomFor(1021+b.id*137),f=b.d/2,w=b.w,h=b.h;
    const F=frontage(batch,b),{put,plaque}=F;
    addShopFloor(batch,b,m);
    addUpperWalls(batch,b,m);
    const signWidth=Math.min(w*.90,8.9);
    put('box','metal',0,3.27,f+.48,signWidth+.13,.85,.30,'#6f736d');
    plaque(m.sign,0,3.27,f+.637,signWidth,.74,atlasRect(46+b.id,g.cols,g.rows));
    const hotel=b.id===56;
    if(b.id%3!==0 || hotel) {
      const sx=w*.36,sy=hotel?10.3:Math.min(h-1.25,5.4+b.id%3*.74);
      const sh=hotel?7.2:2.5+b.id%3*.36,sw=hotel?1.65:.76;
      put('box','metal',sx,sy,f+.55,.17,.09,1.30,'#777974');
      put('box','metal',sx,sy+sh*.32,f+.55,.12,.09,1.30,'#777974');
      put('box','paint',sx,sy,f+1.12,.19,sh,sw,hotel?'#883e33':'#545855');
      for(const direction of [-1,1]) {
        const sideSite={...localAt(b,sx+direction*.102,f+1.12),angle:b.angle+direction*Math.PI/2};
        frontage(batch,sideSite).plaque(m.signVertical,0,sy,0,sw,sh,atlasRect(b.id,8,8));
      }
      if(hotel){
        put('box','paint',0,h-2.9,f+.28,8.25,1.9,.29,'#81362e');
        plaque(m.sign,0,h-2.9,f+.439,8.10,1.75,atlasRect(46+b.id,g.cols,g.rows));
        for(const q of [-1,1])put('box','glow',q*w*.42,h*.53,f+.11,.046,h*.81,.035,'#ebbf77');
      }
    }
    // Condensers sit on metal brackets outside the masonry, underneath the balconies.
    for(let floor=1;floor<b.floors;floor++){
      const y=3.52+(floor-1)*2.7;
      if((floor*3+b.id)%4!==0){
        const acX=(b.id%2?1:-1)*(w*.37),ay=y+.59+rng()*.45;
        put('box','metal',acX,ay,f+.21,.75,.43,.43,'#969487');
        plaque(m.ac,acX,ay,f+.432,.72,.40,[.01,.01,.99,.99]);
        put('box','paint',acX,ay-.25,f+.24,.82,.05,.49,'#53534b');
      }
    }
    put('tube','paint',w*.475,h*.50,f+.09,.091,h,.091,b.id%2?'#72796f':'#756c61');
    put('box','paint',0,h+.07,0,w+.25,.16,b.d+.25,painted[(b.id+3)%7]);
    if(b.id%4!==1 && b.name!=='福安宮'){
      put('box','paint',0,h+.22,-b.d*.12,w*.48,.30,b.d*.48,roofs[b.id%5],0,.035);
      put('tube','metal',w*.23,h+.85,b.d*.13,1.04,1.42,1.04,'#979b94');
      for(const off of [.33,.72,1.13])put('disk','metal',w*.23,h+off,b.d*.13,1.09,.05,1.09,'#a6aaa2');
      put('globe','metal',w*.23,h+1.55,b.d*.13,1.04,.21,1.04,'#acaaa0');
    }
    if(b.id%5===0){
      put('tube','metal',-w*.29,h+1.2,-f*.4,.035,2.4,.035,'#858b88');
      for(let i=0;i<4;i++)put('box','metal',-w*.29,h+2.1+i*.052,-f*.4+i*.21,.3+i*.15,.022,.025,'#858b88');
    }
    if(b.name==='福安宮')temple(batch,b,geo);
    if(hotel)addHotelNeon(batch,b);
  }
}
